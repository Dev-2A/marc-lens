import { SEVERITY_LABELS, SEVERITY_ORDER } from "@/core/marc/formatLabels";
import type { MarcIssue } from "@/core/marc/types";
import { SEVERITY_COLORS, SEVERITY_ICONS } from "./severityStyles";

interface Props {
  issues: MarcIssue[];
  /** 문제와 연결된 필드의 표시 이름 (예: "245", "리더") */
  labelOf?: (fieldId: string) => string | undefined;
  /** 필드와 연결된 문제를 클릭했을 때 */
  onPick?: (fieldId: string) => void;
}

/** 문제 목록. 필드와 연결된 문제는 버튼이 되어 클릭하면 그 필드로 이동한다 */
export function IssueList({ issues, labelOf, onPick }: Props) {
  if (issues.length === 0) return null;
  const sorted = [...issues].sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity],
  );

  return (
    <ul className="space-y-1">
      {sorted.map((issue, i) => {
        const Icon = SEVERITY_ICONS[issue.severity];
        const label = issue.fieldId ? labelOf?.(issue.fieldId) : undefined;
        const body = (
          <>
            <Icon
              className={`mt-0.5 size-4 shrink-0 ${SEVERITY_COLORS[issue.severity]}`}
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1">
              <span
                className={`mr-1 text-xs font-semibold ${SEVERITY_COLORS[issue.severity]}`}
              >
                {SEVERITY_LABELS[issue.severity]}
              </span>
              {issue.line !== undefined && (
                <span className="mr-1 font-mono text-xs text-muted">
                  {issue.line}행
                </span>
              )}
              {issue.message}
            </span>
            {label && (
              <span className="shrink-0 rounded border border-border px-1.5 font-mono text-xs text-muted">
                → {label}
              </span>
            )}
          </>
        );
        return (
          <li key={`${issue.code}-${i}`}>
            {issue.fieldId && onPick ? (
              <button
                type="button"
                onClick={() => onPick(issue.fieldId!)}
                className="flex w-full items-start gap-2 rounded-md px-1.5 py-1 text-left text-sm transition hover:bg-surface-2"
              >
                {body}
              </button>
            ) : (
              <div className="flex items-start gap-2 px-1.5 py-1 text-sm">
                {body}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
