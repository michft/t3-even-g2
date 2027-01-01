import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { beforeEach, vi } from "vite-plus/test";

const mocks = vi.hoisted(() => {
  const values = new Map<string, string>();
  let preferencesJson: string | null = null;
  let preferencesUpdatedAt = 0;
  let loadPreferencesFails = false;
  let savePreferencesFails = false;
  return {
    clear: () => {
      values.clear();
      preferencesJson = null;
      preferencesUpdatedAt = 0;
      loadPreferencesFails = false;
      savePreferencesFails = false;
    },
    getStoredValue: (key: string) => values.get(key) ?? null,
    getPreferencesJson: () => preferencesJson,
    setPreferencesJson: (value: string, updatedAt: number) => {
      preferencesJson = value;
      preferencesUpdatedAt = updatedAt;
    },
    setDatabaseFailures: (load: boolean, save: boolean) => {
      loadPreferencesFails = load;
      savePreferencesFails = save;
    },
    getItemAsync: vi.fn((key: string) => Promise.resolve(values.get(key) ?? null)),
    setItemAsync: vi.fn((key: string, value: string) => {
      values.set(key, value);
      return Promise.resolve();
    }),
    deleteItemAsync: vi.fn((key: string) => {
      values.delete(key);
      return Promise.resolve();
    }),
    database: {
      closeAsync: vi.fn(() => Promise.resolve()),
      execAsync: vi.fn(() => Promise.resolve()),
      withExclusiveTransactionAsync: vi.fn(
        (run: (transaction: { execAsync: () => Promise<void> }) => Promise<void>) =>
          run({ execAsync: () => Promise.resolve() }),
      ),
      getFirstAsync: vi.fn((sql: string) => {
        if (sql.includes("PRAGMA user_version")) {
          return Promise.resolve({ user_version: 1 });
        }
        if (loadPreferencesFails) {
          return Promise.reject(new Error("database unavailable"));
        }
        return Promise.resolve(
          preferencesJson === null
            ? null
            : { payload: preferencesJson, updatedAt: preferencesUpdatedAt },
        );
      }),
      runAsync: vi.fn((_sql: string, payload?: unknown, updatedAt?: unknown) => {
        if (savePreferencesFails) {
          return Promise.reject(new Error("database unavailable"));
        }
        if (typeof payload === "string") {
          preferencesJson = payload;
        }
        if (typeof updatedAt === "number") {
          preferencesUpdatedAt = updatedAt;
        }
        return Promise.resolve();
      }),
    },
  };
});

vi.mock("expo-secure-store", () => ({
  deleteItemAsync: mocks.deleteItemAsync,
  getItemAsync: mocks.getItemAsync,
  setItemAsync: mocks.setItemAsync,
}));

vi.mock("expo-sqlite", () => ({
  openDatabaseAsync: vi.fn(() => Promise.resolve(mocks.database)),
}));

vi.mock("expo-crypto", () => ({
  getRandomBytes: vi.fn(() => new Uint8Array(16)),
}));

vi.mock("expo-constants", () => ({
  default: { expoConfig: { extra: {} } },
}));

vi.mock("react-native", () => ({
  AppState: {
    currentState: "active",
    addEventListener: vi.fn(() => ({ remove: vi.fn() })),
  },
  Platform: {
    OS: "ios",
  },
}));

import { CONNECTION_CATALOG_KEY } from "./launchReads";
import { make as makeCatalogStore } from "../connection/catalog-store";
import * as MobileDatabase from "../persistence/mobile-database";
import * as MobilePreferences from "../persistence/mobile-preferences";
import * as MobileSecureStorage from "../persistence/mobile-secure-storage";

// Provided per test, so each test gets a fresh store over the rows it sets up.
const PreferencesLayer = MobilePreferences.layer.pipe(
  Layer.provide(Layer.merge(MobileDatabase.layer, MobileSecureStorage.layer)),
);
const Store = MobilePreferences.MobilePreferencesStore;
const loadPreferences = Store.pipe(Effect.flatMap((store) => store.load));
const savePreferencesPatch = (patch: Partial<MobilePreferences.Preferences>) =>
  Store.pipe(Effect.flatMap((store) => store.savePatch(patch)));
const setSecureItem = (key: string, value: string) =>
  Effect.promise(() => mocks.setItemAsync(key, value));

function preferenceIoCalls() {
  const isPreferenceQuery = (sql: string) => sql.includes("client_preferences");
  return {
    selects: mocks.database.getFirstAsync.mock.calls.filter(([sql]) => isPreferenceQuery(sql))
      .length,
    upserts: mocks.database.runAsync.mock.calls.filter(([sql]) => isPreferenceQuery(sql)).length,
    secureStore: mocks.getItemAsync.mock.calls.length + mocks.deleteItemAsync.mock.calls.length,
  };
}

describe("mobile connection storage", () => {
  beforeEach(() => {
    mocks.clear();
    vi.clearAllMocks();
  });

  it.effect(
    "reads stored preferences once at launch and saves a settled toggle with one write",
    () =>
      Effect.gen(function* () {
        mocks.setPreferencesJson(JSON.stringify({ baseFontSize: 17 }), 10);
        yield* setSecureItem("t3code.preferences", JSON.stringify({ baseFontSize: 19 }));

        const launch = yield* Effect.all(
          Array.from({ length: 5 }, () => loadPreferences),
          {
            concurrency: "unbounded",
          },
        );
        expect(launch).toEqual(Array.from({ length: 5 }, () => ({ baseFontSize: 17 })));
        yield* savePreferencesPatch({ threadListSettledShelfExpanded: true });

        expect(
          preferenceIoCalls(),
          "launch and a settled toggle redo preference reads or fallback deletes",
        ).toEqual({ selects: 1, upserts: 1, secureStore: 1 });
        const expected = { baseFontSize: 17, threadListSettledShelfExpanded: true };
        expect(yield* loadPreferences).toEqual(expected);
        expect(JSON.parse(mocks.getPreferencesJson() ?? "")).toEqual(expected);
      }).pipe(Effect.provide(PreferencesLayer)),
  );

  it.effect("reads a fresh install's empty preferences once and saves its first toggle once", () =>
    Effect.gen(function* () {
      const launch = yield* Effect.all(
        Array.from({ length: 5 }, () => loadPreferences),
        { concurrency: "unbounded" },
      );
      expect(launch).toEqual(Array.from({ length: 5 }, () => ({})));
      yield* savePreferencesPatch({ threadListSettledShelfExpanded: true });

      expect(
        preferenceIoCalls(),
        "a fresh launch and its first toggle redo empty preference reads or fallback deletes",
      ).toEqual({ selects: 1, upserts: 1, secureStore: 2 });
      expect(yield* loadPreferences).toEqual({ threadListSettledShelfExpanded: true });
    }).pipe(Effect.provide(PreferencesLayer)),
  );

  it.effect(
    "recovers a save that fell back to secure storage instead of serving it from memory",
    () =>
      Effect.gen(function* () {
        mocks.setPreferencesJson(JSON.stringify({ baseFontSize: 17 }), 10);
        yield* loadPreferences;
        mocks.setDatabaseFailures(false, true);
        yield* savePreferencesPatch({ baseFontSize: 19 });
        mocks.setDatabaseFailures(false, false);

        expect(yield* loadPreferences).toEqual({ baseFontSize: 19 });
        expect(JSON.parse(mocks.getPreferencesJson() ?? "")).toEqual({ baseFontSize: 19 });
        expect(mocks.getStoredValue("t3code.preferences.fallback")).toBeNull();
        yield* savePreferencesPatch({ codeWordBreak: true });
        expect(yield* loadPreferences).toEqual({ baseFontSize: 19, codeWordBreak: true });
      }).pipe(Effect.provide(PreferencesLayer)),
  );

  it.effect("persists tab order locally and retains it when another preference changes", () =>
    Effect.gen(function* () {
      const navigationTabOrder = ["usage", "threads", "pullRequests"];
      const hiddenNavigationTabs = ["issues", "home"];
      yield* savePreferencesPatch({ navigationTabOrder, hiddenNavigationTabs });
      yield* savePreferencesPatch({ baseFontSize: 19 });
      expect(yield* loadPreferences).toEqual({
        navigationTabOrder,
        hiddenNavigationTabs,
        baseFontSize: 19,
      });
    }).pipe(Effect.provide(PreferencesLayer)),
  );

  it.effect("ignores invalid tab-order entries without dropping other saved preferences", () =>
    Effect.gen(function* () {
      mocks.setPreferencesJson(
        JSON.stringify({
          navigationTabOrder: ["usage", null, 4, "threads"],
          hiddenNavigationTabs: ["home", null],
          baseFontSize: 18,
        }),
        1,
      );
      expect(yield* loadPreferences).toEqual({
        navigationTabOrder: ["usage", "threads"],
        hiddenNavigationTabs: ["home"],
        baseFontSize: 18,
      });
    }).pipe(Effect.provide(PreferencesLayer)),
  );

  it.effect(
    "includes native read diagnostics in catalog failures without discarding stored data",
    () =>
      Effect.gen(function* () {
        const cause = Object.assign(new Error("User interaction is not allowed."), {
          code: "ERR_SECURESTORE_READ",
        });
        mocks.getItemAsync.mockRejectedValueOnce(cause);
        const catalog = yield* makeCatalogStore();
        const error = yield* Effect.flip(catalog.read);

        expect(error).toMatchObject({
          _tag: "ConnectionTransientError",
          detail:
            `Could not load the local connection catalog: MobileSecureStorageError: ` +
            `Mobile secure storage operation read failed for key ${CONNECTION_CATALOG_KEY}. ` +
            "User interaction is not allowed. (ERR_SECURESTORE_READ)",
        });
        expect(mocks.getItemAsync).toHaveBeenCalledExactlyOnceWith(CONNECTION_CATALOG_KEY);
        expect(mocks.deleteItemAsync).not.toHaveBeenCalled();
        expect(mocks.setItemAsync).not.toHaveBeenCalled();
      }).pipe(Effect.provide(MobileSecureStorage.layer)),
  );

  it.effect("loads legacy preferences when SQLite is unavailable", () =>
    Effect.gen(function* () {
      mocks.setDatabaseFailures(true, true);
      yield* setSecureItem("t3code.preferences", JSON.stringify({ baseFontSize: 17 }));

      expect(yield* loadPreferences).toEqual({ baseFontSize: 17 });
    }).pipe(Effect.provide(PreferencesLayer)),
  );

  it.effect.each(["tint", "solid", "off"] as const)(
    "persists thread origin display mode %s without changing the theme",
    (threadOriginColorMode) =>
      Effect.gen(function* () {
        yield* savePreferencesPatch({ themeMode: "dark" });
        yield* savePreferencesPatch({ threadOriginColorMode });
        expect(yield* loadPreferences).toEqual({
          themeMode: "dark",
          threadOriginColorMode,
        });
      }).pipe(Effect.provide(PreferencesLayer)),
  );

  it.effect("ignores an unknown thread origin display mode in saved preferences", () =>
    Effect.gen(function* () {
      mocks.setPreferencesJson(
        JSON.stringify({ threadOriginColorMode: "unknown", themeMode: "dark" }),
        10,
      );
      expect(yield* loadPreferences).toEqual({ themeMode: "dark" });
    }).pipe(Effect.provide(PreferencesLayer)),
  );

  it.effect(
    "persists independent tint strengths including zero without changing highlights or theme",
    () =>
      Effect.gen(function* () {
        const neighbors = {
          themeMode: "dark",
          threadHighlights: { "mini:thread": "#ec4899" },
          threadOriginColorMode: "tint",
        } as const;
        yield* savePreferencesPatch({
          ...neighbors,
          threadLeftTintStrength: 22,
          threadRightTintStrength: 45,
        });
        yield* savePreferencesPatch({ threadLeftTintStrength: 0 });
        expect(yield* loadPreferences).toEqual({
          ...neighbors,
          threadLeftTintStrength: 0,
          threadRightTintStrength: 45,
        });
        yield* savePreferencesPatch({ threadRightTintStrength: 60 });
        const persisted = JSON.parse(mocks.getPreferencesJson() ?? "");
        expect(persisted).toEqual({
          ...neighbors,
          threadLeftTintStrength: 0,
          threadRightTintStrength: 60,
        });
        mocks.clear();
        mocks.setPreferencesJson(JSON.stringify(persisted), 10);
        expect(yield* loadPreferences.pipe(Effect.provide(Layer.fresh(PreferencesLayer)))).toEqual(
          persisted,
        );
      }).pipe(Effect.provide(PreferencesLayer)),
  );

  it.effect("keeps valid sidebar spaces and drops malformed ones and a dangling active space", () =>
    Effect.gen(function* () {
      const work = { id: "w", name: "Work", color: "#3b82f6", projectRefs: ["mini:api"] };
      mocks.setPreferencesJson(
        JSON.stringify({
          themeMode: "dark",
          sidebarSpaces: { spaces: [work, { id: 1 }], activeSpaceId: "missing" },
        }),
        10,
      );
      expect(yield* loadPreferences).toEqual({
        themeMode: "dark",
        sidebarSpaces: { spaces: [work], activeSpaceId: null },
      });
    }).pipe(Effect.provide(PreferencesLayer)),
  );

  it.effect(
    "round-trips per-Space grouping, custom work types, assignments and canonical colours",
    () =>
      Effect.gen(function* () {
        const preferences = {
          themeMode: "dark" as const,
          sidebarSpaces: {
            spaces: [
              {
                id: "api",
                name: "APIs",
                color: "#3b82f6",
                projectRefs: [],
                groupBy: "work_type" as const,
                workTypeIds: ["custom"],
              },
            ],
            activeSpaceId: "api",
          },
          workTypes: [{ id: "custom", name: "My APIs" }],
          repositoryWorkTypes: { "repository:github.com/example/api": "custom" },
          repositoryHighlights: { "repository:github.com/example/api": "#123456" as const },
          machineHighlights: { host: "none" as const },
          workTypeHighlights: { custom: "#3b82f6" as const },
        };
        yield* savePreferencesPatch(preferences);
        const persisted = mocks.getPreferencesJson()!;
        mocks.clear();
        mocks.setPreferencesJson(persisted, 10);
        expect(yield* loadPreferences.pipe(Effect.provide(Layer.fresh(PreferencesLayer)))).toEqual(
          preferences,
        );
      }).pipe(Effect.provide(PreferencesLayer)),
  );

  it.effect("persists per-Space last-opened threads and discards malformed memories", () =>
    Effect.gen(function* () {
      const sidebarSpaceLastThreadKeys = {
        all: "host:all-thread",
        "space:work": "host:work-thread",
      };
      yield* savePreferencesPatch({ sidebarSpaceLastThreadKeys });
      expect(yield* loadPreferences).toMatchObject({ sidebarSpaceLastThreadKeys });
      mocks.setPreferencesJson(
        JSON.stringify({ themeMode: "dark", sidebarSpaceLastThreadKeys: { "space:work": 42 } }),
        20,
      );
      expect(yield* loadPreferences.pipe(Effect.provide(Layer.fresh(PreferencesLayer)))).toEqual({
        themeMode: "dark",
      });
    }).pipe(Effect.provide(PreferencesLayer)),
  );

  it.effect("clamps and rounds finite saved tint strengths", () =>
    Effect.gen(function* () {
      expect(
        yield* savePreferencesPatch({ threadLeftTintStrength: -5, threadRightTintStrength: 90 }),
      ).toEqual({
        threadLeftTintStrength: 0,
        threadRightTintStrength: 60,
      });
      yield* savePreferencesPatch({ threadLeftTintStrength: 12.6, threadRightTintStrength: 20.4 });
      expect(yield* loadPreferences).toEqual({
        threadLeftTintStrength: 13,
        threadRightTintStrength: 20,
      });
    }).pipe(Effect.provide(PreferencesLayer)),
  );

  it.effect("drops nonfinite tint patches without losing neighboring preferences", () =>
    Effect.gen(function* () {
      yield* savePreferencesPatch({
        themeMode: "dark",
        threadLeftTintStrength: 22,
        threadRightTintStrength: 22,
      });
      yield* savePreferencesPatch({
        threadLeftTintStrength: Number.NaN,
        threadRightTintStrength: Number.POSITIVE_INFINITY,
      });
      expect(yield* loadPreferences).toEqual({ themeMode: "dark" });
      yield* savePreferencesPatch({ threadLeftTintStrength: Number.NEGATIVE_INFINITY });
      expect(yield* loadPreferences).toEqual({ themeMode: "dark" });
    }).pipe(Effect.provide(PreferencesLayer)),
  );

  it.effect("sanitizes stored tint strengths without adding defaults to older preferences", () =>
    Effect.gen(function* () {
      mocks.setPreferencesJson(
        JSON.stringify({
          threadLeftTintStrength: -3.8,
          threadRightTintStrength: 100,
          themeMode: "dark",
        }),
        10,
      );
      expect(yield* loadPreferences).toEqual({
        threadLeftTintStrength: 0,
        threadRightTintStrength: 60,
        themeMode: "dark",
      });
      mocks.setPreferencesJson(
        JSON.stringify({
          threadLeftTintStrength: "30",
          threadRightTintStrength: null,
          themeMode: "dark",
        }),
        20,
      );
      expect(yield* loadPreferences.pipe(Effect.provide(Layer.fresh(PreferencesLayer)))).toEqual({
        themeMode: "dark",
      });
    }).pipe(Effect.provide(PreferencesLayer)),
  );

  it.effect(
    "persists and resets repository colors without altering legacy thread colors or theme",
    () =>
      Effect.gen(function* () {
        const neighbors = {
          themeMode: "dark",
          threadHighlights: { "mini:thread": "#ec4899" },
          threadLeftTintStrength: 0,
          threadRightTintStrength: 45,
        } as const;
        yield* savePreferencesPatch(neighbors);
        yield* savePreferencesPatch({
          repositoryHighlights: { "mini:project": "#3b82f6", "beef:project": "none" },
        });
        expect(yield* loadPreferences).toEqual({
          ...neighbors,
          repositoryHighlights: { "mini:project": "#3b82f6", "beef:project": "none" },
        });
        yield* savePreferencesPatch({ repositoryHighlights: { "beef:project": "none" } });
        expect(yield* loadPreferences).toEqual({
          ...neighbors,
          repositoryHighlights: { "beef:project": "none" },
        });
        yield* savePreferencesPatch({ repositoryHighlights: {} });
        expect(yield* loadPreferences).toEqual({ ...neighbors, repositoryHighlights: {} });
      }).pipe(Effect.provide(PreferencesLayer)),
  );

  it.effect("sanitizes repository colors separately from legacy thread colors", () =>
    Effect.gen(function* () {
      mocks.setPreferencesJson(
        JSON.stringify({
          themeMode: "dark",
          threadHighlights: { "mini:thread": "#ec4899" },
          repositoryHighlights: {
            "mini:project": "#ABCDEF",
            "beef:project": "none",
            invalid: "blue",
            nonString: true,
          },
        }),
        10,
      );
      expect(yield* loadPreferences).toEqual({
        themeMode: "dark",
        threadHighlights: { "mini:thread": "#ec4899" },
        repositoryHighlights: { "mini:project": "#ABCDEF", "beef:project": "none" },
      });
    }).pipe(Effect.provide(PreferencesLayer)),
  );

  it.effect(
    "persists local thread highlights and reset while preserving unrelated preferences",
    () =>
      Effect.gen(function* () {
        yield* savePreferencesPatch({
          themeMode: "dark",
          threadHighlights: { "mini:thread": "#ec4899", "beef:thread": "none" },
        });
        expect(yield* loadPreferences).toEqual({
          themeMode: "dark",
          threadHighlights: { "mini:thread": "#ec4899", "beef:thread": "none" },
        });
        yield* savePreferencesPatch({ threadHighlights: { "beef:thread": "none" } });
        expect(yield* loadPreferences).toEqual({
          themeMode: "dark",
          threadHighlights: { "beef:thread": "none" },
        });
      }).pipe(Effect.provide(PreferencesLayer)),
  );

  it.effect(
    "ignores invalid stored highlight entries without losing the rest of the preferences",
    () =>
      Effect.gen(function* () {
        mocks.setPreferencesJson(
          JSON.stringify({
            themeMode: "dark",
            threadHighlights: {
              valid: "#abcdef",
              hidden: "none",
              invalid: "blue",
              nonString: true,
            },
          }),
          10,
        );
        expect(yield* loadPreferences).toEqual({
          themeMode: "dark",
          threadHighlights: { valid: "#abcdef", hidden: "none" },
        });
      }).pipe(Effect.provide(PreferencesLayer)),
  );

  it.effect("falls back to secure storage when SQLite cannot save preferences", () =>
    Effect.gen(function* () {
      mocks.setDatabaseFailures(true, true);
      expect(yield* savePreferencesPatch({ baseFontSize: 19 })).toEqual({ baseFontSize: 19 });
      const fallback = JSON.parse(mocks.getStoredValue("t3code.preferences.fallback") ?? "") as {
        readonly payload: string;
        readonly updatedAt: number;
      };
      expect(JSON.parse(fallback.payload)).toEqual({ baseFontSize: 19 });
      expect(fallback.updatedAt).toEqual(expect.any(Number));
    }).pipe(Effect.provide(PreferencesLayer)),
  );

  it.effect("saves what the app noticed only on top of preferences it could read", () =>
    Effect.gen(function* () {
      const saveNoticed = (patch: Partial<MobilePreferences.Preferences>) =>
        Store.pipe(Effect.flatMap((store) => store.saveNoticed(patch)));
      mocks.setPreferencesJson(JSON.stringify({ baseFontSize: 17 }), 10);
      mocks.setDatabaseFailures(true, true);
      expect(yield* loadPreferences).toEqual({});
      yield* saveNoticed({ hingelessDeviceModel: "iPhone16,1" });
      expect(mocks.getStoredValue("t3code.preferences.fallback")).toBeNull();

      // Also when only the read failed: the row it would replace is intact.
      mocks.setDatabaseFailures(true, false);
      yield* saveNoticed({ hingelessDeviceModel: "iPhone16,1" });
      expect(JSON.parse(mocks.getPreferencesJson() ?? "")).toEqual({ baseFontSize: 17 });

      mocks.setDatabaseFailures(false, false);
      yield* saveNoticed({ hingelessDeviceModel: "iPhone16,1" });
      const expected = { baseFontSize: 17, hingelessDeviceModel: "iPhone16,1" };
      expect(yield* loadPreferences).toEqual(expected);
      expect(JSON.parse(mocks.getPreferencesJson() ?? "")).toEqual(expected);
    }).pipe(Effect.provide(PreferencesLayer)),
  );

  it.effect(
    "discards malformed saved PR and issue views without discarding other preferences",
    () =>
      Effect.gen(function* () {
        const validView = {
          id: "reviewing",
          name: "Review queue",
          environmentId: null,
          query: "bug",
          controls: { state: "open", involvement: "reviewing", filters: {}, sort: "updated" },
        } as const;
        const validIssueView = {
          id: "assigned",
          name: "Assigned",
          query: "",
          state: "open",
          involvement: "assigned",
          sort: "updated",
          labels: ["bug"],
          assignee: { login: "octocat", name: null },
        } as const;
        const projectIssueView = {
          ...validIssueView,
          id: "project-assigned",
          name: "Project assigned",
          projectId: "proj-1",
          projectEnvironmentId: "env-1",
        } as const;
        mocks.setPreferencesJson(
          JSON.stringify({
            baseFontSize: 17,
            pullRequestSavedViews: [
              validView,
              {
                ...validView,
                id: "invalid",
                name: "Broken",
                controls: { ...validView.controls, sort: "unknown" },
              },
            ],
            issueSavedViews: [
              validIssueView,
              projectIssueView,
              { ...validIssueView, id: "invalid", involvement: "x" },
              { ...validIssueView, id: "invalid-project", projectId: "" },
            ],
          }),
          10,
        );
        expect(yield* loadPreferences).toEqual({
          baseFontSize: 17,
          pullRequestSavedViews: [validView],
          issueSavedViews: [validIssueView, projectIssueView],
        });
      }).pipe(Effect.provide(PreferencesLayer)),
  );

  it.effect("keeps SQLite authoritative when stale legacy preferences remain", () =>
    Effect.gen(function* () {
      mocks.setPreferencesJson(JSON.stringify({ baseFontSize: 21 }), 30);
      yield* setSecureItem("t3code.preferences", JSON.stringify({ baseFontSize: 19 }));

      expect(yield* loadPreferences).toEqual({ baseFontSize: 21 });
      expect(JSON.parse(mocks.getPreferencesJson() ?? "")).toEqual({ baseFontSize: 21 });
    }).pipe(Effect.provide(PreferencesLayer)),
  );
});
