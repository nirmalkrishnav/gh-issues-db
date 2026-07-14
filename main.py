#!/usr/bin/env python3
"""
GitHub Issues CRUD CLI - Use GitHub Issues as a lightweight static DB.

Usage:
    python main.py --create --title "Bug report" --body "Description here"
    python main.py --read 42
    python main.py --read                    # List recent open issues
    python main.py --update 42 --title "New title" --body "Updated body"
    python main.py --delete 42               # Closes the issue

Environment:
    GITHUB_TOKEN  - Required. Personal access token with repo scope.
    GITHUB_REPO   - Default repo (owner/name). Can override with --repo.
"""

import argparse
import os
import sys
from typing import Optional

from dotenv import load_dotenv
from github import Github, GithubException, Auth


def get_client_and_repo(repo_override: Optional[str] = None):
    """Initialize GitHub client and return the target repository."""
    token = os.getenv("GITHUB_TOKEN")
    if not token:
        print("Error: GITHUB_TOKEN environment variable is required.", file=sys.stderr)
        sys.exit(1)

    repo_name = repo_override or os.getenv("GITHUB_REPO")
    if not repo_name:
        print("Error: No repository specified. Set GITHUB_REPO or use --repo owner/name.", file=sys.stderr)
        sys.exit(1)

    try:
        client = Github(auth=Auth.Token(token))
        repo = client.get_repo(repo_name)
        return client, repo
    except GithubException as e:
        print(f"Error: Failed to access repository '{repo_name}': {e.data.get('message', str(e))}", file=sys.stderr)
        sys.exit(1)


def create_issue(repo, title: str, body: str = "", labels: Optional[list] = None):
    """Create a new issue and return its details."""
    try:
        issue = repo.create_issue(title=title, body=body, labels=labels or [])
        return {
            "action": "created",
            "number": issue.number,
            "title": issue.title,
            "state": issue.state,
            "url": issue.html_url,
        }
    except GithubException as e:
        print(f"Error: Failed to create issue: {e.data.get('message', str(e))}", file=sys.stderr)
        sys.exit(1)


def read_issue(repo, issue_number: Optional[int] = None, limit: int = 10):
    """Read a specific issue or list recent open issues."""
    try:
        if issue_number:
            issue = repo.get_issue(number=issue_number)
            return {
                "number": issue.number,
                "title": issue.title,
                "state": issue.state,
                "body": issue.body or "",
                "labels": [l.name for l in issue.labels],
                "url": issue.html_url,
                "created_at": issue.created_at.isoformat(),
                "updated_at": issue.updated_at.isoformat(),
            }
        else:
            issues = repo.get_issues(state="open", sort="updated", direction="desc")
            return [
                {
                    "number": i.number,
                    "title": i.title,
                    "state": i.state,
                    "url": i.html_url,
                }
                for i in list(issues)[:limit]
            ]
    except GithubException as e:
        print(f"Error: Failed to read issue: {e.data.get('message', str(e))}", file=sys.stderr)
        sys.exit(1)


def update_issue(repo, issue_number: int, title: Optional[str] = None, body: Optional[str] = None, labels: Optional[list] = None):
    """Update an existing issue's title, body, or labels."""
    try:
        issue = repo.get_issue(number=issue_number)
        kwargs = {}
        if title is not None:
            kwargs["title"] = title
        if body is not None:
            kwargs["body"] = body
        if labels is not None:
            kwargs["labels"] = labels

        if not kwargs:
            print("Error: No fields to update. Use --title, --body, or --labels.", file=sys.stderr)
            sys.exit(1)

        issue.edit(**kwargs)
        return {
            "action": "updated",
            "number": issue.number,
            "title": issue.title,
            "state": issue.state,
            "url": issue.html_url,
        }
    except GithubException as e:
        print(f"Error: Failed to update issue #{issue_number}: {e.data.get('message', str(e))}", file=sys.stderr)
        sys.exit(1)


def delete_issue(repo, issue_number: int):
    """Close an issue (GitHub does not support hard delete via API)."""
    try:
        issue = repo.get_issue(number=issue_number)
        issue.edit(state="closed")
        return {
            "action": "closed",
            "number": issue.number,
            "title": issue.title,
            "state": "closed",
            "url": issue.html_url,
        }
    except GithubException as e:
        print(f"Error: Failed to close issue #{issue_number}: {e.data.get('message', str(e))}", file=sys.stderr)
        sys.exit(1)


def parse_labels(labels_str: Optional[str]) -> Optional[list]:
    """Parse comma-separated labels string into a list."""
    if not labels_str:
        return None
    return [l.strip() for l in labels_str.split(",") if l.strip()]


def main():
    load_dotenv()

    parser = argparse.ArgumentParser(
        description="GitHub Issues CRUD CLI - Use issues as a lightweight DB.",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=__doc__,
    )

    # Action flags
    action_group = parser.add_mutually_exclusive_group(required=True)
    action_group.add_argument("--create", action="store_true", help="Create a new issue")
    action_group.add_argument("--read", nargs="?", type=int, const=0, metavar="NUM", help="Read issue #NUM or list recent if omitted")
    action_group.add_argument("--update", type=int, metavar="NUM", help="Update issue #NUM")
    action_group.add_argument("--delete", type=int, metavar="NUM", help="Close issue #NUM")

    # Common options
    parser.add_argument("--repo", type=str, help="Target repo (owner/name). Overrides GITHUB_REPO env.")
    parser.add_argument("--title", type=str, help="Issue title (for --create or --update)")
    parser.add_argument("--body", type=str, help="Issue body (for --create or --update)")
    parser.add_argument("--labels", type=str, help="Comma-separated labels (for --create or --update)")
    parser.add_argument("--limit", type=int, default=10, help="Max issues to list (for --read without NUM)")

    args = parser.parse_args()

    _, repo = get_client_and_repo(args.repo)

    if args.create:
        if not args.title:
            print("Error: --create requires --title.", file=sys.stderr)
            sys.exit(1)
        result = create_issue(repo, args.title, args.body or "", parse_labels(args.labels))

    elif args.read is not None:
        issue_num = args.read if args.read != 0 else None
        result = read_issue(repo, issue_num, args.limit)

    elif args.update:
        result = update_issue(repo, args.update, args.title, args.body, parse_labels(args.labels))

    elif args.delete:
        result = delete_issue(repo, args.delete)

    print(result)


if __name__ == "__main__":
    main()
