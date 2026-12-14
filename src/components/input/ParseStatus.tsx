import { FORMAT_LABELS } from "@/core/marc/formatLabels";
import { useRecordStore } from "@/store/recordStore";

/** 입력창 아래 상태 줄: 감지 형식 · 필드 수 · 문제 수 */
export function ParseStatus() {
  const text = useRecordStore((s) => s.text);
  const file = useRecordStore((s) => s.file);
  const result = useRecordStore((s) => s.result);
  const issues = useRecordStore((s) => s.issues);

  if (!file && text.trim().length === 0) {
    return (
      <p className="text-xs text-muted">
        레코드를 붙여넣거나 파일을 끌어다 놓으세요.
      </p>
    );
  }
  if (!result) {
    return (
      <p className="text-xs text-grp-6">
        형식을 알아보지 못했어요. 형식을 직접 골라보세요.
      </p>
    );
  }

  const count = (severity: string) =>
    issues.filter((i) => i.severity === severity).length;
  const errors = count("error");
  const warnings = count("warning");

  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
      <span className="rounded-full bg-accent-soft px-2 py-0.5 font-medium text-accent">
        {FORMAT_LABELS[result.format]}
      </span>
      <span>필드 {result.record?.fields.length ?? 0}개</span>
      {errors > 0 && <span className="text-grp-6">오류 {errors}</span>}
      {warnings > 0 && <span className="text-grp-7">경고 {warnings}</span>}
      {errors === 0 && warnings === 0 && <span>문제 없음 ✓</span>}
    </p>
  );
}
