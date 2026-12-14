import { useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";
import { buildByteMap, buildIsoView } from "@/core/iso/isoView";
import type { ParseResult } from "@/core/marc/types";
import { useRecordStore } from "@/store/recordStore";
import { DirectoryTable } from "./DirectoryTable";
import { HexDump } from "./HexDump";
import { StructureBar } from "./StructureBar";
import {
  LEGEND_ROLES,
  LEGEND_SAMPLES,
  ROLE_LABELS,
  ROLE_STYLES,
} from "./byteStyles";

export function StructurePanel({ result }: { result: ParseResult }) {
  const isoBytes = useRecordStore((s) => s.isoBytes);
  const view = useMemo(
    () => buildIsoView(result, isoBytes),
    [result, isoBytes],
  );
  const map = useMemo(() => (view ? buildByteMap(view) : null), [view]);
  // 원래 ISO 2709로 들어온 레코드면 처음부터 펼치고, 텍스트면 접어 둔다
  const [open, setOpen] = useState(result.format === "iso2709");

  if (!view || !map) return null;

  return (
    <section
      aria-label="ISO 2709 구조"
      className="rounded-2xl border border-border bg-surface p-4"
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 text-left"
      >
        <span className="flex items-center gap-2">
          <ChevronRight
            className={`size-4 text-muted transition-transform ${open ? "rotate-90" : ""}`}
            aria-hidden="true"
          />
          <h3 className="text-sm font-semibold">ISO 2709 구조</h3>
          <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted">
            {view.converted
              ? "텍스트를 ISO 2709로 바꿔 본 모습"
              : "원본 파일 바이트"}
          </span>
        </span>
        <span className="font-mono text-xs text-muted">
          {view.bytes.length.toLocaleString()}B
        </span>
      </button>

      {open && (
        <div className="mt-4">
          <StructureBar view={view} />

          <h4 className="mb-2 text-xs font-semibold text-muted">
            디렉토리 — 필드마다 "어디에, 몇 바이트"인지 적어 둔 목차
          </h4>
          <DirectoryTable view={view} />

          <h4 className="mt-4 mb-2 text-xs font-semibold text-muted">
            바이트 덤프 — 항목을 클릭하면 같은 필드가 함께 강조돼요
          </h4>
          <div className="mb-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
            {LEGEND_ROLES.map((role) => (
              <span key={role} className="flex items-center gap-1">
                <span
                  className={`inline-block rounded px-1 font-mono ${ROLE_STYLES[role]}`}
                >
                  {LEGEND_SAMPLES[role]}
                </span>
                <span className="text-muted">{ROLE_LABELS[role]}</span>
              </span>
            ))}
            <span className="text-muted">
              · = 한글 등 멀티바이트 글자 조각 (UTF-8 한글 1자 = 3바이트)
            </span>
          </div>
          <HexDump view={view} map={map} />
        </div>
      )}
    </section>
  );
}
