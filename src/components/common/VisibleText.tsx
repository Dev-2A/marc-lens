import { Fragment } from "react/jsx-runtime";
import { VISIBLE_BLANK } from "@/core/marc/constants";

/**
 * 리더·008처럼 "공백도 값"인 문자열을 보여줄 때, 공백을 옅은 ␣ 로 바꿔 자리를 드러낸다.
 * 화면용 표시는 스크린리더에서 숨기고, 원문은 sr-only로 한 번만 읽히게 한다.
 * relative: sr-only(absolute)가 가로 스크롤 상자 밖으로 빠져나가 페이지를 넓히지 않도록 가둔다.
 */
export function VisibleText({
  value,
  className = "",
}: {
  value: string;
  className?: string;
}) {
  const parts = value.split(/( +)/); // 공백 덩어리를 구분자로 유지
  return (
    <span className={`relative font-mono whitespace-pre ${className}`}>
      <span aria-hidden="true">
        {parts.map((part, i) =>
          part.startsWith(" ") ? (
            <span key={i} className="text-muted/50">
              {VISIBLE_BLANK.repeat(part.length)}
            </span>
          ) : (
            <Fragment key={i}>{part}</Fragment>
          ),
        )}
      </span>
      <span className="sr-only">{value}</span>
    </span>
  );
}
