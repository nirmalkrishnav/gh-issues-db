# CLI Example

A simple command-line tool demonstrating gh-db usage.

## Usage

```bash
# From the core/ts directory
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

## Options

| Flag | Description | Default |
|------|-------------|---------|
| `--token` | GitHub PAT | `GITHUB_TOKEN` env |
| `--repo` | Repository (owner/name) | `GITHUB_REPO` env |
| `--issue` | Issue number to read | `1` |
| `--help` | Show help | - |
