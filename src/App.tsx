import { useMemo, useState } from "react";
import { FileText, Moon, ScanSearch, Sun } from "lucide-react";
import { useUiStore } from "@/store/uiStore";
import { FIELD_GROUPS } from "@/core/marc/fieldGroups";
import { SAMPLE_RECORDS } from "@/data/samples";
import { parseMarcText } from "@/core/parsers";
import { displayIndicator } from "@/core/marc/record";

export default function App() {
  const theme = useUiStore((s) => s.theme);
  const toggleTheme = useUiStore((s) => s.toggleTheme);
  const [sampleId, setSampleId] = useState(SAMPLE_RECORDS[0].id);
  const sample =
    SAMPLE_RECORDS.find((s) => s.id === sampleId) ?? SAMPLE_RECORDS[0];
  const result = useMemo(() => parseMarcText(sample.text), [sample]);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-border bg-surface/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <ScanSearch className="size-6 text-accent" aria-hidden="true" />
            <h1 className="text-lg font-bold">MARC Lens</h1>
            <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">
              v0.1.0-dev
            </span>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "라이트 모드로 전환" : "다크 모드로 전환"
            }
            className="rounded-lg border border-border p-2 text-muted transition hover:bg-surface-2 hover:text-text"
          >
            {theme === "dark" ? (
              <Sun className="size-5" />
            ) : (
              <Moon className="size-5" />
            )}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8">
        <section>
          <h2 className="mb-3 text-sm font-semibold text-muted">
            필드 그룹 색상
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {FIELD_GROUPS.map((g) => (
              <div
                key={g.range}
                className={`rounded-xl border px-3 py-2 ${g.chipClass}`}
              >
                <div className="font-mono text-sm font-bold">{g.range}</div>
                <div className="text-xs">{g.label}</div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-sm font-semibold text-muted">
            Step 3 · 샘플 원문 → 파싱 결과 확인
          </h2>
          <div className="mb-3 flex flex-wrap gap-2">
            {SAMPLE_RECORDS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSampleId(s.id)}
                aria-pressed={s.id === sampleId}
                className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm transition ${
                  s.id === sampleId
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border text-muted hover:bg-surface-2 hover:text-text"
                }`}
              >
                <FileText className="size-4" aria-hidden="true" />
                {s.title}
              </button>
            ))}
          </div>
          <p className="mb-2 text-xs text-muted">
            <span className="font-semibold">{sample.standard}</span> ·{" "}
            {sample.description}
          </p>
          <pre className="overflow-x-auto rounded-xl border border-border bg-surface p-4 font-mono text-sm leading-7">
            {sample.text}
          </pre>

          {result && (
            <div className="mt-4 rounded-xl border border-border bg-surface p-4 text-sm">
              <p className="mb-3 text-muted">
                감지 형식{" "}
                <span className="font-mono font-semibold text-accent">
                  {result.format}
                </span>
                {" · "}필드 {result.record?.fields.length ?? 0}개{" · "}문제{" "}
                {result.issues.length}건
              </p>
              <ul className="space-y-1 font-mono">
                {result.record?.fields.map((f) => (
                  <li key={f.id} className="flex gap-3">
                    <span className="w-10 font-bold text-accent">{f.tag}</span>
                    {f.kind === "control" ? (
                      <span className="text-muted">
                        제어필드 · {f.value.length}자
                      </span>
                    ) : (
                      <span>
                        <span className="text-muted">
                          [{displayIndicator(f.ind1)}
                          {displayIndicator(f.ind2)}]
                        </span>{" "}
                        {f.subfields.map((sf) => sf.code).join(" ")}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              {result.issues.length > 0 && (
                <ul className="mt-3 space-y-1 text-xs text-grp-6">
                  {result.issues.map((issue, i) => (
                    <li key={i}>
                      [{issue.severity}]{" "}
                      {issue.line ? `${issue.line}행 · ` : ""}
                      {issue.message}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
