import { useEffect, useRef, useState } from "react";
import { FileDigit, FileText, History, Trash2, X } from "lucide-react";
import { FORMAT_LABELS } from "@/core/marc/formatLabels";
import type { HistoryEntry } from "@/core/history";
import { base64ToBytes } from "@/lib/base64";
import { formatRelativeTime } from "@/lib/time";
import { useHistoryStore } from "@/store/historyStore";
import { useRecordStore } from "@/store/recordStore";

/** 입력 패널 툴바의 "최근" 버튼 + 펼침 목록 */
export function HistoryMenu() {
  const entries = useHistoryStore((s) => s.entries);
  const remove = useHistoryStore((s) => s.remove);
  const clearAll = useHistoryStore((s) => s.clearAll);
  const loadText = useRecordStore((s) => s.loadText);
  const loadBytes = useRecordStore((s) => s.loadBytes);

  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // 열려 있을 때만: 바깥 클릭·Esc로 닫기
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const restore = (entry: HistoryEntry) => {
    const label = entry.sourceLabel ?? entry.title;
    if (entry.kind === "iso") {
      const bytes = base64ToBytes(entry.data);
      if (bytes) loadBytes(bytes, label);
    } else {
      loadText(entry.data, label);
    }
    setOpen(false);
  };

  // 펼칠 때 기준 시각 (렌더 중 Date.now()를 부르지 않도록 여는 순간에 고정)
  const [now, setNow] = useState(0);
  const toggle = () => {
    setNow(Date.now());
    setOpen((v) => !v);
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-haspopup="true"
        aria-controls="history-menu"
        className="flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-muted transition hover:bg-surface-2 hover:text-text"
      >
        <History className="size-3.5" aria-hidden="true" />
        최근
        {entries.length > 0 && (
          <span className="rounded-full bg-accent-soft px-1.5 text-[10px] font-semibold text-accent">
            {entries.length}
          </span>
        )}
      </button>

      {open && (
        <div
          id="history-menu"
          className="fixed inset-x-4 z-30 mt-1 rounded-xl border border-border bg-surface p-2 shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:w-80"
        >
          <div className="mb-1 flex items-center justify-between px-1">
            <p className="text-xs font-semibold">최근 기록</p>
            {entries.length > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-muted hover:bg-surface-2 hover:text-grp-6"
              >
                <Trash2 className="size-3" aria-hidden="true" />
                모두 지우기
              </button>
            )}
          </div>

          {entries.length === 0 ? (
            <p className="px-2 py-4 text-center text-xs leading-5 text-muted">
              아직 기록이 없어요.
              <br />
              레코드를 붙여넣거나 파일을 열면 이 브라우저에 자동으로 남아요.
            </p>
          ) : (
            <ul className="max-h-80 space-y-0.5 overflow-auto">
              {entries.map((entry) => {
                const Icon = entry.kind === "iso" ? FileDigit : FileText;
                return (
                  <li
                    key={entry.id}
                    className="group flex items-center gap-1 rounded-lg hover:bg-surface-2"
                  >
                    <button
                      type="button"
                      onClick={() => restore(entry)}
                      className="flex min-w-0 flex-1 items-start gap-2 px-2 py-1.5 text-left"
                    >
                      <Icon
                        className="mt-0.5 size-4 shrink-0 text-accent"
                        aria-hidden="true"
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">
                          {entry.title}
                        </span>
                        <span className="block truncate text-[11px] text-muted">
                          {FORMAT_LABELS[entry.format]} ·{" "}
                          {formatRelativeTime(entry.savedAt, now)}
                          {entry.sourceLabel &&
                            entry.sourceLabel !== entry.title &&
                            ` · ${entry.sourceLabel}`}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(entry.id)}
                      aria-label={`${entry.title} 기록 지우기`}
                      className="mr-1 rounded p-1 text-muted opacity-0 transition group-hover:opacity-100 hover:text-grp-6 focus:opacity-100"
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-1 border-t border-border px-1 pt-1.5 text-[10px] text-muted">
            이 브라우저에만 저장돼요 · 최대 10건
          </p>
        </div>
      )}
    </div>
  );
}
