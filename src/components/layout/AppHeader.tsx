import { Moon, ScanSearch, Sun } from "lucide-react";
import { useUiStore } from "@/store/uiStore";

export function AppHeader() {
  const theme = useUiStore((s) => s.theme);
  const toggleTheme = useUiStore((s) => s.toggleTheme);

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-surface/80 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <ScanSearch className="size-6 text-accent" aria-hidden="true" />
          <h1 className="text-lg font-bold">MARC Lens</h1>
          <span className="hidden text-sm text-muted sm:inline">
            서지 레코드 시각화 도구
          </span>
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
  );
}
