import type { ParseResult, SourceFormat } from "../marc/types";
import { FIELD_TERMINATOR, RECORD_TERMINATOR } from "../marc/constants";
import { detectFormat } from "./detect";
import { parseIso2709 } from "./iso2709Parser";
import { parseKormarcText } from "./kormarcTextParser";
import { parseMrk } from "./mrkParser";

export { detectFormat } from "./detect";
export { parseIso2709 } from "./iso2709Parser";
export { parseKormarcText } from "./kormarcTextParser";
export { parseMrk } from "./mrkParser";

/**
 * 텍스트 입력의 단일 진입점.
 * format을 주지 않으면 자동 감지한다.
 */
export function parseMarcText(
  input: string,
  format?: SourceFormat,
): ParseResult | null {
  const resolved = format ?? detectFormat(input);
  switch (resolved) {
    case "kormarc-text":
      return parseKormarcText(input);
    case "mrk":
      return parseMrk(input);
    case "iso2709":
      // 붙여넣은 ISO 2709 문자열은 UTF-8 바이트로 되돌려서 읽는다
      return parseIso2709(new TextEncoder().encode(input));
    default:
      return null;
  }
}

/** 바이트에 ISO 2709 구분 기호(0x1D/0x1E)가 있으면 ISO 2709 파일로 본다 */
export function looksLikeIso2709(bytes: Uint8Array): boolean {
  return bytes.includes(RECORD_TERMINATOR) || bytes.includes(FIELD_TERMINATOR);
}

/**
 * 파일 입력(바이트)의 단일 진입점.
 * 구분 기호(0x1D/0x1E)가 있으면 ISO 2709, 아니면 UTF-8 텍스트로 읽어 자동 감지한다.
 */
export function parseMarcBytes(bytes: Uint8Array): ParseResult | null {
  if (bytes.includes(RECORD_TERMINATOR) || bytes.includes(FIELD_TERMINATOR)) {
    return parseIso2709(bytes);
  }
  // UTF-8 BOM(EF BB BF)이 있으면 TextDecoder가 알아서 제거한다
  return parseMarcText(new TextDecoder("utf-8").decode(bytes));
}
