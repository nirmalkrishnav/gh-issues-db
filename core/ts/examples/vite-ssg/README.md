# Vite SSG Example

A single-page React app that fetches GitHub issue data at **build time** (Static Site Generation).

## How It Works

1. **Prerender step**: Runs `scripts/prerender.mjs` which uses gh-db to fetch issue #1
2. **Data saved**: Issue data is written to `public/data.json`
3. **Build**: Vite builds the React app with the prerendered data
4. **Result**: Static HTML/JS that displays the issue without runtime API calls

## Setup

```bash
# From this directory
npm install

# Build gh-db first (from core/ts directory)
cd ../..
npm run build
cd examples/vite-ssg
```

## Build & Preview

```bash
# Set your GitHub credentials
export GITHUB_TOKEN=ghp_xxxxxxxxxxxx
export GITHUB_REPO=owner/repo

# Build (prerenders issue data, then builds Vite app)
npm run build

# Preview the static site
npm run preview
```

## Development

For development with hot reload (note: requires pre-built data.json):

```bash
# First, generate the data
npm run prerender

# Then start dev server
npm run dev
```

## Project Structure

```
vite-ssg/
├── public/
│   └── data.json        # Prerendered issue data (generated)
├── scripts/
│   └── prerender.mjs    # Build-time data fetching script
├── src/
│   ├── App.tsx          # Main React component
│   ├── index.css        # Styles
│   └── main.tsx         # React entry point
├── index.html           # HTML template
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Key Concepts

### Static Site Generation (SSG)

This example demonstrates SSG - the data is fetched **once at build time**, not on every request:

- ✅ No runtime API calls needed
- ✅ Works without JavaScript (data in HTML)
- ✅ Fast page loads (no loading spinners)
- ✅ SEO friendly
- ✅ GitHub token never exposed to browser

### When to Use

- Blog posts / documentation
- Product pages
- Marketing sites
- Any content that changes infrequently

For frequently changing data, consider ISR (Incremental Static Regeneration) with frameworks like Next.js.
