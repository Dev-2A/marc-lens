import { describe, expect, it } from "vitest";
import { SAMPLE_RECORDS } from "@/data/samples";
import { parseIso2709, parseMarcText } from "@/core/parsers";
import { serializeIso2709 } from "@/core/serializers";
import { buildByteMap, buildIsoView, byteGlyph } from "./isoView";

const textResult = () => parseMarcText(SAMPLE_RECORDS[0].text)!;

describe("buildIsoView", () => {
  it("텍스트 레코드는 ISO 2709로 변환해서 보여주고, 필드 id 순서가 원본과 같다", () => {
    const result = textResult();
    const view = buildIsoView(result, null)!;
    expect(view.converted).toBe(true);
    expect(view.record.fields.map((f) => f.id)).toEqual(
      result.record!.fields.map((f) => f.id),
    );
    expect(view.bytes.length).toBe(view.record.iso!.totalBytes);
  });

  it("ISO 2709 입력은 원본 바이트를 그대로 쓴다", () => {
    const bytes = serializeIso2709(textResult().record!).bytes!;
    const view = buildIsoView(parseIso2709(bytes), bytes)!;
    expect(view.converted).toBe(false);
    expect(view.bytes).toEqual(bytes);
  });

  it("레코드가 여러 건인 파일은 첫 레코드 범위만 보여준다", () => {
    const one = serializeIso2709(textResult().record!).bytes!;
    const two = new Uint8Array(one.length * 2);
    two.set(one, 0);
    two.set(one, one.length);
    const view = buildIsoView(parseIso2709(two), two)!;
    expect(view.bytes.length).toBe(one.length);
  });
});

describe("buildByteMap", () => {
  const view = buildIsoView(textResult(), null)!;
  const { roles, owners } = buildByteMap(view);
  const iso = view.record.iso!;

  it("리더·디렉토리·종단기호 위치를 정확히 표시한다", () => {
    expect(roles.slice(0, 24).every((r) => r === "leader")).toBe(true);
    expect(roles[24]).toBe("directory");
    expect(roles[iso.baseAddress - 1]).toBe("directory-end");
    expect(roles[roles.length - 1]).toBe("record-terminator");
    expect(roles.includes("unknown")).toBe(false);
  });

  it("디렉토리 항목과 필드 데이터가 같은 필드 id를 가리킨다", () => {
    const f245 = view.record.fields.find((f) => f.tag === "245")!;
    const entry = iso.directory.find((d) => d.fieldId === f245.id)!;
    expect(owners[entry.span.start]).toBe(f245.id);
    expect(owners[f245.span!.start]).toBe(f245.id);
    // 데이터필드: 지시기호 2바이트 → US → 식별기호
    expect(roles.slice(f245.span!.start, f245.span!.start + 4)).toEqual([
      "indicator",
      "indicator",
      "subfield-delimiter",
      "subfield-code",
    ]);
    expect(roles[f245.span!.end - 1]).toBe("field-terminator");
  });
});

describe("byteGlyph", () => {
  it("구분 기호·공백·멀티바이트를 기호로 보여준다", () => {
    expect([0x1d, 0x1e, 0x1f, 0x20, 0x41, 0xea, 0x07].map(byteGlyph)).toEqual([
      "␝",
      "␞",
      "␟",
      "␣",
      "A",
      "·",
      ".",
    ]);
  });
});
