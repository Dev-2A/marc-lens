import { AppHeader } from "@/components/layout/AppHeader";
import { InputPanel } from "@/components/input/InputPanel";
import { ResultPanel } from "@/components/result/ResultPanel";
import { useHistoryRecorder } from "@/hooks/useHistoryRecorder";
import { useShareLinkLoader } from "@/hooks/useShareLinkLoader";

export default function App() {
  useHistoryRecorder();
  useShareLinkLoader();

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="lg:sticky lg:top-20 lg:self-start">
          <InputPanel />
        </div>
        <ResultPanel />
      </main>
    </div>
  );
}
