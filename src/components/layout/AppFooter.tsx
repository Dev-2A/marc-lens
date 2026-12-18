import { KORMARC_SOURCE } from "@/core/dictionary";
import { APP_VERSION, REPO_URL } from "@/lib/appInfo";

export function AppFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>
          MARC Lens v{APP_VERSION} · 레코드는 이 브라우저 안에서만 처리돼요
          (서버로 보내지 않아요)
        </p>
        <p className="flex flex-wrap gap-x-3 gap-y-1">
          <a
            href={KORMARC_SOURCE.url}
            target="_blank"
            rel="noreferrer"
            className="underline-offset-2 hover:text-accent hover:underline"
          >
            필드 설명 출처: {KORMARC_SOURCE.publisher}
          </a>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="underline-offset-2 hover:text-accent hover:underline"
          >
            GitHub
          </a>
        </p>
      </div>
    </footer>
  );
}
