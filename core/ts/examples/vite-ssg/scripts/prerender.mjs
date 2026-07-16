/**
 * Prerender script - Fetches issue #1 at build time and writes to public/data.json
 *
 * This runs before `vite build` to fetch data from GitHub and embed it
 * in the static site, enabling true SSG (Static Site Generation).
 */

import { GitHubIssuesDB } from "gh-db";
import { writeFileSync, mkdirSync, existsSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const publicDir = join(__dirname, "..", "public");

async function prerender() {
  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPO;

  if (!token || !repo) {
    console.error("Error: GITHUB_TOKEN and GITHUB_REPO environment variables required");
    console.error("Usage: GITHUB_TOKEN=ghp_xxx GITHUB_REPO=owner/repo npm run build");
    process.exit(1);
  }

  console.log(`Fetching issue #1 from ${repo}...`);

  try {
    const db = new GitHubIssuesDB({ token, repo });
    const issue = await db.read(1);

    // Serialize dates for JSON
    const data = {
      ...issue,
      createdAt: issue.createdAt.toISOString(),
      updatedAt: issue.updatedAt.toISOString(),
      fetchedAt: new Date().toISOString(),
    };

    // Ensure public directory exists
    if (!existsSync(publicDir)) {
      mkdirSync(publicDir, { recursive: true });
    }

    // Write data to public folder (will be copied to dist during build)
    const outputPath = join(publicDir, "data.json");
    writeFileSync(outputPath, JSON.stringify(data, null, 2));

    console.log(`✓ Issue data written to ${outputPath}`);
    console.log(`  Title: ${issue.title}`);
    console.log(`  State: ${issue.state}`);
  } catch (error) {
    console.error(`Error fetching issue: ${error.message}`);
    process.exit(1);
  }
}

prerender();
