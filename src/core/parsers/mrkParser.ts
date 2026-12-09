import {
  FIXED_008_LENGTH,
  LEADER_LENGTH,
  MRK_SUBFIELD_MARK,
} from "../marc/constants";
import { isControlTag, isValidTag, normalizeIndicator } from "../marc/record";
import type {
  Leader,
  MarcField,
  MarcIssue,
  ParseResult,
  Subfield,
} from "../marc/types";
import { fitFixedLength, splitLines } from "./textCommon";

/** "=245  10$a..." → 태그, 값 */
const MRK_LINE = /^=(LDR|\d{3}) {1,2}(.*)$/;

/** MarcEdit가 리터럴 $를 {dollar} 로 이스케이프하는 것을 되돌림 */
function unescapeMrk(value: string): string {
  return value.replaceAll("{dollar}", "$");
}

/**
 * MarcEdit 니모닉(.mrk) 형식 파서
 *
 *   =LDR  00000nam a2200000 i 4500
 *   =008  261207s2026\\\\nyua...
 *   =245  10$aTitle :$bsubtitle /$cAuthor.
 *
 * - 리더·제어필드의 공백은 '\' 로 표기 → ' ' 로 복원
 * - 데이터필드의 공백 지시기호도 '\'
 */
export function parseMrk(input: string): ParseResult {
  const issues: MarcIssue[] = [];
  const fields: MarcField[] = [];
  let leader: Leader | null = null;

  for (const { text: rawLine, start, lineNo } of splitLines(input)) {
    if (rawLine.trim().length === 0) continue;

    // 리더·제어필드는 끝 공백도 값이므로 원본 줄 그대로 매칭한다
    const line = rawLine;
    const match = MRK_LINE.exec(line);
    if (!match) {
      issues.push({
        severity: "warning",
        code: "UNKNOWN_LINE",
        message: `.mrk 형식이 아닌 줄이라 건너뛰었어요: "${line.slice(0, 20)}…"`,
        line: lineNo,
      });
      continue;
    }
    const [, tag, value] = match;
    const valueOffset = line.length - value.length; // 원본 줄 안에서 값이 시작하는 위치
    const lineSpan = { start, end: start + rawLine.length };

    if (tag === "LDR") {
      if (leader) {
        issues.push({
          severity: "warning",
          code: "LEADER_DUPLICATE",
          message: "리더가 두 번 이상 나와서 첫 번째만 사용했어요.",
          line: lineNo,
        });
        continue;
      }
      leader = {
        raw: fitFixedLength(
          value.replaceAll("\\", " "),
          LEADER_LENGTH,
          "리더",
          lineNo,
          issues,
        ),
        span: lineSpan,
      };
      continue;
    }

    if (!isValidTag(tag)) {
      issues.push({
        severity: "warning",
        code: "UNKNOWN_LINE",
        message: `올바르지 않은 태그 "${tag}"라서 건너뛰었어요.`,
        line: lineNo,
      });
      continue;
    }

    const id = `f-${fields.length}`;

    if (isControlTag(tag)) {
      let v = unescapeMrk(value.replaceAll("\\", " "));
      if (tag === "008")
        v = fitFixedLength(v, FIXED_008_LENGTH, "008 필드", lineNo, issues, id);
      fields.push({ kind: "control", id, tag, value: v, span: lineSpan });
      continue;
    }

    // 데이터필드는 줄 끝 공백(복사 잔여물)을 정리
    const dataValue = value.trimEnd();
    const markIndex = dataValue.indexOf(MRK_SUBFIELD_MARK);
    if (markIndex === -1) {
      issues.push({
        severity: "error",
        code: "NO_SUBFIELD",
        message: `${tag} 필드에 서브필드 구분기호($)가 없어서 건너뛰었어요.`,
        line: lineNo,
      });
      continue;
    }
    if (markIndex !== 2) {
      issues.push({
        severity: "warning",
        code: "INDICATOR_MISSING",
        message: `${tag} 필드의 지시기호가 2자리가 아니에요.`,
        line: lineNo,
        fieldId: id,
      });
    }
    const indChars = dataValue.slice(0, Math.min(markIndex, 2)).padEnd(2, " ");
    const ind1 = normalizeIndicator(indChars[0]);
    const ind2 = normalizeIndicator(indChars[1]);

    const subfields: Subfield[] = [];
    let cursor = markIndex;
    for (const chunk of dataValue
      .slice(markIndex + 1)
      .split(MRK_SUBFIELD_MARK)) {
      const chunkStart = cursor;
      cursor += 1 + chunk.length;
      if (chunk.length === 0) {
        issues.push({
          severity: "warning",
          code: "EMPTY_SUBFIELD",
          message: `${tag} 필드에 식별기호 없는 빈 서브필드($$)가 있어요.`,
          line: lineNo,
          fieldId: id,
        });
        continue;
      }
      subfields.push({
        code: chunk.charAt(0),
        value: unescapeMrk(chunk.slice(1)),
        span: {
          start: start + valueOffset + chunkStart,
          end: start + valueOffset + cursor,
        },
      });
    }

    fields.push({
      kind: "data",
      id,
      tag,
      ind1,
      ind2,
      subfields,
      span: lineSpan,
    });
  }

  if (!leader && fields.length === 0) {
    issues.push({
      severity: "error",
      code: "EMPTY_RECORD",
      message: "인식할 수 있는 MARC 필드가 하나도 없어요.",
    });
    return { format: "mrk", record: null, issues };
  }
  if (!leader) {
    issues.push({
      severity: "error",
      code: "LEADER_MISSING",
      message: "리더(=LDR)가 없어서 빈 리더로 대신했어요.",
    });
    leader = { raw: " ".repeat(LEADER_LENGTH) };
  }

  return { format: "mrk", record: { leader, fields }, issues };
}
