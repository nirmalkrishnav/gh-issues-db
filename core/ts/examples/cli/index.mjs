#!/usr/bin/env node
/**
 * gh-db CLI example - Read issue #1 from a GitHub repository.
 *
 * Usage:
 *   GITHUB_TOKEN=ghp_xxx GITHUB_REPO=owner/repo node examples/cli/index.mjs
 *   # or
 *   node examples/cli/index.mjs --token ghp_xxx --repo owner/repo
 */

import { GitHubIssuesDB, IssueNotFoundError } from "../../dist/index.js";

function parseArgs() {
  const args = process.argv.slice(2);
  const result = {
    token: process.env.GITHUB_TOKEN,
    repo: process.env.GITHUB_REPO,
    issueNumber: 1,
  };

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--token" && args[i + 1]) {
      result.token = args[++i];
    } else if (args[i] === "--repo" && args[i + 1]) {
      result.repo = args[++i];
    } else if (args[i] === "--issue" && args[i + 1]) {
      result.issueNumber = parseInt(args[++i], 10);
    } else if (args[i] === "--help" || args[i] === "-h") {
      console.log(`
gh-db CLI Example

Usage:
  node examples/cli/index.mjs [options]

Options:
  --token <token>   GitHub personal access token (or set GITHUB_TOKEN)
  --repo <repo>     Repository as owner/name (or set GITHUB_REPO)
  --issue <num>     Issue number to read (default: 1)
  --help, -h        Show this help message

Environment Variables:
  GITHUB_TOKEN      GitHub personal access token
  GITHUB_REPO       Default repository (owner/name)

Example:
  GITHUB_TOKEN=ghp_xxx node examples/cli/index.mjs --repo octocat/Hello-World --issue 1
`);
      process.exit(0);
    }
  }

  return result;
}

async function main() {
  const { token, repo, issueNumber } = parseArgs();

  if (!token) {
    console.error("Error: GitHub token required. Set GITHUB_TOKEN or use --token");
    process.exit(1);
  }

  if (!repo) {
    console.error("Error: Repository required. Set GITHUB_REPO or use --repo");
    process.exit(1);
  }

  console.log(`Connecting to ${repo}...`);

  try {
    const db = new GitHubIssuesDB({ token, repo });

    console.log(`Reading issue #${issueNumber}...\n`);

    const issue = await db.read(issueNumber);

    console.log("═".repeat(60));
    console.log(`Issue #${issue.number}: ${issue.title}`);
    console.log("═".repeat(60));
    console.log(`State:    ${issue.state}`);
    console.log(`Labels:   ${issue.labels.length ? issue.labels.join(", ") : "(none)"}`);
    console.log(`Created:  ${issue.createdAt.toLocaleString()}`);
    console.log(`Updated:  ${issue.updatedAt.toLocaleString()}`);
    console.log(`URL:      ${issue.url}`);
    console.log("─".repeat(60));
    console.log("Body:");
    console.log(issue.body || "(empty)");
    console.log("═".repeat(60));
  } catch (error) {
    if (error instanceof IssueNotFoundError) {
      console.error(`Error: Issue #${issueNumber} not found in ${repo}`);
      process.exit(1);
    }
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
}

main();
