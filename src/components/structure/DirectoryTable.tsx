import type { IsoView } from "@/core/iso/isoView";
import { getFieldGroup } from "@/core/marc/fieldGroups";
import { lookupField } from "@/core/dictionary";
import { useRecordStore } from "@/store/recordStore";

/**
 * 디렉토리 항목 = 태그(3) + 필드 길이(4) + 시작위치(5).
 * 시작위치는 "기본번지로부터의 거리"라서, 실제 위치 = 기본번지 + 시작위치.
 */
export function DirectoryTable({ view }: { view: IsoView }) {
  const selectedFieldId = useRecordStore((s) => s.selectedFieldId);
  const selectField = useRecordStore((s) => s.selectField);
  const iso = view.record.iso!;

  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="디렉토리 표"
      className="max-h-80 overflow-auto rounded-lg border border-border"
    >
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-surface">
          <tr className="border-b border-border text-left text-xs text-muted">
            <th className="px-2 py-1.5 font-medium">
              디렉토리 항목 (12바이트)
            </th>
            <th className="px-2 py-1.5 font-medium">필드</th>
            <th className="px-2 py-1.5 text-right font-medium">길이</th>
            <th className="px-2 py-1.5 text-right font-medium">실제 위치</th>
          </tr>
        </thead>
        <tbody>
          {iso.directory.map((entry) => {
            const group = getFieldGroup(entry.tag);
            const absStart = iso.baseAddress + entry.start;
            const selected = selectedFieldId === entry.fieldId;
            return (
              <tr
                key={entry.fieldId}
                onClick={() => selectField(entry.fieldId, "panel")}
                aria-selected={selected}
                className={`cursor-pointer border-b border-border/60 transition ${
                  selected ? "bg-accent-soft" : "hover:bg-surface-2"
                }`}
              >
                <td className="px-2 py-1 font-mono whitespace-nowrap">
                  <span className={`font-bold ${group.textClass}`}>
                    {entry.tag}
                  </span>
                  <span className="mx-1 text-grp-3">
                    {String(entry.length).padStart(4, "0")}
                  </span>
                  <span className="text-grp-7">
                    {String(entry.start).padStart(5, "0")}
                  </span>
                </td>
                <td className="px-2 py-1 text-xs text-muted">
                  {lookupField(entry.tag)?.name ?? "-"}
                </td>
                <td className="px-2 py-1 text-right font-mono text-xs">
                  {entry.length}B
                </td>
                <td className="px-2 py-1 text-right font-mono text-xs whitespace-nowrap">
                  {iso.baseAddress}+{entry.start} = <b>{absStart}</b>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="border-t border-border px-2 py-1.5 text-xs text-muted">
        <span className="font-mono text-grp-3">길이</span>는 필드 종단기호까지
        포함한 바이트 수, <span className="font-mono text-grp-7">시작위치</span>
        는 기본번지({iso.baseAddress})로부터의 거리예요.
      </p>
    </div>
  );
}
