/**
 * gh-db - Use GitHub Issues as a lightweight static database.
 *
 * @example
 * ```typescript
 * import { GitHubIssuesDB } from 'gh-db';
 *
 * const db = new GitHubIssuesDB({
 *   token: process.env.GITHUB_TOKEN,
 *   repo: 'owner/repo'
 * });
 *
 * // CRUD operations
 * await db.create({ title: 'New Post', body: 'Content...' });
 * const post = await db.read(42);
 * const posts = await db.list({ state: 'open', labels: ['blog'] });
 * await db.update(42, { title: 'Updated Title' });
 * await db.close(42);
 * ```
 *
 * @packageDocumentation
 */

// Client
export { GitHubIssuesDB } from "./client.js";

// Types
export type {
  Issue,
  IssueListItem,
  MutationResult,
  CreateIssueOptions,
  UpdateIssueOptions,
  ListIssuesOptions,
  GitHubIssuesDBConfig,
  CacheInterface,
  IssueState,
  IssueStateFilter,
  MutationAction,
  RetryConfig,
  ThrottleConfig,
} from "./types.js";

// Errors
export {
  GhDbError,
  AuthenticationError,
  RepositoryNotFoundError,
  IssueNotFoundError,
  ValidationError,
  RateLimitError,
} from "./errors.js";
