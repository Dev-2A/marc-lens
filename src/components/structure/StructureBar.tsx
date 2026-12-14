import { LEADER_ID } from "@/core/marc/constants";
import type { IsoView } from "@/core/iso/isoView";
import { useRecordStore } from "@/store/recordStore";

/** 레코드를 리더 | 디렉토리 | 데이터 | RT 네 구간으로 나눠 바이트 비율대로 보여준다 */
export function StructureBar({ view }: { view: IsoView }) {
  const selectField = useRecordStore((s) => s.selectField);
  const iso = view.record.iso!;
  const total = view.bytes.length;
  const dataLength = total - iso.baseAddress - 1;

  const segments = [
    {
      key: "leader",
      label: "리더",
      range: [0, 23],
      bytes: 24,
      className: "bg-accent/20 text-accent",
      onClick: () => selectField(LEADER_ID, "panel"),
    },
    {
      key: "dir",
      label: `디렉토리 ${iso.directory.length}항목`,
      range: [24, iso.baseAddress - 1],
      bytes: iso.baseAddress - 24,
      className: "bg-grp-2/20 text-grp-2",
    },
    {
      key: "data",
      label: `데이터 ${view.record.fields.length}필드`,
      range: [iso.baseAddress, total - 2],
      bytes: dataLength,
      className: "bg-grp-3/20 text-grp-3",
    },
    {
      key: "rt",
      label: "RT",
      range: [total - 1, total - 1],
      bytes: 1,
      className: "bg-grp-6/20 text-grp-6",
    },
  ];

  return (
    <div className="mb-4">
      <div className="flex h-12 overflow-hidden rounded-lg border border-border text-xs">
        {segments.map((s) => {
          const content = (
            <>
              <span className="truncate font-semibold">{s.label}</span>
              <span className="truncate font-mono opacity-80">{s.bytes}B</span>
            </>
          );
          const className = `flex min-w-10 flex-col items-center justify-center px-1 ${s.className}`;
          const style = { flexGrow: s.bytes, flexBasis: 0 };
          return s.onClick ? (
            <button
              key={s.key}
              type="button"
              onClick={s.onClick}
              style={style}
              className={`${className} hover:brightness-95`}
            >
              {content}
            </button>
          ) : (
            <div key={s.key} style={style} className={className}>
              {content}
            </div>
          );
        })}
      </div>
      <div className="mt-1 flex justify-between font-mono text-[10px] text-muted">
        <span>0</span>
        <span>기본번지 {iso.baseAddress}</span>
        <span>{total - 1}</span>
      </div>
    </div>
  );
}
