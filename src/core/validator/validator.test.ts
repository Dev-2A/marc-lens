import { describe, expect, it } from "vitest";
import { SAMPLE_RECORDS } from "@/data/samples";
import { parseMarcText } from "@/core/parsers";
import { checkIsbn, collectIssues, validateRecord } from "./index";

const LEADER = "LDR 00000nam  2200000 c 4500";
const F008 = "008 261207s2026    ulka          001a  kor  ";
/** 필수 필드(001·008·040·245·300)를 갖춘 최소 KORMARC 레코드 + 추가 줄 */
const kormarc = (...lines: string[]) =>
  [
    LEADER,
    "001 X1",
    F008,
    "040    ▼aMLS",
    "245 10 ▼a제목",
    "300    ▼a100 p.",
    ...lines,
  ].join("\n");

const codesOf = (text: string) => {
  const record = parseMarcText(text)!.record!;
  return validateRecord(record, "KORMARC").map((i) => i.code);
};

describe("checkIsbn", () => {
  it("ISBN-13·ISBN-10 체크숫자를 검사한다", () => {
    expect(checkIsbn("9791100000007").ok).toBe(true);
    expect(checkIsbn("979-11-00000-00-7 (pbk.)").ok).toBe(true);
    expect(checkIsbn("9791100000000")).toMatchObject({
      ok: false,
      reason: "checksum",
      expected: "7",
    });
    expect(checkIsbn("0306406152").ok).toBe(true);
    expect(checkIsbn("080442957X").ok).toBe(true);
    expect(checkIsbn("없음")).toMatchObject({ ok: false, reason: "format" });
  });
});

describe("validateRecord", () => {
  it("샘플 3종은 오류·경고가 없다 (MARC21의 사전 밖 필드는 검사하지 않음)", () => {
    for (const sample of SAMPLE_RECORDS) {
      const serious = collectIssues(parseMarcText(sample.text)).filter(
        (i) => i.severity !== "info",
      );
      expect(serious, sample.id).toEqual([]);
    }
  });

  it("최소 레코드는 문제가 없다", () => {
    expect(codesOf(kormarc())).toEqual([]);
  });

  it("필수 필드 누락은 오류", () => {
    const issues = validateRecord(
      parseMarcText([LEADER, "001 X1", "245 10 ▼a제목"].join("\n"))!.record!,
      "KORMARC",
    );
    const missing = issues
      .filter((i) => i.code === "MISSING_REQUIRED_FIELD")
      .map((i) => i.message);
    expect(missing).toHaveLength(3); // 008, 040, 300
    expect(missing.join()).toContain("008");
  });

  it("반복불가 필드·식별기호의 반복, 1XX 중복", () => {
    const codes = codesOf(
      kormarc(
        "100 1  ▼a김사서",
        "110    ▼a파스텔북스",
        "250    ▼a2판▼a3판",
        "250    ▼a개정판",
      ),
    );
    expect(codes).toContain("MULTIPLE_MAIN_ENTRIES");
    expect(codes).toContain("FIELD_NOT_REPEATABLE");
    expect(codes).toContain("SUBFIELD_NOT_REPEATABLE");
  });

  it("정의되지 않은 지시기호·식별기호, 사전에 없는 필드", () => {
    const codes = codesOf(kormarc("500 9  ▼q메모", "336    ▼atext"));
    expect(codes.filter((c) => c === "INDICATOR_UNDEFINED")).toHaveLength(1);
    expect(codes).toContain("SUBFIELD_UNDEFINED");
    expect(codes).toContain("FIELD_NOT_IN_DICTIONARY");
  });

  it("490 제1지시기호 1인데 8XX가 없으면 경고, 830이 있으면 통과", () => {
    expect(codesOf(kormarc("490 10 ▼a어떤 총서"))).toContain(
      "SERIES_NOT_TRACED",
    );
    expect(
      codesOf(kormarc("490 10 ▼a어떤 총서", "830  0 ▼a어떤 총서")),
    ).not.toContain("SERIES_NOT_TRACED");
  });

  it("ISBN 체크숫자 오류, 빈 서브필드 값, 태그 순서", () => {
    const codes = codesOf(
      kormarc("020    ▼a9791100000000", "500    ▼a", "100 1  ▼a김사서"),
    );
    expect(codes).toContain("ISBN_CHECKSUM");
    expect(codes).toContain("EMPTY_SUBFIELD_VALUE");
    expect(codes).toContain("FIELD_ORDER");
  });

  it("리더·008 자리 오류를 문제로 올린다", () => {
    const text = kormarc()
      .replace("nam  22", "xam  22")
      .replace("261207s2026", "261207x2026");
    const codes = codesOf(text);
    expect(codes).toContain("LEADER_POSITION");
    expect(codes).toContain("FIXED_008_POSITION");
  });

  it("MARC21 레코드에는 사전 규칙을 적용하지 않는다", () => {
    const record = parseMarcText(kormarc("336    ▼atext"))!.record!;
    expect(validateRecord(record, "MARC21").map((i) => i.code)).not.toContain(
      "FIELD_NOT_IN_DICTIONARY",
    );
  });
});
