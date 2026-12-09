import {
  FIXED_008_LENGTH,
  KORMARC_FIELD_END_MARK,
  KORMARC_SUBFIELD_MARK,
  LEADER_LENGTH,
} from "@/core/marc/constants";
import { isControlTag, isValidTag, normalizeIndicator } from "../marc/record";
import type {
  Leader,
  MarcField,
  MarcIssue,
  ParseResult,
  Subfield,
} from "../marc/types";
import { fitFixedLength, splitLines, stripOneSeparator } from "./textCommon";

/**
 * KORMARC 표시 형식 파서
 *
 *   LDR 00000nam  2200000 c 4500
 *   001 MLS000000001
 *   245 10 ▼a제목 :▼b부제 /▼d저자▲
 *
 * - 태그와 지시기호 사이 구분은 공백 또는 탭 하나
 * - 공백 지시기호는 ' ', '_', '#', '\', '␣' 모두 허용
 * - 줄 끝 ▲(필드 종단 표시)는 있어도 되고 없어도 됨
 */
export function parseKormarcText(input: string): ParseResult {
  const issues: MarcIssue[] = [];
  const fields: MarcField[] = [];
  let leader: Leader | null = null;

  for (const { text: rawLine, start, lineNo } of splitLines(input)) {
    if (rawLine.trim().length === 0) continue;

    // 줄 끝 ▲ 제거 (▲ 뒤에 공백이 붙어 복사되는 경우도 있음)
    // ⚠️ 리더·008은 끝 공백도 의미 있는 값이라 ▲가 없으면 trimEnd 하지 않는다
    let line = rawLine;
    if (line.trimEnd().endsWith(KORMARC_FIELD_END_MARK))
      line = line.trimEnd().slice(0, -1);

    const tag = line.slice(0, 3);
    const rest = line.slice(3);
    const lineSpan = { start, end: start + rawLine.length };

    // ── 리더 ──────────────────────────────────────────────
    if (tag === "LDR" || tag === "000") {
      if (leader) {
        issues.push({
          severity: "warning",
          code: "LEADER_DUPLICATE",
          message: "리더가 두 번 이상 나와서 첫 번째만 사용했어요.",
          line: lineNo,
        });
        continue;
      }
      const raw = fitFixedLength(
        stripOneSeparator(rest),
        LEADER_LENGTH,
        "리더",
        lineNo,
        issues,
      );
      leader = { raw, span: lineSpan };
      continue;
    }

    if (!isValidTag(tag)) {
      issues.push({
        severity: "warning",
        code: "UNKNOWN_LINE",
        message: `태그로 시작하지 않는 줄이라 건너뛰었어요: "${line.slice(0, 20)}…"`,
        line: lineNo,
      });
      continue;
    }

    const id = `f-${fields.length}`;

    // ── 제어필드 (001~009) ────────────────────────────────
    if (isControlTag(tag)) {
      let value = stripOneSeparator(rest);
      if (tag === "008")
        value = fitFixedLength(
          value,
          FIXED_008_LENGTH,
          "008 필드",
          lineNo,
          issues,
          id,
        );
      fields.push({ kind: "control", id, tag, value, span: lineSpan });
      continue;
    }

    // ── 데이터필드 (010~999) ──────────────────────────────
    // 데이터필드는 줄 끝 공백이 복사 잔여물일 가능성이 커서 정리한다
    line = line.trimEnd();
    const markIndex = line.indexOf(KORMARC_SUBFIELD_MARK);
    if (markIndex === -1) {
      issues.push({
        severity: "error",
        code: "NO_SUBFIELD",
        message: `${tag} 필드에 서브필드 구분기호(▼)가 없어서 건너뛰었어요.`,
        line: lineNo,
      });
      continue;
    }

    // 태그와 첫 ▼ 사이 = 구분문자 + 지시기호 2자리 (+ 구분문자)
    const head = stripOneSeparator(line.slice(3, markIndex));
    const indChars = head.slice(0, 2).padEnd(2, " ");
    if (head.slice(0, 2).length < 2) {
      issues.push({
        severity: "warning",
        code: "INDICATOR_MISSING",
        message: `${tag} 필드의 지시기호가 2자리가 아니라 빈 자리를 공백으로 채웠어요.`,
        line: lineNo,
        fieldId: id,
      });
    }
    if (head.slice(2).trim().length > 0) {
      issues.push({
        severity: "warning",
        code: "INDICATOR_EXTRA",
        message: `${tag} 필드의 지시기호 뒤에 알 수 없는 문자가 있어요: "${head.slice(2).trim()}"`,
        line: lineNo,
        fieldId: id,
      });
    }
    const ind1 = normalizeIndicator(indChars[0] === "\t" ? " " : indChars[0]);
    const ind2 = normalizeIndicator(indChars[1] === "\t" ? " " : indChars[1]);

    const subfields: Subfield[] = [];
    // "▼a값▼b값" → ["", "a값", "b값"] 형태로 쪼개면서 원본 위치를 추적
    let cursor = markIndex;
    for (const chunk of line
      .slice(markIndex + 1)
      .split(KORMARC_SUBFIELD_MARK)) {
      const chunkStart = cursor; // 이 청크 앞의 ▼ 위치
      cursor += 1 + chunk.length;
      if (chunk.length === 0) {
        issues.push({
          severity: "warning",
          code: "EMPTY_SUBFIELD",
          message: `${tag} 필드에 식별기호 없는 빈 서브필드(▼▼)가 있어요.`,
          line: lineNo,
          fieldId: id,
        });
        continue;
      }
      subfields.push({
        code: chunk.charAt(0),
        value: chunk.slice(1),
        span: { start: start + chunkStart, end: start + cursor },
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
    return { format: "kormarc-text", record: null, issues };
  }
  if (!leader) {
    issues.push({
      severity: "error",
      code: "LEADER_MISSING",
      message: "리더(LDR)가 없어서 빈 리더로 대신했어요.",
    });
    leader = { raw: " ".repeat(LEADER_LENGTH) };
  }

  return { format: "kormarc-text", record: { leader, fields }, issues };
}
