import { describe, expect, it } from "vitest";
import { sanitizeFileName, suggestBaseName } from "./fileName";

describe("fileName", () => {
  it("파일 이름에 못 쓰는 문자를 정리한다", () => {
    expect(sanitizeFileName("마크 렌즈: 입문 / 2판?")).toBe(
      "마크_렌즈_입문_2판",
    );
  });
  it("불러온 파일 → 서명 → 기본값 순으로 이름을 정한다", () => {
    expect(suggestBaseName("translation.mrc", "도서관")).toBe("translation");
    expect(suggestBaseName(null, "마크 렌즈 입문")).toBe("마크_렌즈_입문");
    expect(suggestBaseName(null, null)).toBe("marc-record");
  });
});
