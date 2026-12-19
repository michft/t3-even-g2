import { mSource } from "gt-react-native";
import { expect, it, vi } from "vite-plus/test";
import { threadSurfaces } from "./thread-surfaces";

it("keeps tabs inline, hides unavailable tools and waits for dismissal before opening a route", () => {
  const select = vi.fn();
  const close = vi.fn<(then?: () => void) => void>();
  const terminal = vi.fn();
  const { tabs, actions } = threadSurfaces(
    { files: false, git: true, select, terminal },
    close,
    mSource,
  );
  expect(tabs.map((tab) => tab.key)).toEqual(["agents", "workflows", "git"]);
  expect(actions.map((action) => action.label)).toEqual([
    "Subagents",
    "Workflows",
    "Git and changes",
    "Terminal",
  ]);
  actions[0]?.open();
  actions[1]?.open();
  expect(select.mock.calls).toEqual([["agents"], ["workflows"]]);
  expect(close).not.toHaveBeenCalled();
  actions[3]?.open();
  expect(terminal).not.toHaveBeenCalled();
  expect(close).toHaveBeenCalledOnce();
  close.mock.calls[0]?.[0]?.();
  expect(terminal).toHaveBeenCalledOnce();
});

it("opens routes directly beside a wide workspace and lets plus return to the picker", () => {
  const select = vi.fn();
  const review = vi.fn();
  const { tabs, actions, more } = threadSurfaces(
    { files: true, git: false, select, review },
    null,
    mSource,
  );
  expect(tabs.map((tab) => tab.key)).toEqual(["agents", "workflows", "files"]);
  expect(more.key).toBe("surfaces");
  actions.at(-1)?.open();
  expect(review).toHaveBeenCalledOnce();
  expect(select).not.toHaveBeenCalled();
});
