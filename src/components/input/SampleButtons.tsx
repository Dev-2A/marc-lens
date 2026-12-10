import { FileText } from "lucide-react";
import { SAMPLE_RECORDS } from "@/data/samples";
import { useRecordStore } from "@/store/recordStore";

interface Props {
  /** compact: 입력 패널 툴바용 작은 버튼 / card: 빈 화면 안내용 카드 */
  variant?: "compact" | "card";
}

export function SampleButtons({ variant = "compact" }: Props) {
  const loadSample = useRecordStore((s) => s.loadSample);

  if (variant === "card") {
    return (
      <div className="grid gap-2 sm:grid-cols-3">
        {SAMPLE_RECORDS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => loadSample(s.id)}
            className="rounded-xl border border-border bg-surface p-3 text-left transition hover:border-accent hover:bg-accent-soft"
          >
            <div className="flex items-center gap-1.5 text-sm font-semibold">
              <FileText className="size-4 text-accent" aria-hidden="true" />
              {s.title}
            </div>
            <div className="mt-1 text-xs text-muted">{s.description}</div>
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-xs text-muted">샘플</span>
      {SAMPLE_RECORDS.map((s) => (
        <button
          key={s.id}
          type="button"
          onClick={() => loadSample(s.id)}
          title={s.description}
          className="rounded-md border border-border px-2 py-1 text-xs text-muted transition hover:bg-surface-2 hover:text-text"
        >
          {s.title}
        </button>
      ))}
    </div>
  );
}
