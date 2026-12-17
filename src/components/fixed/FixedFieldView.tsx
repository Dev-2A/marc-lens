import { useState } from "react";
import { VISIBLE_BLANK } from "@/core/marc/constants";
import type { PositionReading, PositionStatus } from "@/core/dictionary";

const STATUS_TEXT: Record<PositionStatus, string> = {
  ok: "text-text",
  auto: "text-muted",
  info: "text-accent",
  warn: "text-grp-6",
};

/** 자리 범위 표기: 6 → "06", 7~10 → "07-10" */
const pos = (r: PositionReading) =>
  r.start === r.end
    ? String(r.start).padStart(2, "0")
    : `${String(r.start).padStart(2, "0")}-${String(r.end).padStart(2, "0")}`;

/**
 * 고정길이 문자열을 한 글자씩 칸으로 보여주고, 아래에 자리별 해석표를 붙인다.
 * 칸이나 표의 행에 마우스를 올리면 같은 구간이 서로 강조된다.
 */
export function FixedFieldView({
  raw,
  rows,
}: {
  raw: string;
  rows: PositionReading[];
}) {
  const [hovered, setHovered] = useState<number | null>(null);

  /** 글자 위치 → 해석 행 번호 */
  const rowIndexAt = (i: number) =>
    rows.findIndex((r) => i >= r.start && i <= r.end);

  return (
    <div>
      {/* ── 글자 칸 ── */}
      <div
        className="mb-4 flex flex-wrap gap-y-2"
        role="img"
        aria-label={`고정길이 값: ${raw}`}
      >
        {Array.from(raw).map((ch, i) => {
          const rowIndex = rowIndexAt(i);
          const row = rows[rowIndex];
          const isHovered = hovered !== null && hovered === rowIndex;
          const isStart = row?.start === i;
          // 구간마다 배경을 번갈아 칠해서 경계가 보이게
          const tone = rowIndex % 2 === 0 ? "bg-surface-2" : "bg-bg";
          return (
            <div
              key={i}
              onMouseEnter={() => setHovered(rowIndex)}
              onMouseLeave={() => setHovered(null)}
              className={`flex w-7 flex-col items-center ${isStart ? "ml-1" : ""}`}
            >
              <span className="font-mono text-[10px] text-muted">
                {String(i).padStart(2, "0")}
              </span>
              <span
                className={`flex h-7 w-full items-center justify-center border-y font-mono text-sm transition ${
                  isHovered
                    ? "border-accent bg-accent-soft text-accent"
                    : `border-border ${tone}`
                } ${isStart ? "rounded-l-md border-l" : ""} ${row?.end === i ? "rounded-r-md border-r" : ""} ${
                  row?.status === "warn" && !isHovered ? "text-grp-6" : ""
                }`}
              >
                {ch === " " ? (
                  <span className="text-muted/50">{VISIBLE_BLANK}</span>
                ) : (
                  ch
                )}
              </span>
            </div>
          );
        })}
      </div>

      {/* ── 자리별 해석표 ──
          넓은 화면: 4칸 표 / 좁은 화면(sm 미만): 한 행을 두 줄로 (자리·요소·값 → 아래에 풀이) */}
      <table className="w-full text-sm">
        <thead className="hidden sm:table-header-group">
          <tr className="border-b border-border text-left text-xs text-muted">
            <th className="w-16 py-1 font-medium">자리</th>
            <th className="w-40 py-1 font-medium">요소</th>
            <th className="w-16 py-1 font-medium">값</th>
            <th className="py-1 font-medium">풀이</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr
              key={r.start}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              className={`grid grid-cols-[3.5rem_minmax(0,1fr)_auto] gap-x-2 border-b border-border/60 py-1.5 align-top transition sm:table-row sm:py-0 ${
                hovered === i ? "bg-accent-soft" : ""
              }`}
            >
              <td className="font-mono text-xs text-muted sm:py-1.5">
                {pos(r)}
              </td>
              <td className="sm:py-1.5">{r.name}</td>
              <td className="font-mono whitespace-pre sm:py-1.5">
                {r.value.replaceAll(" ", VISIBLE_BLANK)}
              </td>
              <td
                className={`col-start-2 col-end-4 mt-0.5 sm:mt-0 sm:py-1.5 ${STATUS_TEXT[r.status]}`}
              >
                {r.meaning}
                {r.note && (
                  <p className="mt-0.5 text-xs text-muted">{r.note}</p>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
