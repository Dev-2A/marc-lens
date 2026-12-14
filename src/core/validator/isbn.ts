/**
 * ISBN 체크숫자 검사
 * - ISBN-13: 앞 12자리에 가중치 1,3,1,3…을 곱해 더한 값으로 마지막 자리를 계산
 * - ISBN-10: 앞 9자리에 가중치 10,9,…,2를 곱해 더한 값으로 계산 (10은 'X')
 */

/** 020 ▼a 값에서 ISBN 부분만 꺼낸다. "979-11-… (pbk.)" → "97911…" */
export function extractIsbn(value: string): string | null {
  const match = /^[\dXx-]+/.exec(value.trim());
  if (!match) return null;
  const digits = match[0].replaceAll("-", "").toUpperCase();
  return digits.length === 10 || digits.length === 13 ? digits : null;
}

export function isbnCheckDigit(isbnWithoutCheck: string): string {
  if (isbnWithoutCheck.length === 12) {
    const sum = [...isbnWithoutCheck].reduce(
      (acc, d, i) => acc + Number(d) * (i % 2 === 0 ? 1 : 3),
      0,
    );
    return String((10 - (sum % 10)) % 10);
  }
  const sum = [...isbnWithoutCheck].reduce(
    (acc, d, i) => acc + Number(d) * (10 - i),
    0,
  );
  const check = (11 - (sum % 11)) % 11;
  return check === 10 ? "X" : String(check);
}

export type IsbnCheck =
  | { ok: true; isbn: string }
  | { ok: false; reason: "format"; value: string }
  | { ok: false; reason: "checksum"; isbn: string; expected: string };

export function checkIsbn(value: string): IsbnCheck {
  const isbn = extractIsbn(value);
  if (
    !isbn ||
    (isbn.length === 13 && !/^\d{13}$/.test(isbn)) ||
    (isbn.length === 10 && !/^\d{9}[\dX]$/.test(isbn))
  ) {
    return { ok: false, reason: "format", value: value.trim() };
  }
  const expected = isbnCheckDigit(isbn.slice(0, -1));
  return expected === isbn.slice(-1)
    ? { ok: true, isbn }
    : { ok: false, reason: "checksum", isbn, expected };
}
