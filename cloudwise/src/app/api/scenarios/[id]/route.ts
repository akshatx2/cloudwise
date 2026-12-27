import { NextResponse } from "next/server";
import {
  deleteScenario,
  getScenarioById,
  isDatabaseConfigured,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL is not configured" },
      { status: 503 }
    );
  }

  try {
    const { id } = await context.params;
    const scenario = await getScenarioById(id);
    if (!scenario) {
      return NextResponse.json(
        { error: `Scenario '${id}' not found` },
        { status: 404 }
      );
    }
    return NextResponse.json(scenario, { status: 200 });
  } catch (err) {
    console.error("GET /api/scenarios/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to load scenario" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL is not configured" },
      { status: 503 }
    );
  }

  try {
    const { id } = await context.params;
    const removed = await deleteScenario(id);
    if (!removed) {
      return NextResponse.json(
        { error: `Scenario '${id}' not found` },
        { status: 404 }
      );
    }
    return NextResponse.json({ deleted: true, id }, { status: 200 });
  } catch (err) {
    console.error("DELETE /api/scenarios/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete scenario" },
      { status: 500 }
    );
  }
}
