/** 사용자가 OS에서 "동작 줄이기"를 켰으면 부드러운 스크롤 대신 바로 이동 */
export function scrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "auto"
    : "smooth";
}
