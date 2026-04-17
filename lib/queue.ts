import crypto from "node:crypto";
import IORedis from "ioredis";
import { Job, Queue } from "bullmq";
import { requireEnv } from "@/lib/env";
import { toReviewJobData } from "@/lib/github";
import type { ReviewJobData } from "@/lib/types";

const queueName = "pull-request-review";

function getConnection() {
  return new IORedis(requireEnv("REDIS_URL"), {
    maxRetriesPerRequest: null
  });
}

let queue: Queue<ReviewJobData> | null = null;

export function getReviewQueue() {
  if (!queue) {
    queue = new Queue<ReviewJobData>(queueName, {
      connection: getConnection(),
      defaultJobOptions: {
        attempts: 3,
        removeOnComplete: 100,
        removeOnFail: 500,
        backoff: {
          type: "exponential",
          delay: 5000
        }
      }
    });
  }

  return queue;
}

export async function enqueuePullRequestReview(payload: Record<string, unknown>) {
  const data = toReviewJobData(payload);
  return getReviewQueue().add(`pr-${data.repositoryOwner}-${data.repositoryName}-${data.pullRequestNumber}`, data, {
    jobId: `${data.repositoryOwner}/${data.repositoryName}/pull/${data.pullRequestNumber}`
  });
}

export function verifyGitHubSignature(body: string, signatureHeader: string | null) {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;

  if (!secret || !signatureHeader) {
    return false;
  }

  const expectedSignature = `sha256=${crypto.createHmac("sha256", secret).update(body).digest("hex")}`;
  const expectedBuffer = Buffer.from(expectedSignature);
  const actualBuffer = Buffer.from(signatureHeader);

  if (expectedBuffer.length !== actualBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuffer, actualBuffer);
}

export type ReviewJob = Job<ReviewJobData>;
export { getConnection, queueName };
