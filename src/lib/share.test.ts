import { describe, expect, it } from "vitest";
import { SAMPLE_RECORDS } from "@/data/samples";
import { base64UrlToBytes, bytesToBase64Url } from "./base64";
import {
  buildShareUrl,
  decodeShareToken,
  encodeShareToken,
  readShareToken,
} from "./share";

describe("base64url", () => {
  it("바이트를 URL에 안전한 문자로 바꾸고 되돌린다", () => {
    const bytes = new Uint8Array([0, 251, 255, 62, 63, 1]);
    const encoded = bytesToBase64Url(bytes);
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(base64UrlToBytes(encoded)).toEqual(bytes);
    expect(base64UrlToBytes("잘못된 값!")).toBeNull();
  });
});

describe("URL 공유", () => {
  it("한글·▼·▲가 든 레코드도 그대로 왕복한다", async () => {
    for (const sample of SAMPLE_RECORDS) {
      const token = await encodeShareToken(sample.text);
      expect(token.startsWith("1.")).toBe(true);
      expect(await decodeShareToken(token)).toBe(sample.text);
    }
  });

  it("압축 덕분에 원문을 그냥 인코딩할 때보다 짧다", async () => {
    const text = SAMPLE_RECORDS[1].text;
    const token = await encodeShareToken(text);
    expect(token.length).toBeLessThan(encodeURIComponent(text).length / 2);
  });

  it("주소를 만들고 해시에서 토큰을 다시 읽는다", async () => {
    const url = await buildShareUrl(
      "LDR 00000nam  2200000 c 4500",
      "https://example.com/marc-lens/#old",
    );
    const { hash, pathname } = new URL(url);
    expect(pathname).toBe("/marc-lens/");
    const token = readShareToken(hash)!;
    expect(await decodeShareToken(token)).toBe("LDR 00000nam  2200000 c 4500");
  });

  it("망가진 토큰은 null", async () => {
    expect(await decodeShareToken("1.AAAA")).toBeNull();
    expect(await decodeShareToken("9.abc")).toBeNull();
    expect(await decodeShareToken("nonsense")).toBeNull();
    expect(readShareToken("#other=1")).toBeNull();
  });

  it('"#r=" 처럼 값이 비어 있으면 빈 토큰 → 손상으로 처리된다', async () => {
    expect(readShareToken("#r=")).toBe("");
    expect(await decodeShareToken("")).toBeNull();
  });
});
