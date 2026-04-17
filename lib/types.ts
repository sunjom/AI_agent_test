export type ReviewIssue = {
  severity: "low" | "medium" | "high";
  file: string;
  line: number | null;
  title: string;
  reason: string;
  suggestion: string;
};

export type ReviewResult = {
  summary: string;
  issues: ReviewIssue[];
};

export type ReviewJobData = {
  action: string;
  pullRequestNumber: number;
  repositoryOwner: string;
  repositoryName: string;
  diffUrl: string;
  htmlUrl: string;
};
