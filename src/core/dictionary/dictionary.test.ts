import { describe, expect, it } from "vitest";
import { SAMPLE_RECORDS } from "@/data/samples";
import { parseMarcText } from "@/core/parsers";
import { isDataField } from "@/core/marc/record";
import {
  describeIndicator,
  KORMARC_FIELDS,
  lookupField,
  lookupSubfield,
} from "./index";

describe("KORMARC 필드 사전", () => {
  it("모든 항목의 태그가 3자리 숫자이고 키와 일치한다", () => {
    for (const [tag, def] of KORMARC_FIELDS) {
      expect(tag).toMatch(/^\d{3}$/);
      expect(def.tag).toBe(tag);
      expect(def.name.length).toBeGreaterThan(0);
      expect(def.description.length).toBeGreaterThan(0);
    }
  });

  it("제어필드(00X)에는 지시기호·식별기호 정의가 없고, 데이터필드에는 있다", () => {
    for (const [tag, def] of KORMARC_FIELDS) {
      if (tag.startsWith("00")) {
        expect(def.ind1 ?? def.ind2 ?? def.subfields).toBeUndefined();
      } else {
        expect(def.ind1).toBeDefined();
        expect(def.ind2).toBeDefined();
        expect(Object.keys(def.subfields ?? {}).length).toBeGreaterThan(0);
      }
    }
  });

  it("지시기호 값은 한 글자(공백 포함)다", () => {
    for (const def of KORMARC_FIELDS.values()) {
      for (const ind of [def.ind1, def.ind2]) {
        for (const key of Object.keys(ind?.values ?? {}))
          expect(key).toHaveLength(1);
      }
    }
  });

  it("KORMARC 샘플 2종의 모든 필드·지시기호·식별기호가 사전에 정의돼 있다", () => {
    for (const sample of SAMPLE_RECORDS.filter(
      (s) => s.standard === "KORMARC",
    )) {
      const record = parseMarcText(sample.text)!.record!;
      for (const field of record.fields) {
        expect(
          lookupField(field.tag),
          `${sample.id} ${field.tag}`,
        ).toBeDefined();
        if (!isDataField(field)) continue;
        expect(
          describeIndicator(field.tag, 1, field.ind1).status,
          `${field.tag} ind1`,
        ).toBe("known");
        expect(
          describeIndicator(field.tag, 2, field.ind2).status,
          `${field.tag} ind2`,
        ).toBe("known");
        for (const sf of field.subfields) {
          expect(
            lookupSubfield(field.tag, sf.code),
            `${field.tag} ▼${sf.code}`,
          ).toBeDefined();
        }
      }
    }
  });

  it("지시기호 풀이: 정의된 값 / 정의되지 않은 값 / 사전에 없는 필드", () => {
    expect(describeIndicator("245", 1, "1")).toMatchObject({
      label: "표제의 부출",
      meaning: "표제를 부출함",
      status: "known",
    });
    expect(describeIndicator("246", 2, "9")).toMatchObject({
      meaning: "원표제",
      status: "known",
    });
    expect(describeIndicator("245", 1, "7").status).toBe("unknown-value");
    expect(describeIndicator("040", 1, " ")).toMatchObject({
      label: "미정의",
      status: "known",
    });
    expect(describeIndicator("336", 1, " ").status).toBe("unknown-field");
  });
});
