import { describe, expect, it } from "vitest";
import {
  calculateStreaks,
  getCurrentStreak,
  getLongestStreak,
  previousLocalDate
} from "./timezone.js";

describe("timezone-aware streak logic", () => {
  const tz = "Asia/Kolkata";

  it("uses local calendar days rather than elapsed hours", () => {
    const dates = ["2026-03-10", "2026-03-11", "2026-03-12"];
    expect(getLongestStreak(dates, tz)).toBe(3);
  });

  it("counts a current streak ending today", () => {
    expect(getCurrentStreak(["2026-08-23", "2026-08-24", "2026-08-25"], tz, "2026-08-25")).toBe(3);
  });

  it("allows current streak to end yesterday", () => {
    expect(getCurrentStreak(["2026-08-23", "2026-08-24"], tz, "2026-08-25")).toBe(2);
  });

  it("returns zero when neither today nor yesterday is checked in", () => {
    expect(getCurrentStreak(["2026-08-22"], tz, "2026-08-25")).toBe(0);
  });

  it("finds longest streak after gaps and backfills", () => {
    expect(getLongestStreak(
      ["2026-08-01", "2026-08-02", "2026-08-04", "2026-08-05", "2026-08-06"],
      tz
    )).toBe(3);
  });

  it("calculates both streaks from unique local dates", () => {
    expect(calculateStreaks(["2026-08-24", "2026-08-25", "2026-08-25"], tz)).toEqual({
      currentStreak: 2,
      longestStreak: 2
    });
  });

  it("moves correctly across month boundaries", () => {
    expect(previousLocalDate("2026-03-01", tz)).toBe("2026-02-28");
  });
});
