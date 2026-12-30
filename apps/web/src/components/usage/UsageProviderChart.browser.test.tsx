import { enumerateDays, makeWindow } from "@t3tools/shared/usageFormat";
import { expect, it } from "vite-plus/test";

import { render } from "../../../test/render";
import { UsageProviderChart } from "./UsageProviderChart";
import { readUsagePagePreferences, saveUsagePagePreferences } from "./usagePagePreferences";

it.each([180, 365] as const)(
  "restores a %i-day window and describes each weekly total",
  async (windowDays) => {
    const previous = readUsagePagePreferences();
    try {
      saveUsagePagePreferences({ windowDays, metric: "tokens" });
      expect(readUsagePagePreferences()).toMatchObject({ windowDays, metric: "tokens" });
    } finally {
      saveUsagePagePreferences(previous);
    }
    const window = makeWindow(windowDays);
    const days = enumerateDays(window.sinceDay, window.untilDay);
    await using screen = await render(
      <UsageProviderChart
        metric="tokens"
        providers={["codex"]}
        days={days}
        daily={[window.sinceDay, window.untilDay].map((day) => ({
          day,
          costUsd: 1,
          totalTokens: 42,
          byProvider: new Map([["codex" as const, { costUsd: 1, totalTokens: 42 }]]),
        }))}
        hours={[]}
        hourly={[]}
        resolution="day"
        referenceTime={undefined}
        timeZone={window.timeZone}
        hour12={false}
      />,
    );
    const table = screen
      .getByRole("table", { name: "Weekly processed tokens by provider" })
      .element();
    const rows = table.querySelectorAll("tbody tr");
    expect(rows).toHaveLength(Math.ceil(windowDays / 7));
    expect(rows[0]?.textContent).toContain("42");
    expect(rows[rows.length - 1]?.textContent).toContain("42");
  },
);
