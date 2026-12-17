import { useEffect } from "react";
import { getTitleProper } from "@/core/marc/record";
import { useRecordStore } from "@/store/recordStore";

const APP_NAME = "MARC Lens";

/** 브라우저 탭 제목에 지금 보는 레코드의 서명을 보여준다 ("도서관의 조용한 알고리즘 · MARC Lens") */
export function useDocumentTitle() {
  const record = useRecordStore((s) => s.result?.record ?? null);
  const title = record ? getTitleProper(record) : null;

  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME;
  }, [title]);
}
