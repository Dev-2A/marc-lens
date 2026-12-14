import {
  describeIndicator,
  interpretFixed,
  isBooksLeader,
  KORMARC_008_BOOKS,
  KORMARC_008_COMMON_ONLY,
  KORMARC_FIELDS,
  KORMARC_LEADER,
  lookupField,
  lookupSubfield,
} from "@/core/dictionary";
import { isDataField } from "@/core/marc/record";
import { LEADER_ID } from "@/core/marc/constants";
import type {
  DataField,
  MarcIssue,
  MarcRecord,
  MarcStandard,
} from "@/core/marc/types";
import { checkIsbn } from "./isbn";

/**
 * 레코드 내용 검사기
 *
 * - 구조 규칙: 표준과 상관없이 MARC라면 지켜야 하는 것 (모든 레코드에 적용)
 * - 사전 규칙: KORMARC 필드 사전·리더·008 정의와 맞는지 (KORMARC 레코드에만 적용)
 *
 * 파서가 이미 잡는 문제(리더 길이, ▼ 누락 등)는 여기서 다시 보고하지 않는다.
 */
export function validateRecord(
  record: MarcRecord,
  standard: MarcStandard,
): MarcIssue[] {
  const issues = [
    ...checkStructure(record),
    ...checkSeriesTracing(record),
    ...checkIsbns(record),
  ];
  if (standard === "KORMARC")
    issues.push(...checkAgainstDictionary(record), ...checkFixedFields(record));
  return issues;
}

// ── 구조 규칙 ──────────────────────────────────────────────
function checkStructure(record: MarcRecord): MarcIssue[] {
  const issues: MarcIssue[] = [];

  record.fields.forEach((field, i) => {
    // 태그 순서: MARC 레코드는 보통 태그 오름차순으로 기록한다
    const prev = record.fields[i - 1];
    if (prev && prev.tag > field.tag) {
      issues.push({
        severity: "info",
        code: "FIELD_ORDER",
        message: `${field.tag} 필드가 ${prev.tag} 뒤에 있어요. 보통은 태그 순서대로 기록해요.`,
        fieldId: field.id,
      });
    }

    if (!isDataField(field)) return;
    if (field.subfields.length === 0) {
      issues.push({
        severity: "error",
        code: "NO_SUBFIELDS",
        message: `${field.tag} 필드에 서브필드가 하나도 없어요.`,
        fieldId: field.id,
      });
    }
    for (const sf of field.subfields) {
      if (!/^[a-z0-9]$/.test(sf.code)) {
        issues.push({
          severity: "warning",
          code: "INVALID_SUBFIELD_CODE",
          message: `${field.tag} 필드의 식별기호 '${sf.code}'는 영문 소문자나 숫자 한 글자여야 해요.`,
          fieldId: field.id,
        });
      }
      if (sf.value.trim().length === 0) {
        issues.push({
          severity: "warning",
          code: "EMPTY_SUBFIELD_VALUE",
          message: `${field.tag} ▼${sf.code}에 값이 비어 있어요.`,
          fieldId: field.id,
        });
      }
    }
  });

  return issues;
}

/** 490 제1지시기호 1(총서를 부출함)이면 같은 총서를 8XX에 부출해야 한다 */
function checkSeriesTracing(record: MarcRecord): MarcIssue[] {
  const has8xx = record.fields.some((f) => /^8[0-3]\d$/.test(f.tag));
  return record.fields
    .filter(
      (f): f is DataField =>
        f.tag === "490" && isDataField(f) && f.ind1 === "1",
    )
    .filter(() => !has8xx)
    .map((f) => ({
      severity: "warning" as const,
      code: "SERIES_NOT_TRACED",
      message:
        "490 제1지시기호가 1(총서를 부출함)인데, 부출할 8XX(예: 830) 필드가 없어요.",
      fieldId: f.id,
    }));
}

/** 020 ▼a ISBN 체크숫자 */
function checkIsbns(record: MarcRecord): MarcIssue[] {
  const issues: MarcIssue[] = [];
  for (const field of record.fields) {
    if (field.tag !== "020" || !isDataField(field)) continue;
    for (const sf of field.subfields.filter((s) => s.code === "a")) {
      const result = checkIsbn(sf.value);
      if (result.ok) continue;
      issues.push(
        result.reason === "format"
          ? {
              severity: "warning",
              code: "ISBN_FORMAT",
              message: `020 ▼a "${result.value}"에서 10자리나 13자리 ISBN을 찾지 못했어요.`,
              fieldId: field.id,
            }
          : {
              severity: "warning",
              code: "ISBN_CHECKSUM",
              message: `ISBN ${result.isbn}의 체크숫자가 맞지 않아요. 마지막 자리는 ${result.expected}여야 해요.`,
              fieldId: field.id,
            },
      );
    }
  }
  return issues;
}

// ── 사전 규칙 (KORMARC) ───────────────────────────────────
function checkAgainstDictionary(record: MarcRecord): MarcIssue[] {
  const issues: MarcIssue[] = [];

  // 필수 필드 누락
  for (const def of KORMARC_FIELDS.values()) {
    if (
      def.level === "mandatory" &&
      !record.fields.some((f) => f.tag === def.tag)
    ) {
      issues.push({
        severity: "error",
        code: "MISSING_REQUIRED_FIELD",
        message: `필수 필드 ${def.tag}(${def.name})가 없어요.`,
      });
    }
  }

  // 기본표목(1XX)은 하나만
  const mainEntries = record.fields.filter((f) => f.tag.startsWith("1"));
  if (mainEntries.length > 1) {
    issues.push({
      severity: "error",
      code: "MULTIPLE_MAIN_ENTRIES",
      message: `기본표목(1XX)은 하나만 둘 수 있는데 ${mainEntries.map((f) => f.tag).join(", ")} 필드가 함께 있어요.`,
      fieldId: mainEntries[1].id,
    });
  }

  const seen = new Set<string>();
  for (const field of record.fields) {
    const def = lookupField(field.tag);

    // 사전에 없는 필드: 오류가 아니라 "아직 풀이할 수 없음" 안내
    if (!def) {
      issues.push({
        severity: "info",
        code: "FIELD_NOT_IN_DICTIONARY",
        message: `${field.tag} 필드는 아직 사전에 없어서 검사하지 못했어요.`,
        fieldId: field.id,
      });
      continue;
    }

    // 반복불가 필드의 반복
    if (seen.has(field.tag) && !def.repeatable) {
      issues.push({
        severity: "error",
        code: "FIELD_NOT_REPEATABLE",
        message: `${field.tag}(${def.name})는 반복할 수 없는 필드인데 두 번 이상 나와요.`,
        fieldId: field.id,
      });
    }
    seen.add(field.tag);

    if (!isDataField(field)) continue;

    // 지시기호
    for (const which of [1, 2] as const) {
      const value = which === 1 ? field.ind1 : field.ind2;
      const info = describeIndicator(field.tag, which, value);
      if (info.status === "unknown-value") {
        issues.push({
          severity: "warning",
          code: "INDICATOR_UNDEFINED",
          message: `${field.tag} ${info.position}(${info.label}) 값 '${value === " " ? "␣" : value}'는 정의되지 않은 값이에요.`,
          fieldId: field.id,
        });
      }
    }

    // 식별기호: 정의 여부 + 반복불가 식별기호의 반복
    const codeCounts = new Map<string, number>();
    for (const sf of field.subfields)
      codeCounts.set(sf.code, (codeCounts.get(sf.code) ?? 0) + 1);
    for (const [code, count] of codeCounts) {
      const sfDef = lookupSubfield(field.tag, code);
      if (!sfDef) {
        issues.push({
          severity: "warning",
          code: "SUBFIELD_UNDEFINED",
          message: `${field.tag} 필드에 정의되지 않은 식별기호 ▼${code}가 있어요.`,
          fieldId: field.id,
        });
      } else if (!sfDef.repeatable && count > 1) {
        issues.push({
          severity: "warning",
          code: "SUBFIELD_NOT_REPEATABLE",
          message: `${field.tag} ▼${code}(${sfDef.name})는 반복할 수 없는데 ${count}번 나와요.`,
          fieldId: field.id,
        });
      }
    }
  }

  return issues;
}

/** 리더·008 자리 검사: Step 8 해석 결과에서 warn인 자리를 문제로 올린다 */
function checkFixedFields(record: MarcRecord): MarcIssue[] {
  const issues: MarcIssue[] = [];

  for (const row of interpretFixed(record.leader.raw, KORMARC_LEADER)) {
    if (row.status !== "warn") continue;
    issues.push({
      severity: "warning",
      code: "LEADER_POSITION",
      message: `리더/${String(row.start).padStart(2, "0")} ${row.name}: ${row.meaning}`,
      fieldId: LEADER_ID,
    });
  }

  const f008 = record.fields.find((f) => f.tag === "008");
  if (f008?.kind === "control") {
    const defs = isBooksLeader(record.leader.raw)
      ? KORMARC_008_BOOKS
      : KORMARC_008_COMMON_ONLY;
    for (const row of interpretFixed(f008.value, defs)) {
      if (row.status !== "warn") continue;
      const pos =
        row.start === row.end
          ? String(row.start).padStart(2, "0")
          : `${String(row.start).padStart(2, "0")}-${String(row.end).padStart(2, "0")}`;
      issues.push({
        severity: "warning",
        code: "FIXED_008_POSITION",
        message: `008/${pos} ${row.name}: ${row.meaning}`,
        fieldId: f008.id,
      });
    }
  }

  return issues;
}
