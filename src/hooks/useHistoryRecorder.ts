import { useEffect } from "react";
import { createHistoryEntry } from "@/core/history";
import { useHistoryStore } from "@/store/historyStore";
import { useRecordStore } from "@/store/recordStore";

/** 입력이 멈추고 이만큼 지나면 저장 (타이핑할 때마다 저장하지 않도록) */
const SAVE_DELAY = 1000;

/**
 * 지금 보고 있는 레코드를 최근 기록에 자동으로 남긴다.
 * - 같은 불러오기 세션에서 고치면 같은 항목을 갱신
 * - 고치지 않은 샘플은 언제든 다시 열 수 있으니 남기지 않음
 */
export function useHistoryRecorder() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const unsubscribe = useRecordStore.subscribe((state, prev) => {
      // 선택만 바뀐 경우 등은 무시: 내용이 바뀌었을 때만
      if (state.result === prev.result && state.sessionId === prev.sessionId)
        return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        const current = useRecordStore.getState();
        if (current.fromSample && !current.edited) return;
        const entry = createHistoryEntry(current);
        if (entry) useHistoryStore.getState().save(entry);
      }, SAVE_DELAY);
    });

    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, []);
}
