import { ChevronRight } from "lucide-react";
import { getFieldGroup } from "@/core/marc/fieldGroups";
import { displayIndicator } from "@/core/marc/record";
import type { IssueSeverity, MarcField } from "@/core/marc/types";
import {
  describeIndicator,
  LEVEL_LABELS,
  lookupField,
  lookupSubfield,
} from "@/core/dictionary";
import { VisibleText } from "@/components/common/VisibleText";
import { Tooltip } from "@/components/common/Tooltip";
import { IssueDot } from "./IssueDot";

interface Props {
  field: MarcField;
  selected: boolean;
  expanded: boolean;
  /** true면 KORMARC 레코드라서 사전과 다르면 경고색, false면(MARC21 등) 참고 표시만 */
  strict: boolean;
  /** 이 필드에 걸린 가장 심각한 문제 (없으면 undefined) */
  issueSeverity?: IssueSeverity;
  /** 트리에서 Tab으로 들어올 때 포커스를 받을 행인지 (트리 전체에서 한 행만 true) */
  tabbable: boolean;
  onSelect: () => void;
  onToggle: () => void;
}

/** 태그에 마우스를 올리면 보이는 필드 설명 */
function FieldTooltipContent({ tag }: { tag: string }) {
  const def = lookupField(tag);
  if (!def) {
    return (
      <>
        <p className="font-semibold">{tag} · 사전에 없는 필드</p>
        <p className="mt-1 text-muted">
          아직 사전에 넣지 않은 필드예요. (MARC21 전용 필드 등은 v0.2.0 예정)
        </p>
      </>
    );
  }
  return (
    <>
      <p className="font-semibold">
        {def.tag} · {def.name}
      </p>
      <p className="mt-0.5 text-muted">
        {def.repeatable ? "반복" : "반복불가"}
        {def.level && ` · ${LEVEL_LABELS[def.level]}`}
      </p>
      <p className="mt-1.5">{def.description}</p>
    </>
  );
}

/** 지시기호 한 자리 + 뜻 풀이 툴팁 */
function IndicatorBox({
  tag,
  which,
  value,
  strict,
}: {
  tag: string;
  which: 1 | 2;
  value: string;
  strict: boolean;
}) {
  const info = describeIndicator(tag, which, value);
  const invalid = strict && info.status === "unknown-value";

  return (
    <Tooltip
      content={
        <>
          <p className="font-semibold">
            {info.position} · {info.label}
          </p>
          <p className="mt-1">
            <span className="font-mono">{displayIndicator(value)}</span> ={" "}
            {info.status === "known" && info.meaning}
            {info.status === "unknown-value" &&
              (strict ? (
                <span className="text-grp-6">
                  KORMARC에 정의되지 않은 값이에요
                </span>
              ) : (
                <span className="text-muted">
                  KORMARC 사전에는 없는 값 (MARC21 정의는 v0.2.0)
                </span>
              ))}
            {info.status === "unknown-field" && (
              <span className="text-muted">
                사전에 없는 필드라 판단할 수 없어요
              </span>
            )}
          </p>
        </>
      }
    >
      <span
        className={`inline-flex size-5 items-center justify-center rounded border font-mono text-xs ${
          invalid
            ? "border-grp-6 bg-grp-6/10 text-grp-6"
            : "border-border bg-bg"
        }`}
      >
        <span className={value === " " && !invalid ? "text-muted/60" : ""}>
          {displayIndicator(value)}
        </span>
      </span>
      <span className="sr-only">
        {info.position} {info.label}: {info.meaning ?? "정의되지 않은 값"}
      </span>
    </Tooltip>
  );
}

/** 서브필드 식별기호 배지 (▼a). 사전에 없는 식별기호면 경고색 */
function CodeBadge({
  code,
  unknown = false,
}: {
  code: string;
  unknown?: boolean;
}) {
  return (
    <span
      className={`mr-1 shrink-0 rounded px-1 font-mono text-xs font-bold ${
        unknown ? "bg-grp-6/15 text-grp-6" : "bg-accent-soft text-accent"
      }`}
    >
      ▼{code}
    </span>
  );
}

export function FieldRow({
  field,
  selected,
  expanded,
  strict,
  issueSeverity,
  tabbable,
  onSelect,
  onToggle,
}: Props) {
  const group = getFieldGroup(field.tag);
  const def = lookupField(field.tag);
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
            tabIndex={-1}
            className="mt-0.5 rounded p-0.5 text-muted hover:text-text"
          >
            <ChevronRight
              className={`size-4 transition-transform ${expanded ? "rotate-90" : ""}`}
            />
          </button>
        ) : (
          <span className="w-5 shrink-0" />
        )}

        {/* 태그: 마우스를 올리면 필드 설명 */}
        <Tooltip
          content={<FieldTooltipContent tag={field.tag} />}
          className="shrink-0"
        >
          <button
            type="button"
            onClick={onSelect}
            data-row-button
            tabIndex={tabbable ? 0 : -1}
            aria-current={selected ? "true" : undefined}
            aria-expanded={isData ? expanded : undefined}
            className={`w-9 text-left font-mono text-sm font-bold ${group.textClass} ${def ? "" : "underline decoration-dotted"}`}
          >
            {field.tag}
            <span className="sr-only"> {def?.name ?? "사전에 없는 필드"}</span>
          </button>
        </Tooltip>
        <IssueDot severity={issueSeverity} />

        {field.kind === "control" ? (
          <button
            type="button"
            onClick={onSelect}
            tabIndex={-1}
            className="min-w-0 flex-1 text-left"
          >
            <VisibleText
              value={field.value}
              className="block overflow-x-auto text-sm"
            />
          </button>
        ) : (
          <>
            <span className="flex shrink-0 gap-0.5">
              <IndicatorBox
                tag={field.tag}
                which={1}
                value={field.ind1}
                strict={strict}
              />
              <IndicatorBox
                tag={field.tag}
                which={2}
                value={field.ind2}
                strict={strict}
              />
            </span>
            <button
              type="button"
              onClick={onSelect}
              tabIndex={-1}
              className="ml-1 min-w-0 flex-1 text-left text-sm"
            >
              {expanded ? (
                // 펼쳤을 때: 머리줄에 필드명
                <span className="text-xs text-muted">
                  {def?.name ?? "사전에 없는 필드"}
                </span>
              ) : (
                // 접혔을 때: 한 줄 요약
                <span className="block truncate">
                  {field.subfields.map((sf, i) => (
                    <span key={i}>
                      <CodeBadge
                        code={sf.code}
                        unknown={
                          strict &&
                          def !== undefined &&
                          !lookupSubfield(field.tag, sf.code)
                        }
                      />
                      <span className="mr-1">{sf.value}</span>
                    </span>
                  ))}
                </span>
              )}
            </button>
          </>
        )}
      </div>

      {/* 펼쳤을 때: 서브필드를 한 줄씩 + 식별기호 이름 */}
      {field.kind === "data" && expanded && (
        <ul className="ml-16 space-y-1 pr-2 pb-2">
          {field.subfields.map((sf, i) => {
            const sfDef = lookupSubfield(field.tag, sf.code);
            const missing = def !== undefined && !sfDef;
            const unknown = strict && missing;
            return (
              <li key={i} className="flex items-baseline gap-1 text-sm">
                <CodeBadge code={sf.code} unknown={unknown} />
                <span
                  className={`w-36 shrink-0 truncate text-xs ${unknown ? "text-grp-6" : "text-muted"}`}
                  title={sfDef?.name}
                >
                  {sfDef?.name ??
                    (unknown
                      ? "정의되지 않은 식별기호"
                      : missing
                        ? "(KORMARC 사전에 없음)"
                        : "")}
                </span>
                <span className="min-w-0 wrap-break-word">{sf.value}</span>
              </li>
            );
          })}
          {field.subfields.length === 0 && (
            <li className="text-xs text-muted">(서브필드 없음)</li>
          )}
        </ul>
      )}
    </li>
  );
}
