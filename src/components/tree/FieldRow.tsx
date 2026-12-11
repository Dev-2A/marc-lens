import { ChevronRight } from "lucide-react";
import { getFieldGroup } from "@/core/marc/fieldGroups";
import { displayIndicator } from "@/core/marc/record";
import type { MarcField } from "@/core/marc/types";
import { VisibleText } from "@/components/common/VisibleText";

interface Props {
  field: MarcField;
  selected: boolean;
  expanded: boolean;
  onSelect: () => void;
  onToggle: () => void;
}

/** 지시기호 한 자리를 작은 칸으로 */
function IndicatorBox({ value, label }: { value: string; label: string }) {
  return (
    <span
      title={label}
      className="inline-flex size-5 items-center justify-center rounded border border-border bg-bg font-mono text-xs"
    >
      <span className={value === " " ? "text-muted/60" : ""}>
        {displayIndicator(value)}
      </span>
    </span>
  );
}

/** 서브필드 식별기호 배지 (▼a) */
function CodeBadge({ code }: { code: string }) {
  return (
    <span className="mr-1 rounded bg-accent-soft px-1 font-mono text-xs font-bold text-accent">
      ▼{code}
    </span>
  );
}

export function FieldRow({
  field,
  selected,
  expanded,
  onSelect,
  onToggle,
}: Props) {
  const group = getFieldGroup(field.tag);
  const isData = field.kind === "data";

  return (
    <li
      data-field-id={field.id}
      className={`rounded-lg border-l-4 ${group.borderClass} transition ${
        selected ? "bg-accent-soft ring-1 ring-accent" : "hover:bg-surface-2"
      }`}
    >
      <div className="flex items-start gap-1 py-1.5 pr-2 pl-1">
        {/* 펼치기 버튼 (데이터필드만) */}
        {isData ? (
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            aria-label={`${field.tag} 필드 ${expanded ? "접기" : "펼치기"}`}
            className="mt-0.5 rounded p-0.5 text-muted hover:text-text"
          >
            <ChevronRight
              className={`size-4 transition-transform ${expanded ? "rotate-90" : ""}`}
            />
          </button>
        ) : (
          <span className="w-5 shrink-0" />
        )}

        <button
          type="button"
          onClick={onSelect}
          aria-current={selected ? "true" : undefined}
          className="flex min-w-0 flex-1 items-start gap-2 text-left"
        >
          <span
            className={`w-9 shrink-0 font-mono text-sm font-bold ${group.textClass}`}
          >
            {field.tag}
          </span>

          {field.kind === "control" ? (
            <VisibleText
              value={field.value}
              className="min-w-0 overflow-x-auto text-sm"
            />
          ) : (
            <>
              <span className="flex shrink-0 gap-0.5">
                <IndicatorBox value={field.ind1} label="제1지시기호" />
                <IndicatorBox value={field.ind2} label="제2지시기호" />
              </span>
              {/* 접혀 있을 때는 한 줄 요약 */}
              {!expanded && (
                <span className="min-w-0 truncate text-sm">
                  {field.subfields.map((sf, i) => (
                    <span key={i}>
                      <CodeBadge code={sf.code} />
                      <span className="mr-1">{sf.value}</span>
                    </span>
                  ))}
                </span>
              )}
            </>
          )}
        </button>
      </div>

      {/* 펼쳤을 때: 서브필드를 한 줄씩 */}
      {field.kind === "data" && expanded && (
        <ul className="ml-16 space-y-1 pr-2 pb-2">
          {field.subfields.map((sf, i) => (
            <li key={i} className="flex items-start gap-1 text-sm">
              <CodeBadge code={sf.code} />
              <span className="min-w-0 wrap-break-word">{sf.value}</span>
            </li>
          ))}
          {field.subfields.length === 0 && (
            <li className="text-xs text-muted">(서브필드 없음)</li>
          )}
        </ul>
      )}
    </li>
  );
}
