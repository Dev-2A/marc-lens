import { useState } from "react";
import { Check, Link2 } from "lucide-react";
import { toKormarcText } from "@/core/serializers";
import { copyText } from "@/lib/download";
import { buildShareUrl, SHARE_URL_SOFT_LIMIT } from "@/lib/share";
import { useRecordStore } from "@/store/recordStore";

type Status = { kind: "ok"; long: boolean } | { kind: "fail" } | null;

/**
 * 지금 레코드를 담은 공유 링크를 복사한다.
 * 텍스트 입력은 그대로, ISO 2709 파일은 KORMARC 표시 형식으로 바꿔서 담는다.
 */
export function ShareButton() {
  const text = useRecordStore((s) => s.text);
  const file = useRecordStore((s) => s.file);
  const record = useRecordStore((s) => s.result?.record ?? null);
  const [status, setStatus] = useState<Status>(null);

  const onShare = async () => {
    if (!record) return;
    const content = file ? toKormarcText(record) : text;
    const url = await buildShareUrl(content, window.location.href);
    const copied = await copyText(url);
    setStatus(
      copied
        ? { kind: "ok", long: url.length > SHARE_URL_SOFT_LIMIT }
        : { kind: "fail" },
    );
    setTimeout(() => setStatus(null), 3000);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => void onShare()}
        disabled={!record}
        title={
          file
            ? "ISO 2709 파일은 KORMARC 표시 형식으로 바꿔서 링크에 담아요"
            : "이 레코드를 담은 링크를 복사해요"
        }
        className="flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-muted transition hover:bg-surface-2 hover:text-text disabled:opacity-40"
      >
        {status?.kind === "ok" ? (
          <Check className="size-3.5 text-grp-8" aria-hidden="true" />
        ) : (
          <Link2 className="size-3.5" aria-hidden="true" />
        )}
        {status?.kind === "ok"
          ? "복사됨"
          : status?.kind === "fail"
            ? "복사 실패"
            : "링크"}
      </button>
      <p
        role="status"
        className={
          status?.kind === "ok" && status.long
            ? "absolute right-0 top-full z-30 mt-1 w-56 rounded-lg border border-border bg-surface p-2 text-[11px] text-grp-7 shadow-lg"
            : "sr-only"
        }
      >
        {status?.kind === "ok"
          ? status.long
            ? "링크를 복사했어요. 주소가 길어서 일부 메신저에서는 잘릴 수 있어요."
            : "공유 링크를 복사했어요"
          : status?.kind === "fail"
            ? "링크를 복사하지 못했어요"
            : ""}
      </p>
    </div>
  );
}
