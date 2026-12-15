import { useEffect } from "react";
import { decodeShareToken, readShareToken } from "@/lib/share";
import { useRecordStore } from "@/store/recordStore";

/**
 * 주소에 #r=… 가 있으면 레코드를 불러온다.
 * - 처음 열 때, 그리고 같은 탭에서 다른 공유 링크를 붙여넣었을 때(hashchange)
 * - 불러온 뒤에는 주소에서 #r=… 를 지워서 새로고침해도 편집 내용이 덮어써지지 않게 한다
 */
export function useShareLinkLoader() {
  useEffect(() => {
    let cancelled = false;

    const loadFromHash = async () => {
      const token = readShareToken(window.location.hash);
      if (token === null) return;
      const text = await decodeShareToken(token);
      if (cancelled) return;

      history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
      if (text === null) {
        useRecordStore.setState({
          inputError: "공유 링크가 손상돼서 레코드를 열지 못했어요.",
        });
        return;
      }
      useRecordStore.getState().loadText(text, "공유 링크");
    };

    void loadFromHash();
    const onHashChange = () => void loadFromHash();
    window.addEventListener("hashchange", onHashChange);
    return () => {
      cancelled = true;
      window.removeEventListener("hashchange", onHashChange);
    };
  }, []);
}
