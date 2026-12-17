import { useEffect, useRef, useState, type DragEvent } from "react";
import {
  CircleAlert,
  FileDigit,
  FolderOpen,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { FORMAT_OPTIONS } from "@/core/marc/formatLabels";
import { LEADER_ID } from "@/core/marc/constants";
import { findIdAtOffset } from "@/core/marc/record";
import { useRecordStore, type FormatOption } from "@/store/recordStore";
import { ParseStatus } from "./ParseStatus";
import { SampleButtons } from "./SampleButtons";
import { HistoryMenu } from "./HistoryMenu";
import { ShareButton } from "./ShareButton";

const ACCEPT = ".mrc,.marc,.mrk,.txt,.dat,.iso";

export function InputPanel() {
  const text = useRecordStore((s) => s.text);
  const file = useRecordStore((s) => s.file);
  const formatOption = useRecordStore((s) => s.formatOption);
  const sourceLabel = useRecordStore((s) => s.sourceLabel);
  const edited = useRecordStore((s) => s.edited);
  const inputError = useRecordStore((s) => s.inputError);
  const setText = useRecordStore((s) => s.setText);
  const setFormatOption = useRecordStore((s) => s.setFormatOption);
  const loadFile = useRecordStore((s) => s.loadFile);
  const clear = useRecordStore((s) => s.clear);
  const clearInputError = useRecordStore((s) => s.clearInputError);
  const result = useRecordStore((s) => s.result);
  const selectedFieldId = useRecordStore((s) => s.selectedFieldId);
  const selectionSource = useRecordStore((s) => s.selectionSource);
  const selectionNonce = useRecordStore((s) => s.selectionNonce);
  const selectField = useRecordStore((s) => s.selectField);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [dragging, setDragging] = useState(false);

  // 텍스트 형식일 때만 span이 입력창의 문자 위치와 일치한다
  // (붙여넣은 ISO 2709는 span이 바이트 오프셋이라 연동하지 않음)
  const linkable = result?.record != null && result.format !== "iso2709";

  // ── 트리에서 필드를 클릭하면 입력창에서 그 줄을 선택해서 보여준다 ──
  useEffect(() => {
    const textarea = textareaRef.current;
    const record = result?.record;
    if (
      selectionSource === "input" ||
      !selectionSource ||
      !textarea ||
      !record ||
      !linkable ||
      !selectedFieldId
    )
      return;
    const span =
      selectedFieldId === LEADER_ID
        ? record.leader.span
        : record.fields.find((f) => f.id === selectedFieldId)?.span;
    if (!span) return;

    // 모바일(좁은 화면)에서는 포커스를 옮기면 키보드가 올라와서 넓은 화면에서만 연동
    if (!window.matchMedia("(min-width: 1024px)").matches) return;

    // 키보드로 고른 경우(트리에서 Enter 등)에는 포커스를 원래 자리에 남겨 둔다.
    // 입력창으로 포커스를 뺏으면 키보드 사용자가 트리에서 위치를 잃기 때문.
    const keyboardOrigin =
      document.activeElement instanceof HTMLElement &&
      document.activeElement.matches(":focus-visible");
    if (!keyboardOrigin) textarea.focus({ preventScroll: true });
    textarea.setSelectionRange(span.start, span.end);
    const lineIndex =
      textarea.value.slice(0, span.start).split("\n").length - 1;
    const lineHeight =
      Number.parseFloat(getComputedStyle(textarea).lineHeight) || 24;
    textarea.scrollTop = Math.max(
      0,
      lineIndex * lineHeight - textarea.clientHeight / 3,
    );
    textarea.scrollLeft = 0;
    // selectionNonce: 같은 필드를 다시 클릭해도 다시 강조되도록 의존성에 포함
  }, [selectedFieldId, selectionSource, selectionNonce, result, linkable]);

  // ── 입력창 커서가 움직이면 그 위치의 필드를 트리에서 선택 ──
  const syncCaretToTree = () => {
    const textarea = textareaRef.current;
    if (!textarea || !linkable || !result?.record) return;
    selectField(
      findIdAtOffset(result.record, textarea.selectionStart),
      "input",
    );
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) void loadFile(dropped);
  };

  return (
    <section
      aria-label="MARC 레코드 입력"
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        // 자식 요소로 이동할 때 깜빡이지 않도록 패널 밖으로 나갈 때만 해제
        if (!e.currentTarget.contains(e.relatedTarget as Node | null))
          setDragging(false);
      }}
      onDrop={onDrop}
      className={`relative flex flex-col gap-3 rounded-2xl border bg-surface p-4 transition ${
        dragging ? "border-accent ring-2 ring-accent/40" : "border-border"
      }`}
    >
      {/* ── 툴바 ── */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">입력</h2>
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <label className="sr-only" htmlFor="format-option">
            입력 형식
          </label>
          <select
            id="format-option"
            value={formatOption}
            onChange={(e) => setFormatOption(e.target.value as FormatOption)}
            disabled={file !== null}
            className="rounded-md border border-border bg-surface px-2 py-1 text-xs text-text disabled:opacity-50"
          >
            {FORMAT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-muted transition hover:bg-surface-2 hover:text-text"
          >
            <FolderOpen className="size-3.5" aria-hidden="true" />
            파일 열기
          </button>
          <HistoryMenu />
          <ShareButton />
          <button
            type="button"
            onClick={clear}
            disabled={!file && text.length === 0}
            aria-label="입력 지우기"
            className="rounded-md border border-border p-1 text-muted transition hover:bg-surface-2 hover:text-text disabled:opacity-40"
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPT}
            className="hidden"
            onChange={(e) => {
              const picked = e.target.files?.[0];
              if (picked) void loadFile(picked);
              e.target.value = ""; // 같은 파일을 다시 골라도 onChange가 동작하도록
            }}
          />
        </div>
      </div>

      <SampleButtons />

      {sourceLabel && (
        <p className="text-xs text-muted">
          불러온 출처:{" "}
          <span className="font-medium text-text">{sourceLabel}</span>
          {edited && <span className="ml-1 text-grp-7">· 수정됨</span>}
        </p>
      )}

      {/* ── 입력 단계 오류 (파일 크기 초과, 손상된 공유 링크 등) ── */}
      {inputError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-grp-6/40 bg-grp-6/10 px-3 py-2 text-sm text-grp-6"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p className="flex-1">{inputError}</p>
          <button
            type="button"
            onClick={clearInputError}
            aria-label="안내 닫기"
            className="rounded p-0.5 transition hover:bg-grp-6/15"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* ── 입력 영역: ISO 2709 파일이면 읽기 전용 카드, 아니면 텍스트 편집 ── */}
      {file ? (
        <div className="flex min-h-72 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-surface-2 p-6 text-center">
          <FileDigit className="size-8 text-accent" aria-hidden="true" />
          <p className="font-mono text-sm font-semibold">{file.name}</p>
          <p className="text-xs text-muted">
            ISO 2709 바이너리 · {file.size.toLocaleString()}바이트
          </p>
          <p className="text-xs text-muted">
            바이너리 파일은 직접 편집할 수 없어요. 다른 레코드를 보려면 지우고
            다시 불러오세요.
          </p>
        </div>
      ) : (
        <div className="relative">
          <label className="sr-only" htmlFor="marc-input">
            MARC 레코드 텍스트
          </label>
          <textarea
            ref={textareaRef}
            id="marc-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onSelect={syncCaretToTree}
            wrap="off"
            spellCheck={false}
            placeholder={
              "LDR 00000nam  2200000 c 4500\n245 10 ▼a서명 :▼b부서명 /▼d저자\n…\n\n또는 =LDR  … 형식(.mrk)"
            }
            className="min-h-72 w-full resize-y rounded-xl border border-border bg-bg p-3 font-mono text-sm leading-6 text-text outline-none placeholder:text-muted/60 focus:border-accent"
          />
        </div>
      )}

      <ParseStatus />

      {/* ── 드래그 중 오버레이 ── */}
      {dragging && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-2xl bg-accent-soft/90 text-accent">
          <Upload className="size-8" aria-hidden="true" />
          <p className="text-sm font-semibold">여기에 놓으면 불러와요</p>
          <p className="text-xs">.mrc · .mrk · .txt</p>
        </div>
      )}
    </section>
  );
}
