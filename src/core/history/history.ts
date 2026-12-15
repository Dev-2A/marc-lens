import type { ParseResult, SourceFormat } from "@/core/marc/types";
import { getTitleProper } from "@/core/marc/record";
import { bytesToBase64 } from "@/lib/base64";

/**
 * 최근 기록 한 건
 * - kind 'text': 입력창 텍스트를 그대로 저장
 * - kind 'iso' : ISO 2709 파일 바이트를 base64로 저장
 */
export interface HistoryEntry {
  /** 불러오기 세션 id. 같은 세션에서 계속 고치면 같은 항목을 갱신한다 */
  id: string;
  title: string;
  sourceLabel: string | null;
  format: SourceFormat;
  kind: "text" | "iso";
  data: string;
  /** 원본 크기 (문자 수 또는 바이트 수) */
  size: number;
  savedAt: number;
}

export const HISTORY_STORAGE_KEY = "marc-lens-history";
export const MAX_HISTORY = 10;
/** 항목 하나의 최대 저장 크기. localStorage는 보통 5MB라 넉넉히 나눠 쓴다 */
export const MAX_ENTRY_DATA = 200_000;

const FORMATS: SourceFormat[] = ["kormarc-text", "mrk", "iso2709"];

/**
 * 새 항목을 맨 앞에 넣는다.
 * 같은 세션(id)이거나 내용이 완전히 같은 항목은 지우고 새로 올린다.
 */
export function upsertEntry(
  list: HistoryEntry[],
  entry: HistoryEntry,
  max = MAX_HISTORY,
): HistoryEntry[] {
  if (entry.data.length > MAX_ENTRY_DATA) return list;
  const rest = list.filter(
    (e) =>
      e.id !== entry.id && !(e.kind === entry.kind && e.data === entry.data),
  );
  return [entry, ...rest].slice(0, max);
}

function isEntry(value: unknown): value is HistoryEntry {
  if (typeof value !== "object" || value === null) return false;
  const e = value as Record<string, unknown>;
  return (
    typeof e.id === "string" &&
    typeof e.title === "string" &&
    (e.sourceLabel === null || typeof e.sourceLabel === "string") &&
    FORMATS.includes(e.format as SourceFormat) &&
    (e.kind === "text" || e.kind === "iso") &&
    typeof e.data === "string" &&
    typeof e.size === "number" &&
    typeof e.savedAt === "number"
  );
}

/** localStorage 값 → 항목 목록. 망가진 값은 조용히 버린다 */
export function parseHistory(raw: string | null): HistoryEntry[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter(isEntry).slice(0, MAX_HISTORY)
      : [];
  } catch {
    return [];
  }
}

/** 현재 입력 상태 → 최근 기록 항목 (저장할 게 없으면 null) */
export function createHistoryEntry(
  input: {
    sessionId: string;
    text: string;
    file: { name: string } | null;
    isoBytes: Uint8Array | null;
    result: ParseResult | null;
    sourceLabel: string | null;
  },
  now: number = Date.now(),
): HistoryEntry | null {
  const record = input.result?.record;
  if (!input.result || !record) return null;

  const isFile = input.file !== null && input.isoBytes !== null;
  const data = isFile ? bytesToBase64(input.isoBytes!) : input.text;
  if (data.length === 0 || data.length > MAX_ENTRY_DATA) return null;

  return {
    id: input.sessionId,
    title: getTitleProper(record) ?? input.sourceLabel ?? "제목 없는 레코드",
    sourceLabel: input.sourceLabel,
    format: input.result.format,
    kind: isFile ? "iso" : "text",
    data,
    size: isFile ? input.isoBytes!.length : input.text.length,
    savedAt: now,
  };
}
