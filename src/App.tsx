import { Moon, ScanSearch, Sun } from "lucide-react";
import { useUiStore } from "@/store/uiStore";
import { FIELD_GROUPS, getFieldGroup } from "@/core/marc/fieldGroups";

// 토큰 점검용 임시 샘플 (가상의 도서)
const SAMPLE_LINES = [
  {
    tag: "245",
    ind: "10",
    data: "▼a마크 렌즈 입문 :▼b서지 레코드 읽는 법 /▼d김사서 지음",
  },
  { tag: "260", ind: "  ", data: "▼a서울 :▼b파스텔북스,▼c2026" },
  { tag: "300", ind: "  ", data: "▼a215 p. :▼b삽화 ;▼c23 cm" },
  { tag: "653", ind: "  ", data: "▼a목록법▼a서지학" },
  { tag: "700", ind: "1 ", data: "▼a이편집" },
];

function renderSubfields(data: string) {
  return data
    .split("▼")
    .filter(Boolean)
    .map((chunk, i) => (
      <span key={i}>
        <span className="font-bold text-accent">▼{chunk.charAt(0)}</span>
        {chunk.slice(1)}
      </span>
    ));
}

export default function App() {
  const theme = useUiStore((s) => s.theme);
  const toggleTheme = useUiStore((s) => s.toggleTheme);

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
            Step 1 · 디자인 토큰 점검 — 필드 그룹 색상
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
            모노스페이스 · 서브필드 하이라이트 미리보기
          </h2>
          <div className="space-y-1 overflow-x-auto rounded-xl border border-border bg-surface p-4 font-mono text-sm leading-7">
            {SAMPLE_LINES.map((line) => {
              const group = getFieldGroup(line.tag);
              return (
                <div key={line.tag} className="whitespace-pre">
                  <span className={`font-bold ${group.textClass}`}>
                    {line.tag}
                  </span>{" "}
                  <span className="text-muted">
                    {line.ind.replace(/ /g, "␣")}
                  </span>{" "}
                  {renderSubfields(line.data)}
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-muted">
            ␣ 는 공백 지시기호(blank)를 눈에 보이게 표시한 것
          </p>
        </section>
      </main>
    </div>
  );
}
