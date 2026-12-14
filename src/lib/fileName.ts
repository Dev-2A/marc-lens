/** 파일 이름에 쓸 수 없는 문자와 공백을 정리한다 */
export function sanitizeFileName(name: string): string {
  return name
    .replace(/[\\/:*?"<>|]/g, "")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 40);
}

/**
 * 내보낼 파일의 기본 이름
 * 1) 불러온 파일 이름(확장자 제외) → 2) 245 ▼a 서명 → 3) "marc-record"
 */
export function suggestBaseName(
  fileName: string | null,
  title: string | null,
): string {
  const fromFile = fileName?.replace(/\.[^.]+$/, "");
  const candidate = sanitizeFileName(fromFile || title || "");
  return candidate || "marc-record";
}
