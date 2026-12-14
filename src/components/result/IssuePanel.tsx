import { useState } from "react";
import { CircleCheck } from "lucide-react";
import { LEADER_ID } from "@/core/marc/constants";
import { SEVERITY_LABELS } from "@/core/marc/formatLabels";
import type { IssueSeverity, MarcRecord } from "@/core/marc/types";
import { useRecordStore } from "@/store/recordStore";
import { IssueList } from "./IssueList";
import { SEVERITY_COLORS, SEVERITY_ICONS } from "./severityStyles";

type Filter = "all" | IssueSeverity;

const FILTERS: IssueSeverity[] = ["error", "warning", "info"];

/** 파싱 + 내용 검사 결과. 문제를 클릭하면 해당 필드로 이동 */
export function IssuePanel({ record }: { record: MarcRecord | null }) {
  const issues = useRecordStore((s) => s.issues);
  const selectField = useRecordStore((s) => s.selectField);
  const [filter, setFilter] = useState<Filter>("all");

  const count = (severity: IssueSeverity) =>
    issues.filter((i) => i.severity === severity).length;
  const serious = count("error") + count("warning");
  const visible =
    filter === "all" ? issues : issues.filter((i) => i.severity === filter);

  const labelOf = (fieldId: string) =>
    fieldId === LEADER_ID
      ? "리더"
      : record?.fields.find((f) => f.id === fieldId)?.tag;

  return (
    <section
      aria-label="검사 결과"
      className="rounded-2xl border border-border bg-surface p-4"
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">검사 결과</h3>
        {issues.length > 0 && (
          <div
            className="flex flex-wrap gap-1"
            role="group"
            aria-label="문제 종류 필터"
          >
            <button
              type="button"
              onClick={() => setFilter("all")}
              aria-pressed={filter === "all"}
              className={`rounded-full border px-2 py-0.5 text-xs transition ${
                filter === "all"
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-border text-muted"
              }`}
            >
              전체 {issues.length}
            </button>
            {FILTERS.filter((s) => count(s) > 0).map((severity) => {
              const Icon = SEVERITY_ICONS[severity];
              return (
                <button
                  key={severity}
                  type="button"
                  onClick={() => setFilter(severity)}
                  aria-pressed={filter === severity}
                  className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition ${
                    filter === severity
                      ? "border-current bg-surface-2"
                      : "border-border"
                  } ${SEVERITY_COLORS[severity]}`}
                >
                  <Icon className="size-3" aria-hidden="true" />
                  {SEVERITY_LABELS[severity]} {count(severity)}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {serious === 0 && (
        <p className="mb-1 flex items-center gap-1.5 text-sm text-grp-8">
          <CircleCheck className="size-4" aria-hidden="true" />
          오류나 경고가 없어요.
          {issues.length > 0 && (
            <span className="text-muted">
              {" "}
              참고 사항만 {issues.length}건 있어요.
            </span>
          )}
        </p>
      )}

      <div className="max-h-72 overflow-y-auto">
        <IssueList
          issues={visible}
          labelOf={labelOf}
          onPick={(id) => selectField(id, "panel")}
        />
      </div>
    </section>
  );
}
