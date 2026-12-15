import { base64UrlToBytes, bytesToBase64Url } from "./base64";

/**
 * URL 공유
 *
 * 레코드 텍스트를 deflate로 압축해 base64url로 바꾼 뒤 주소의 # 뒤에 붙인다.
 *   https://dev-2a.github.io/marc-lens/#r=1.<압축 데이터>
 *
 * - # 뒤(해시)는 서버로 전송되지 않아서 레코드 내용이 어디에도 저장되지 않는다
 * - 맨 앞의 "1."은 형식 버전 (나중에 방식을 바꿔도 옛 링크를 구분할 수 있게)
 */
const HASH_KEY = "r";
const VERSION = "1";

/** 이 길이를 넘으면 메신저 등에서 주소가 잘릴 수 있어 경고한다 */
export const SHARE_URL_SOFT_LIMIT = 8000;

async function pipe(
  bytes: Uint8Array,
  stream: CompressionStream | DecompressionStream,
): Promise<Uint8Array> {
  const body = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(body).arrayBuffer());
}

/** 텍스트 → 공유 토큰 ("1.xxxx") */
export async function encodeShareToken(text: string): Promise<string> {
  const compressed = await pipe(
    new TextEncoder().encode(text),
    new CompressionStream("deflate-raw"),
  );
  return `${VERSION}.${bytesToBase64Url(compressed)}`;
}

/** 공유 토큰 → 텍스트. 망가진 토큰이면 null */
export async function decodeShareToken(token: string): Promise<string | null> {
  const [version, data] = token.split(".", 2);
  if (version !== VERSION || !data) return null;
  const bytes = base64UrlToBytes(data);
  if (!bytes) return null;
  try {
    const raw = await pipe(bytes, new DecompressionStream("deflate-raw"));
    return new TextDecoder("utf-8", { fatal: true }).decode(raw);
  } catch {
    return null;
  }
}

/**
 * location.hash("#r=1.xxx")에서 토큰만 꺼낸다.
 * - r= 자체가 없으면 null (공유 링크가 아님)
 * - "#r=" 처럼 값이 비어 있으면 "" (공유 링크인데 망가진 것 → 손상 안내 대상)
 */
export function readShareToken(hash: string): string | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  return params.has(HASH_KEY) ? (params.get(HASH_KEY) ?? "") : null;
}

/** 현재 주소(해시 제외) + 공유 토큰 */
export async function buildShareUrl(
  text: string,
  baseUrl: string,
): Promise<string> {
  const base = baseUrl.split("#")[0];
  return `${base}#${HASH_KEY}=${await encodeShareToken(text)}`;
}
