import { useMemo, useState } from "react";
import { Check, Copy, Download, FileInput } from "lucide-react";
import type { MarcRecord } from "@/core/marc/types";
import { getTitleProper } from "@/core/marc/record";
import {
  serializeIso2709,
  toKormarcText,
  toMarcJson,
  toMrk,
} from "@/core/serializers";
import { useRecordStore } from "@/store/recordStore";
import { copyText, downloadBlob } from "@/lib/download";
import { suggestBaseName } from "@/lib/fileName";
import { scrollBehavior } from "@/lib/motion";
import { onTabListKeyDown } from "@/components/common/tabKeys";

type ExportFormat = "kormarc" | "mrk" | "json" | "iso";

const FORMATS: {
  key: ExportFormat;
  label: string;
  ext: string;
  mime: string;
  editable: boolean;
}[] = [
  {
    key: "kormarc",
    label: "KORMARC 표시 형식",
    ext: "txt",
    mime: "text/plain;charset=utf-8",
    editable: true,
  },
  {
    key: "mrk",
    label: "MarcEdit .mrk",
    ext: "mrk",
    mime: "text/plain;charset=utf-8",
    editable: true,
  },
  {
    key: "json",
    label: "MARC-in-JSON",
    ext: "json",
    mime: "application/json;charset=utf-8",
    editable: false,
  },
  {
    key: "iso",
    label: "ISO 2709 .mrc",
    ext: "mrc",
    mime: "application/marc",
    editable: false,
  },
];

export function ExportPanel({ record }: { record: MarcRecord }) {
  const file = useRecordStore((s) => s.file);
  const sourceLabel = useRecordStore((s) => s.sourceLabel);
  const loadText = useRecordStore((s) => s.loadText);

  const [format, setFormat] = useState<ExportFormat>("kormarc");
  const [fieldEndMark, setFieldEndMark] = useState(false);
  const [copied, setCopied] = useState<"ok" | "fail" | null>(null);

  const meta = FORMATS.find((f) => f.key === format)!;

  // 선택한 형식으로 변환한 결과 (텍스트 또는 바이트)
  const output = useMemo(() => {
    switch (format) {
      case "kormarc":
        return { text: toKormarcText(record, { fieldEndMark }) };
      case "mrk":
        return { text: toMrk(record) };
      case "json":
        return { text: JSON.stringify(toMarcJson(record), null, 2) };
      case "iso": {
        const { bytes, issues } = serializeIso2709(record);
        return { bytes, error: issues.map((i) => i.message).join(" ") || null };
      }
    }
  }, [record, format, fieldEndMark]);

  const fileName = `${suggestBaseName(file?.name ?? null, getTitleProper(record))}.${meta.ext}`;

  const onCopy = async () => {
    if (!("text" in output) || output.text === undefined) return;
    setCopied((await copyText(output.text)) ? "ok" : "fail");
    setTimeout(() => setCopied(null), 2000);
  };

  const onDownload = () => {
    if ("text" in output && output.text !== undefined)
      downloadBlob(output.text, fileName, meta.mime);
    else if ("bytes" in output && output.bytes)
      downloadBlob(output.bytes as BlobPart, fileName, meta.mime);
  };

  const onSendToInput = () => {
    if ("text" in output && output.text !== undefined) {
      loadText(output.text, `${sourceLabel ?? "레코드"} → ${meta.label}`);
      window.scrollTo({ top: 0, behavior: scrollBehavior() });
    }
  };

  const buttonClass =
    "flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-muted transition hover:bg-surface-2 hover:text-text disabled:opacity-40";

  return (
    <section
      aria-label="내보내기"
      className="rounded-2xl border border-border bg-surface p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">내보내기</h3>
        <div
          role="tablist"
          aria-label="내보낼 형식"
          onKeyDown={onTabListKeyDown}
          className="flex flex-wrap gap-1"
        >
          {FORMATS.map((f) => (
            <button
              key={f.key}
              type="button"
              role="tab"
              id={`export-tab-${f.key}`}
              aria-selected={format === f.key}
              aria-controls="export-tabpanel"
              tabIndex={format === f.key ? 0 : -1}
              onClick={() => setFormat(f.key)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                format === f.key
                  ? "bg-accent-soft text-accent"
                  : "text-muted hover:bg-surface-2 hover:text-text"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── 미리보기 ── */}
      <div
        role="tabpanel"
        id="export-tabpanel"
        aria-labelledby={`export-tab-${format}`}
      >
        {"text" in output && output.text !== undefined ? (
          <pre
            tabIndex={0}
            aria-label={`${meta.label} 미리보기`}
            className="max-h-72 overflow-auto rounded-lg border border-border bg-bg p-3 font-mono text-xs leading-5 whitespace-pre"
          >
            {output.text}
          </pre>
        ) : output.error ? (
          <p className="rounded-lg bg-grp-6/10 p-3 text-sm text-grp-6">
            ISO 2709로 바꿀 수 없어요: {output.error}
          </p>
        ) : (
          <div className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted">
            바이너리 파일이라 미리보기 대신 내려받기만 할 수 있어요.
            <br />
            <span className="font-mono text-text">
              {output.bytes?.length.toLocaleString()}바이트
            </span>{" "}
            · 안쪽 구조는 위의 <b>ISO 2709 구조</b>에서 볼 수 있어요.
          </div>
        )}
      </div>

      {/* ── 동작 ── */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div className="mr-auto flex flex-wrap items-center gap-3">
          {format === "kormarc" && (
            <label className="flex items-center gap-1.5 text-xs text-muted">
              <input
                type="checkbox"
                checked={fieldEndMark}
                onChange={(e) => setFieldEndMark(e.target.checked)}
                className="accent-accent"
              />
              줄 끝에 ▲ 붙이기
            </label>
          )}
          <span className="font-mono text-xs text-muted">{fileName}</span>
        </div>

        {meta.editable && (
          <button
            type="button"
            onClick={onSendToInput}
            className={buttonClass}
            title="이 형식으로 바꾼 텍스트를 입력창에 넣어서 바로 고쳐볼 수 있어요"
          >
            <FileInput className="size-3.5" aria-hidden="true" />
            입력창으로 보내기
          </button>
        )}
        {format !== "iso" && (
          <button
            type="button"
            onClick={() => void onCopy()}
            className={buttonClass}
          >
            {copied === "ok" ? (
              <Check className="size-3.5 text-grp-8" aria-hidden="true" />
            ) : (
              <Copy className="size-3.5" aria-hidden="true" />
            )}
            {copied === "ok"
              ? "복사했어요"
              : copied === "fail"
                ? "복사 실패"
                : "복사"}
          </button>
        )}
        <button
          type="button"
          onClick={onDownload}
          disabled={format === "iso" && !("bytes" in output && output.bytes)}
          className={buttonClass}
        >
          <Download className="size-3.5" aria-hidden="true" />
          내려받기
        </button>
      </div>
      <p className="sr-only" aria-live="polite">
        {copied === "ok"
          ? "클립보드에 복사했어요"
          : copied === "fail"
            ? "복사하지 못했어요"
            : ""}
      </p>
    </section>
  );
}
