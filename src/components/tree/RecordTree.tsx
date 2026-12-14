import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronsDownUp, ChevronsUpDown } from "lucide-react";
import { LEADER_ID } from "@/core/marc/constants";
import { FIELD_GROUPS, getFieldGroup } from "@/core/marc/fieldGroups";
import type {
  IssueSeverity,
  MarcRecord,
  SourceFormat,
} from "@/core/marc/types";
import { SEVERITY_ORDER } from "@/core/marc/formatLabels";
import { inferStandard } from "@/core/marc/record";
import { useRecordStore } from "@/store/recordStore";
import { KORMARC_SOURCE } from "@/core/dictionary";
import { VisibleText } from "@/components/common/VisibleText";
import { FieldRow } from "./FieldRow";
import { IssueDot } from "./IssueDot";

export function RecordTree({
  record,
  format,
}: {
  record: MarcRecord;
  format: SourceFormat;
}) {
  const selectedFieldId = useRecordStore((s) => s.selectedFieldId);
  const selectionSource = useRecordStore((s) => s.selectionSource);
  const selectionNonce = useRecordStore((s) => s.selectionNonce);
  const selectField = useRecordStore((s) => s.selectField);
  const issues = useRecordStore((s) => s.issues);

  /** 접힌 필드 id 목록 (기본은 전부 펼침) */
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  /** 보이게 할 그룹 (비어 있으면 전체) */
  const [activeGroups, setActiveGroups] = useState<Set<number>>(new Set());
  const listRef = useRef<HTMLUListElement>(null);
  const standard = inferStandard(record, format);

  // 그룹별 필드 수 (범례에 표시)
  const groupCounts = useMemo(() => {
    const counts = new Map<number, number>();
    for (const f of record.fields) {
      const d = getFieldGroup(f.tag).digit;
      counts.set(d, (counts.get(d) ?? 0) + 1);
    }
    return counts;
  }, [record]);

  // 필드별 가장 심각한 문제 (트리 행에 점으로 표시)
  const severityByField = useMemo(() => {
    const map = new Map<string, IssueSeverity>();
    for (const issue of issues) {
      if (!issue.fieldId) continue;
      const prev = map.get(issue.fieldId);
      if (!prev || SEVERITY_ORDER[issue.severity] < SEVERITY_ORDER[prev])
        map.set(issue.fieldId, issue.severity);
    }
    return map;
  }, [issues]);

  const visibleFields = record.fields.filter(
    (f) =>
      activeGroups.size === 0 || activeGroups.has(getFieldGroup(f.tag).digit),
  );
  const dataFieldIds = record.fields
    .filter((f) => f.kind === "data")
    .map((f) => f.id);
  const allCollapsed =
    dataFieldIds.length > 0 && dataFieldIds.every((id) => collapsed.has(id));

  // 트리 밖(입력창·문제 목록·구조 뷰)에서 선택이 바뀌면 트리에서 그 필드가 보이도록 스크롤
  useEffect(() => {
    if (selectionSource === "tree" || !selectedFieldId) return;
    listRef.current
      ?.querySelector(`[data-field-id="${selectedFieldId}"]`)
      ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selectedFieldId, selectionSource, selectionNonce]);

  const toggleGroup = (digit: number) =>
    setActiveGroups((prev) => {
      const next = new Set(prev);
      if (next.has(digit)) next.delete(digit);
      else next.add(digit);
      return next;
    });

  const toggleField = (id: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <section
      aria-label="레코드 트리"
      className="rounded-2xl border border-border bg-surface p-4"
    >
      {/* ── 머리: 제목 + 표준 배지 + 모두 펼치기/접기 ── */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold">레코드 트리</h3>
          <span
            title={
              standard === "KORMARC"
                ? "KORMARC 사전으로 필드·지시기호·식별기호를 풀이하고, 사전과 다르면 빨갛게 표시해요"
                : "MARC21로 보이는 레코드예요. KORMARC 사전으로 참고 풀이만 하고 경고는 하지 않아요"
            }
            className="rounded-full border border-border px-2 py-0.5 text-xs text-muted"
          >
            {standard === "KORMARC" ? "KORMARC 기준" : "MARC21 · 참고 풀이"}
          </span>
        </div>
        <button
          type="button"
          onClick={() =>
            setCollapsed(allCollapsed ? new Set() : new Set(dataFieldIds))
          }
          className="flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-muted transition hover:bg-surface-2 hover:text-text"
        >
          {allCollapsed ? (
            <ChevronsUpDown className="size-3.5" aria-hidden="true" />
          ) : (
            <ChevronsDownUp className="size-3.5" aria-hidden="true" />
          )}
          {allCollapsed ? "모두 펼치기" : "모두 접기"}
        </button>
      </div>

      {/* ── 그룹 범례 겸 필터 ── */}
      <div
        className="mb-3 flex flex-wrap gap-1.5"
        role="group"
        aria-label="필드 그룹 필터"
      >
        <button
          type="button"
          onClick={() => setActiveGroups(new Set())}
          aria-pressed={activeGroups.size === 0}
          className={`rounded-full border px-2 py-0.5 text-xs transition ${
            activeGroups.size === 0
              ? "border-accent bg-accent-soft text-accent"
              : "border-border text-muted"
          }`}
        >
          전체 {record.fields.length}
        </button>
        {FIELD_GROUPS.filter((g) => groupCounts.has(g.digit)).map((g) => {
          const active = activeGroups.has(g.digit);
          return (
            <button
              key={g.range}
              type="button"
              onClick={() => toggleGroup(g.digit)}
              aria-pressed={active}
              title={g.label}
              className={`rounded-full border px-2 py-0.5 text-xs transition ${g.chipClass} ${
                active
                  ? "ring-2 ring-current"
                  : activeGroups.size > 0
                    ? "opacity-50"
                    : ""
              }`}
            >
              <span className="font-mono font-semibold">{g.range}</span>{" "}
              {g.label} {groupCounts.get(g.digit)}
            </button>
          );
        })}
      </div>

      <ul ref={listRef} className="space-y-1">
        {/* ── 리더 ── */}
        {activeGroups.size === 0 && (
          <li
            data-field-id={LEADER_ID}
            className={`rounded-lg border-l-4 border-l-accent transition ${
              selectedFieldId === LEADER_ID
                ? "bg-accent-soft ring-1 ring-accent"
                : "hover:bg-surface-2"
            }`}
          >
            <button
              type="button"
              onClick={() => selectField(LEADER_ID, "tree")}
              aria-current={selectedFieldId === LEADER_ID ? "true" : undefined}
              className="flex w-full items-start gap-2 py-1.5 pr-2 pl-7 text-left"
            >
              <span className="w-9 shrink-0 font-mono text-sm font-bold text-accent">
                LDR
              </span>
              <IssueDot severity={severityByField.get(LEADER_ID)} />
              <VisibleText value={record.leader.raw} className="text-sm" />
            </button>
          </li>
        )}

        {/* ── 필드들 ── */}
        {visibleFields.map((field) => (
          <FieldRow
            key={field.id}
            field={field}
            selected={selectedFieldId === field.id}
            expanded={!collapsed.has(field.id)}
            strict={standard === "KORMARC"}
            issueSeverity={severityByField.get(field.id)}
            onSelect={() => selectField(field.id, "tree")}
            onToggle={() => toggleField(field.id)}
          />
        ))}
      </ul>

      <p className="mt-3 border-t border-border pt-2 text-xs text-muted">
        필드 설명 참고:{" "}
        <a
          href={KORMARC_SOURCE.url}
          target="_blank"
          rel="noreferrer"
          className="underline hover:text-accent"
        >
          {KORMARC_SOURCE.publisher} 「{KORMARC_SOURCE.title}」
        </a>
        {" · "}태그·지시기호에 마우스를 올리면 설명이 나와요
      </p>
    </section>
  );
}
