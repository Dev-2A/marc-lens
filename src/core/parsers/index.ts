import type { ParseResult, SourceFormat } from "../marc/types";
import { detectFormat } from "./detect";
import { parseKormarcText } from "./kormarcTextParser";
import { parseMrk } from "./mrkParser";

export { detectFormat } from "./detect";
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
      return {
        format: "iso2709",
        record: null,
        issues: [
          {
            severity: "info",
            code: "NOT_YET",
            message: "ISO 2709 파서는 준비 중이에요. ",
          },
        ],
      };
    default:
      return null;
  }
}
