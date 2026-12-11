/** 지시기호 정의. values의 키 ' '(공백)은 "b/ (블랭크)" */
export interface IndicatorDef {
  /** 지시기호의 의미 (예: "표제의 부출"). 미정의면 undefined */
  label?: string;
  values: Record<string, string>;
}

export interface SubfieldDef {
  name: string;
  repeatable: boolean;
}

/** 적용수준: 필수 / 해당시필수 / 재량 */
export type FieldLevel = "mandatory" | "if-applicable" | "optional";

export interface FieldDef {
  tag: string;
  name: string;
  repeatable: boolean;
  level?: FieldLevel;
  /** 필드가 무엇을 담는지 한두 문장 설명 (표준 문서를 참고해 직접 쓴 요약) */
  description: string;
  /** 데이터필드만 해당 */
  ind1?: IndicatorDef;
  ind2?: IndicatorDef;
  subfields?: Record<string, SubfieldDef>;
}
