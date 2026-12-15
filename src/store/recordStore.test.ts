import { beforeEach, describe, expect, it } from "vitest";
import { SAMPLE_RECORDS } from "@/data/samples";
import { parseMarcText } from "@/core/parsers";
import { serializeIso2709 } from "@/core/serializers";
import { MAX_FILE_SIZE, useRecordStore } from "./recordStore";

const store = () => useRecordStore.getState();

describe("recordStore", () => {
  beforeEach(() => {
    store().clear();
    store().setFormatOption("auto");
  });

  it("샘플을 불러오면 출처와 파싱 결과가 채워진다", () => {
    store().loadSample("kormarc-monograph");
    expect(store().sourceLabel).toBe("샘플 · 국내 단행본");
    expect(store().result!.record!.fields).toHaveLength(13);
    expect(store().edited).toBe(false);
  });

  it("불러온 뒤 텍스트를 고치면 edited 표시, 비우면 결과도 사라진다", () => {
    store().loadSample("marc21-mrk");
    store().setText(store().text + "\n=500  \\\\$aNote.");
    expect(store().edited).toBe(true);
    expect(store().result!.record!.fields).toHaveLength(14);

    store().setText("");
    expect(store().result).toBeNull();
  });

  it("형식을 강제로 바꾸면 다시 파싱한다", () => {
    store().loadSample("kormarc-monograph");
    store().setFormatOption("mrk");
    expect(store().result!.format).toBe("mrk");
    expect(store().result!.issues.some((i) => i.severity === "error")).toBe(
      true,
    );
  });

  it("ISO 2709 파일은 읽기 전용 파일 모드로 불러온다", async () => {
    const record = parseMarcText(SAMPLE_RECORDS[1].text)!.record!;
    const bytes = serializeIso2709(record).bytes!;
    await store().loadFile(new File([bytes as BlobPart], "translation.mrc"));

    expect(store().file).toEqual({
      name: "translation.mrc",
      size: bytes.length,
    });
    expect(store().text).toBe("");
    expect(store().result!.format).toBe("iso2709");
    expect(store().isoBytes).toHaveLength(bytes.length);
  });

  it("텍스트 파일은 입력창으로 불러온다", async () => {
    await store().loadFile(new File([SAMPLE_RECORDS[2].text], "record.mrk"));
    expect(store().file).toBeNull();
    expect(store().text).toBe(SAMPLE_RECORDS[2].text);
    expect(store().result!.format).toBe("mrk");
  });

  it("5MB를 넘는 파일은 거절한다", async () => {
    const big = new File([new Uint8Array(MAX_FILE_SIZE + 1)], "big.mrc");
    await store().loadFile(big);
    expect(store().inputError).toMatch(/너무 커요/);
    expect(store().result).toBeNull();
  });

  it("트리 선택은 매번 nonce를 올리고, 같은 필드의 입력창 선택은 무시한다", () => {
    store().loadSample("kormarc-monograph");
    const before = store().selectionNonce;
    store().selectField("f-3", "tree");
    store().selectField("f-3", "tree");
    expect(store().selectionNonce).toBe(before + 2);

    store().selectField("f-3", "input");
    expect(store().selectionNonce).toBe(before + 2);
    expect(store().selectionSource).toBe("tree");

    store().selectField("f-4", "input");
    expect(store().selectedFieldId).toBe("f-4");
    expect(store().selectionSource).toBe("input");
  });

  it("새 레코드를 불러오면 선택이 초기화된다", () => {
    store().loadSample("kormarc-monograph");
    store().selectField("f-3", "tree");
    store().loadSample("marc21-mrk");
    expect(store().selectedFieldId).toBeNull();
  });

  it("loadText는 새 입력으로 불러온다 (선택·수정 표시 초기화)", () => {
    store().loadSample("kormarc-monograph");
    store().selectField("f-3", "tree");
    store().loadText(SAMPLE_RECORDS[2].text, "record.mrc → .mrk");
    expect(store().sourceLabel).toBe("record.mrc → .mrk");
    expect(store().edited).toBe(false);
    expect(store().selectedFieldId).toBeNull();
    expect(store().result!.format).toBe("mrk");
  });

  it("불러올 때마다 세션 id가 바뀌고, 고치는 동안은 그대로다", () => {
    store().loadSample("kormarc-monograph");
    const first = store().sessionId;
    expect(store().fromSample).toBe(true);
    store().setText(store().text + "\n500    ▼a주기");
    expect(store().sessionId).toBe(first);
    store().loadText(SAMPLE_RECORDS[2].text, "공유 링크");
    expect(store().sessionId).not.toBe(first);
    expect(store().fromSample).toBe(false);
  });

  it("loadBytes는 ISO 2709 바이트를 파일 모드로 연다 (최근 기록 복원)", () => {
    const bytes = serializeIso2709(
      parseMarcText(SAMPLE_RECORDS[0].text)!.record!,
    ).bytes!;
    store().loadBytes(bytes, "record.mrc");
    expect(store().file).toEqual({ name: "record.mrc", size: bytes.length });
    expect(store().result!.format).toBe("iso2709");
  });

  it("clearInputError는 오류 안내만 닫고 레코드는 그대로 둔다", () => {
    store().loadSample("kormarc-monograph");
    useRecordStore.setState({
      inputError: "공유 링크가 손상돼서 레코드를 열지 못했어요.",
    });
    store().clearInputError();
    expect(store().inputError).toBeNull();
    expect(store().result!.record!.fields).toHaveLength(13);
  });
});
