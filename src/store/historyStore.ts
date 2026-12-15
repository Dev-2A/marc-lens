import { create } from "zustand";
import {
  HISTORY_STORAGE_KEY,
  parseHistory,
  upsertEntry,
  type HistoryEntry,
} from "@/core/history";

function readStorage(): HistoryEntry[] {
  try {
    return parseHistory(localStorage.getItem(HISTORY_STORAGE_KEY));
  } catch {
    return [];
  }
}

/** 저장. 용량이 모자라면 오래된 것부터 빼면서 다시 시도한다 */
function writeStorage(entries: HistoryEntry[]): HistoryEntry[] {
  let list = entries;
  while (true) {
    try {
      if (list.length === 0) localStorage.removeItem(HISTORY_STORAGE_KEY);
      else localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(list));
      return list;
    } catch {
      if (list.length <= 1) return list; // 저장소를 못 쓰는 환경: 메모리에만 유지
      list = list.slice(0, -1);
    }
  }
}

interface HistoryState {
  entries: HistoryEntry[];
  save: (entry: HistoryEntry) => void;
  remove: (id: string) => void;
  clearAll: () => void;
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  entries: readStorage(),
  save: (entry) =>
    set({ entries: writeStorage(upsertEntry(get().entries, entry)) }),
  remove: (id) =>
    set({ entries: writeStorage(get().entries.filter((e) => e.id !== id)) }),
  clearAll: () => set({ entries: writeStorage([]) }),
}));
