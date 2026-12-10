import { CircleX, Info, TriangleAlert } from "lucide-react";
import { SEVERITY_LABELS, SEVERITY_ORDER } from "@/core/marc/formatLabels";
import type { IssueSeverity, MarcIssue } from "@/core/marc/types";

const ICONS: Record<IssueSeverity, typeof Info> = {
  error: CircleX,
  warning: TriangleAlert,
  info: Info,
};

const COLORS: Record<IssueSeverity, string> = {
  error: "text-grp-6",
  warning: "text-grp-7",
  info: "text-accent",
};

/** 파싱·검사 문제 목록. */
export function IssueList({ issues }: { issues: MarcIssue[] }) {
  if (issues.length === 0) return null;
  const sorted = [...issues].sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity],
  );

  return (
    <ul className="space-y-1.5">
      {sorted.map((issue, i) => {
        const Icon = ICONS[issue.severity];
        return (
          <li
            key={`${issue.code}-${i}`}
            className="flex items-start gap-2 text-sm"
          >
            <Icon
              className={`mt-0.5 size-4 shrink-0 ${COLORS[issue.severity]}`}
              aria-hidden="true"
            />
            <span>
              <span
                className={`mr-1 text-xs font-semibold ${COLORS[issue.severity]}`}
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
          </li>
        );
      })}
    </ul>
  );
}
