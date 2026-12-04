/**
 * Zod schemas for raw GitHub GraphQL payloads. Every response is validated
 * here before it reaches the rest of the app.
 */
import { z } from "zod";

const count = z.number().int().nonnegative();

export const GraphQLErrorSchema = z.object({
  message: z.string(),
  type: z.string().optional(),
  path: z.array(z.union([z.string(), z.number()])).optional(),
});
export type GraphQLError = z.infer<typeof GraphQLErrorSchema>;

/** Generic GraphQL envelope: `data` is validated separately with a query-specific schema. */
export const GraphQLEnvelopeSchema = z.object({
  data: z.unknown().optional(),
  errors: z.array(GraphQLErrorSchema).optional(),
});

const LanguageNodeSchema = z.object({
  name: z.string().min(1),
  color: z.string().nullable(),
});

export const RawRepositorySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  nameWithOwner: z.string().min(1),
  description: z.string().nullable(),
  url: z.url(),
  stargazerCount: count,
  forkCount: count,
  isPrivate: z.boolean(),
  isFork: z.boolean(),
  owner: z.object({ login: z.string().min(1) }),
  primaryLanguage: LanguageNodeSchema.nullable(),
  languages: z
    .object({
      edges: z
        .array(z.object({ size: count, node: LanguageNodeSchema }).nullable())
        .nullable(),
    })
    .nullable(),
});
export type RawRepository = z.infer<typeof RawRepositorySchema>;

export const RawUserYearSchema = z.object({
  id: z.string().min(1),
  login: z.string().min(1),
  name: z.string().nullable(),
  avatarUrl: z.url(),
  bio: z.string().nullable(),
  url: z.url(),
  createdAt: z.iso.datetime({ offset: true }),
  followers: z.object({ totalCount: count }),
  following: z.object({ totalCount: count }),
  publicRepositories: z.object({ totalCount: count }),
  ownedRepositories: z.object({ nodes: z.array(RawRepositorySchema.nullable()).nullable() }),
  contributionsCollection: z.object({
    totalCommitContributions: count,
    totalIssueContributions: count,
    totalPullRequestContributions: count,
    totalPullRequestReviewContributions: count,
    contributionCalendar: z.object({
      totalContributions: count,
      weeks: z.array(
        z.object({
          contributionDays: z.array(z.object({ date: z.iso.date(), contributionCount: count })),
        }),
      ),
    }),
    commitContributionsByRepository: z.array(
      z.object({
        contributions: z.object({ totalCount: count }),
        repository: RawRepositorySchema,
      }),
    ),
  }),
});
export type RawUserYear = z.infer<typeof RawUserYearSchema>;

export const UserYearDataSchema = z.object({
  user: RawUserYearSchema.nullable(),
});

const CommitTargetSchema = z.object({
  history: z
    .object({
      nodes: z.array(z.object({ authoredDate: z.string() }).nullable()).nullable(),
    })
    .optional(),
});

/** `nodes(ids:)` entries may be `null` (deleted repo) or `{}` (non-repository node). */
export const CommitHistoryDataSchema = z.object({
  nodes: z.array(
    z
      .object({
        nameWithOwner: z.string().optional(),
        defaultBranchRef: z
          .object({
            // `target` is a Commit, Tag, Tree or Blob; only Commit exposes `history`.
            target: CommitTargetSchema.nullable(),
          })
          .nullable()
          .optional(),
      })
      .nullable(),
  ),
});
export type CommitHistoryData = z.infer<typeof CommitHistoryDataSchema>;
