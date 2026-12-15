import { create } from "zustand";
import type { MarcIssue, ParseResult, SourceFormat } from "@/core/marc/types";
import { looksLikeIso2709, parseIso2709, parseMarcText } from "@/core/parsers";
import { SAMPLE_RECORDS } from "@/data/samples";
import { collectIssues } from "@/core/validator";

export type FormatOption = "auto" | SourceFormat;

/**
 * 선택이 어디서 시작됐는지
 * - tree: 트리에서 클릭 → 입력창 강조 (트리는 이미 보이므로 스크롤 안 함)
 * - input: 입력창 커서 이동 → 트리 스크롤 (입력창은 건드리지 않음)
 * - panel: 문제 목록·구조 뷰 등 다른 패널에서 클릭 → 입력창 강조 + 트리 스크롤
 */
export type SelectionSource = "tree" | "input" | "panel";

/** 불러온 ISO 2709 파일 (바이너리라 텍스트 편집 대신 읽기 전용으로 보여준다) */
export interface LoadedFile {
  name: string;
  size: number;
}

/** 파일 크기 상한: MARC 레코드 1건은 보통 수 KB라서 넉넉하게 5MB */
export const MAX_FILE_SIZE = 5 * 1024 * 1024;

interface RecordState {
  /** 입력창의 텍스트 (ISO 2709 파일 모드일 때는 빈 문자열) */
  text: string;
  /** ISO 2709 파일 모드일 때만 값이 있음 */
  file: LoadedFile | null;
  formatOption: FormatOption;
  /** 출처 표시 (예: "샘플 · 국내 단행본", "record.mrk") */
  sourceLabel: string | null;
  /** 불러온 뒤 사용자가 직접 고쳤는지 */
  edited: boolean;
  /** 파싱 결과. 입력이 비었으면 null, 형식을 모르면 result는 null이고 text는 있음 */
  result: ParseResult | null;
  /** 파싱 문제 + 내용 검사 문제 (Step 10) */
  issues: MarcIssue[];
  /** ISO 2709로 읽었을 때 원본 바이트 (Step 9 구조 뷰에서 사용) */
  isoBytes: Uint8Array | null;
  /** 파일 읽기 실패 등 입력 단계의 오류 메시지 */
  inputError: string | null;
  /** 선택된 리더/필드 id (리더는 LEADER_ID) */
  selectedFieldId: string | null;
  selectionSource: SelectionSource | null;
  /** 같은 필드를 다시 클릭해도 입력창 강조가 다시 동작하도록 매번 증가 */
  selectionNonce: number;
  /** 불러오기 세션 id. 새로 불러오거나 지울 때마다 바뀐다 (최근 기록에서 같은 작업을 한 항목으로 묶는 데 사용) */
  sessionId: string;
  /** 샘플에서 불러왔는지 (고치지 않은 샘플은 최근 기록에 남기지 않음) */
  fromSample: boolean;

  setText: (text: string) => void;
  setFormatOption: (option: FormatOption) => void;
  loadSample: (sampleId: string) => void;
  loadFile: (file: File) => Promise<void>;
  /** 바이트를 불러온다. ISO 2709면 파일 모드, 아니면 텍스트로 (파일 열기·최근 기록 복원에서 사용) */
  loadBytes: (bytes: Uint8Array, name: string) => void;
  /** 변환한 텍스트 등을 새 입력으로 불러온다 (예: ISO 2709 → KORMARC 표시 형식으로 편집) */
  loadText: (text: string, sourceLabel: string) => void;
  clear: () => void;
  /** 입력 단계 오류 안내를 닫는다 */
  clearInputError: () => void;
  selectField: (id: string | null, source: SelectionSource) => void;
}

/** 텍스트를 현재 형식 옵션으로 파싱하고 내용 검사까지 한다 */
function parseText(text: string, option: FormatOption) {
  if (text.trim().length === 0)
    return { result: null, issues: [], isoBytes: null };
  const result = parseMarcText(text, option === "auto" ? undefined : option);
  const isoBytes =
    result?.format === "iso2709" ? new TextEncoder().encode(text) : null;
  return { result, issues: collectIssues(result), isoBytes };
}

let sessionSeq = 0;
const newSessionId = () => `s-${Date.now().toString(36)}-${++sessionSeq}`;

const EMPTY = {
  text: "",
  file: null,
  sourceLabel: null,
  edited: false,
  result: null,
  issues: [],
  isoBytes: null,
  inputError: null,
  selectedFieldId: null,
  selectionSource: null,
  fromSample: false,
};

export const useRecordStore = create<RecordState>((set, get) => ({
  ...EMPTY,
  formatOption: "auto",
  selectionNonce: 0,
  sessionId: newSessionId(),

  setText: (text) => {
    const { formatOption, sourceLabel } = get();
    set({
      text,
      file: null,
      inputError: null,
      edited: sourceLabel !== null,
      ...parseText(text, formatOption),
    });
  },

  setFormatOption: (formatOption) => {
    const { text, file } = get();
    set({ formatOption });
    // ISO 2709 파일 모드에서는 형식 옵션이 의미가 없으므로 텍스트일 때만 다시 파싱
    if (!file) set(parseText(text, formatOption));
  },

  loadSample: (sampleId) => {
    const sample = SAMPLE_RECORDS.find((s) => s.id === sampleId);
    if (!sample) return;
    set({
      ...EMPTY,
      sessionId: newSessionId(),
      fromSample: true,
      text: sample.text,
      formatOption: "auto",
      sourceLabel: `샘플 · ${sample.title}`,
      ...parseText(sample.text, "auto"),
    });
  },

  loadFile: async (file) => {
    if (file.size > MAX_FILE_SIZE) {
      set({
        inputError: `파일이 너무 커요. (${(file.size / 1024 / 1024).toFixed(1)}MB, 최대 5MB)`,
      });
      return;
    }
    let bytes: Uint8Array;
    try {
      bytes = new Uint8Array(await file.arrayBuffer());
    } catch {
      set({ inputError: "파일을 읽지 못했어요." });
      return;
    }
    get().loadBytes(bytes, file.name);
  },

  loadBytes: (bytes, name) => {
    // 바이너리(ISO 2709) → 읽기 전용 파일 모드
    if (looksLikeIso2709(bytes)) {
      const result = parseIso2709(bytes);
      set({
        ...EMPTY,
        sessionId: newSessionId(),
        file: { name, size: bytes.length },
        sourceLabel: name,
        result,
        issues: collectIssues(result),
        isoBytes: bytes,
      });
      return;
    }

    // 텍스트(.mrk / KORMARC 표시 형식) → 입력창에 넣어서 편집 가능하게
    const text = new TextDecoder("utf-8").decode(bytes);
    set({
      ...EMPTY,
      sessionId: newSessionId(),
      text,
      sourceLabel: name,
      ...parseText(text, get().formatOption),
    });
  },

  loadText: (text, sourceLabel) =>
    set({
      ...EMPTY,
      sessionId: newSessionId(),
      text,
      formatOption: "auto",
      sourceLabel,
      ...parseText(text, "auto"),
    }),

  clear: () => set({ ...EMPTY, sessionId: newSessionId() }),

  clearInputError: () => set({ inputError: null }),

  selectField: (id, source) =>
    set((state) => {
      // 입력창 커서가 같은 필드 안에서 움직일 때는 상태를 바꾸지 않아 불필요한 렌더를 막는다
      if (source === "input" && state.selectedFieldId === id) return state;
      return {
        selectedFieldId: id,
        selectionSource: source,
        selectionNonce: state.selectionNonce + 1,
      };
    }),
}));
