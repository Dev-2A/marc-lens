import { describe, expect, it } from "vitest";
import { SAMPLE_RECORDS } from "@/data/samples";
import type { MarcField } from "@/core/marc/types";
import {
  parseIso2709,
  parseKormarcText,
  parseMarcText,
  parseMrk,
} from "@/core/parsers";
import { serializeIso2709, toKormarcText, toMarcJson, toMrk } from "./index";

/** 위치 정보(span·id)를 빼고 내용만 비교 */
const contentOf = (fields: MarcField[]) =>
  fields.map((f) =>
    f.kind === "control"
      ? { tag: f.tag, value: f.value }
      : {
          tag: f.tag,
          ind: f.ind1 + f.ind2,
          subfields: f.subfields.map((s) => [s.code, s.value]),
        },
  );

describe("형식 간 왕복 변환", () => {
  for (const sample of SAMPLE_RECORDS) {
    const original = parseMarcText(sample.text)!.record!;

    it(`${sample.title}: → KORMARC 표시 형식 → 다시 파싱해도 같다`, () => {
      const back = parseKormarcText(toKormarcText(original));
      expect(back.issues).toEqual([]);
      expect(back.record!.leader.raw).toBe(original.leader.raw);
      expect(contentOf(back.record!.fields)).toEqual(
        contentOf(original.fields),
      );
    });

    it(`${sample.title}: → .mrk → 다시 파싱해도 같다`, () => {
      const back = parseMrk(toMrk(original));
      expect(back.issues).toEqual([]);
      expect(back.record!.leader.raw).toBe(original.leader.raw);
      expect(contentOf(back.record!.fields)).toEqual(
        contentOf(original.fields),
      );
    });
  }

  it("ISO 2709 파일 → KORMARC 표시 형식으로 바꿔 편집할 수 있다", () => {
    const bytes = serializeIso2709(
      parseMarcText(SAMPLE_RECORDS[1].text)!.record!,
    ).bytes!;
    const fromIso = parseIso2709(bytes).record!;
    const text = toKormarcText(fromIso);
    expect(text.split("\n")[0]).toMatch(/^LDR \d{5}nam a22\d{5} c 4500$/);
    expect(contentOf(parseKormarcText(text).record!.fields)).toEqual(
      contentOf(fromIso.fields),
    );
  });
});

describe("toKormarcText", () => {
  it("공백 지시기호는 공백 그대로, 옵션으로 ▲를 붙인다", () => {
    const record = parseMarcText(
      "LDR 00000nam  2200000 c 4500\n830  0 ▼a총서",
    )!.record!;
    expect(toKormarcText(record)).toBe(
      "LDR 00000nam  2200000 c 4500\n830  0 ▼a총서",
    );
    expect(toKormarcText(record, { fieldEndMark: true }).split("\n")[1]).toBe(
      "830  0 ▼a총서▲",
    );
  });
});

describe("toMrk", () => {
  it("공백은 \\, 값 속 $는 {dollar}로 바꾼다", () => {
    const record = parseMarcText(
      "LDR 00000nam  2200000 c 4500\n500    ▼a가격 $20",
    )!.record!;
    expect(toMrk(record)).toBe(
      "=LDR  00000nam\\\\2200000\\c\\4500\n=500  \\\\$a가격 {dollar}20",
    );
  });
});

describe("toMarcJson", () => {
  it("MARC-in-JSON 구조로 만든다", () => {
    const record = parseMarcText(SAMPLE_RECORDS[0].text)!.record!;
    const json = toMarcJson(record);
    expect(json.leader).toBe(record.leader.raw);
    expect(json.fields[0]).toEqual({ "001": "MLS000000001" });
    const f245 = json.fields.find((f) => "245" in f) as Record<
      string,
      { ind1: string; subfields: Record<string, string>[] }
    >;
    expect(f245["245"].ind1).toBe("1");
    expect(f245["245"].subfields[0]).toEqual({ a: "마크 렌즈 입문 :" });
    // JSON 문자열로 바꿔도 깨지지 않는다
    expect(JSON.parse(JSON.stringify(json))).toEqual(json);
  });
});
