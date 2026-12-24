#!/usr/bin/env node

import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import * as Console from "effect/Console";
import * as Effect from "effect/Effect";
import * as Path from "effect/Path";
import * as Argument from "effect/cli/Argument";
import * as Command from "effect/cli/Command";
import * as ChildProcess from "effect/process/ChildProcess";
import * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";
import { git } from "./check-changed.ts";
import { forkInteractionTests } from "./fork-tests.ts";

/** Include both dropped fork edits and rejected upstream edits, even if one parent won verbatim. */
export function localChanges(
  fork: ReadonlySet<string>,
  upstream: ReadonlySet<string>,
  fromBase: ReadonlySet<string>,
  fromNightly: ReadonlySet<string>,
) {
  return [...fork.intersection(upstream).union(fromBase.intersection(fromNightly))].sort();
}

/** Select unit tests beside local changes plus the affected fork boundaries. */
export function smokeTests(files: ReadonlyArray<string>, tracked: ReadonlyArray<string>) {
  const stems = new Set(files.map((file) => file.replace(/\.[^./]+$/, "")));
  const tests = new Set(forkInteractionTests(files));
  for (const test of tracked) {
    if (
      !/^(apps|packages|scripts)\/.+\.test\.tsx?$/.test(test) ||
      /\.(browser|integration)\.test\./.test(test)
    )
      continue;
    if (stems.has(test.replace(/\.test\.tsx?$/, "")) || stems.has(test.replace(/\.tsx?$/, "")))
      tests.add(test);
  }
  return [...tests].sort();
}

/** Compare the integrated tree with both parents before running a local, bounded smoke pass. */
const checkUpstream = Effect.fn("checkUpstream")(function* (base: string, nightly: string) {
  const path = yield* Path.Path;
  const root = yield* path.fromFileUrl(new URL("..", import.meta.url));
  if ((yield* git(root, ["status", "--porcelain"])).length > 0) {
    return yield* Effect.fail("Commit the integrated tree and check a clean working copy.");
  }
  const sha = (ref: string) =>
    git(root, ["rev-parse", "--verify", "--end-of-options", ref + "^{commit}"]).pipe(
      Effect.map((result) => result.toString().trim()),
    );
  const head = yield* sha("HEAD");
  const left = yield* sha(base);
  const right = yield* sha(nightly);
  for (const parent of [left, right]) {
    yield* git(root, ["merge-base", "--is-ancestor", parent, head]);
  }
  const common = (yield* git(root, ["merge-base", left, right])).toString().trim();
  if (common === right || common === left)
    return yield* Effect.fail("Expected a fork base and a new, divergent Nightly.");
  const paths = (args: string[]) =>
    git(root, args).pipe(Effect.map((result) => result.toString().split("\0").filter(Boolean)));
  const diff = (a: string, b: string) =>
    paths(["diff", "--name-only", "--no-renames", "-z", a, b, "--"]).pipe(
      Effect.map((files) => new Set(files)),
    );
  const files = localChanges(
    yield* diff(common, left),
    yield* diff(common, right),
    yield* diff(left, head),
    yield* diff(right, head),
  );
  yield* Console.log(`Fork ${left} + Nightly ${right} at ${head}`);
  yield* Console.log(`Local changes and overlaps (${files.length}):\n${files.join("\n")}`);
  const tests = smokeTests(
    files,
    yield* paths(["ls-files", "-z", "--", "*.test.ts", "*.test.tsx"]),
  );
  if (tests.length === 0)
    return yield* Console.log("No matching unit tests. Review the listed paths manually.");
  yield* Console.log(`Local smoke (${tests.length}):\n${tests.join("\n")}`);
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const exit = yield* spawner.exitCode(
    ChildProcess.make("vp", ["test", "run", ...tests], {
      cwd: root,
      stdout: "inherit",
      stderr: "inherit",
    }),
  );
  if (exit !== 0) return yield* Effect.fail("Upstream smoke failed.");
});

if (import.meta.main) {
  Command.make(
    "check-upstream",
    { base: Argument.String("base"), nightly: Argument.String("nightly") },
    ({ base, nightly }) => checkUpstream(base, nightly),
  ).pipe(
    Command.run({ version: "0.0.0" }),
    Effect.provide(NodeServices.layer),
    NodeRuntime.runMain,
  );
}
