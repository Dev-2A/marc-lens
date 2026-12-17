import { useEffect, useRef } from "react";
import { byteGlyph, type ByteMap, type IsoView } from "@/core/iso/isoView";
import { LEADER_ID } from "@/core/marc/constants";
import { useRecordStore } from "@/store/recordStore";
import { ROLE_LABELS, ROLE_STYLES } from "./byteStyles";

const BYTES_PER_ROW = 16;
/** 너무 큰 레코드는 앞부분만 (MARC 레코드 1건은 보통 1~2KB) */
const MAX_BYTES = 4096;

const hex = (n: number, width = 2) =>
  n.toString(16).toUpperCase().padStart(width, "0");

export function HexDump({ view, map }: { view: IsoView; map: ByteMap }) {
  const selectedFieldId = useRecordStore((s) => s.selectedFieldId);
  const selectionNonce = useRecordStore((s) => s.selectionNonce);
  const selectField = useRecordStore((s) => s.selectField);
  const containerRef = useRef<HTMLDivElement>(null);

  const shown = view.bytes.subarray(0, MAX_BYTES);
  const rowCount = Math.ceil(shown.length / BYTES_PER_ROW);
  const tagOf = (id: string | null) =>
    id === LEADER_ID
      ? "리더"
      : view.record.fields.find((f) => f.id === id)?.tag;

  // 선택된 필드의 첫 바이트가 보이도록 덤프 영역만 스크롤 (페이지 전체는 움직이지 않음)
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !selectedFieldId) return;
    const first = map.owners.findIndex(
      (o, i) => o === selectedFieldId && map.roles[i] !== "directory",
    );
    if (first < 0) return;
    const row = container.querySelector<HTMLElement>(
      `[data-row="${Math.floor(first / BYTES_PER_ROW)}"]`,
    );
    if (row) container.scrollTop = row.offsetTop - container.clientHeight / 3;
  }, [selectedFieldId, selectionNonce, map]);

  const cellClass = (i: number) => {
    const selected =
      selectedFieldId !== null && map.owners[i] === selectedFieldId;
    return `${ROLE_STYLES[map.roles[i]]} ${selected ? "outline outline-1 -outline-offset-1 outline-accent bg-accent-soft!" : ""}`;
  };

  const titleOf = (i: number) => {
    const tag = tagOf(map.owners[i]);
    return `오프셋 ${i} (0x${hex(i, 4)}) · 0x${hex(view.bytes[i])} · ${ROLE_LABELS[map.roles[i]]}${tag ? ` · ${tag}` : ""}`;
  };

  const onPick = (i: number) => {
    const owner = map.owners[i];
    if (owner) selectField(owner, "panel");
  };

  return (
    <div>
      <div
        ref={containerRef}
        tabIndex={0}
        role="region"
        aria-label="16진수 덤프"
        className="relative max-h-96 overflow-auto rounded-lg border border-border bg-bg p-2 font-mono text-xs leading-6"
      >
        {Array.from({ length: rowCount }, (_, r) => {
          const start = r * BYTES_PER_ROW;
          const indexes = Array.from(
            { length: Math.min(BYTES_PER_ROW, shown.length - start) },
            (_, k) => start + k,
          );
          return (
            <div key={r} data-row={r} className="flex gap-3 whitespace-nowrap">
              <span className="w-12 shrink-0 text-muted">{hex(start, 4)}</span>
              <span className="flex">
                {indexes.map((i) => (
                  <button
                    key={i}
                    type="button"
                    tabIndex={-1}
                    title={titleOf(i)}
                    onClick={() => onPick(i)}
                    className={`w-6 text-center ${i % 8 === 0 && i % 16 !== 0 ? "ml-1.5" : ""} ${cellClass(i)}`}
                  >
                    {hex(shown[i])}
                  </button>
                ))}
              </span>
              <span className="flex border-l border-border pl-3">
                {indexes.map((i) => (
                  <button
                    key={i}
                    type="button"
                    tabIndex={-1}
                    title={titleOf(i)}
                    onClick={() => onPick(i)}
                    className={`w-3.5 text-center ${cellClass(i)}`}
                  >
                    {byteGlyph(shown[i])}
                  </button>
                ))}
              </span>
            </div>
          );
        })}
      </div>
      {view.bytes.length > MAX_BYTES && (
        <p className="mt-1 text-xs text-muted">
          앞 {MAX_BYTES.toLocaleString()}바이트만 보여줘요. (전체{" "}
          {view.bytes.length.toLocaleString()}바이트)
        </p>
      )}
    </div>
  );
}
