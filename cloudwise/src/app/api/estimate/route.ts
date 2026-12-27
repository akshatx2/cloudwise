import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { calculateEstimate, workloadSchema } from "@/lib/engine";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = workloadSchema.parse(body);
    const result = calculateEstimate(parsed);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        {
          error: "Invalid workload input",
          details: err.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    if (err instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Request body must be valid JSON" },
        { status: 400 }
      );
    }

    console.error("POST /api/estimate error:", err);
    return NextResponse.json(
      { error: "Could not calculate estimate" },
      { status: 500 }
    );
  }
}
