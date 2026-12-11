/**
 * MARC 태그 첫 자리(0~9)에 따른 필드 그룹 정의.
 * Tailwind는 클래스 문자열을 정적으로 스캔하므로
 * `text-grp-${n}` 같은 동적 조합 대신 완성된 클래스 문자열을 둔다.
 */
export interface FieldGroup {
  digit: number;
  range: string;
  label: string;
  /** 태그 글자색 */
  textClass: string;
  /** 범례·태그 칩 (테두리 + 옅은 배경 + 글자색) */
  chipClass: string;
  /** 트리 행 왼쪽 색 띠 */
  borderClass: string;
}

export const FIELD_GROUPS: FieldGroup[] = [
  {
    digit: 0,
    range: "0XX",
    label: "제어필드·번호·부호",
    textClass: "text-grp-0",
    chipClass: "border-grp-0/40 bg-grp-0/10 text-grp-0",
    borderClass: "border-l-grp-0",
  },
  {
    digit: 1,
    range: "1XX",
    label: "기본표목",
    textClass: "text-grp-1",
    chipClass: "border-grp-1/40 bg-grp-1/10 text-grp-1",
    borderClass: "border-l-grp-1",
  },
  {
    digit: 2,
    range: "2XX",
    label: "서명·판·발행",
    textClass: "text-grp-2",
    chipClass: "border-grp-2/40 bg-grp-2/10 text-grp-2",
    borderClass: "border-l-grp-2",
  },
  {
    digit: 3,
    range: "3XX",
    label: "형태사항",
    textClass: "text-grp-3",
    chipClass: "border-grp-3/40 bg-grp-3/10 text-grp-3",
    borderClass: "border-l-grp-3",
  },
  {
    digit: 4,
    range: "4XX",
    label: "총서사항",
    textClass: "text-grp-4",
    chipClass: "border-grp-4/40 bg-grp-4/10 text-grp-4",
    borderClass: "border-l-grp-4",
  },
  {
    digit: 5,
    range: "5XX",
    label: "주기사항",
    textClass: "text-grp-5",
    chipClass: "border-grp-5/40 bg-grp-5/10 text-grp-5",
    borderClass: "border-l-grp-5",
  },
  {
    digit: 6,
    range: "6XX",
    label: "주제접근",
    textClass: "text-grp-6",
    chipClass: "border-grp-6/40 bg-grp-6/10 text-grp-6",
    borderClass: "border-l-grp-6",
  },
  {
    digit: 7,
    range: "7XX",
    label: "부출표목·연관저록",
    textClass: "text-grp-7",
    chipClass: "border-grp-7/40 bg-grp-7/10 text-grp-7",
    borderClass: "border-l-grp-7",
  },
  {
    digit: 8,
    range: "8XX",
    label: "총서부출표목",
    textClass: "text-grp-8",
    chipClass: "border-grp-8/40 bg-grp-8/10 text-grp-8",
    borderClass: "border-l-grp-8",
  },
  {
    digit: 9,
    range: "9XX",
    label: "로컬 필드",
    textClass: "text-grp-9",
    chipClass: "border-grp-9/40 bg-grp-9/10 text-grp-9",
    borderClass: "border-l-grp-9",
  },
];

/** 태그 문자열(예: "245")로 그룹을 찾는다. 숫자가 아니면 0XX로 취급 */
export function getFieldGroup(tag: string): FieldGroup {
  const digit = Number.parseInt(tag.charAt(0), 10);
  return FIELD_GROUPS[Number.isNaN(digit) ? 0 : digit];
}
