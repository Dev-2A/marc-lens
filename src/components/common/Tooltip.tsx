import type { ReactNode } from "react";

interface Props {
  content: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * 마우스를 올리거나 키보드 포커스가 들어오면 위쪽에 뜨는 가벼운 툴팁 (CSS만 사용).
 * - 툴팁은 시각적 보조라서 aria-hidden 처리하고,
 *   스크린리더에는 트리거 쪽에서 sr-only 텍스트로 같은 정보를 제공한다.
 * - 이름 있는 그룹(group/tip)을 써서 바깥 group 클래스와 섞이지 않게 한다.
 */
export function Tooltip({ content, children, className = "" }: Props) {
  return (
    <span className={`group/tip relative inline-flex ${className}`}>
      {children}
      <span
        aria-hidden="true"
        className="pointer-events-none invisible absolute bottom-full left-0 z-30 mb-1.5 w-max max-w-80 rounded-lg border border-border bg-surface px-3 py-2 text-left text-xs font-normal whitespace-normal text-text opacity-0 shadow-lg transition-opacity group-hover/tip:visible group-hover/tip:opacity-100 group-focus-within/tip:visible group-focus-within/tip:opacity-100"
      >
        {content}
      </span>
    </span>
  );
}
