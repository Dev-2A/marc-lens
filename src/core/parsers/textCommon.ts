import type { MarcIssue } from "../marc/types";

/** 원본 텍스트의 한 줄 + 그 줄이 시작하는 문자 오프셋 */
export interface SourceLine {
  /** 줄 내용 (줄바꿈 문자 제외, \r 제거) */
  text: string;
  /** 원본 전체에서 이 줄이 시작하는 문자 오프셋 */
  start: number;
  /** 1부터 시작하는 줄 번호 */
  lineNo: number;
}

/** \n, \r\n 모두 처리하면서 각 줄의 시작 오프셋을 기록 */
export function splitLines(input: string): SourceLine[] {
  const lines: SourceLine[] = [];
  let start = 0;
  let lineNo = 1;
  for (const raw of input.split("\n")) {
    const text = raw.endsWith("\r") ? raw.slice(0, -1) : raw;
    lines.push({ text, start, lineNo });
    start += raw.length + 1; // 잘라낸 '\n' 한 글자 포함
    lineNo += 1;
  }
  return lines;
}

/**
 * 리더(24자)·008(40자) 같은 고정 길이 값을 맞춘다.
 * 복사·붙여넣기 과정에서 끝 공백이 잘려나가는 일이 아주 흔해서,
 * 짧으면 공백으로 채우고 경고를, 길면 잘라내고 오류를 남긴다.
 */
export function fitFixedLength(
  value: string,
  length: number,
  label: string,
  /** 텍스트 형식의 줄 번호. ISO 2709처럼 줄이 없으면 undefined */
  line: number | undefined,
  issues: MarcIssue[],
  fieldId?: string,
): string {
  let v = value;
  // "LDR  00000..."처럼 구분 공백이 하나 더 들어간 경우 앞 공백 정리
  if (v.length > length && v.trimStart().length <= length) v = v.trimStart();

  if (v.length < length) {
    issues.push({
      severity: "warning",
      code: "FIXED_FIELD_PADDED",
      message: `${label}가 ${v.length}자라서 끝을 공백으로 채워 ${length}자로 맞췄습니다. (복사 중 끝 공백이 잘렸을 수 있어요)`,
      line,
      fieldId,
    });
    return v.padEnd(length, " ");
  }
  if (v.length > length) {
    issues.push({
      severity: "error",
      code: "FIXED_FIELD_TOO_LONG",
      message: `${label}는 ${length}자여야 하는데 ${v.length}자입니다. 뒷부분을 잘라냈어요.`,
      line,
      fieldId,
    });
    return v.slice(0, length);
  }
  return v;
}

/** 태그 뒤 구분 문자(공백 또는 탭) 하나를 걷어낸다 */
export function stripOneSeparator(s: string): string {
  return s.startsWith(" ") || s.startsWith("\t") ? s.slice(1) : s;
}
