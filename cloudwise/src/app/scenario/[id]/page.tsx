import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getScenarioById, isDatabaseConfigured } from "@/lib/db";
import { formatDate } from "@/lib/format";
import ResultsView from "@/components/ResultsView";
import CopyShareUrlButton from "@/components/CopyShareUrlButton";

export const dynamic = "force-dynamic";

export default async function ScenarioDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!isDatabaseConfigured()) {
    return (
      <div className="bg-white border border-zinc-200 rounded-lg p-6 text-sm text-zinc-600 space-y-2">
        <p className="font-semibold text-zinc-900">Database not configured</p>
        <p>
          Set <code className="font-mono text-zinc-800">DATABASE_URL</code> to a
          free Neon or Supabase PostgreSQL database to load shared scenarios.
        </p>
        <Link href="/" className="inline-block text-blue-700 hover:underline pt-1">
          Back to Advisor
        </Link>
      </div>
    );
  }

  const scenario = await getScenarioById(id);
  if (!scenario) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/"
            className="no-print inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Advisor
          </Link>
          <h1 className="text-2xl font-semibold text-zinc-900 tracking-tight">
            {scenario.name}
          </h1>
          <p className="text-xs text-zinc-500">
            Scenario ID: <span className="font-mono">{scenario.id}</span> · Saved{" "}
            {formatDate(scenario.createdAt)} · {scenario.workload.users} users ·{" "}
            {scenario.workload.storageGb} GB storage · {scenario.workload.dataOutGb}{" "}
            GB transfer out
          </p>
        </div>

        <CopyShareUrlButton />
      </div>

      <ResultsView
        result={scenario.result}
        title="Saved Cost & Elasticity Report"
        showPrintButton={true}
      />
    </div>
  );
}
