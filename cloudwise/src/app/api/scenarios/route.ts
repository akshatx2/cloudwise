import { NextResponse } from "next/server";
import { ZodError } from "zod";
import {
  createScenario,
  isDatabaseConfigured,
  listScenarios,
} from "@/lib/db";
import { calculateEstimate, workloadSchema } from "@/lib/engine";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error: "DATABASE_URL is not configured",
        scenarios: [],
        dbConfigured: false,
      },
      { status: 503 }
    );
  }

  try {
    const scenarios = await listScenarios();
    return NextResponse.json(
      { scenarios, dbConfigured: true },
      { status: 200 }
    );
  } catch (err) {
    console.error("GET /api/scenarios error:", err);
    return NextResponse.json(
      { error: "Failed to fetch saved scenarios" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "DATABASE_URL is not configured. Set your Neon or Supabase Postgres connection string to save scenarios.",
      },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const workload = workloadSchema.parse(body);
    const name =
      workload.name && workload.name.trim().length > 0
        ? workload.name.trim()
        : `Scenario (${workload.users} users)`;
    const result = calculateEstimate({ ...workload, name });
    const scenario = await createScenario(name, { ...workload, name }, result);
    return NextResponse.json(scenario, { status: 201 });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        {
          error: "Invalid scenario input",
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

    console.error("POST /api/scenarios error:", err);
    return NextResponse.json(
      { error: "Failed to save scenario" },
      { status: 500 }
    );
  }
}
