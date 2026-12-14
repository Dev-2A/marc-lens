import type { ByteRole } from "@/core/iso/isoView";

/** 바이트 역할별 색. Tailwind가 스캔할 수 있게 완성된 클래스 문자열로 둔다 */
export const ROLE_STYLES: Record<ByteRole, string> = {
  leader: "bg-accent/15",
  directory: "bg-grp-2/15",
  "directory-end": "font-bold text-grp-6",
  indicator: "text-grp-3",
  data: "",
  "subfield-delimiter": "font-bold text-grp-7",
  "subfield-code": "font-bold text-accent",
  "field-terminator": "font-bold text-grp-6",
  "record-terminator": "font-bold text-grp-6",
  unknown: "text-muted",
};

export const ROLE_LABELS: Record<ByteRole, string> = {
  leader: "리더",
  directory: "디렉토리",
  "directory-end": "디렉토리 끝 (필드 종단기호 0x1E)",
  indicator: "지시기호",
  data: "데이터",
  "subfield-delimiter": "서브필드 구분기호 (0x1F)",
  "subfield-code": "식별기호",
  "field-terminator": "필드 종단기호 (0x1E)",
  "record-terminator": "레코드 종단기호 (0x1D)",
  unknown: "알 수 없음",
};

/** 범례에 보여줄 순서 */
export const LEGEND_ROLES: ByteRole[] = [
  "leader",
  "directory",
  "indicator",
  "subfield-delimiter",
  "subfield-code",
  "field-terminator",
  "record-terminator",
];

/** 범례 칸에 보여줄 예시 글자 */
export const LEGEND_SAMPLES: Partial<Record<ByteRole, string>> = {
  leader: "30",
  directory: "32",
  indicator: "1",
  "subfield-delimiter": "␟",
  "subfield-code": "a",
  "field-terminator": "␞",
  "record-terminator": "␝",
};
