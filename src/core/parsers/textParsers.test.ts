import { describe, expect, it } from "vitest";
import { SAMPLE_RECORDS } from "@/data/samples";
import type { DataField, MarcRecord } from "@/core/marc/types";
import { isDataField } from "@/core/marc/record";
import {
  detectFormat,
  parseKormarcText,
  parseMarcText,
  parseMrk,
} from "./index";

const sample = (id: string) => SAMPLE_RECORDS.find((s) => s.id === id)!.text;

function dataField(record: MarcRecord, tag: string, nth = 0): DataField {
  const f = record.fields.filter((x) => x.tag === tag)[nth];
  if (!f || !isDataField(f)) throw new Error(`${tag} 데이터필드 없음`);
  return f;
}

describe("detectFormat", () => {
  it("샘플 3종의 형식을 맞힌다", () => {
    for (const s of SAMPLE_RECORDS) expect(detectFormat(s.text)).toBe(s.format);
  });
  it("ISO 2709 구분 기호가 있으면 iso2709", () => {
    expect(detectFormat("00100nam  2200037 c 4500245001500000\u001e")).toBe(
      "iso2709",
    );
  });
  it("알 수 없는 입력은 null", () => {
    expect(detectFormat("안녕하세요")).toBeNull();
    expect(detectFormat("   \n  ")).toBeNull();
  });
});

describe("parseKormarcText", () => {
  it("국내 단행본 샘플을 오류 없이 파싱한다", () => {
    const { record, issues } = parseKormarcText(sample("kormarc-monograph"));
    expect(issues).toEqual([]);
    expect(record!.leader.raw).toBe("00000nam  2200000 c 4500");
    expect(record!.fields).toHaveLength(13);

    const f245 = dataField(record!, "245");
    expect([f245.ind1, f245.ind2]).toEqual(["1", "0"]);
    expect(f245.subfields.map((s) => s.code)).toEqual(["a", "b", "d"]);
    expect(f245.subfields[2].value).toBe("김사서 지음"); // 끝의 ▲ 제거

    const f950 = dataField(record!, "950");
    expect([f950.ind1, f950.ind2]).toEqual(["0", " "]);
  });

  it("008은 40자를 유지하고, 필드 id는 모두 다르다", () => {
    const { record } = parseKormarcText(sample("kormarc-monograph"));
    const f008 = record!.fields.find((f) => f.tag === "008")!;
    expect(f008.kind).toBe("control");
    expect(f008.kind === "control" && f008.value.length).toBe(40);
    const ids = record!.fields.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("번역서 샘플: 830의 공백 제1지시기호, 246의 일본어 값", () => {
    const { record, issues } = parseKormarcText(sample("kormarc-translation"));
    expect(issues).toEqual([]);
    const f830 = dataField(record!, "830");
    expect([f830.ind1, f830.ind2]).toEqual([" ", "0"]);
    expect(dataField(record!, "246").subfields[0].value).toBe(
      "図書館の静かなアルゴリズム",
    );
  });

  it("span으로 원본을 잘라내면 해당 줄·서브필드가 나온다", () => {
    const text = sample("kormarc-monograph");
    const { record } = parseKormarcText(text);
    const f245 = dataField(record!, "245");
    expect(text.slice(f245.span!.start, f245.span!.end)).toMatch(
      /^245 10 ▼a마크 렌즈 입문/,
    );
    const b = f245.subfields[1];
    expect(text.slice(b.span!.start, b.span!.end)).toBe(
      "▼b서지 레코드를 읽는 개발자를 위하여 /",
    );
  });

  it("끝 공백이 잘린 008은 공백으로 채우고 경고한다", () => {
    const { record, issues } = parseKormarcText(
      "LDR 00000nam  2200000 c 4500\n008 261207s2026    ulka",
    );
    const f008 = record!.fields[0];
    expect(f008.kind === "control" && f008.value.length).toBe(40);
    expect(issues.map((i) => i.code)).toContain("FIXED_FIELD_PADDED");
  });

  it("공백 지시기호 별칭(_ #)과 탭 구분을 받아들인다", () => {
    const { record } = parseKormarcText(
      "LDR 00000nam  2200000 c 4500\n245 _0 ▼a제목\n650\t#8\t▼a주제",
    );
    expect([
      dataField(record!, "245").ind1,
      dataField(record!, "245").ind2,
    ]).toEqual([" ", "0"]);
    expect([
      dataField(record!, "650").ind1,
      dataField(record!, "650").ind2,
    ]).toEqual([" ", "8"]);
  });

  it("Windows 줄바꿈(\\r\\n)도 처리한다", () => {
    const { record, issues } = parseKormarcText(
      "LDR 00000nam  2200000 c 4500\r\n245 10 ▼a제목▲\r\n",
    );
    expect(issues).toEqual([]);
    expect(dataField(record!, "245").subfields[0].value).toBe("제목");
  });

  it("▼가 없는 데이터필드는 오류, 리더가 없으면 오류", () => {
    const { issues } = parseKormarcText("245 10 제목만 있음");
    const codes = issues.map((i) => i.code);
    expect(codes).toContain("NO_SUBFIELD");
    expect(codes).toContain("EMPTY_RECORD");

    const noLeader = parseKormarcText("245 10 ▼a제목");
    expect(noLeader.issues.map((i) => i.code)).toContain("LEADER_MISSING");
    expect(noLeader.record!.leader.raw).toHaveLength(24);
  });
});

describe("parseMrk", () => {
  it("MARC21 .mrk 샘플을 오류 없이 파싱한다", () => {
    const { record, issues } = parseMrk(sample("marc21-mrk"));
    expect(issues).toEqual([]);
    expect(record!.leader.raw).toBe("00000nam a2200000 i 4500");

    const f008 = record!.fields.find((f) => f.tag === "008")!;
    expect(f008.kind === "control" && f008.value).toBe(
      "261207s2026    nyua     b    001 0 eng d",
    );

    const f264 = dataField(record!, "264");
    expect([f264.ind1, f264.ind2]).toEqual([" ", "1"]);
    expect(record!.fields.filter((f) => f.tag === "650")).toHaveLength(2);
  });

  it("{dollar} 이스케이프를 $ 로 되돌린다", () => {
    const { record } = parseMrk(
      "=LDR  00000nam a2200000 i 4500\n=500  \\\\$aPrice: {dollar}20",
    );
    expect(dataField(record!, "500").subfields[0].value).toBe("Price: $20");
  });

  it("subfield span이 원본의 $코드 위치를 가리킨다", () => {
    const text = sample("marc21-mrk");
    const { record } = parseMrk(text);
    const c = dataField(record!, "245").subfields[2];
    expect(text.slice(c.span!.start, c.span!.end)).toBe("$cSam Rivera.");
  });
});

describe("parseMarcText (자동 감지)", () => {
  it("형식을 감지해서 맞는 파서로 보낸다", () => {
    expect(parseMarcText(sample("kormarc-translation"))!.format).toBe(
      "kormarc-text",
    );
    expect(parseMarcText(sample("marc21-mrk"))!.format).toBe("mrk");
    expect(parseMarcText("그냥 문장")).toBeNull();
  });
});

describe("회귀 테스트", () => {
  it("▲가 없는 008 줄의 끝 공백을 지우지 않는다", () => {
    const { record, issues } = parseKormarcText(
      "LDR 00000nam  2200000 c 4500\n008 261207s2025    ggk                 kor  ",
    );
    expect(issues).toEqual([]);
    const f008 = record!.fields[0];
    expect(f008.kind === "control" && f008.value.endsWith("kor  ")).toBe(true);
  });
  it("데이터필드 줄 끝의 복사 잔여 공백은 값에 남기지 않는다", () => {
    const { record } = parseKormarcText(
      "LDR 00000nam  2200000 c 4500\n245 10 ▼a제목   ",
    );
    expect(dataField(record!, "245").subfields[0].value).toBe("제목");
  });
});
