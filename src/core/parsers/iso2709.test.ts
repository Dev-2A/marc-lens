import { describe, expect, it } from "vitest";
import { SAMPLE_RECORDS } from "@/data/samples";
import type { MarcField, MarcRecord } from "@/core/marc/types";
import { FIELD_TERMINATOR, RECORD_TERMINATOR } from "@/core/marc/constants";
import { serializeIso2709 } from "@/core/serializers";
import { parseIso2709, parseMarcBytes, parseMarcText } from "./index";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** span·id 같은 위치 정보는 빼고 내용만 비교하기 위한 정규화 */
function contentOf(fields: MarcField[]) {
  return fields.map((f) =>
    f.kind === "control"
      ? { tag: f.tag, value: f.value }
      : {
          tag: f.tag,
          ind: f.ind1 + f.ind2,
          subfields: f.subfields.map((s) => [s.code, s.value]),
        },
  );
}

function toIso(record: MarcRecord): Uint8Array {
  const { bytes, issues } = serializeIso2709(record);
  expect(issues).toEqual([]);
  return bytes!;
}

describe("serializeIso2709", () => {
  it("한글 1글자는 3바이트로 계산한다 (디렉토리 길이 검증)", () => {
    const record = parseMarcText(
      "LDR 00000nam  2200000 c 4500\n245 10 ▼a가",
    )!.record!;
    const bytes = toIso(record);
    // 필드 = "10"(2) + US(1) + "a"(1) + "가"(3) + FT(1) = 8바이트
    const directory = decoder.decode(bytes.subarray(24, 36));
    expect(directory).toBe("245000800000");
  });

  it("리더의 레코드 길이·기본주소·고정값을 실제 바이트 기준으로 채운다", () => {
    const record = parseMarcText(SAMPLE_RECORDS[0].text)!.record!;
    const bytes = toIso(record);
    const leader = decoder.decode(bytes.subarray(0, 24));
    const base = 24 + record.fields.length * 12 + 1;

    expect(Number(leader.slice(0, 5))).toBe(bytes.length);
    expect(Number(leader.slice(12, 17))).toBe(base);
    expect(leader.charAt(9)).toBe("a");
    expect(leader.slice(10, 12)).toBe("22");
    expect(leader.slice(20, 24)).toBe("4500");
    expect(bytes[base - 1]).toBe(FIELD_TERMINATOR);
    expect(bytes[bytes.length - 1]).toBe(RECORD_TERMINATOR);
  });
});

describe("왕복(round-trip): 텍스트 → ISO 2709 → 다시 파싱", () => {
  for (const sample of SAMPLE_RECORDS) {
    it(`${sample.title}: 내용이 그대로 보존된다`, () => {
      const original = parseMarcText(sample.text)!.record!;
      const reparsed = parseIso2709(toIso(original));

      expect(reparsed.issues).toEqual([]);
      expect(contentOf(reparsed.record!.fields)).toEqual(
        contentOf(original.fields),
      );
      // 리더는 직렬화기가 계산하는 자리(00-04, 09, 12-16)를 빼고 같아야 한다
      const strip = (l: string) =>
        l.slice(5, 9) + l.slice(10, 12) + l.slice(17);
      expect(strip(reparsed.record!.leader.raw)).toBe(
        strip(original.leader.raw),
      );
    });
  }
});

describe("parseIso2709", () => {
  const sampleBytes = () =>
    toIso(parseMarcText(SAMPLE_RECORDS[0].text)!.record!);

  it("디렉토리와 구조 정보를 채운다", () => {
    const { record } = parseIso2709(sampleBytes());
    const iso = record!.iso!;
    expect(iso.directory).toHaveLength(record!.fields.length);
    expect(iso.baseAddress).toBe(24 + record!.fields.length * 12 + 1);
    expect(iso.directory[0].span).toEqual({ start: 24, end: 36 });
    expect(
      iso.directory.every((d, i) => d.fieldId === record!.fields[i].id),
    ).toBe(true);
  });

  it("필드·서브필드 span은 바이트 오프셋이다", () => {
    const bytes = sampleBytes();
    const { record } = parseIso2709(bytes);
    const f245 = record!.fields.find((f) => f.tag === "245")!;
    expect(
      decoder.decode(bytes.subarray(f245.span!.start, f245.span!.end)),
    ).toContain("마크 렌즈 입문");

    if (f245.kind !== "data") throw new Error("245는 데이터필드");
    const b = f245.subfields[1];
    const chunk = bytes.subarray(b.span!.start, b.span!.end);
    expect(chunk[0]).toBe(0x1f);
    expect(decoder.decode(chunk.subarray(1))).toBe(
      "b서지 레코드를 읽는 개발자를 위하여 /",
    );
  });

  it("붙여넣은 ISO 2709 문자열·파일 바이트 둘 다 읽는다", () => {
    const bytes = sampleBytes();
    expect(parseMarcText(decoder.decode(bytes))!.format).toBe("iso2709");
    expect(parseMarcBytes(bytes)!.record!.fields).toHaveLength(13);
  });

  it("텍스트 파일 바이트는 텍스트 파서로 보낸다", () => {
    const result = parseMarcBytes(encoder.encode(SAMPLE_RECORDS[2].text));
    expect(result!.format).toBe("mrk");
  });

  it("리더보다 짧으면 오류", () => {
    const { record, issues } = parseIso2709(encoder.encode("00100nam"));
    expect(record).toBeNull();
    expect(issues[0].code).toBe("TOO_SHORT");
  });

  it("리더의 레코드 길이가 실제와 다르면 경고", () => {
    const bytes = sampleBytes().slice();
    bytes.set(encoder.encode("99999"), 0);
    const codes = parseIso2709(bytes).issues.map((i) => i.code);
    expect(codes).toContain("RECORD_LENGTH_MISMATCH");
  });

  it("디렉토리가 범위 밖을 가리키면 그 필드만 건너뛴다", () => {
    const bytes = sampleBytes().slice();
    // 첫 디렉토리 항목(001)의 시작위치를 엉뚱한 값으로
    bytes.set(encoder.encode("90000"), 24 + 7);
    const { record, issues } = parseIso2709(bytes);
    expect(issues.map((i) => i.code)).toContain("FIELD_OUT_OF_RANGE");
    expect(record!.fields).toHaveLength(12);
  });

  it("UTF-8이 아닌 바이트가 있으면 경고하고 계속 읽는다", () => {
    const bytes = sampleBytes().slice();
    const { record } = parseIso2709(bytes);
    const f245 = record!.fields.find((f) => f.tag === "245")!;
    bytes[f245.span!.start + 5] = 0xff; // 한글 바이트 하나를 망가뜨림
    const broken = parseIso2709(bytes);
    expect(broken.issues.map((i) => i.code)).toContain("ENCODING");
    expect(broken.record!.fields).toHaveLength(13);
  });

  it("레코드가 여러 건이면 첫 번째만 읽고 알려준다", () => {
    const one = sampleBytes();
    const two = new Uint8Array(one.length * 2);
    two.set(one, 0);
    two.set(one, one.length);
    const { record, issues } = parseIso2709(two);
    expect(issues.map((i) => i.code)).toContain("MULTIPLE_RECORDS");
    expect(record!.iso!.totalBytes).toBe(one.length);
  });
});
