import { describe, expect, it } from "vitest";
import { SAMPLE_RECORDS } from "@/data/samples";
import { parseIso2709, parseMarcText } from "@/core/parsers";
import { serializeIso2709 } from "@/core/serializers";
import { base64ToBytes } from "@/lib/base64";
import {
  createHistoryEntry,
  MAX_HISTORY,
  parseHistory,
  upsertEntry,
  type HistoryEntry,
} from "./index";

const entry = (id: string, data = `data-${id}`): HistoryEntry => ({
  id,
  title: id,
  sourceLabel: null,
  format: "kormarc-text",
  kind: "text",
  data,
  size: data.length,
  savedAt: 0,
});

describe("upsertEntry", () => {
  it("새 항목은 맨 앞에, 최대 개수를 넘으면 오래된 것부터 빠진다", () => {
    let list: HistoryEntry[] = [];
    for (let i = 0; i < MAX_HISTORY + 2; i++)
      list = upsertEntry(list, entry(`e${i}`));
    expect(list).toHaveLength(MAX_HISTORY);
    expect(list[0].id).toBe(`e${MAX_HISTORY + 1}`);
    expect(list.at(-1)!.id).toBe("e2");
  });

  it("같은 세션은 갱신하고, 내용이 같은 항목은 하나로 합친다", () => {
    let list = [entry("a"), entry("b")];
    list = upsertEntry(list, entry("b", "고친 내용"));
    expect(list.map((e) => [e.id, e.data])).toEqual([
      ["b", "고친 내용"],
      ["a", "data-a"],
    ]);
    list = upsertEntry(list, entry("c", "data-a"));
    expect(list.map((e) => e.id)).toEqual(["c", "b"]);
  });
});

describe("parseHistory", () => {
  it("망가진 값은 버리고 올바른 항목만 남긴다", () => {
    expect(parseHistory(null)).toEqual([]);
    expect(parseHistory("{망가진 JSON")).toEqual([]);
    expect(
      parseHistory(JSON.stringify([entry("ok"), { id: 1 }, null])),
    ).toEqual([entry("ok")]);
  });
});

describe("createHistoryEntry", () => {
  it("텍스트 입력은 텍스트 그대로, 서명을 제목으로", () => {
    const text = SAMPLE_RECORDS[0].text;
    const e = createHistoryEntry(
      {
        sessionId: "s1",
        text,
        file: null,
        isoBytes: null,
        result: parseMarcText(text),
        sourceLabel: null,
      },
      123,
    )!;
    expect(e).toMatchObject({
      id: "s1",
      kind: "text",
      format: "kormarc-text",
      data: text,
      savedAt: 123,
    });
    expect(e.title).toBe("마크 렌즈 입문");
  });

  it("ISO 2709 파일은 바이트를 base64로 저장하고 그대로 되살린다", () => {
    const bytes = serializeIso2709(
      parseMarcText(SAMPLE_RECORDS[1].text)!.record!,
    ).bytes!;
    const e = createHistoryEntry({
      sessionId: "s2",
      text: "",
      file: { name: "record.mrc" },
      isoBytes: bytes,
      result: parseIso2709(bytes),
      sourceLabel: "record.mrc",
    })!;
    expect(e.kind).toBe("iso");
    expect(e.size).toBe(bytes.length);
    expect(base64ToBytes(e.data)).toEqual(bytes);
  });

  it("레코드로 읽히지 않으면 남기지 않는다", () => {
    expect(
      createHistoryEntry({
        sessionId: "s3",
        text: "hello",
        file: null,
        isoBytes: null,
        result: null,
        sourceLabel: null,
      }),
    ).toBeNull();
  });
});
