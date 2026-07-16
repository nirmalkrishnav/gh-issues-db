# gh-db

Use GitHub Issues as a lightweight static database — perfect for SSG, SSR, and CRM use cases.

## Why?

- **Zero infrastructure** — GitHub hosts your data for free
- **Built-in UI** — Use GitHub's issue interface to manage content
- **Version controlled** — Full history of all changes
- **Collaborative** — Built-in comments, reactions, and assignments
- **Labels as categories** — Organize content with GitHub labels

## Installation

```bash
npm install gh-db
# or
pnpm add gh-db
# or
yarn add gh-db
```

## Quick Start

```typescript
import { GitHubIssuesDB } from "gh-db";

const db = new GitHubIssuesDB({
  token: process.env.GITHUB_TOKEN,
  repo: "owner/repo",
});

// Create
const result = await db.create({
  title: "My Blog Post",
  body: "# Hello World\n\nThis is my first post.",
  labels: ["blog", "published"],
});

// Read
const post = await db.read(42);
console.log(post.title, post.body);

// List
const posts = await db.list({
  limit: 10,
  state: "open",
  labels: ["blog"],
});

// Update
await db.update(42, {
  title: "Updated Title",
  body: "New content...",
});

// Close (archive)
await db.close(42);
```

## Framework Examples

### Next.js (App Router)

```typescript
// app/posts/page.tsx
import { GitHubIssuesDB } from "gh-db";

const db = new GitHubIssuesDB({
  token: process.env.GITHUB_TOKEN!,
  repo: process.env.GITHUB_REPO!,
});

export default async function PostsPage() {
  const posts = await db.list({
    state: "open",
    labels: ["blog"],
    limit: 20,
  });

  return (
    <ul>
      {posts.map((post) => (
        <li key={post.number}>
          <a href={`/posts/${post.number}`}>{post.title}</a>
        </li>
      ))}
    </ul>
  );
}
```

```typescript
// app/posts/[id]/page.tsx
import { GitHubIssuesDB } from "gh-db";

const db = new GitHubIssuesDB({
  token: process.env.GITHUB_TOKEN!,
  repo: process.env.GITHUB_REPO!,
});

export async function generateStaticParams() {
  const posts = await db.list({ labels: ["blog"], limit: 100 });
  return posts.map((post) => ({ id: String(post.number) }));
}

export default async function PostPage({
  params,
}: {
  params: { id: string };
}) {
  const post = await db.read(Number(params.id));

  return (
    <article>
      <h1>{post.title}</h1>
      <div>{post.body}</div>
      <time>{post.createdAt.toLocaleDateString()}</time>
    </article>
  );
}
```

### Astro

```astro
---
// src/pages/posts/index.astro
import { GitHubIssuesDB } from 'gh-db';

const db = new GitHubIssuesDB({
  token: import.meta.env.GITHUB_TOKEN,
  repo: import.meta.env.GITHUB_REPO,
});

const posts = await db.list({ labels: ['blog'], limit: 20 });
---

<ul>
  {posts.map((post) => (
    <li>
      <a href={`/posts/${post.number}`}>{post.title}</a>
    </li>
  ))}
</ul>
```

### SvelteKit

```typescript
// src/routes/posts/+page.server.ts
import { GitHubIssuesDB } from "gh-db";
import { GITHUB_TOKEN, GITHUB_REPO } from "$env/static/private";

const db = new GitHubIssuesDB({
  token: GITHUB_TOKEN,
  repo: GITHUB_REPO,
});

export async function load() {
  const posts = await db.list({
    labels: ["blog"],
    limit: 20,
  });

  return { posts };
}
```

### With Caching (SWR/React Query)

```typescript
import { GitHubIssuesDB, type CacheInterface } from "gh-db";

// Simple in-memory cache
const memoryCache: CacheInterface = {
  store: new Map(),
  async get(key) {
    const item = this.store.get(key);
    if (!item) return null;
    if (item.expires && item.expires < Date.now()) {
      this.store.delete(key);
      return null;
    }
    return item.value;
  },
  async set(key, value, ttl = 60000) {
    this.store.set(key, {
      value,
      expires: Date.now() + ttl,
    });
  },
  async delete(key) {
    this.store.delete(key);
  },
};

const db = new GitHubIssuesDB({
  token: process.env.GITHUB_TOKEN!,
  repo: "owner/repo",
  cache: memoryCache,
});
```

## API Reference

### `new GitHubIssuesDB(config)`

Create a new client instance.

```typescript
interface GitHubIssuesDBConfig {
  token?: string; // Falls back to GITHUB_TOKEN env var
  repo?: string; // Falls back to GITHUB_REPO env var
  cache?: CacheInterface; // Optional cache for reads
}
```

### Methods

| Method                           | Description               | Returns           |
| -------------------------------- | ------------------------- | ----------------- |
| `create(options)`                | Create a new issue        | `MutationResult`  |
| `read(issueNumber)`              | Get full issue details    | `Issue`           |
| `list(options?)`                 | List issues with filters  | `IssueListItem[]` |
| `update(issueNumber, options)`   | Update an issue           | `MutationResult`  |
| `close(issueNumber)`             | Close an issue            | `MutationResult`  |
| `reopen(issueNumber)`            | Reopen a closed issue     | `MutationResult`  |

### Types

```typescript
interface Issue {
  number: number;
  title: string;
  state: "open" | "closed";
  body: string;
  labels: string[];
  url: string;
  createdAt: Date;
  updatedAt: Date;
}

interface IssueListItem {
  number: number;
  title: string;
  state: "open" | "closed";
  url: string;
}

interface MutationResult {
  action: "created" | "updated" | "closed";
  number: number;
  title: string;
  state: "open" | "closed";
  url: string;
}
```

### Errors

```typescript
import {
  GhDbError, // Base error
  AuthenticationError, // Invalid token
  RepositoryNotFoundError, // Repo not found
  IssueNotFoundError, // Issue not found
  ValidationError, // Invalid input
} from "gh-db";

try {
  await db.read(99999);
} catch (error) {
  if (error instanceof IssueNotFoundError) {
    console.log(`Issue #${error.issueNumber} not found`);
  }
}
```

## Environment Variables

| Variable       | Description                           |
| -------------- | ------------------------------------- |
| `GITHUB_TOKEN` | Personal access token with repo scope |
| `GITHUB_REPO`  | Repository in `owner/name` format     |

## Use Cases

- **Blog/CMS** — Store posts as issues, use labels for categories
- **Documentation** — Version-controlled docs with GitHub UI
- **Changelog** — Track releases and changes
- **Feedback** — Collect user feedback with issue templates
- **FAQ** — Manage Q&A with searchable issues

## Security Note

Never expose your GitHub token in client-side code. Always use:

- Server-side rendering (SSR)
- Static site generation (SSG)
- API routes / serverless functions

## License

MIT
