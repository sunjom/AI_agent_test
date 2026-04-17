import type { ReviewJobData, ReviewResult } from "@/lib/types";
import { requireEnv } from "@/lib/env";

type PullRequestPayload = {
  action: string;
  pull_request: {
    number: number;
    diff_url: string;
    html_url: string;
  };
  repository: {
    name: string;
    owner: {
      login: string;
    };
  };
};

export function isPullRequestEventSupported(payload: Record<string, unknown>) {
  const action = typeof payload.action === "string" ? payload.action : null;
  return action === "opened" || action === "synchronize" || action === "reopened";
}

export function toReviewJobData(payload: Record<string, unknown>): ReviewJobData {
  const typedPayload = payload as PullRequestPayload;

  return {
    action: typedPayload.action,
    pullRequestNumber: typedPayload.pull_request.number,
    repositoryOwner: typedPayload.repository.owner.login,
    repositoryName: typedPayload.repository.name,
    diffUrl: typedPayload.pull_request.diff_url,
    htmlUrl: typedPayload.pull_request.html_url
  };
}

export async function getPullRequestDiff(job: ReviewJobData) {
  const response = await fetch(job.diffUrl, {
    headers: {
      Accept: "application/vnd.github.v3.diff",
      Authorization: `Bearer ${requireEnv("GITHUB_TOKEN")}`,
      "User-Agent": "groq-code-review-starter"
    },
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch diff: ${response.status}`);
  }

  return response.text();
}

export async function postPullRequestComment(job: ReviewJobData, review: ReviewResult) {
  const commentMode = process.env.GITHUB_REVIEW_COMMENT_MODE ?? "pr_comment";
  const body = formatReviewComment(job, review);

  if (commentMode === "review") {
    const response = await fetch(
      `https://api.github.com/repos/${job.repositoryOwner}/${job.repositoryName}/pulls/${job.pullRequestNumber}/reviews`,
      {
        method: "POST",
        headers: getGitHubJsonHeaders(),
        body: JSON.stringify({
          body,
          event: "COMMENT"
        })
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to create PR review: ${response.status}`);
    }

    return;
  }

  const response = await fetch(
    `https://api.github.com/repos/${job.repositoryOwner}/${job.repositoryName}/issues/${job.pullRequestNumber}/comments`,
    {
      method: "POST",
      headers: getGitHubJsonHeaders(),
      body: JSON.stringify({
        body
      })
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to create PR comment: ${response.status}`);
  }
}

function getGitHubJsonHeaders() {
  return {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${requireEnv("GITHUB_TOKEN")}`,
    "Content-Type": "application/json",
    "User-Agent": "groq-code-review-starter"
  };
}

function formatReviewComment(job: ReviewJobData, review: ReviewResult) {
  const lines = [
    "## Groq Review",
    "",
    `PR: ${job.htmlUrl}`,
    "",
    review.summary || "요약이 비어 있습니다.",
    ""
  ];

  if (review.issues.length === 0) {
    lines.push("- 눈에 띄는 문제를 찾지 못했습니다.");
    return lines.join("\n");
  }

  for (const issue of review.issues) {
    lines.push(`- [${issue.severity.toUpperCase()}] ${issue.title}`);
    lines.push(`  File: ${issue.file}${issue.line ? `:${issue.line}` : ""}`);
    lines.push(`  Why: ${issue.reason}`);
    lines.push(`  Fix: ${issue.suggestion}`);
    lines.push("");
  }

  return lines.join("\n");
}
