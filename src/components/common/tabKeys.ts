import type { KeyboardEvent } from "react";

/**
 * role="tablist" 키보드 조작 (WAI-ARIA 탭 패턴, 자동 활성화)
 * ← → 로 이웃 탭, Home / End 로 처음·끝 탭으로 이동하면서 바로 선택한다.
 * 탭 버튼은 선택된 것만 tabIndex=0, 나머지는 -1로 두면 Tab 한 번에 탭 묶음을 지나간다.
 */
export function onTabListKeyDown(e: KeyboardEvent<HTMLElement>) {
  const tabs = Array.from(
    e.currentTarget.querySelectorAll<HTMLButtonElement>(
      '[role="tab"]:not(:disabled)',
    ),
  );
  const index = tabs.indexOf(document.activeElement as HTMLButtonElement);
  if (index < 0) return;

  const targets: Record<string, number> = {
    ArrowRight: index + 1,
    ArrowLeft: index - 1,
    Home: 0,
    End: tabs.length - 1,
  };
  const next = targets[e.key];
  if (next === undefined) return;

  e.preventDefault();
  const tab = tabs[(next + tabs.length) % tabs.length];
  tab.focus();
  tab.click();
}
