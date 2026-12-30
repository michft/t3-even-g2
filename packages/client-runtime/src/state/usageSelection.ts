import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import {
  USAGE_CONTRACT_VERSION,
  type UsageAccessRequest,
  type UsageBucket,
  type UsageProviderKind,
  type UsageSummary,
} from "@t3tools/contracts/usage";
import { withoutUsageProviders } from "./usage.ts";
import {
  mergeUsage,
  type DailyTotals,
  type EnvironmentUsage,
  type MergedUsage,
} from "@t3tools/shared/usageMerge";

/** One environment's answer for a usage window, as a usage page lists it. */
export interface EnvironmentUsageStatus {
  readonly environmentId: EnvironmentId;
  readonly label: string;
  readonly pinned: boolean;
  readonly isPending: boolean;
  readonly canReadDiagnostics: boolean;
  /** Agents still waiting for a usage access answer that this session may save. */
  readonly accessRequests: readonly UsageAccessRequest[];
  readonly isConnected: boolean;
  readonly error: string | null;
  readonly summary: UsageSummary | null;
}

/** Adds up the environments that answered; `keepBucket` narrows each answer first. */
export function mergeAnsweredUsage(
  environments: readonly EnvironmentUsageStatus[],
  keepBucket?: (bucket: UsageBucket) => boolean,
): MergedUsage {
  const answered: EnvironmentUsage[] = environments.flatMap(({ environmentId, label, summary }) =>
    summary === null
      ? []
      : [
          {
            environmentId,
            label,
            summary:
              keepBucket === undefined
                ? summary
                : { ...summary, buckets: summary.buckets.filter(keepBucket) },
          },
        ],
  );
  return mergeUsage(answered, USAGE_CONTRACT_VERSION);
}

const NO_HIDDEN_PROVIDERS: ReadonlySet<UsageProviderKind> = new Set();

/** The selected environments (all for `null`) and their merged usage without hidden providers. */
export function selectEnvironmentUsage(
  environments: readonly EnvironmentUsageStatus[],
  selectedEnvironmentIds: ReadonlySet<EnvironmentId> | null,
  hiddenProviders: ReadonlySet<UsageProviderKind> = NO_HIDDEN_PROVIDERS,
) {
  const selectedEnvironments =
    selectedEnvironmentIds === null
      ? environments
      : environments.filter((environment) => selectedEnvironmentIds.has(environment.environmentId));
  return {
    environments,
    selectedEnvironmentIds,
    hiddenProviders,
    selectedEnvironments,
    merged: mergeAnsweredUsage(withoutUsageProviders(selectedEnvironments, hiddenProviders)),
  };
}

/** Group long charts into seven-day intervals, including empty dates and the final partial week. */
export function usageChartSeries(days: readonly string[], daily: readonly DailyTotals[]) {
  const ends = new Map<string, string>();
  if (days.length <= 90) return { days, daily, ends };

  const byDay = new Map(daily.map((entry) => [entry.day, entry]));
  const weeks: DailyTotals[] = [];
  for (let start = 0; start < days.length; start += 7) {
    const dates = days.slice(start, start + 7);
    const day = dates[0]!;
    ends.set(day, dates[dates.length - 1]!);
    const byProvider = new Map<UsageProviderKind, { costUsd: number; totalTokens: number }>();
    let costUsd = 0;
    let totalTokens = 0;
    for (const date of dates) {
      const entry = byDay.get(date);
      if (!entry) continue;
      costUsd += entry.costUsd;
      totalTokens += entry.totalTokens;
      for (const [provider, value] of entry.byProvider) {
        const previous = byProvider.get(provider);
        byProvider.set(provider, {
          costUsd: (previous?.costUsd ?? 0) + value.costUsd,
          totalTokens: (previous?.totalTokens ?? 0) + value.totalTokens,
        });
      }
    }
    weeks.push({ day, costUsd, totalTokens, byProvider });
  }
  return { days: weeks.map((week) => week.day), daily: weeks, ends };
}
