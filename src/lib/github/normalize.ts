/**
 * Converts validated raw GitHub payloads into the app's clean intermediate
 * shapes: the public {@link GitHubUserProfile} and the stats engine's {@link StatsInput}.
 */
import type { RepositoryInput, StatsInput } from "@/lib/stats/types";
import type { GitHubUserProfile } from "@/types/wrapped";

import { MAX_SAMPLED_REPOSITORIES } from "./queries";
import type { CommitHistoryData, RawRepository, RawUserYear } from "./schemas";

export function normalizeProfile(user: RawUserYear): GitHubUserProfile {
  return {
    username: user.login,
    name: user.name?.trim() || null,
    avatarUrl: user.avatarUrl,
    bio: user.bio?.trim() || null,
    followers: user.followers.totalCount,
    following: user.following.totalCount,
    publicRepos: user.publicRepositories.totalCount,
    createdAt: user.createdAt,
    profileUrl: user.url,
  };
}

function toRepositoryInput(repo: RawRepository, login: string, commitsInYear: number): RepositoryInput {
  return {
    name: repo.name,
    fullName: repo.nameWithOwner,
    description: repo.description?.trim() || null,
    url: repo.url,
    stars: repo.stargazerCount,
    forks: repo.forkCount,
    primaryLanguage: repo.primaryLanguage,
    languages: (repo.languages?.edges ?? []).flatMap((edge) =>
      edge ? [{ name: edge.node.name, color: edge.node.color, bytes: edge.size }] : [],
    ),
    commitsInYear,
    isOwnedByUser: repo.owner.login.toLowerCase() === login.toLowerCase(),
  };
}

/**
 * Merges repositories the user committed to this year with the public
 * repositories they own. Private repositories are always dropped.
 */
export function normalizeRepositories(user: RawUserYear): RepositoryInput[] {
  const byName = new Map<string, RepositoryInput>();

  for (const entry of user.contributionsCollection.commitContributionsByRepository) {
    if (entry.repository.isPrivate) continue;
    const repo = toRepositoryInput(entry.repository, user.login, entry.contributions.totalCount);
    const key = repo.fullName.toLowerCase();
    const existing = byName.get(key);
    byName.set(key, existing ? { ...existing, commitsInYear: existing.commitsInYear + repo.commitsInYear } : repo);
  }

  for (const raw of user.ownedRepositories.nodes ?? []) {
    if (!raw || raw.isPrivate) continue;
    const key = raw.nameWithOwner.toLowerCase();
    if (!byName.has(key)) byName.set(key, toRepositoryInput(raw, user.login, 0));
  }

  return [...byName.values()];
}

/** IDs of the public repositories with the most commits this year, for hour-of-day sampling. */
export function selectSampleRepositoryIds(user: RawUserYear, limit = MAX_SAMPLED_REPOSITORIES): string[] {
  return user.contributionsCollection.commitContributionsByRepository
    .filter((entry) => !entry.repository.isPrivate && entry.contributions.totalCount > 0)
    .sort((a, b) => b.contributions.totalCount - a.contributions.totalCount)
    .slice(0, limit)
    .map((entry) => entry.repository.id);
}

/** Flattens commit history nodes into timestamps, skipping empty repos and non-commit targets. */
export function extractCommitTimestamps(data: CommitHistoryData): string[] {
  const timestamps: string[] = [];
  for (const node of data.nodes) {
    const history = node?.defaultBranchRef?.target?.history;
    for (const commit of history?.nodes ?? []) {
      if (commit?.authoredDate) timestamps.push(commit.authoredDate);
    }
  }
  return timestamps;
}

export function normalizeStatsInput(
  user: RawUserYear,
  year: number,
  asOf: string,
  commitTimestamps: string[],
): StatsInput {
  const collection = user.contributionsCollection;
  return {
    year,
    asOf,
    totals: {
      contributions: collection.contributionCalendar.totalContributions,
      commits: collection.totalCommitContributions,
      pullRequests: collection.totalPullRequestContributions,
      issues: collection.totalIssueContributions,
      reviews: collection.totalPullRequestReviewContributions,
    },
    calendar: collection.contributionCalendar.weeks.flatMap((week) =>
      week.contributionDays.map((day) => ({ date: day.date, count: day.contributionCount })),
    ),
    repositories: normalizeRepositories(user),
    commitTimestamps,
  };
}
