import "dotenv/config";
import { Worker } from "bullmq";
import { getConnection, queueName } from "@/lib/queue";
import { runReview } from "@/lib/review";
import type { ReviewJobData } from "@/lib/types";

const worker = new Worker<ReviewJobData>(
  queueName,
  async (job) => {
    const review = await runReview(job.data);

    console.log(
      JSON.stringify({
        jobId: job.id,
        repository: `${job.data.repositoryOwner}/${job.data.repositoryName}`,
        pullRequestNumber: job.data.pullRequestNumber,
        issueCount: review.issues.length
      })
    );

    return review;
  },
  {
    connection: getConnection(),
    concurrency: 2
  }
);

worker.on("completed", (job) => {
  console.log(`review completed for job ${job.id}`);
});

worker.on("failed", (job, error) => {
  console.error(`review failed for job ${job?.id ?? "unknown"}: ${error.message}`);
});

process.on("SIGINT", async () => {
  await worker.close();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  await worker.close();
  process.exit(0);
});
