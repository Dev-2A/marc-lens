import {
  DIRECTORY_ENTRY_LENGTH,
  FIELD_TERMINATOR,
  FIXED_008_LENGTH,
  LEADER_LENGTH,
  RECORD_TERMINATOR,
  SUBFIELD_DELIMITER,
} from "@/core/marc/constants";
import { isControlTag, isValidTag } from "../marc/record";
import type {
  DirectoryEntry,
  MarcField,
  MarcIssue,
  ParseResult,
  Subfield,
} from "@/core/marc/types";
import { fitFixedLength } from "./textCommon";

/**
 * ISO 2709(.mrc) 파서
 *
 *  [리더 24바이트][디렉토리 12바이트 × N][FT][필드1 FT][필드2 FT]...[RT]
 *                                         ↑ 기본주소(base address)
 *
 * ⚠️ 모든 길이·위치는 "바이트" 단위다. UTF-8에서 한글은 1글자 = 3바이트라서
 *    문자열 인덱스로 계산하면 한글 레코드가 전부 어긋난다.
 *    그래서 처음부터 끝까지 Uint8Array 위에서 계산하고, 값만 마지막에 디코딩한다.
 */

const asciiDecoder = new TextDecoder("ascii");

/** 0~9 숫자로만 된 바이트 구간을 정수로. 숫자가 아니면 null */
function readNumber(
  bytes: Uint8Array,
  start: number,
  length: number,
): number | null {
  const text = asciiDecoder.decode(bytes.subarray(start, start + length));
  return /^\d+$/.test(text) ? Number.parseInt(text, 10) : null;
}

/** 바이트 배열에서 특정 값의 위치를 모두 찾는다 */
function indexesOf(
  bytes: Uint8Array,
  value: number,
  from: number,
  to: number,
): number[] {
  const result: number[] = [];
  for (let i = from; i < to; i++) if (bytes[i] === value) result.push(i);
  return result;
}

export function parseIso2709(input: Uint8Array): ParseResult {
  const issues: MarcIssue[] = [];
  const fail = (code: string, message: string): ParseResult => {
    issues.push({ severity: "error", code, message });
    return { format: "iso2709", record: null, issues };
  };

  // 디코딩: 엄격 모드로 먼저 시도하고, 깨진 바이트가 있으면 관대 모드로 다시 읽고 경고
  const strictDecoder = new TextDecoder("utf-8", { fatal: true });
  const looseDecoder = new TextDecoder("utf-8");
  let encodingWarned = false;
  const decode = (bytes: Uint8Array): string => {
    try {
      return strictDecoder.decode(bytes);
    } catch {
      if (!encodingWarned) {
        encodingWarned = true;
        issues.push({
          severity: "warning",
          code: "ENCODING",
          message:
            "UTF-8이 아닌 바이트가 있어서 일부 글자가 깨져 보일 수 있어요. (EUC-KR 레코드 지원은 v0.2.0 예정)",
        });
      }
      return looseDecoder.decode(bytes);
    }
  };

  // ── 1. 레코드 범위: 첫 번째 레코드 종단기호(RT)까지 ─────────────
  if (input.length < LEADER_LENGTH) {
    return fail(
      "TOO_SHORT",
      `리더(24바이트)보다 짧은 데이터예요. (${input.length}바이트)`,
    );
  }
  const terminators = indexesOf(input, RECORD_TERMINATOR, 0, input.length);
  if (terminators.length === 0) {
    issues.push({
      severity: "warning",
      code: "NO_RECORD_TERMINATOR",
      message:
        "레코드 종단기호(0x1D)가 없어서 데이터 끝을 레코드 끝으로 봤어요.",
    });
  }
  if (terminators.length > 1) {
    issues.push({
      severity: "info",
      code: "MULTIPLE_RECORDS",
      message: `레코드가 ${terminators.length}건 들어 있어요. 지금은 첫 번째 레코드만 보여줘요.`,
    });
  }
  const recordEnd = terminators.length > 0 ? terminators[0] + 1 : input.length;
  const bytes = input.subarray(0, recordEnd);

  // ── 2. 리더 ────────────────────────────────────────────────────
  const leaderRaw = asciiDecoder.decode(bytes.subarray(0, LEADER_LENGTH));
  const recordLength = readNumber(bytes, 0, 5);
  const baseAddressFromLeader = readNumber(bytes, 12, 5);

  if (recordLength === null) {
    issues.push({
      severity: "error",
      code: "LEADER_RECORD_LENGTH",
      message: "리더/00-04(레코드 길이)가 숫자가 아니에요.",
    });
  } else if (recordLength !== bytes.length) {
    issues.push({
      severity: "warning",
      code: "RECORD_LENGTH_MISMATCH",
      message: `리더에 적힌 레코드 길이는 ${recordLength}바이트인데 실제로는 ${bytes.length}바이트예요.`,
    });
  }
  if (leaderRaw.charAt(9) !== "a") {
    issues.push({
      severity: "info",
      code: "LEADER_NOT_UNICODE",
      message: `리더/09(문자부호화체계)가 'a'(유니코드)가 아니라 '${leaderRaw.charAt(9)}'예요. UTF-8로 읽었어요.`,
    });
  }

  // ── 3. 디렉토리: 리더 뒤 ~ 첫 필드 종단기호(FT) ──────────────────
  const firstFt = bytes.indexOf(FIELD_TERMINATOR, LEADER_LENGTH);
  if (firstFt === -1)
    return fail(
      "NO_DIRECTORY_END",
      "디렉토리 끝을 알리는 필드 종단기호(0x1E)를 찾을 수 없어요.",
    );

  let baseAddress = firstFt + 1;
  if (baseAddressFromLeader === null) {
    issues.push({
      severity: "error",
      code: "LEADER_BASE_ADDRESS",
      message:
        "리더/12-16(데이터 기본주소)이 숫자가 아니에요. 디렉토리 끝 위치로 대신 계산했어요.",
    });
  } else if (baseAddressFromLeader !== baseAddress) {
    issues.push({
      severity: "warning",
      code: "BASE_ADDRESS_MISMATCH",
      message: `리더의 기본주소는 ${baseAddressFromLeader}인데 실제 디렉토리는 ${baseAddress}에서 끝나요. 실제 위치를 사용했어요.`,
    });
  }

  const directoryLength = firstFt - LEADER_LENGTH;
  if (directoryLength % DIRECTORY_ENTRY_LENGTH !== 0) {
    issues.push({
      severity: "error",
      code: "DIRECTORY_LENGTH",
      message: `디렉토리 길이(${directoryLength}바이트)가 12의 배수가 아니에요. 마지막 항목은 무시했어요.`,
    });
  }
  const entryCount = Math.floor(directoryLength / DIRECTORY_ENTRY_LENGTH);

  // ── 4. 디렉토리 항목마다 필드 읽기 ───────────────────────────────
  const fields: MarcField[] = [];
  const directory: DirectoryEntry[] = [];

  for (let i = 0; i < entryCount; i++) {
    const entryStart = LEADER_LENGTH + i * DIRECTORY_ENTRY_LENGTH;
    const tag = asciiDecoder.decode(bytes.subarray(entryStart, entryStart + 3));
    const length = readNumber(bytes, entryStart + 3, 4);
    const start = readNumber(bytes, entryStart + 7, 5);
    const id = `f-${fields.length}`;

    if (!isValidTag(tag) || length === null || start === null) {
      issues.push({
        severity: "error",
        code: "DIRECTORY_ENTRY",
        message: `${i + 1}번째 디렉토리 항목 "${asciiDecoder.decode(bytes.subarray(entryStart, entryStart + 12))}"를 해석할 수 없어요.`,
      });
      continue;
    }

    const fieldStart = baseAddress + start;
    const fieldEnd = fieldStart + length;
    if (fieldEnd > bytes.length) {
      issues.push({
        severity: "error",
        code: "FIELD_OUT_OF_RANGE",
        message: `${tag} 필드가 레코드 범위를 벗어나요. (위치 ${fieldStart}~${fieldEnd}, 레코드 ${bytes.length}바이트)`,
      });
      continue;
    }

    directory.push({
      tag,
      length,
      start,
      span: { start: entryStart, end: entryStart + DIRECTORY_ENTRY_LENGTH },
      fieldId: id,
    });

    // 필드 끝의 FT 제거
    let body = bytes.subarray(fieldStart, fieldEnd);
    if (body[body.length - 1] === FIELD_TERMINATOR) {
      body = body.subarray(0, -1);
    } else {
      issues.push({
        severity: "warning",
        code: "NO_FIELD_TERMINATOR",
        message: `${tag} 필드가 필드 종단기호(0x1E)로 끝나지 않아요.`,
        fieldId: id,
      });
    }
    const span = { start: fieldStart, end: fieldEnd };

    if (isControlTag(tag)) {
      let value = decode(body);
      if (tag === "008")
        value = fitFixedLength(
          value,
          FIXED_008_LENGTH,
          "008 필드",
          undefined,
          issues,
          id,
        );
      fields.push({ kind: "control", id, tag, value, span });
      continue;
    }

    // 데이터필드: [지시기호1][지시기호2][US 코드 값][US 코드 값]...
    const ind1 = String.fromCharCode(body[0] ?? 0x20);
    const ind2 = String.fromCharCode(body[1] ?? 0x20);
    const delimiters = indexesOf(body, SUBFIELD_DELIMITER, 2, body.length);
    if (delimiters.length === 0 || delimiters[0] !== 2) {
      issues.push({
        severity: "warning",
        code: "NO_SUBFIELD",
        message: `${tag} 필드가 지시기호 바로 뒤에 서브필드 구분기호(0x1F)로 시작하지 않아요.`,
        fieldId: id,
      });
    }

    const subfields: Subfield[] = [];
    delimiters.forEach((d, k) => {
      const chunkEnd =
        k + 1 < delimiters.length ? delimiters[k + 1] : body.length;
      if (chunkEnd - d < 2) {
        issues.push({
          severity: "warning",
          code: "EMPTY_SUBFIELD",
          message: `${tag} 필드에 식별기호 없는 빈 서브필드가 있어요.`,
          fieldId: id,
        });
        return;
      }
      subfields.push({
        code: String.fromCharCode(body[d + 1]),
        value: decode(body.subarray(d + 2, chunkEnd)),
        span: { start: fieldStart + d, end: fieldStart + chunkEnd },
      });
    });

    fields.push({ kind: "data", id, tag, ind1, ind2, subfields, span });
  }

  return {
    format: "iso2709",
    record: {
      leader: { raw: leaderRaw, span: { start: 0, end: LEADER_LENGTH } },
      fields,
      iso: {
        recordLength: recordLength ?? bytes.length,
        baseAddress,
        directory,
        directorySpan: { start: LEADER_LENGTH, end: firstFt + 1 },
        totalBytes: bytes.length,
      },
    },
    issues,
  };
}
