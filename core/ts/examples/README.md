# Examples

## Available Examples

| Example | Description |
|---------|-------------|
| [cli](./cli/) | Command-line tool for reading GitHub issues |
| [vite-ssg](./vite-ssg/) | React app with Static Site Generation |

---

## CLI Example

Read an issue from a GitHub repository:

```bash
# Build the package first
npm run build

# Set environment variables
export GITHUB_TOKEN=ghp_xxxxxxxxxxxx
export GITHUB_REPO=owner/repo

# Run the CLI
node examples/cli/index.mjs

# Or with arguments
node examples/cli/index.mjs --token ghp_xxx --repo octocat/Hello-World --issue 1

# Or use npm script
npm run example -- --repo octocat/Hello-World
```

### Options

| Flag | Description | Default |
|------|-------------|---------|
| `--token` | GitHub PAT | `GITHUB_TOKEN` env |
| `--repo` | Repository (owner/name) | `GITHUB_REPO` env |
| `--issue` | Issue number to read | `1` |
| `--help` | Show help | - |

---

## Vite SSG Example

A React single-page app that fetches issue #1 at **build time** (Static Site Generation):

```bash
cd examples/vite-ssg
npm install

# Set credentials and build
GITHUB_TOKEN=ghp_xxx GITHUB_REPO=owner/repo npm run build

# Preview the static site
npm run preview
```

See [vite-ssg/README.md](./vite-ssg/README.md) for details.
