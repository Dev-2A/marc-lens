/** ISO 2709 구분 기호 (바이트 값) */
export const RECORD_TERMINATOR = 0x1d; // 레코드 종단기호 (GS)
export const FIELD_TERMINATOR = 0x1e; // 필드 종단기호 (RS)
export const SUBFIELD_DELIMITER = 0x1f; // 서브필드 구분기호 (US)

/** 고정 길이 */
export const LEADER_LENGTH = 24;
export const DIRECTORY_ENTRY_LENGTH = 12; // 태그 3 + 길이 4 + 시작위치 5
export const FIXED_008_LENGTH = 40;

/** 텍스트 표시 형식에서 쓰는 기호 */
export const KORMARC_SUBFIELD_MARK = "▼";
export const KORMARC_FIELD_END_MARK = "▲";
export const MRK_SUBFIELD_MARK = "$";
export const MRK_BLANK = "\\";

/** 공백 지시기호를 화면에 보이게 표시할 때 쓰는 기호 */
export const VISIBLE_BLANK = "␣";

/** 텍스트 형식에서 공백 지시기호로 받아들이는 문자들 */
export const BLANK_ALIASES = [" ", "_", "#", "\\", VISIBLE_BLANK] as const;

/** 트리·입력창 연동에서 리더를 가리키는 id (필드 id는 "f-0"처럼 생김) */
export const LEADER_ID = "leader";
