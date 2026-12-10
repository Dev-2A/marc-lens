import type { IssueSeverity, SourceFormat } from "./types";

/** 입력 형식의 화면 표시 이름 */
export const FORMAT_LABELS: Record<SourceFormat, string> = {
  "kormarc-text": "KORMARC 표시 형식",
  mrk: "MarcEdit .mrk",
  iso2709: "ISO 2709",
};

/** 형식 선택 드롭다운 옵션 */
export const FORMAT_OPTIONS: { value: "auto" | SourceFormat; label: string }[] =
  [
    { value: "auto", label: "자동 감지" },
    { value: "kormarc-text", label: FORMAT_LABELS["kormarc-text"] },
    { value: "mrk", label: FORMAT_LABELS.mrk },
    { value: "iso2709", label: FORMAT_LABELS.iso2709 },
  ];

export const SEVERITY_LABELS: Record<IssueSeverity, string> = {
  error: "오류",
  warning: "경고",
  info: "참고",
};

/** 문제 목록 정렬용 우선순위 (작을수록 위) */
export const SEVERITY_ORDER: Record<IssueSeverity, number> = {
  error: 0,
  warning: 1,
  info: 2,
};
