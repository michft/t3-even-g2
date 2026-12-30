import { describe, expect, it } from "vite-plus/test";
import { enumerateDays, makeWindow } from "@t3tools/shared/usageFormat";
import { usageChartSeries } from "./usageSelection.ts";

describe("usageChartSeries", () => {
  it.each([180, 365])("keeps empty weeks and exact provider amounts over %i days", (length) => {
    const window = makeWindow(length);
    const days = enumerateDays(window.sinceDay, window.untilDay);
    const daily = [0, 6, length - 1].map((index) => ({
      day: days[index]!,
      costUsd: 3,
      totalTokens: 15,
      byProvider: new Map([
        ["codex" as const, { costUsd: 1, totalTokens: 10 }],
        ["claude" as const, { costUsd: 2, totalTokens: 5 }],
      ]),
    }));
    const chart = usageChartSeries(days, daily);
    expect(chart.days).toHaveLength(Math.ceil(length / 7));
    expect(chart.daily[0]?.byProvider.get("codex")).toEqual({ costUsd: 2, totalTokens: 20 });
    expect(chart.daily[1]?.totalTokens).toBe(0);
    expect(chart.daily.at(-1)?.costUsd).toBe(3);
    expect(chart.ends.get(chart.days.at(-1)!)).toBe(window.untilDay);
    expect(chart.daily.reduce((sum, entry) => sum + entry.totalTokens, 0)).toBe(45);
    expect(chart.daily.reduce((sum, entry) => sum + entry.costUsd, 0)).toBe(9);
  });

  it("leaves the daily chart unchanged at 90 days", () => {
    const window = makeWindow(90);
    const days = enumerateDays(window.sinceDay, window.untilDay);
    expect(usageChartSeries(days, []).days).toBe(days);
  });
});
