import {
  FIELD_TERMINATOR,
  LEADER_LENGTH,
  RECORD_TERMINATOR,
  SUBFIELD_DELIMITER,
} from "@/core/marc/constants";
import type { MarcRecord, ParseResult } from "@/core/marc/types";
import { parseIso2709 } from "@/core/parsers";
import { serializeIso2709 } from "@/core/serializers";

/**
 * ISO 2709 구조 뷰에 필요한 데이터.
 * - 원래 ISO 2709로 들어온 레코드면 원본 바이트를 그대로 쓰고
 * - 텍스트로 들어온 레코드면 ISO 2709로 "변환해 본" 바이트를 쓴다 (converted = true)
 * 어느 쪽이든 record는 바이트 오프셋 span과 iso 구조 정보를 가진다.
 */
export interface IsoView {
  bytes: Uint8Array;
  record: MarcRecord;
  converted: boolean;
}

export function buildIsoView(
  result: ParseResult,
  isoBytes: Uint8Array | null,
): IsoView | null {
  if (!result.record) return null;

  if (result.format === "iso2709" && isoBytes && result.record.iso) {
    return {
      bytes: isoBytes.subarray(0, result.record.iso.totalBytes),
      record: result.record,
      converted: false,
    };
  }

  const { bytes } = serializeIso2709(result.record);
  if (!bytes) return null;
  const reparsed = parseIso2709(bytes);
  if (!reparsed.record?.iso) return null;
  return { bytes, record: reparsed.record, converted: true };
}

/** 바이트 하나가 레코드 구조에서 맡은 역할 */
export type ByteRole =
  | "leader"
  | "directory"
  | "directory-end" // 디렉토리 끝의 FT
  | "indicator"
  | "data"
  | "subfield-delimiter" // US (0x1F)
  | "subfield-code" // US 바로 뒤의 식별기호
  | "field-terminator" // FT (0x1E)
  | "record-terminator" // RT (0x1D)
  | "unknown";

export interface ByteMap {
  roles: ByteRole[];
  /** 각 바이트가 속한 필드 id (리더는 'leader', 디렉토리 항목은 그 항목이 가리키는 필드 id) */
  owners: (string | null)[];
}

/** 바이트마다 역할과 소속(리더/필드)을 매긴다. 하이라이트·색칠에 사용 */
export function buildByteMap(view: IsoView): ByteMap {
  const { bytes, record } = view;
  const iso = record.iso!;
  const roles: ByteRole[] = new Array(bytes.length).fill("unknown");
  const owners: (string | null)[] = new Array(bytes.length).fill(null);

  for (let i = 0; i < Math.min(LEADER_LENGTH, bytes.length); i++) {
    roles[i] = "leader";
    owners[i] = "leader";
  }

  for (const entry of iso.directory) {
    for (let i = entry.span.start; i < entry.span.end; i++) {
      roles[i] = "directory";
      owners[i] = entry.fieldId;
    }
  }
  const dirEnd = iso.directorySpan.end - 1;
  if (bytes[dirEnd] === FIELD_TERMINATOR) roles[dirEnd] = "directory-end";

  for (const field of record.fields) {
    if (!field.span) continue;
    const { start, end } = field.span;
    for (let i = start; i < end; i++) {
      owners[i] = field.id;
      roles[i] = "data";
    }
    if (field.kind === "data") {
      roles[start] = "indicator";
      roles[start + 1] = "indicator";
      for (let i = start + 2; i < end; i++) {
        if (bytes[i] === SUBFIELD_DELIMITER) {
          roles[i] = "subfield-delimiter";
          if (i + 1 < end) roles[i + 1] = "subfield-code";
        }
      }
    }
    if (bytes[end - 1] === FIELD_TERMINATOR)
      roles[end - 1] = "field-terminator";
  }

  const last = bytes.length - 1;
  if (bytes[last] === RECORD_TERMINATOR) roles[last] = "record-terminator";

  return { roles, owners };
}

/** 16진수 덤프의 글자 칸에 보여줄 문자 */
export function byteGlyph(byte: number): string {
  if (byte === RECORD_TERMINATOR) return "␝";
  if (byte === FIELD_TERMINATOR) return "␞";
  if (byte === SUBFIELD_DELIMITER) return "␟";
  if (byte === 0x20) return "␣";
  if (byte > 0x20 && byte < 0x7f) return String.fromCharCode(byte);
  if (byte >= 0x80) return "·"; // UTF-8 멀티바이트 글자의 한 조각
  return ".";
}
