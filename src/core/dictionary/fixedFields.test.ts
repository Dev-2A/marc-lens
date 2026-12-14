import { describe, expect, it } from "vitest";
import { SAMPLE_RECORDS } from "@/data/samples";
import { parseIso2709, parseMarcText } from "@/core/parsers";
import { serializeIso2709 } from "@/core/serializers";
import {
  interpretFixed,
  isBooksLeader,
  KORMARC_008_BOOKS,
  KORMARC_008_COMMON_ONLY,
  KORMARC_LEADER,
  type PositionDef,
} from "./index";

/** 정의가 겹치거나 빠진 자리 없이 0..length-1을 정확히 덮는지 */
function coverage(defs: PositionDef[], length: number) {
  const covered = new Array<number>(length).fill(0);
  for (const d of defs) for (let i = d.start; i <= d.end; i++) covered[i] += 1;
  return covered;
}

describe("자리 정의", () => {
  it("리더 정의는 0~23을 빈틈·중복 없이 덮는다", () => {
    expect(coverage(KORMARC_LEADER, 24)).toEqual(new Array(24).fill(1));
  });

  it("008 도서 정의는 0~39를 빈틈·중복 없이 덮는다", () => {
    expect(coverage(KORMARC_008_BOOKS, 40)).toEqual(new Array(40).fill(1));
  });

  it("008 공통 정의는 도서 전용 자리를 빼고 겹치지 않는다", () => {
    expect(Math.max(...coverage(KORMARC_008_COMMON_ONLY, 40))).toBe(1);
  });
});

describe("isBooksLeader", () => {
  it("문자자료 단행본이면 true, 지도·빈 리더는 false", () => {
    expect(isBooksLeader("00000nam  2200000 c 4500")).toBe(true);
    expect(isBooksLeader("00000ntm  2200000 c 4500")).toBe(true);
    expect(isBooksLeader("00000nem  2200000 c 4500")).toBe(false);
    expect(isBooksLeader("")).toBe(false);
  });
});

describe("interpretFixed", () => {
  const kormarcSamples = SAMPLE_RECORDS.filter((s) => s.standard === "KORMARC");

  it("KORMARC 샘플의 리더·008에 경고가 하나도 없다", () => {
    for (const sample of kormarcSamples) {
      const record = parseMarcText(sample.text)!.record!;
      const f008 = record.fields.find((f) => f.tag === "008")!;
      if (f008.kind !== "control") throw new Error("008은 제어필드");

      const leaderWarns = interpretFixed(
        record.leader.raw,
        KORMARC_LEADER,
      ).filter((r) => r.status === "warn");
      // 텍스트 샘플의 리더 00-04·12-16은 "00000" 자리표시자라 숫자로는 통과한다
      expect(leaderWarns, sample.id).toEqual([]);

      const warns = interpretFixed(f008.value, KORMARC_008_BOOKS).filter(
        (r) => r.status === "warn",
      );
      expect(warns, sample.id).toEqual([]);
    }
  });

  it("단행본 샘플 008을 표준대로 풀이한다", () => {
    const record = parseMarcText(kormarcSamples[0].text)!.record!;
    const f008 = record.fields.find((f) => f.tag === "008")!;
    if (f008.kind !== "control") throw new Error("008은 제어필드");
    const byName = Object.fromEntries(
      interpretFixed(f008.value, KORMARC_008_BOOKS).map((r) => [
        r.name,
        r.meaning,
      ]),
    );

    expect(byName["입력일자"]).toBe("26년 12월 7일");
    expect(byName["발행년유형"]).toBe("단일 발행년");
    expect(byName["발행년 1"]).toBe("2026년");
    expect(byName["발행국명"]).toBe("서울");
    expect(byName["삽화표시"]).toBe("삽화");
    expect(byName["색인"]).toBe("색인 있음");
    expect(byName["목록전거"]).toBe("자관(로컬 도서관)");
    expect(byName["언어"]).toBe("한국어");
  });

  it("ISO 2709로 직렬화한 리더는 길이·기본번지가 실제 숫자로 풀이된다", () => {
    const bytes = serializeIso2709(
      parseMarcText(kormarcSamples[0].text)!.record!,
    ).bytes!;
    const leader = parseIso2709(bytes).record!.leader.raw;
    const rows = interpretFixed(leader, KORMARC_LEADER);
    expect(rows[0]).toMatchObject({ name: "레코드 길이", status: "auto" });
    expect(rows.find((r) => r.name === "문자부호화체계")!.meaning).toBe(
      "UCS/Unicode",
    );
    expect(rows.find((r) => r.name === "목록기술형식")!.meaning).toBe(
      "한국목록규칙(KCR) 3판 이상",
    );
  });

  it("잘못된 값은 warn으로 표시한다", () => {
    const bad = "26131xz2026    ulka          001a  kor  ";
    const rows = interpretFixed(bad, KORMARC_008_BOOKS);
    expect(rows.find((r) => r.name === "입력일자")!.status).toBe("warn");
    expect(rows.find((r) => r.name === "발행년유형")!.status).toBe("warn");

    const multi = interpretFixed(
      "261207s2026    ulkaq             001a  kor  ",
      KORMARC_008_BOOKS,
    );
    expect(multi.find((r) => r.name === "삽화표시")!.meaning).toBe(
      "삽화, 정의되지 않은 값 'q'",
    );
  });

  it("부호표가 필요한 자리는 info, 짧은 문자열은 공백으로 채워 읽는다", () => {
    const rows = interpretFixed("261207s2026    jpn", KORMARC_008_BOOKS);
    expect(rows.find((r) => r.name === "발행국명")!.status).toBe("info");
    expect(rows.find((r) => r.name === "언어")!.meaning).toBe("해당 없음");
  });
});
