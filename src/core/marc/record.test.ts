import { describe, expect, it } from "vitest";
import { SAMPLE_RECORDS } from "@/data/samples";
import { parseIso2709, parseKormarcText, parseMarcText } from "@/core/parsers";
import { serializeIso2709 } from "@/core/serializers";
import { LEADER_ID } from "./constants";
import { findIdAtOffset, getTitleProper, inferStandard } from "./record";

describe("findIdAtOffset", () => {
  const text = SAMPLE_RECORDS[0].text;
  const record = parseKormarcText(text).record!;

  it("리더 줄 안의 위치는 리더 id", () => {
    expect(findIdAtOffset(record, 0)).toBe(LEADER_ID);
    expect(findIdAtOffset(record, 10)).toBe(LEADER_ID);
  });

  it("245 줄 안의 위치는 245 필드 id", () => {
    const offset = text.indexOf("마크 렌즈");
    const id = findIdAtOffset(record, offset);
    expect(record.fields.find((f) => f.id === id)!.tag).toBe("245");
  });

  it("줄 끝(줄바꿈 직전) 위치도 그 줄의 필드로 본다", () => {
    const lineEnd = text.indexOf("\n", text.indexOf("001 "));
    const id = findIdAtOffset(record, lineEnd);
    expect(record.fields.find((f) => f.id === id)!.tag).toBe("001");
  });
});

describe("getTitleProper", () => {
  it("245 ▼a 끝의 구두점을 정리한다", () => {
    expect(
      getTitleProper(parseKormarcText(SAMPLE_RECORDS[0].text).record!),
    ).toBe("마크 렌즈 입문");
    expect(
      getTitleProper(parseKormarcText(SAMPLE_RECORDS[1].text).record!),
    ).toBe("도서관의 조용한 알고리즘");
  });
});

describe("inferStandard", () => {
  it("입력 형식으로 표준을 추정한다", () => {
    for (const sample of SAMPLE_RECORDS) {
      const result = parseMarcText(sample.text)!;
      expect(inferStandard(result.record!, result.format)).toBe(
        sample.standard,
      );
    }
  });

  it("ISO 2709는 245 책임표시 식별기호(▼d vs ▼c)로 구분한다", () => {
    for (const sample of SAMPLE_RECORDS) {
      const bytes = serializeIso2709(
        parseMarcText(sample.text)!.record!,
      ).bytes!;
      expect(inferStandard(parseIso2709(bytes).record!, "iso2709")).toBe(
        sample.standard,
      );
    }
  });
});
