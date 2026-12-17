import type { MouseEvent } from "react";
import { AppHeader } from "@/components/layout/AppHeader";
import { AppFooter } from "@/components/layout/AppFooter";
import { InputPanel } from "@/components/input/InputPanel";
import { ResultPanel } from "@/components/result/ResultPanel";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useHistoryRecorder } from "@/hooks/useHistoryRecorder";
import { useShareLinkLoader } from "@/hooks/useShareLinkLoader";
import { scrollBehavior } from "@/lib/motion";

export default function App() {
  useHistoryRecorder();
  useShareLinkLoader();
  useDocumentTitle();

  // 주소의 #(해시)는 공유 링크(#r=…)가 쓰므로, 바로 가기 링크는 해시를 바꾸지 않고 직접 포커스를 옮긴다
  const skipToResult = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const target = document.getElementById("result");
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
  };

  return (
    <div className="flex min-h-screen flex-col">
      {/* 키보드 사용자가 Tab 첫 번째로 만나는 링크: 헤더를 건너뛰고 바로 결과로 */}
      <a
        href="#result"
        onClick={skipToResult}
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:shadow-lg"
      >
        결과로 바로 가기
      </a>
      <AppHeader />
      {/* 좁은 화면에서도 칸 너비를 화면에 맞추도록 minmax(0,1fr) (긴 16진수 표 등이 칸을 밀어내지 않게) */}
      <main className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-[minmax(0,1fr)] gap-6 px-4 py-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="lg:sticky lg:top-20 lg:self-start">
          <InputPanel />
        </div>
        <div id="result" tabIndex={-1} className="min-w-0 outline-none">
          <ResultPanel />
        </div>
      </main>
      <AppFooter />
    </div>
  );
}
