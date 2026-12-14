import { inferStandard } from "@/core/marc/record";
import type { MarcIssue, ParseResult } from "@/core/marc/types";
import { validateRecord } from "./validate";

export { validateRecord } from "./validate";
export { checkIsbn, extractIsbn, isbnCheckDigit } from "./isbn";

/** 파싱 문제 + 내용 검사 문제를 한 목록으로 합친다 */
export function collectIssues(result: ParseResult | null): MarcIssue[] {
  if (!result) return [];
  if (!result.record) return result.issues;
  return [
    ...result.issues,
    ...validateRecord(
      result.record,
      inferStandard(result.record, result.format),
    ),
  ];
}
