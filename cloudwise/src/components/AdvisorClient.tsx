"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookmarkPlus, Calculator, Trash2 } from "lucide-react";
import { WORKLOAD_TEMPLATES, type VmSizeKey } from "@/lib/config";
import type { EstimateResult, SavedScenario, WorkloadInput } from "@/lib/types";
import { formatDate, formatINR } from "@/lib/format";
import ResultsView from "./ResultsView";

const DEFAULT_TEMPLATE = WORKLOAD_TEMPLATES[0];

export default function AdvisorClient({
  initialResult,
}: {
  initialResult: EstimateResult;
}) {
  const [name, setName] = useState(DEFAULT_TEMPLATE.name);
  const [users, setUsers] = useState(DEFAULT_TEMPLATE.users);
  const [storageGb, setStorageGb] = useState(DEFAULT_TEMPLATE.storageGb);
  const [dataOutGb, setDataOutGb] = useState(DEFAULT_TEMPLATE.dataOutGb);
  const [needsOsControl, setNeedsOsControl] = useState(
    DEFAULT_TEMPLATE.needsOsControl
  );
  const [dataOnCampus, setDataOnCampus] = useState(
    DEFAULT_TEMPLATE.dataOnCampus
  );
  const [isAcademicConsortium, setIsAcademicConsortium] = useState(
    DEFAULT_TEMPLATE.isAcademicConsortium
  );
  const [preferredVmSize, setPreferredVmSize] = useState<VmSizeKey | "auto">(
    "auto"
  );
  const [trafficCurve, setTrafficCurve] = useState<number[]>(
    DEFAULT_TEMPLATE.trafficCurve
  );

  const [result, setResult] = useState<EstimateResult>(initialResult);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>([]);
  const [dbConfigured, setDbConfigured] = useState<boolean | null>(null);
  const [loadingSaved, setLoadingSaved] = useState(true);

  async function refreshScenarios() {
    setLoadingSaved(true);
    try {
      const res = await fetch("/api/scenarios", { cache: "no-store" });
      const data = await res.json();
      if (res.status === 503) {
        setDbConfigured(false);
        setSavedScenarios([]);
      } else if (res.ok) {
        setDbConfigured(true);
        setSavedScenarios(data.scenarios || []);
      }
    } catch {
      setDbConfigured(false);
    } finally {
      setLoadingSaved(false);
    }
  }

  useEffect(() => {
    refreshScenarios();
  }, []);

  function buildPayload(): WorkloadInput {
    return {
      name: name.trim() || "Untitled workload",
      users: Number(users),
      storageGb: Number(storageGb),
      dataOutGb: Number(dataOutGb),
      needsOsControl,
      dataOnCampus,
      isAcademicConsortium,
      trafficCurve: trafficCurve.map((v) => Number(v) || 0),
      ...(preferredVmSize !== "auto" ? { preferredVmSize } : {}),
    };
  }

  function applyTemplate(templateId: string) {
    const t = WORKLOAD_TEMPLATES.find((item) => item.id === templateId);
    if (!t) return;
    setName(t.name);
    setUsers(t.users);
    setStorageGb(t.storageGb);
    setDataOutGb(t.dataOutGb);
    setNeedsOsControl(t.needsOsControl);
    setDataOnCampus(t.dataOnCampus);
    setIsAcademicConsortium(t.isAcademicConsortium);
    setTrafficCurve([...t.trafficCurve]);
    setPreferredVmSize("auto");
    setError(null);
    setSaveMessage(null);
  }

  function updateHourValue(hour: number, value: string) {
    const numeric = Math.max(0, Number(value) || 0);
    setTrafficCurve((prev) => {
      const next = [...prev];
      next[hour] = numeric;
      return next;
    });
  }

  async function handleEstimate(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setError(null);
    setSaveMessage(null);
    setIsCalculating(true);

    try {
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload()),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not calculate estimate.");
        return;
      }
      setResult(data);
    } catch {
      setError("Network error while calling /api/estimate.");
    } finally {
      setIsCalculating(false);
    }
  }

  async function handleSaveScenario() {
    setError(null);
    setSaveMessage(null);
    setIsSaving(true);

    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload()),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save scenario.");
        return;
      }
      setResult(data.result);
      setSaveMessage({ id: data.id, name: data.name });
      await refreshScenarios();
    } catch {
      setError("Network error while saving scenario.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteScenario(id: string) {
    try {
      const res = await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
      if (res.ok) {
        setSavedScenarios((prev) => prev.filter((s) => s.id !== id));
      }
    } catch {
      // Ignore transient delete errors
    }
  }

  return (
    <div className="space-y-8">
      {/* Page intro */}
      <div className="no-print">
        <h1 className="text-2xl font-semibold text-zinc-900 tracking-tight">
          Service Model &amp; Cost Advisor
        </h1>
        <p className="text-sm text-zinc-600 mt-1 max-w-2xl">
          Enter your workload profile to compare ABES Cloud monthly costs across
          IaaS, PaaS, SaaS, and on-premise servers, and simulate 24-hour elastic
          scaling.
        </p>
      </div>

      {/* Workload Form */}
      <form
        onSubmit={handleEstimate}
        className="no-print bg-white border border-zinc-200 rounded-lg p-5 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 pb-4">
          <h2 className="text-sm font-semibold text-zinc-900">
            1. Workload Profile
          </h2>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-zinc-500 mr-1">Load preset:</span>
            {WORKLOAD_TEMPLATES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => applyTemplate(t.id)}
                className="px-2.5 py-1 rounded-md border border-zinc-200 bg-zinc-50 text-xs font-medium text-zinc-700 hover:bg-zinc-100 hover:border-zinc-300 transition-colors cursor-pointer"
                title={t.description}
              >
                {t.name}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <label className="block lg:col-span-2">
            <span className="text-xs font-medium text-zinc-700">
              Scenario Name
            </span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              placeholder="e.g. College ERP Peak"
              className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-1.5 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-zinc-700">Users</span>
            <input
              type="number"
              min={1}
              max={1000000}
              value={users}
              onChange={(e) => setUsers(Number(e.target.value))}
              className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-1.5 text-sm text-zinc-900 num focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-zinc-700">
              Storage (GB)
            </span>
            <input
              type="number"
              min={0}
              max={1000000}
              value={storageGb}
              onChange={(e) => setStorageGb(Number(e.target.value))}
              className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-1.5 text-sm text-zinc-900 num focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-zinc-700">
              Data Transfer Out (GB)
            </span>
            <input
              type="number"
              min={0}
              max={1000000}
              value={dataOutGb}
              onChange={(e) => setDataOutGb(Number(e.target.value))}
              className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-1.5 text-sm text-zinc-900 num focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </label>
        </div>

        {/* Constraints & VM size */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-1">
          <div className="flex flex-wrap items-center gap-5 text-sm text-zinc-700">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={needsOsControl}
                onChange={(e) => setNeedsOsControl(e.target.checked)}
                className="rounded border-zinc-300 text-blue-700 focus:ring-blue-600"
              />
              <span>Needs OS-level control</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={dataOnCampus}
                onChange={(e) => setDataOnCampus(e.target.checked)}
                className="rounded border-zinc-300 text-blue-700 focus:ring-blue-600"
              />
              <span>Data must stay on campus</span>
            </label>

            {dataOnCampus && (
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAcademicConsortium}
                  onChange={(e) => setIsAcademicConsortium(e.target.checked)}
                  className="rounded border-zinc-300 text-blue-700 focus:ring-blue-600"
                />
                <span>Shared across partner colleges</span>
              </label>
            )}
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-zinc-600">
            <span>IaaS VM size:</span>
            <select
              value={preferredVmSize}
              onChange={(e) =>
                setPreferredVmSize(e.target.value as VmSizeKey | "auto")
              }
              className="rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-xs font-medium text-zinc-800 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            >
              <option value="auto">Auto (lowest cost)</option>
              <option value="small">Small (2 vCPU, 100 req/s)</option>
              <option value="medium">Medium (4 vCPU, 200 req/s)</option>
              <option value="large">Large (8 vCPU, 400 req/s)</option>
            </select>
          </label>
        </div>

        {/* 24-hour Traffic Curve */}
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-700">
              24-Hour Traffic Curve (requests per second)
            </span>
            <span className="text-xs text-zinc-500">
              Edit any hour (00:00 – 23:00)
            </span>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12 gap-2">
            {trafficCurve.map((val, hour) => (
              <label key={hour} className="block">
                <span className="block text-[10px] font-mono text-zinc-500 mb-0.5">
                  {String(hour).padStart(2, "0")}:00
                </span>
                <input
                  type="number"
                  min={0}
                  max={100000}
                  value={val}
                  onChange={(e) => updateHourValue(hour, e.target.value)}
                  className="w-full rounded border border-zinc-200 px-2 py-1 text-xs num text-zinc-900 focus:outline-none focus:border-blue-600"
                />
              </label>
            ))}
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-800">
            {error}
          </div>
        )}

        {saveMessage && (
          <div className="p-3 rounded-md bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
            <span>
              Saved <strong>{saveMessage.name}</strong> to PostgreSQL.
            </span>
            <Link
              href={`/scenario/${saveMessage.id}`}
              className="inline-flex items-center gap-1 font-medium text-emerald-800 underline"
            >
              Open shareable link /scenario/{saveMessage.id}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={isCalculating}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-blue-700 text-white text-sm font-medium hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Calculator className="w-4 h-4" />
            {isCalculating ? "Calculating..." : "Calculate Estimate"}
          </button>

          <button
            type="button"
            disabled={isSaving}
            onClick={handleSaveScenario}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-zinc-300 bg-white text-zinc-800 text-sm font-medium hover:bg-zinc-50 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <BookmarkPlus className="w-4 h-4" />
            {isSaving ? "Saving..." : "Save Scenario"}
          </button>
        </div>
      </form>

      {/* Live Results */}
      <ResultsView
        result={result}
        title={result.workload.name ? `Estimate: ${result.workload.name}` : undefined}
      />

      {/* Saved Scenarios from Cloud DB */}
      <section className="no-print bg-white border border-zinc-200 rounded-lg p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900">
              Saved Scenarios (Cloud Database)
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Stored persistently in PostgreSQL with shareable{" "}
              <code className="font-mono text-zinc-700">/scenario/&#123;id&#125;</code>{" "}
              links.
            </p>
          </div>
          {savedScenarios.length >= 2 && (
            <Link
              href="/compare"
              className="text-xs font-medium text-blue-700 hover:underline inline-flex items-center gap-1"
            >
              Compare two
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {loadingSaved ? (
          <p className="text-xs text-zinc-500">Loading saved scenarios...</p>
        ) : dbConfigured === false ? (
          <div className="p-3 rounded-md bg-zinc-50 border border-zinc-200 text-xs text-zinc-600">
            Database is not connected yet. Set{" "}
            <code className="font-mono text-zinc-800">DATABASE_URL</code> (free
            Neon or Supabase Postgres) in your environment variables to enable
            persistent saved scenarios and shareable links.
          </div>
        ) : savedScenarios.length === 0 ? (
          <p className="text-xs text-zinc-500">
            No saved scenarios yet. Click <strong>Save Scenario</strong> above
            to store your first one.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 text-left text-xs font-medium text-zinc-500">
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 px-3">Recommended</th>
                  <th className="py-2 px-3 text-right">Lowest Monthly</th>
                  <th className="py-2 px-3">Saved</th>
                  <th className="py-2 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {savedScenarios.map((sc) => (
                  <tr key={sc.id}>
                    <td className="py-2.5 pr-3">
                      <Link
                        href={`/scenario/${sc.id}`}
                        className="font-medium text-blue-700 hover:underline"
                      >
                        {sc.name}
                      </Link>
                      <span className="block text-[11px] font-mono text-zinc-400">
                        {sc.id}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-xs text-zinc-700">
                      {sc.result.recommendation.serviceModel} ·{" "}
                      {sc.result.recommendation.deploymentModel}
                    </td>
                    <td className="py-2.5 px-3 text-right num font-medium text-zinc-900">
                      {formatINR(sc.result.summary.cheapestMonthlyCost)}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-zinc-500">
                      {formatDate(sc.createdAt)}
                    </td>
                    <td className="py-2.5 pl-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/scenario/${sc.id}`}
                          className="text-xs font-medium text-zinc-700 hover:text-zinc-900"
                        >
                          View
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDeleteScenario(sc.id)}
                          className="p-1 text-zinc-400 hover:text-red-600 cursor-pointer"
                          title="Delete scenario"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
