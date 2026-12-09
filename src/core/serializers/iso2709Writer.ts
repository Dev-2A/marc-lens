import {
  DIRECTORY_ENTRY_LENGTH,
  FIELD_TERMINATOR,
  LEADER_LENGTH,
  RECORD_TERMINATOR,
  SUBFIELD_DELIMITER,
} from "@/core/marc/constants";
import type { MarcField, MarcIssue, MarcRecord } from "../marc/types";

export interface SerializeResult {
  bytes: Uint8Array | null;
  issues: MarcIssue[];
}

const encoder = new TextEncoder();

/** 필드 하나를 바이트로: 제어필드는 값+FT, 데이터필드는 지시기호+(US 코드 값)*FT */
function encodeField(field: MarcField): Uint8Array {
  const parts: number[] = [];
  const push = (text: string) => parts.push(...encoder.encode(text));

  if (field.kind === "control") {
    push(field.value);
  } else {
    push(field.ind1 + field.ind2);
    for (const sf of field.subfields) {
      parts.push(SUBFIELD_DELIMITER);
      push(sf.code + sf.value);
    }
  }
  parts.push(FIELD_TERMINATOR);
  return Uint8Array.from(parts);
}

const pad = (n: number, width: number) => String(n).padStart(width, "0");

/** 문자열의 특정 위치를 다른 문자열로 덮어쓴다 */
function overwrite(text: string, position: number, value: string): string {
  return text.slice(0, position) + value + text.slice(position + value.length);
}

/**
 * MarcRecord → ISO 2709 바이트
 *
 * 리더에서 이 함수가 계산해서 덮어쓰는 자리:
 *  - 00-04 레코드 길이 / 12-16 데이터 기본주소 (실제 바이트 수로 계산)
 *  - 09 문자부호화체계 = 'a' (항상 UTF-8로 쓰기 때문)
 *  - 10-11 지시기호 수·식별기호 길이 = "22" / 20-23 엔트리 맵 = "4500"
 */
export function serializeIso2709(record: MarcRecord): SerializeResult {
  const issues: MarcIssue[] = [];
  const encodedFields = record.fields.map(encodeField);

  // 디렉토리: 태그(3) + 길이(4) + 시작위치(5)
  let directory = "";
  let offset = 0;
  record.fields.forEach((field, i) => {
    const length = encodedFields[i].length;
    if (length > 9999) {
      issues.push({
        severity: "error",
        code: "FIELD_TOO_LONG",
        message: `${field.tag} 필드가 ${length}바이트라서 ISO 2709 한도(9,999바이트)를 넘어요.`,
        fieldId: field.id,
      });
    }
    directory += field.tag + pad(length, 4) + pad(offset, 5);
    offset += length;
  });

  const baseAddress =
    LEADER_LENGTH + record.fields.length * DIRECTORY_ENTRY_LENGTH + 1;
  const recordLength = baseAddress + offset + 1;
  if (recordLength > 99999) {
    issues.push({
      severity: "error",
      code: "RECORD_TOO_LONG",
      message: `레코드가 ${recordLength}바이트라서 ISO 2709 한도(99,999바이트)를 넘어요.`,
    });
  }
  if (issues.some((i) => i.severity === "error"))
    return { bytes: null, issues };

  let leader = record.leader.raw
    .padEnd(LEADER_LENGTH, " ")
    .slice(0, LEADER_LENGTH);
  leader = overwrite(leader, 0, pad(recordLength, 5));
  leader = overwrite(leader, 9, "a");
  leader = overwrite(leader, 10, "22");
  leader = overwrite(leader, 12, pad(baseAddress, 5));
  leader = overwrite(leader, 20, "4500");

  const bytes = new Uint8Array(recordLength);
  let cursor = 0;
  const write = (chunk: Uint8Array) => {
    bytes.set(chunk, cursor);
    cursor += chunk.length;
  };
  write(encoder.encode(leader));
  write(encoder.encode(directory));
  write(Uint8Array.of(FIELD_TERMINATOR));
  encodedFields.forEach(write);
  write(Uint8Array.of(RECORD_TERMINATOR));

  return { bytes, issues };
}
