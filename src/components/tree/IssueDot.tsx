import { SEVERITY_LABELS } from "@/core/marc/formatLabels";
import type { IssueSeverity } from "@/core/marc/types";

const DOT_COLORS: Record<IssueSeverity, string> = {
  error: "bg-grp-6",
  warning: "bg-grp-7",
  info: "bg-accent/60",
};

/** 트리 행 옆의 작은 점: 이 필드에 걸린 가장 심각한 문제 */
export function IssueDot({ severity }: { severity?: IssueSeverity }) {
  if (!severity) return <span className="w-2 shrink-0" />;
  return (
    <span
      className="mt-2 flex w-2 shrink-0 justify-center"
      title={`${SEVERITY_LABELS[severity]} 있음 — 검사 결과에서 확인`}
    >
      <span className={`size-1.5 rounded-full ${DOT_COLORS[severity]}`} />
      <span className="sr-only">{SEVERITY_LABELS[severity]} 있음</span>
    </span>
  );
}
