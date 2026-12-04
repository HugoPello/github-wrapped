/**
 * GitHub GraphQL documents used by GitHub Wrapped.
 *
 * All dynamic values are passed as variables — never interpolated — so user
 * input can't alter the query.
 */

/** Max repositories returned by `commitContributionsByRepository` (GitHub caps it at 100). */
export const MAX_CONTRIBUTED_REPOSITORIES = 25;
/** Owned repositories fetched (sorted by stars) for stars earned and language fallback. */
export const MAX_OWNED_REPOSITORIES = 50;
/** Repositories whose default-branch history is sampled for commit hours. */
export const MAX_SAMPLED_REPOSITORIES = 12;
/** Commits sampled per repository (GraphQL connection max). */
export const COMMITS_PER_REPOSITORY = 100;

const REPOSITORY_FIELDS = /* GraphQL */ `
  fragment WrappedRepositoryFields on Repository {
    id
    name
    nameWithOwner
    description
    url
    stargazerCount
    forkCount
    isPrivate
    isFork
    owner {
      login
    }
    primaryLanguage {
      name
      color
    }
    languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
      edges {
        size
        node {
          name
          color
        }
      }
    }
  }
`;

/** Query 1 — profile, contribution totals, calendar and repositories for one year. */
export const USER_YEAR_QUERY = /* GraphQL */ `
  query WrappedUserYear($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      id
      login
      name
      avatarUrl
      bio
      url
      createdAt
      followers {
        totalCount
      }
      following {
        totalCount
      }
      publicRepositories: repositories(ownerAffiliations: OWNER, privacy: PUBLIC) {
        totalCount
      }
      ownedRepositories: repositories(
        first: ${MAX_OWNED_REPOSITORIES}
        ownerAffiliations: OWNER
        privacy: PUBLIC
        isFork: false
        orderBy: { field: STARGAZERS, direction: DESC }
      ) {
        nodes {
          ...WrappedRepositoryFields
        }
      }
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        totalIssueContributions
        totalPullRequestContributions
        totalPullRequestReviewContributions
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
            }
          }
        }
        commitContributionsByRepository(maxRepositories: ${MAX_CONTRIBUTED_REPOSITORIES}) {
          contributions {
            totalCount
          }
          repository {
            ...WrappedRepositoryFields
          }
        }
      }
    }
  }
  ${REPOSITORY_FIELDS}
`;

/**
 * Query 2 — commit timestamps authored by the user on the default branch of
 * each sampled repository during the year. Repositories without a default
 * branch (empty repos) or with non-commit targets resolve to `null` and are skipped.
 */
export const COMMIT_HISTORY_QUERY = /* GraphQL */ `
  query WrappedCommitHistory($ids: [ID!]!, $authorId: ID!, $since: GitTimestamp!, $until: GitTimestamp!) {
    nodes(ids: $ids) {
      ... on Repository {
        nameWithOwner
        defaultBranchRef {
          target {
            ... on Commit {
              history(first: ${COMMITS_PER_REPOSITORY}, since: $since, until: $until, author: { id: $authorId }) {
                nodes {
                  authoredDate
                }
              }
            }
          }
        }
      }
    }
  }
`;
