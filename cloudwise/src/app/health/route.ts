import { NextResponse } from "next/server";
import { PROJECT_META } from "@/lib/config";

export const dynamic = "force-dynamic";

export async function GET() {
  const commit =
    process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ||
    process.env.RENDER_GIT_COMMIT?.slice(0, 7) ||
    process.env.COMMIT_SHA?.slice(0, 7) ||
    process.env.APP_COMMIT_SHA?.slice(0, 7) ||
    process.env.NEXT_PUBLIC_COMMIT_SHA ||
    "dev";

  return NextResponse.json(
    {
      roll_no: PROJECT_META.rollNo,
      problem: PROJECT_META.problem,
      commit,
    },
    { status: 200 }
  );
}
