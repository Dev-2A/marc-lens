import { useMemo, useState } from "react";
import { Download, FileText, Moon, ScanSearch, Sun } from "lucide-react";
import { useUiStore } from "@/store/uiStore";
import { FIELD_GROUPS } from "@/core/marc/fieldGroups";
import { SAMPLE_RECORDS } from "@/data/samples";
import { parseIso2709, parseMarcText } from "@/core/parsers";
import { serializeIso2709 } from "@/core/serializers";
import { displayIndicator } from "@/core/marc/record";

export default function App() {
  const theme = useUiStore((s) => s.theme);
  const toggleTheme = useUiStore((s) => s.toggleTheme);
  const [sampleId, setSampleId] = useState(SAMPLE_RECORDS[0].id);
  const sample =
    SAMPLE_RECORDS.find((s) => s.id === sampleId) ?? SAMPLE_RECORDS[0];
  const result = useMemo(() => parseMarcText(sample.text), [sample]);

  // Step 4 확인용: 텍스트 → ISO 2709 → 다시 파싱
  const iso = useMemo(() => {
    if (!result?.record) return null;
    const { bytes } = serializeIso2709(result.record);
    if (!bytes) return null;
    const reparsed = parseIso2709(bytes);
    const ok =
      reparsed.issues.length === 0 &&
      reparsed.record?.fields.length === result.record.fields.length;
    return { bytes, baseAddress: reparsed.record?.iso?.baseAddress ?? 0, ok };
  }, [result]);

  const downloadMrc = () => {
    if (!iso) return;
    const blob = new Blob([iso.bytes as BlobPart], {
      type: "application/marc",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${sample.id}.mrc`;
    a.click();
    URL.revokeObjectURL(url);
  };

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
            Step 4 · 샘플 원문 → 파싱 → ISO 2709 왕복 확인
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
              {iso && (
                <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-3">
                  <span className="text-muted">
                    ISO 2709 변환{" "}
                    <span className="font-mono text-text">
                      {iso.bytes.length}
                    </span>
                    바이트
                    {" · "}기본주소{" "}
                    <span className="font-mono text-text">
                      {iso.baseAddress}
                    </span>
                    {" · "}왕복 검사 {iso.ok ? "✅" : "❌"}
                  </span>
                  <button
                    type="button"
                    onClick={downloadMrc}
                    className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1 text-xs text-muted transition hover:bg-surface-2 hover:text-text"
                  >
                    <Download className="size-3.5" aria-hidden="true" />
                    .mrc로 내려받기
                  </button>
                </div>
              )}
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
