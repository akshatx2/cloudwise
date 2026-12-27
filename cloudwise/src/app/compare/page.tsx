import CompareClient from "@/components/CompareClient";
import { isDatabaseConfigured, listScenarios } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ComparePage() {
  const dbConfigured = isDatabaseConfigured();
  let scenarios = [] as Awaited<ReturnType<typeof listScenarios>>;

  if (dbConfigured) {
    try {
      scenarios = await listScenarios(50);
    } catch {
      scenarios = [];
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 tracking-tight">
          Compare Saved Scenarios
        </h1>
        <p className="text-sm text-zinc-600 mt-1">
          Pick any two saved scenarios from PostgreSQL to compare their
          recommended models, monthly costs, elasticity waste, and break-even
          points side by side.
        </p>
      </div>

      <CompareClient scenarios={scenarios} dbConfigured={dbConfigured} />
    </div>
  );
}
