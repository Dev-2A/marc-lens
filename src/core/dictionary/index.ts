import { KORMARC_FIELDS } from "./kormarc";
import type { FieldDef, FieldLevel, SubfieldDef } from "./types";

export { KORMARC_FIELDS, KORMARC_SOURCE } from "./kormarc";
export type { FieldDef, FieldLevel, IndicatorDef, SubfieldDef } from "./types";
export {
  KORMARC_008_BOOKS,
  KORMARC_008_COMMON_ONLY,
  KORMARC_LEADER,
  isBooksLeader,
  type PositionDef,
} from "./fixedFields";
export {
  interpretFixed,
  type PositionReading,
  type PositionStatus,
} from "./interpretFixed";

export const LEVEL_LABELS: Record<FieldLevel, string> = {
  mandatory: "필수",
  "if-applicable": "해당시필수",
  optional: "재량",
};

export function lookupField(tag: string): FieldDef | undefined {
  return KORMARC_FIELDS.get(tag);
}

export function lookupSubfield(
  tag: string,
  code: string,
): SubfieldDef | undefined {
  return lookupField(tag)?.subfields?.[code];
}

export interface IndicatorInfo {
  /** "제1지시기호" / "제2지시기호" */
  position: string;
  /** 지시기호의 의미 (예: "표제의 부출"). 미정의면 "미정의" */
  label: string;
  /** 이 값의 뜻. 사전에 없는 값이면 undefined */
  meaning?: string;
  /**
   * known: 사전에 정의된 값
   * unknown-value: 필드는 사전에 있지만 이 값은 정의되지 않음
   * unknown-field: 필드 자체가 사전에 없음 (판단 불가)
   */
  status: "known" | "unknown-value" | "unknown-field";
}

/** 지시기호 한 자리의 뜻을 사전에서 풀이한다 */
export function describeIndicator(
  tag: string,
  which: 1 | 2,
  value: string,
): IndicatorInfo {
  const position = which === 1 ? "제1지시기호" : "제2지시기호";
  const def = which === 1 ? lookupField(tag)?.ind1 : lookupField(tag)?.ind2;
  if (!def)
    return { position, label: "사전에 없는 필드", status: "unknown-field" };

  const meaning = def.values[value];
  return {
    position,
    label: def.label ?? "미정의",
    meaning,
    status: meaning === undefined ? "unknown-value" : "known",
  };
}
