/**
 * GitHub Issues database client.
 */

import { Octokit } from "@octokit/rest";
import { retry } from "@octokit/plugin-retry";
import { throttling } from "@octokit/plugin-throttling";
import type {
  Issue,
  IssueListItem,
  MutationResult,
  CreateIssueOptions,
  UpdateIssueOptions,
  ListIssuesOptions,
  GitHubIssuesDBConfig,
  CacheInterface,
  RetryConfig,
  ThrottleConfig,
} from "./types.js";
import {
  GhDbError,
  AuthenticationError,
  RepositoryNotFoundError,
  IssueNotFoundError,
  ValidationError,
  RateLimitError,
} from "./errors.js";

// Create enhanced Octokit with retry and throttling plugins
const OctokitWithPlugins = Octokit.plugin(retry, throttling);

/**
 * Get environment variable (works in Node.js, returns undefined in browser).
 */
function getEnvVar(name: string): string | undefined {
  if (typeof process !== "undefined" && process.env) {
    return process.env[name];
  }
  return undefined;
}

/**
 * Use GitHub Issues as a lightweight static database.
 *
 * @example
 * ```typescript
 * import { GitHubIssuesDB } from 'gh-db';
 *
 * const db = new GitHubIssuesDB({
 *   token: 'ghp_xxx',
 *   repo: 'owner/repo'
 * });
 *
 * // Create
 * const result = await db.create({ title: 'My Issue' });
 *
 * // Read
 * const issue = await db.read(42);
 *
 * // List
 * const issues = await db.list({ limit: 10, state: 'open' });
 *
 * // Update
 * await db.update(42, { title: 'New Title' });
 *
 * // Close
 * await db.close(42);
 * ```
 */
export class GitHubIssuesDB {
  private readonly octokit: InstanceType<typeof OctokitWithPlugins>;
  private readonly owner: string;
  private readonly repo: string;
  private readonly cache?: CacheInterface;
  private readonly retryConfig: RetryConfig;
  private readonly throttleConfig: ThrottleConfig;

  /**
   * Create a new GitHubIssuesDB client.
   *
   * @param config - Configuration options
   * @throws {AuthenticationError} If no token provided
   * @throws {ValidationError} If no repository provided
   */
  constructor(config: GitHubIssuesDBConfig = {}) {
    const token = config.token ?? getEnvVar("GITHUB_TOKEN");
    if (!token) {
      throw new AuthenticationError(
        "GitHub token required. Pass token in config or set GITHUB_TOKEN env var."
      );
    }

    const repoFull = config.repo ?? getEnvVar("GITHUB_REPO");
    if (!repoFull) {
      throw new ValidationError(
        "Repository required. Pass repo in config or set GITHUB_REPO env var."
      );
    }

    const [owner, repo] = repoFull.split("/");
    if (!owner || !repo) {
      throw new ValidationError(
        `Invalid repository format: "${repoFull}". Expected "owner/repo".`
      );
    }

    this.owner = owner;
    this.repo = repo;
    this.cache = config.cache;

    // Store retry/throttle config for reference
    this.retryConfig = {
      enabled: true,
      retries: 3,
      doNotRetry: [400, 401, 403, 404, 422],
      ...config.retry,
    };

    this.throttleConfig = {
      enabled: true,
      ...config.throttle,
    };

    // Build Octokit options with retry and throttling
    const octokitOptions: ConstructorParameters<typeof OctokitWithPlugins>[0] = {
      auth: token,
      retry: this.retryConfig.enabled
        ? {
            enabled: true,
            retries: this.retryConfig.retries,
            doNotRetry: this.retryConfig.doNotRetry,
          }
        : { enabled: false },
      throttle: this.throttleConfig.enabled
        ? {
            onRateLimit:
              this.throttleConfig.onRateLimit ??
              ((retryAfter, options, _octokit, retryCount) => {
                console.warn(
                  `Rate limit hit for ${options.method} ${options.url}. ` +
                    `Waiting ${retryAfter}s (attempt ${retryCount + 1})`
                );
                return retryCount < 3;
              }),
            onSecondaryRateLimit:
              this.throttleConfig.onSecondaryRateLimit ??
              ((retryAfter, options, _octokit, retryCount) => {
                console.warn(
                  `Secondary rate limit hit for ${options.method} ${options.url}. ` +
                    `Waiting ${retryAfter}s (attempt ${retryCount + 1})`
                );
                return retryCount < 3;
              }),
          }
        : { enabled: false },
    };

    this.octokit = new OctokitWithPlugins(octokitOptions);
  }

  /**
   * Full repository name (owner/repo).
   */
  get repoName(): string {
    return `${this.owner}/${this.repo}`;
  }

  /**
   * Create a new issue.
   *
   * @param options - Issue creation options
   * @returns Mutation result with the created issue details
   * @throws {ValidationError} If title is empty
   * @throws {GhDbError} If creation fails
   */
  async create(options: CreateIssueOptions): Promise<MutationResult> {
    const { title, body = "", labels = [] } = options;

    if (!title?.trim()) {
      throw new ValidationError("Title is required and cannot be empty.");
    }

    try {
      const { data } = await this.octokit.issues.create({
        owner: this.owner,
        repo: this.repo,
        title: title.trim(),
        body,
        labels,
      });

      return {
        action: "created",
        number: data.number,
        title: data.title,
        state: data.state as "open" | "closed",
        url: data.html_url,
      };
    } catch (error) {
      throw this.handleError(error, "create issue");
    }
  }

  /**
   * Read a single issue by number.
   *
   * @param issueNumber - The issue number to fetch
   * @returns Full issue details
   * @throws {IssueNotFoundError} If issue doesn't exist
   * @throws {GhDbError} If read fails
   */
  async read(issueNumber: number): Promise<Issue> {
    const cacheKey = `issue:${this.repoName}:${issueNumber}`;

    if (this.cache) {
      const cached = await this.cache.get<Issue>(cacheKey);
      if (cached) return cached;
    }

    try {
      const { data } = await this.octokit.issues.get({
        owner: this.owner,
        repo: this.repo,
        issue_number: issueNumber,
      });

      const issue: Issue = {
        number: data.number,
        title: data.title,
        state: data.state as "open" | "closed",
        body: data.body ?? "",
        labels: data.labels.map((l) =>
          typeof l === "string" ? l : l.name ?? ""
        ),
        url: data.html_url,
        createdAt: new Date(data.created_at),
        updatedAt: new Date(data.updated_at),
      };

      if (this.cache) {
        await this.cache.set(cacheKey, issue);
      }

      return issue;
    } catch (error) {
      if (this.isNotFoundError(error)) {
        throw new IssueNotFoundError(issueNumber, error as Error);
      }
      throw this.handleError(error, `read issue #${issueNumber}`);
    }
  }

  /**
   * List issues with optional filtering.
   *
   * @param options - List options (limit, state, labels)
   * @returns Array of issue list items
   * @throws {GhDbError} If listing fails
   */
  async list(options: ListIssuesOptions = {}): Promise<IssueListItem[]> {
    const { limit = 10, state = "open", labels = [] } = options;

    const cacheKey = `list:${this.repoName}:${state}:${labels.join(",")}:${limit}`;

    if (this.cache) {
      const cached = await this.cache.get<IssueListItem[]>(cacheKey);
      if (cached) return cached;
    }

    try {
      const { data } = await this.octokit.issues.listForRepo({
        owner: this.owner,
        repo: this.repo,
        state,
        labels: labels.join(","),
        sort: "updated",
        direction: "desc",
        per_page: limit,
      });

      const issues: IssueListItem[] = data.map((issue) => ({
        number: issue.number,
        title: issue.title,
        state: issue.state as "open" | "closed",
        url: issue.html_url,
      }));

      if (this.cache) {
        await this.cache.set(cacheKey, issues);
      }

      return issues;
    } catch (error) {
      throw this.handleError(error, "list issues");
    }
  }

  /**
   * Update an existing issue.
   *
   * @param issueNumber - The issue number to update
   * @param options - Fields to update
   * @returns Mutation result
   * @throws {ValidationError} If no fields provided
   * @throws {IssueNotFoundError} If issue doesn't exist
   * @throws {GhDbError} If update fails
   */
  async update(
    issueNumber: number,
    options: UpdateIssueOptions
  ): Promise<MutationResult> {
    const { title, body, labels } = options;

    if (title === undefined && body === undefined && labels === undefined) {
      throw new ValidationError(
        "At least one field (title, body, or labels) must be provided."
      );
    }

    try {
      const { data } = await this.octokit.issues.update({
        owner: this.owner,
        repo: this.repo,
        issue_number: issueNumber,
        ...(title !== undefined && { title }),
        ...(body !== undefined && { body }),
        ...(labels !== undefined && { labels }),
      });

      // Invalidate cache
      if (this.cache) {
        await this.cache.delete(`issue:${this.repoName}:${issueNumber}`);
      }

      return {
        action: "updated",
        number: data.number,
        title: data.title,
        state: data.state as "open" | "closed",
        url: data.html_url,
      };
    } catch (error) {
      if (this.isNotFoundError(error)) {
        throw new IssueNotFoundError(issueNumber, error as Error);
      }
      throw this.handleError(error, `update issue #${issueNumber}`);
    }
  }

  /**
   * Close an issue (soft delete).
   *
   * @param issueNumber - The issue number to close
   * @returns Mutation result
   * @throws {IssueNotFoundError} If issue doesn't exist
   * @throws {GhDbError} If close fails
   */
  async close(issueNumber: number): Promise<MutationResult> {
    try {
      const { data } = await this.octokit.issues.update({
        owner: this.owner,
        repo: this.repo,
        issue_number: issueNumber,
        state: "closed",
      });

      // Invalidate cache
      if (this.cache) {
        await this.cache.delete(`issue:${this.repoName}:${issueNumber}`);
      }

      return {
        action: "closed",
        number: data.number,
        title: data.title,
        state: "closed",
        url: data.html_url,
      };
    } catch (error) {
      if (this.isNotFoundError(error)) {
        throw new IssueNotFoundError(issueNumber, error as Error);
      }
      throw this.handleError(error, `close issue #${issueNumber}`);
    }
  }

  /**
   * Reopen a closed issue.
   *
   * @param issueNumber - The issue number to reopen
   * @returns Mutation result
   * @throws {IssueNotFoundError} If issue doesn't exist
   * @throws {GhDbError} If reopen fails
   */
  async reopen(issueNumber: number): Promise<MutationResult> {
    try {
      const { data } = await this.octokit.issues.update({
        owner: this.owner,
        repo: this.repo,
        issue_number: issueNumber,
        state: "open",
      });

      // Invalidate cache
      if (this.cache) {
        await this.cache.delete(`issue:${this.repoName}:${issueNumber}`);
      }

      return {
        action: "updated",
        number: data.number,
        title: data.title,
        state: "open",
        url: data.html_url,
      };
    } catch (error) {
      if (this.isNotFoundError(error)) {
        throw new IssueNotFoundError(issueNumber, error as Error);
      }
      throw this.handleError(error, `reopen issue #${issueNumber}`);
    }
  }

  /**
   * Check if error is a 404 Not Found.
   */
  private isNotFoundError(error: unknown): boolean {
    return (
      error instanceof Error &&
      "status" in error &&
      (error as { status: number }).status === 404
    );
  }

  /**
   * Check if error is a rate limit error (429 or 403 with rate limit headers).
   */
  private isRateLimitError(error: unknown): boolean {
    if (!(error instanceof Error) || !("status" in error)) {
      return false;
    }
    const status = (error as { status: number }).status;
    if (status === 429) return true;

    // 403 with rate limit message indicates secondary rate limit
    if (status === 403) {
      const message = (error as { message?: string }).message ?? "";
      return (
        message.includes("rate limit") ||
        message.includes("abuse") ||
        message.includes("secondary")
      );
    }
    return false;
  }

  /**
   * Extract rate limit metadata from error response.
   */
  private extractRateLimitInfo(error: unknown): {
    retryAfter?: number;
    remaining?: number;
    resetAt?: number;
    isSecondaryRateLimit: boolean;
  } {
    const err = error as {
      status?: number;
      message?: string;
      response?: {
        headers?: Record<string, string>;
      };
    };

    const headers = err.response?.headers ?? {};
    const message = err.message ?? "";

    return {
      retryAfter: headers["retry-after"]
        ? parseInt(headers["retry-after"], 10)
        : undefined,
      remaining: headers["x-ratelimit-remaining"]
        ? parseInt(headers["x-ratelimit-remaining"], 10)
        : undefined,
      resetAt: headers["x-ratelimit-reset"]
        ? parseInt(headers["x-ratelimit-reset"], 10)
        : undefined,
      isSecondaryRateLimit:
        err.status === 403 ||
        message.includes("secondary") ||
        message.includes("abuse"),
    };
  }

  /**
   * Convert API errors to GhDbError.
   */
  private handleError(error: unknown, action: string): GhDbError {
    if (error instanceof GhDbError) {
      return error;
    }

    const err = error as Error & { status?: number; message?: string };
    const message = err.message ?? String(error);

    if (err.status === 401) {
      return new AuthenticationError(`Invalid GitHub token: ${message}`, err);
    }

    // Check for rate limit errors
    if (this.isRateLimitError(error)) {
      const rateLimitInfo = this.extractRateLimitInfo(error);
      const limitType = rateLimitInfo.isSecondaryRateLimit
        ? "Secondary rate"
        : "Rate";
      return new RateLimitError(
        `${limitType} limit exceeded while trying to ${action}: ${message}`,
        {
          ...rateLimitInfo,
          cause: err,
        }
      );
    }

    if (err.status === 404) {
      return new RepositoryNotFoundError(
        `Repository "${this.repoName}" not found: ${message}`,
        err
      );
    }

    return new GhDbError(`Failed to ${action}: ${message}`, err);
  }
}
