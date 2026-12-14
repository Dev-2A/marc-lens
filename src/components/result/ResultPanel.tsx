import { FileQuestion, ScanSearch } from "lucide-react";
import { FORMAT_LABELS } from "@/core/marc/formatLabels";
import { getTitleProper } from "@/core/marc/record";
import { VISIBLE_BLANK } from "@/core/marc/constants";
import { useRecordStore } from "@/store/recordStore";
import { SampleButtons } from "@/components/input/SampleButtons";
import { RecordTree } from "../tree/RecordTree";
import { FixedFieldPanel } from "@/components/fixed/FixedFieldPanel";
import { StructurePanel } from "@/components/structure/StructurePanel";
import { IssueList } from "./IssueList";

export function ResultPanel() {
  const text = useRecordStore((s) => s.text);
  const file = useRecordStore((s) => s.file);
  const result = useRecordStore((s) => s.result);

  // ── 빈 화면 ──
  if (!file && text.trim().length === 0) {
    return (
      <section className="flex min-h-96 flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-border p-8 text-center">
        <ScanSearch className="size-10 text-accent" aria-hidden="true" />
        <div>
          <p className="font-semibold">
            MARC 레코드를 렌즈로 들여다볼 준비가 됐어요
          </p>
          <p className="mt-1 text-sm text-muted">
            왼쪽에 레코드를 붙여넣거나 .mrc · .mrk 파일을 끌어다 놓으세요.
            처음이라면 샘플부터!
          </p>
        </div>
        <div className="w-full max-w-2xl">
          <SampleButtons variant="card" />
        </div>
      </section>
    );
  }

  // ── 형식을 모를 때 ──
  if (!result) {
    return (
      <section className="flex min-h-96 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border p-8 text-center">
        <FileQuestion className="size-10 text-grp-6" aria-hidden="true" />
        <p className="font-semibold">어떤 형식인지 알아보지 못했어요</p>
        <ul className="space-y-1 text-left text-sm text-muted">
          <li>
            · <b>KORMARC 표시 형식</b>: 줄이{" "}
            <code className="font-mono">LDR</code> 또는{" "}
            <code className="font-mono">245 10 ▼a…</code>처럼 태그로 시작
          </li>
          <li>
            · <b>MarcEdit .mrk</b>: 줄이 <code className="font-mono">=LDR</code>
            , <code className="font-mono">=245 10$a…</code>처럼 =로 시작
          </li>
          <li>
            · <b>ISO 2709</b>: .mrc 파일을 그대로 불러오기
          </li>
        </ul>
      </section>
    );
  }

  const record = result.record;
  const title = record ? getTitleProper(record) : null;
  const controlCount =
    record?.fields.filter((f) => f.kind === "control").length ?? 0;
  const dataCount = (record?.fields.length ?? 0) - controlCount;

  return (
    <section className="flex flex-col gap-4">
      {/* ── 요약 카드 ── */}
      <div className="rounded-2xl border border-border bg-surface p-4">
        <p className="text-xs text-muted">{FORMAT_LABELS[result.format]}</p>
        <p className="mt-1 text-lg font-bold">
          {title ?? "(245 ▼a 서명 없음)"}
        </p>
        {record && (
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted">리더</dt>
            <dd className="font-mono">
              {record.leader.raw.replaceAll(" ", VISIBLE_BLANK)}
            </dd>
            <dt className="text-muted">필드</dt>
            <dd>
              {record.fields.length}개 (제어필드 {controlCount} · 데이터필드{" "}
              {dataCount})
            </dd>
          </dl>
        )}
      </div>

      {/* ── 문제 목록 ── */}
      {result.issues.length > 0 && (
        <div className="rounded-2xl border border-border bg-surface p-4">
          <h3 className="mb-2 text-sm font-semibold">파싱 중 발견한 문제</h3>
          <IssueList issues={result.issues} />
        </div>
      )}

      {/* ── 리더·008 자리별 해석 ── */}
      {record && <FixedFieldPanel record={record} format={result.format} />}

      {/* ── 레코드 트리 ── */}
      {record && <RecordTree record={record} format={result.format} />}

      {/* ── ISO 2709 구조 (형식이 바뀌면 key로 다시 마운트해서 펼침 상태 초기화) ── */}
      {record && <StructurePanel key={result.format} result={result} />}
    </section>
  );
}
