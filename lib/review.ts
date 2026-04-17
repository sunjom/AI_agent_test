import { getPullRequestDiff, postPullRequestComment } from "@/lib/github";
import { reviewDiff } from "@/lib/groq";
import type { ReviewJobData } from "@/lib/types";

const MAX_DIFF_CHARS = 18000;

export async function runReview(job: ReviewJobData) {
  const diff = await getPullRequestDiff(job);
  const slicedDiff = diff.length > MAX_DIFF_CHARS ? `${diff.slice(0, MAX_DIFF_CHARS)}\n\n...diff truncated...` : diff;
  const review = await reviewDiff(slicedDiff);
  await postPullRequestComment(job, review);
  return review;
}
