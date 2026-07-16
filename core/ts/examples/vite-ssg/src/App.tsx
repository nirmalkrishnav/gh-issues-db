import { useEffect, useState } from "react";

interface IssueData {
  number: number;
  title: string;
  state: "open" | "closed";
  body: string;
  labels: string[];
  url: string;
  createdAt: string;
  updatedAt: string;
  fetchedAt: string;
}

export default function App() {
  const [issue, setIssue] = useState<IssueData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Load prerendered data from public/data.json
    fetch("/data.json")
      .then((res) => {
        if (!res.ok) throw new Error("Data not found - run npm run build first");
        return res.json();
      })
      .then(setIssue)
      .catch((err) => setError(err.message));
  }, []);

  if (error) {
    return (
      <div className="container error">
        <h1>Error</h1>
        <p>{error}</p>
        <p>
          Make sure to run <code>npm run build</code> with GITHUB_TOKEN and GITHUB_REPO
          set to prerender the issue data.
        </p>
      </div>
    );
  }

  if (!issue) {
    return (
      <div className="container loading">
        <h1>Loading...</h1>
      </div>
    );
  }

  return (
    <div className="container">
      <header>
        <h1>gh-db SSG Example</h1>
        <p className="subtitle">
          Issue data fetched at build time from GitHub Issues
        </p>
      </header>

      <article className="issue">
        <div className="issue-header">
          <span className={`state ${issue.state}`}>{issue.state}</span>
          <h2>
            #{issue.number}: {issue.title}
          </h2>
        </div>

        <div className="meta">
          <div>
            <strong>Labels:</strong>{" "}
            {issue.labels.length > 0 ? (
              issue.labels.map((label) => (
                <span key={label} className="label">
                  {label}
                </span>
              ))
            ) : (
              <span className="none">None</span>
            )}
          </div>
          <div>
            <strong>Created:</strong>{" "}
            {new Date(issue.createdAt).toLocaleDateString()}
          </div>
          <div>
            <strong>Updated:</strong>{" "}
            {new Date(issue.updatedAt).toLocaleDateString()}
          </div>
          <div>
            <strong>URL:</strong>{" "}
            <a href={issue.url} target="_blank" rel="noopener noreferrer">
              {issue.url}
            </a>
          </div>
        </div>

        <div className="body">
          <h3>Body</h3>
          <pre>{issue.body || "(empty)"}</pre>
        </div>
      </article>

      <footer>
        <p>
          Data fetched at build time:{" "}
          <time>{new Date(issue.fetchedAt).toLocaleString()}</time>
        </p>
        <p>
          Powered by{" "}
          <a
            href="https://github.com/yourusername/gh-db"
            target="_blank"
            rel="noopener noreferrer"
          >
            gh-db
          </a>
        </p>
      </footer>
    </div>
  );
}
