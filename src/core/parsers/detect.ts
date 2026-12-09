import type { SourceFormat } from "../marc/types";

// ISO 2709 구분 기호(0x1D 레코드 종단, 0x1E 필드 종단, 0x1F 서브필드 구분)
// eslint-disable-next-line no-control-regex -- 제어문자를 찾는 게 목적이라 의도된 사용
const ISO_CONTROL_CHARS = /[\u001d\u001e\u001f]/;

const MRK_LINE = /^=(LDR|\d{3})\s/;
const KORMARC_LINE = /^(LDR|000|\d{3})[ \t]/;

/**
 * 입력 텍스트의 형식을 추측한다.
 * - ISO 2709 구분 기호가 들어 있으면 → iso2709
 * - 첫 유효 줄이 "=LDR  " / "=245  " 처럼 시작하면 → mrk
 * - "LDR ", "245 " 처럼 태그로 시작하는 줄이 있으면 → kormarc-text
 */
export function detectFormat(input: string): SourceFormat | null {
  if (ISO_CONTROL_CHARS.test(input)) return "iso2709";

  const firstLine = input
    .split("\n")
    .map((l) => l.replace(/\r$/, ""))
    .find((l) => l.trim().length > 0);
  if (!firstLine) return null;

  if (MRK_LINE.test(firstLine)) return "mrk";
  if (KORMARC_LINE.test(firstLine)) return "kormarc-text";
  return null;
}
