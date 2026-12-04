/**
 * Deterministic, witty fallback copy used whenever Gemini is unavailable.
 *
 * Pure: the same `(user, stats)` always produces the same copy. Variety between
 * users comes from a stable hash of the username, never from randomness.
 */
import type { GitHubUserProfile, TimeOfDayProfile, WrappedCopy, WrappedStats } from "@/types/wrapped";

const fmt = (value: number): string => value.toLocaleString("en-US");

const plural = (value: number, singular: string, pluralForm = `${singular}s`): string =>
  `${fmt(value)} ${value === 1 ? singular : pluralForm}`;

const FULL_WEEKDAYS: Record<string, string> = {
  Sun: "Sunday",
  Mon: "Monday",
  Tue: "Tuesday",
  Wed: "Wednesday",
  Thu: "Thursday",
  Fri: "Friday",
  Sat: "Saturday",
};

const FULL_MONTHS: Record<string, string> = {
  Jan: "January",
  Feb: "February",
  Mar: "March",
  Apr: "April",
  May: "May",
  Jun: "June",
  Jul: "July",
  Aug: "August",
  Sep: "September",
  Oct: "October",
  Nov: "November",
  Dec: "December",
};

/** Small, stable string hash (FNV-1a) used to pick copy variants deterministically. */
export function stableHash(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function pick<T>(options: readonly [T, ...T[]], seed: number, salt: number): T {
  return options[(seed + salt) % options.length] ?? options[0];
}

interface Archetype {
  title: string;
  subtitle: string;
  emoji: string;
}

const ARCHETYPES: Record<TimeOfDayProfile, readonly [Archetype, ...Archetype[]]> = {
  "night-owl": [
    { title: "The Midnight Merger", subtitle: "Your best ideas arrive after your common sense goes to bed.", emoji: "🦉" },
    { title: "The Moonlight Maintainer", subtitle: "Sunlight is a myth. Dark mode is a lifestyle.", emoji: "🌙" },
  ],
  "early-bird": [
    { title: "The Dawn Deployer", subtitle: "You ship before most people find their socks.", emoji: "🌅" },
    { title: "The Sunrise Shipper", subtitle: "Coffee in one hand, green squares in the other.", emoji: "🐓" },
  ],
  "nine-to-five": [
    { title: "The Standup Champion", subtitle: "Commits on schedule, logs off on time. Suspiciously healthy.", emoji: "💼" },
    { title: "The Calendar Coder", subtitle: "Your commit graph could pass a compliance audit.", emoji: "🗓️" },
  ],
  "evening-grinder": [
    { title: "The After-Hours Artisan", subtitle: "Dinner is just a long CI pipeline between commits.", emoji: "🌆" },
    { title: "The Golden Hour Hacker", subtitle: "You clock out, then clock back in. Voluntarily.", emoji: "🔥" },
  ],
  balanced: [
    { title: "The Commit Chameleon", subtitle: "Any hour is git hour. Nobody can predict you.", emoji: "🦎" },
    { title: "The Round-the-Clock Rebaser", subtitle: "Time zones are merely a suggestion.", emoji: "🌀" },
  ],
};

function displayName(user: GitHubUserProfile): string {
  const first = user.name?.trim().split(/\s+/)[0];
  return first && first.length > 0 ? first : `@${user.username}`;
}

function buildActivityRoast(stats: WrappedStats, seed: number): string {
  const weekday = FULL_WEEKDAYS[stats.busiestWeekday.label] ?? stats.busiestWeekday.label;
  const month = FULL_MONTHS[stats.busiestMonth.label] ?? stats.busiestMonth.label;

  if (stats.longestStreak >= 30) {
    return `A ${plural(stats.longestStreak, "day")} streak. Touching grass was clearly not on the roadmap.`;
  }
  if (stats.weekendPercentage >= 30) {
    return `${stats.weekendPercentage}% of your contributions happened on weekends. Your weekend called; it wants a word.`;
  }
  if (stats.activeDays > 0 && stats.activeDays < 30) {
    return `Active on ${plural(stats.activeDays, "day")}. Quality over quantity — or so you keep telling yourself.`;
  }
  return pick(
    [
      `${weekday}s were your power days, and ${month} was your main-character month.`,
      `${plural(stats.activeDays, "active day")} and a ${plural(stats.longestStreak, "day")} best streak. Consistency called — it's impressed.`,
    ],
    seed,
    1,
  );
}

function buildLanguageRoast(stats: WrappedStats, seed: number): string {
  const [top, second] = stats.topLanguages;
  if (!top) {
    return "No dominant language detected. You either write pure YAML or you're a mystery wrapped in a README.";
  }
  if (top.percentage >= 70) {
    return `${top.percentage}% ${top.name}. Monogamy is beautiful, honestly.`;
  }
  if (second) {
    return pick(
      [
        `${top.name} is your main squeeze, but ${second.name} keeps sliding into your repos.`,
        `${top.name} first, ${second.name} second, and a polyglot complex that's showing.`,
      ],
      seed,
      2,
    );
  }
  return `${top.name} and only ${top.name}. Why learn a second language when the first one compiles?`;
}

function buildRepoRoast(stats: WrappedStats, seed: number): string {
  const repo = stats.favoriteRepo;
  if (!repo) {
    return "No favorite repo this year. You're a free spirit — or your best work lives in someone else's codebase.";
  }
  if (repo.commitsInYear > 0) {
    return pick(
      [
        `${plural(repo.commitsInYear, "commit")} to ${repo.name}. At this point it's less a repo and more a relationship.`,
        `${repo.name} got ${plural(repo.commitsInYear, "commit")} from you. Somebody's got a favorite child.`,
      ],
      seed,
      3,
    );
  }
  return `${repo.name} is your crown jewel with ${plural(repo.stars, "star")}. Polishing it remains optional.`;
}

function buildClockRoast(stats: WrappedStats): string {
  if (stats.sampledCommitCount === 0) {
    return "Your commit clock is a mystery. Either you're a ghost, or your commits live on feature branches.";
  }
  switch (stats.timeOfDayProfile) {
    case "night-owl":
      return `${stats.lateNightPercentage}% of your commits landed between 10 PM and 5 AM. Sleep is just a deprecated feature.`;
    case "early-bird":
      return "Your commits land before most people's alarms. Somebody tell the sun to keep up.";
    case "nine-to-five":
      return "You commit during business hours like a responsible adult. We're honestly a little scared.";
    case "evening-grinder":
      return "Peak output after 5 PM. Your day job is the warm-up act.";
    case "balanced":
      return `Commits at every hour, with ${stats.lateNightPercentage}% after dark. Your sleep schedule is a random number generator.`;
  }
}

function buildFinalVerdict(stats: WrappedStats, archetype: Archetype): string {
  if (stats.totalContributions >= 1000) {
    return `${fmt(stats.totalContributions)} contributions. ${archetype.title} — and frankly, a menace to idle CI runners.`;
  }
  if (stats.totalContributions >= 250) {
    return `${fmt(stats.totalContributions)} contributions of solid work. ${archetype.title}, certified.`;
  }
  return `${plural(stats.totalContributions, "contribution")} — small diffs, big energy. ${archetype.title}, in training.`;
}

/** Builds deterministic, schema-valid copy from real stats. */
export function buildFallbackCopy(user: GitHubUserProfile, stats: WrappedStats): WrappedCopy {
  const seed = stableHash(user.username.toLowerCase());
  const archetype = pick(ARCHETYPES[stats.timeOfDayProfile], seed, 0);
  const topLanguage = stats.topLanguages[0]?.name;

  return {
    archetypeTitle: archetype.title,
    archetypeSubtitle: archetype.subtitle,
    archetypeEmoji: archetype.emoji,
    introLine: `${displayName(user)}, your ${stats.year} on GitHub: ${plural(stats.totalContributions, "contribution")}. Let's unpack that.`,
    activityRoast: buildActivityRoast(stats, seed),
    languageRoast: buildLanguageRoast(stats, seed),
    repoRoast: buildRepoRoast(stats, seed),
    clockRoast: buildClockRoast(stats),
    finalVerdict: buildFinalVerdict(stats, archetype),
    shareQuote: `I'm "${archetype.title}" ${archetype.emoji} — ${plural(stats.totalContributions, "contribution")} in ${stats.year}${
      topLanguage ? `, powered by ${topLanguage}` : ""
    }. #GitHubWrapped`,
    generatedBy: "fallback",
  };
}
