import { useState } from "react";
import { FileText, Moon, ScanSearch, Sun } from "lucide-react";
import { useUiStore } from "@/store/uiStore";
import { FIELD_GROUPS } from "@/core/marc/fieldGroups";
import { SAMPLE_RECORDS } from "@/data/samples";

export default function App() {
  const theme = useUiStore((s) => s.theme);
  const toggleTheme = useUiStore((s) => s.toggleTheme);
  const [sampleId, setSampleId] = useState(SAMPLE_RECORDS[0].id);
  const sample =
    SAMPLE_RECORDS.find((s) => s.id === sampleId) ?? SAMPLE_RECORDS[0];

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
            Step 2 · 샘플 레코드 원문 확인 (파싱은 Step 3부터)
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
        </section>
      </main>
    </div>
  );
}
