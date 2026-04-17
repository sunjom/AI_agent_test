import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { isPullRequestEventSupported } from "@/lib/github";
import { enqueuePullRequestReview, verifyGitHubSignature } from "@/lib/queue";

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const headerStore = await headers();
    const signature = headerStore.get("x-hub-signature-256");
    const eventName = headerStore.get("x-github-event");

    if (!verifyGitHubSignature(rawBody, signature)) {
      return NextResponse.json({ error: "invalid signature" }, { status: 401 });
    }

    if (!eventName) {
      return NextResponse.json({ error: "missing event header" }, { status: 400 });
    }

    const payload = JSON.parse(rawBody) as Record<string, unknown>;

    if (eventName !== "pull_request" || !isPullRequestEventSupported(payload)) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    const job = await enqueuePullRequestReview(payload);

    return NextResponse.json({
      ok: true,
      jobId: job.id
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "webhook handling failed"
      },
      { status: 500 }
    );
  }
}
