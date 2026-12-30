import { describe, expect, it } from "vite-plus/test";

import {
  insertSidebarRowSpacer,
  threadRowProjectLabel,
  mobileThreadRowNeedsCard,
  threadRowDetails,
  setThreadRowDetail,
  MOBILE_DEFAULT_STORED_LAYOUT,
  moveSidebarRowToken,
  newestAgentSidebarRowLayout,
  resolveSidebarRowLayout,
  setSidebarRowLineKept,
  setSidebarRowTokenForm,
  SIDEBAR_ROW_ITEMS,
  storedSidebarRowLayout,
  withoutSidebarRowItem,
  type SidebarRowLayout,
} from "./threadRowLayout.ts";

const ids = (tokens: ReadonlyArray<{ id: string }> | null) => tokens?.map((token) => token.id);
const LINES = ["top", "middle", "bottom", "hidden"] as const;
const VISIBLE_LINES = ["top", "middle", "bottom"] as const;

describe("stored thread row layouts", () => {
  it.each([
    {
      name: "unknown ids, junk, and bad forms",
      stored: { top: ["", ":", "bogus", "branch:bogus"] },
    },
  ])("tolerates $name and fills in what it never mentions", ({ stored }) => {
    const layout = resolveSidebarRowLayout(stored);
    const placed = LINES.flatMap((line) => layout[line]).filter((token) => token.id !== "spacer");
    expect(placed.map((token) => token.id).toSorted()).toEqual(
      SIDEBAR_ROW_ITEMS.map((item) => item.id)
        .filter((id) => id !== "spacer")
        .toSorted(),
    );
    expect(layout.hidden.map((token) => token.id)).not.toContain("title");
    expect(layout.keepLines).toEqual([]);
    expect(resolveSidebarRowLayout(storedSidebarRowLayout(layout))).toEqual(layout);
  });
});

// Mulberry32: seeded, so a failure reproduces from its iteration.
function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe.each([
  { name: "web", defaults: undefined },
  { name: "mobile", defaults: MOBILE_DEFAULT_STORED_LAYOUT },
])("$name layout edits", ({ defaults }) => {
  it("keep every item once, the title visible, and survive a save after any edit sequence", () => {
    const next = random(42);
    const pick = <T>(values: ReadonlyArray<T>) => values[Math.floor(next() * values.length)]!;
    for (let run = 0; run < 60; run++) {
      let layout: SidebarRowLayout = resolveSidebarRowLayout({}, defaults);
      for (let step = 0; step < 20; step++) {
        const keys = LINES.flatMap((line) => layout[line].map((token) => token.key));
        const index = pick([0, 1, 3, Number.POSITIVE_INFINITY]);
        layout = pick([
          () => moveSidebarRowToken(layout, pick(keys), pick(LINES), index),
          () => setSidebarRowTokenForm(layout, pick(keys), pick(["wide", "compact"] as const)),
          () => {
            // Both settings screens toggle both lines together.
            const kept = next() < 0.5;
            return setSidebarRowLineKept(
              setSidebarRowLineKept(layout, "middle", kept),
              "bottom",
              kept,
            );
          },
          () => insertSidebarRowSpacer(layout, pick(VISIBLE_LINES), index).layout,
          () => withoutSidebarRowItem(layout, pick(SIDEBAR_ROW_ITEMS).id),
        ])();
        const tokens = LINES.flatMap((line) => layout[line]);
        const keysAfter = tokens.map((token) => token.key);
        expect(new Set(keysAfter).size, `run ${run} step ${step}`).toBe(keysAfter.length);
        expect(tokens.filter((token) => token.id !== "spacer")).toHaveLength(
          SIDEBAR_ROW_ITEMS.length - 1,
        );
        expect(ids(layout.hidden)).not.toContain("title");
        expect(ids(layout.hidden)).not.toContain("spacer");
        const saved = storedSidebarRowLayout(layout, defaults);
        const reloaded = resolveSidebarRowLayout(saved, defaults);
        expect(storedSidebarRowLayout(reloaded, defaults), `run ${run} step ${step}`).toEqual(
          saved,
        );
      }
    }
  });
});

it("takes the newest agent set across servers, and none older than a local edit", () => {
  const config = (setAt: string) => ({
    settings: { defaultSidebarRowLayout: { top: [setAt] }, defaultSidebarRowLayoutSetAt: setAt },
  });
  const configs = ["2026-11-27", "2026-11-29", "2026-11-28"].map(config);
  expect(newestAgentSidebarRowLayout(configs, "")).toEqual({
    layout: { top: ["2026-11-29"] },
    setAt: "2026-11-29",
  });
  expect(newestAgentSidebarRowLayout(configs, "2026-11-29")).toBeNull();
  expect(newestAgentSidebarRowLayout([config("")], "")).toBeNull();
});

describe("thread details", () => {
  it("hides only the selected label on web and in a custom stacked mobile row", () => {
    const web = resolveSidebarRowLayout({});
    const stacked = resolveSidebarRowLayout(
      {
        top: ["environment:wide", "time"],
        middle: ["projectIcon", "title:wrap"],
        bottom: ["projectName:folder", "branch:wide"],
      },
      MOBILE_DEFAULT_STORED_LAYOUT,
    );
    for (const layout of [web, stacked]) {
      for (const id of ["projectName", "environment"] as const) {
        const enabled = setThreadRowDetail(layout, id, true);
        expect(setThreadRowDetail(enabled, id, false)).toEqual(withoutSidebarRowItem(enabled, id));
      }
    }
  });

  it("uses card rendering for each enabled detail even when both location labels are hidden", () => {
    let plain = resolveSidebarRowLayout({}, MOBILE_DEFAULT_STORED_LAYOUT);
    const items = ["projectName", "environment", "projectIcon", "agents", "pullRequest"] as const;
    for (const id of items) plain = setThreadRowDetail(plain, id, false);
    expect(mobileThreadRowNeedsCard(plain)).toBe(false);
    for (const id of items) {
      expect(mobileThreadRowNeedsCard(setThreadRowDetail(plain, id, true)), id).toBe(true);
    }
  });

  it("swaps only the folder and computer in an advanced layout", () => {
    const custom = resolveSidebarRowLayout(
      {
        top: ["time", "projectIcon"],
        middle: ["branch", "title:wrap"],
        bottom: ["environment:wide", "spacer", "projectName:folder"],
        keep: ["middle"],
      },
      MOBILE_DEFAULT_STORED_LAYOUT,
    );
    const swapped = setThreadRowDetail(custom, "folderFirst", true);
    expect(swapped).toEqual({
      ...custom,
      bottom: [custom.bottom[2], custom.bottom[1], custom.bottom[0], ...custom.bottom.slice(3)],
    });
    expect(setThreadRowDetail(swapped, "folderFirst", false)).toEqual(custom);
  });

  it("shows the directory independently of a renamed project, including Windows roots", () => {
    expect(threadRowProjectLabel("folder", "/code/app/", "Client")).toBe("app");
    expect(threadRowProjectLabel("folder", "C:\\code\\app\\", "Client")).toBe("app");
    expect(threadRowProjectLabel("name", "/code/app", "Client")).toBe("Client");
    expect(threadRowProjectLabel("folder", null, null)).toBeNull();
  });
  it("keeps title, folder and computer readable and preserves advanced choices across edits", () => {
    const defaults = MOBILE_DEFAULT_STORED_LAYOUT;
    const initial = resolveSidebarRowLayout({}, defaults);
    expect(ids(initial.top)).toEqual(["title", "time"]);
    expect(ids(initial.bottom)).toEqual([
      "projectName",
      "environment",
      "spacer",
      "pullRequest",
      "agents",
    ]);
    expect(threadRowDetails(initial)).toMatchObject({
      projectName: true,
      environment: true,
      projectIcon: false,
      folderFirst: true,
      above: false,
      stacked: false,
    });
    let row = moveSidebarRowToken(initial, "branch", "bottom", 2);
    for (const id of [
      "above",
      "stacked",
      "folderFirst",
      "projectIcon",
      "pullRequest",
      "agents",
      "environment",
      "projectName",
      "environment",
      "projectName",
    ] as const) {
      const on = !threadRowDetails(row)[id];
      row = resolveSidebarRowLayout(
        storedSidebarRowLayout(setThreadRowDetail(row, id, on), defaults),
        defaults,
      );
      expect(threadRowDetails(row)[id]).toBe(on);
      expect(ids(row.bottom)).toContain("branch");
      expect(ids(row.top)).not.toEqual([]);
    }
    expect(ids(row.top)?.slice(0, 2)).toEqual(["projectName", "environment"]);
    expect(ids(row.bottom)?.slice(0, 2)).toEqual(["projectIcon", "title"]);
  });
});
