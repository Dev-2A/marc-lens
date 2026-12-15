import { describe, expect, it } from "vitest";
import { formatRelativeTime } from "./time";

describe("formatRelativeTime", () => {
  const now = new Date(2026, 11, 14, 18, 0).getTime();
  it("가까운 시간은 상대 표현으로", () => {
    expect(formatRelativeTime(now - 10_000, now)).toBe("방금");
    expect(formatRelativeTime(now - 5 * 60_000, now)).toBe("5분 전");
    expect(formatRelativeTime(now - 3 * 3_600_000, now)).toBe("3시간 전");
    expect(formatRelativeTime(now - 30 * 3_600_000, now)).toBe("어제");
  });
  it("그보다 오래되면 날짜로", () => {
    expect(formatRelativeTime(new Date(2026, 11, 7).getTime(), now)).toBe(
      "12. 7.",
    );
    expect(formatRelativeTime(new Date(2025, 0, 2).getTime(), now)).toBe(
      "2025. 1. 2.",
    );
  });
});
