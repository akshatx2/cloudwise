"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SavedScenario } from "@/lib/types";
import { formatINR } from "@/lib/format";

export default function CompareClient({
  scenarios,
  dbConfigured,
}: {
  scenarios: SavedScenario[];
  dbConfigured: boolean;
}) {
  const [leftId, setLeftId] = useState(scenarios[0]?.id ?? "");
  const [rightId, setRightId] = useState(
    scenarios[1]?.id ?? scenarios[0]?.id ?? ""
  );

  const left = scenarios.find((s) => s.id === leftId);
  const right = scenarios.find((s) => s.id === rightId);

  const trafficData = useMemo(() => {
    if (!left || !right) return [];
    return Array.from({ length: 24 }, (_, hour) => ({
      hour: `${String(hour).padStart(2, "0")}:00`,
      leftRps: left.workload.trafficCurve[hour],
      rightRps: right.workload.trafficCurve[hour],
    }));
  }, [left, right]);

  if (!dbConfigured) {
    return (
      <div className="bg-white border border-zinc-200 rounded-lg p-6 text-sm text-zinc-600 space-y-2">
        <p className="font-medium text-zinc-900">Database not configured</p>
        <p>
          Set <code className="font-mono text-zinc-800">DATABASE_URL</code> to a
          free Neon or Supabase PostgreSQL database to save and compare
          scenarios side by side.
        </p>
        <Link href="/" className="inline-block text-blue-700 hover:underline pt-1">
          Back to Advisor
        </Link>
      </div>
    );
  }

  if (scenarios.length < 2) {
    return (
      <div className="bg-white border border-zinc-200 rounded-lg p-6 text-sm text-zinc-600 space-y-2">
        <p className="font-medium text-zinc-900">
          Save at least two scenarios to compare
        </p>
        <p>
          Currently found {scenarios.length} saved scenario(s). Go to the{" "}
          <Link href="/" className="text-blue-700 hover:underline">
            Advisor
          </Link>{" "}
          page, try two templates (like College ERP and Food Delivery), and save
          both.
        </p>
      </div>
    );
  }

  const rows: Array<{
    label: string;
    a: string;
    b: string;
  }> = left && right
    ? [
        {
          label: "Users",
          a: left.workload.users.toLocaleString("en-IN"),
          b: right.workload.users.toLocaleString("en-IN"),
        },
        {
          label: "Storage / Transfer Out",
          a: `${left.workload.storageGb} GB / ${left.workload.dataOutGb} GB`,
          b: `${right.workload.storageGb} GB / ${right.workload.dataOutGb} GB`,
        },
        {
          label: "OS Control / Data on Campus",
          a: `${left.workload.needsOsControl ? "Yes" : "No"} / ${left.workload.dataOnCampus ? "Yes" : "No"}`,
          b: `${right.workload.needsOsControl ? "Yes" : "No"} / ${right.workload.dataOnCampus ? "Yes" : "No"}`,
        },
        {
          label: "Recommended Service Model",
          a: left.result.recommendation.serviceModel,
          b: right.result.recommendation.serviceModel,
        },
        {
          label: "Recommended Deployment Model",
          a: left.result.recommendation.deploymentModel,
          b: right.result.recommendation.deploymentModel,
        },
        {
          label: "Peak / Avg Traffic (req/s)",
          a: `${left.result.summary.peakReqPerSec} / ${left.result.summary.avgReqPerSec}`,
          b: `${right.result.summary.peakReqPerSec} / ${right.result.summary.avgReqPerSec}`,
        },
        {
          label: "Cheapest Monthly Option",
          a: `${left.result.summary.cheapestOptionLabel} (${formatINR(left.result.summary.cheapestMonthlyCost)})`,
          b: `${right.result.summary.cheapestOptionLabel} (${formatINR(right.result.summary.cheapestMonthlyCost)})`,
        },
        {
          label: "On-Demand IaaS / month",
          a: formatINR(
            left.result.options.find((o) => o.id === "iaas-on-demand")?.totalMonthly ?? 0
          ),
          b: formatINR(
            right.result.options.find((o) => o.id === "iaas-on-demand")?.totalMonthly ?? 0
          ),
        },
        {
          label: "Reserved IaaS / month",
          a: formatINR(
            left.result.options.find((o) => o.id === "iaas-reserved")?.totalMonthly ?? 0
          ),
          b: formatINR(
            right.result.options.find((o) => o.id === "iaas-reserved")?.totalMonthly ?? 0
          ),
        },
        {
          label: "PaaS / month",
          a: formatINR(
            left.result.options.find((o) => o.id === "paas")?.totalMonthly ?? 0
          ),
          b: formatINR(
            right.result.options.find((o) => o.id === "paas")?.totalMonthly ?? 0
          ),
        },
        {
          label: "SaaS / month",
          a: formatINR(
            left.result.options.find((o) => o.id === "saas")?.totalMonthly ?? 0
          ),
          b: formatINR(
            right.result.options.find((o) => o.id === "saas")?.totalMonthly ?? 0
          ),
        },
        {
          label: "On-Premise (amortised) / month",
          a: formatINR(
            left.result.options.find((o) => o.id === "on-premise")?.totalMonthly ?? 0
          ),
          b: formatINR(
            right.result.options.find((o) => o.id === "on-premise")?.totalMonthly ?? 0
          ),
        },
        {
          label: "Over-Provisioning Waste Avoided",
          a: `${left.result.elasticity.overProvisioningWastePercent}%`,
          b: `${right.result.elasticity.overProvisioningWastePercent}%`,
        },
        {
          label: "SLA Breach Hours / day",
          a: `${left.result.elasticity.slaBreachHours.length}`,
          b: `${right.result.elasticity.slaBreachHours.length}`,
        },
        {
          label: "Optimal Mixed Plan / month",
          a: `${formatINR(left.result.mixedPlan.totalMonthly)} (${left.result.mixedPlan.reservedInstances} res)`,
          b: `${formatINR(right.result.mixedPlan.totalMonthly)} (${right.result.mixedPlan.reservedInstances} res)`,
        },
        {
          label: "On-Premise Break-Even Month",
          a: left.result.breakEven.breakEvenMonth
            ? `Month ${left.result.breakEven.breakEvenMonth}`
            : "> 48 months",
          b: right.result.breakEven.breakEvenMonth
            ? `Month ${right.result.breakEven.breakEvenMonth}`
            : "> 48 months",
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-2 gap-4 bg-white border border-zinc-200 rounded-lg p-4">
        <label className="block">
          <span className="text-xs font-medium text-zinc-600">Scenario A</span>
          <select
            value={leftId}
            onChange={(e) => setLeftId(e.target.value)}
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
          >
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.id})
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-medium text-zinc-600">Scenario B</span>
          <select
            value={rightId}
            onChange={(e) => setRightId(e.target.value)}
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
          >
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.id})
              </option>
            ))}
          </select>
        </label>
      </div>

      {left && right && (
        <>
          <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50 text-left text-xs font-semibold text-zinc-600">
                    <th className="py-3 px-4 w-1/3">Metric</th>
                    <th className="py-3 px-4 w-1/3 text-blue-800">
                      <Link href={`/scenario/${left.id}`} className="hover:underline">
                        {left.name}
                      </Link>
                    </th>
                    <th className="py-3 px-4 w-1/3 text-amber-800">
                      <Link href={`/scenario/${right.id}`} className="hover:underline">
                        {right.name}
                      </Link>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {rows.map((row) => (
                    <tr key={row.label}>
                      <td className="py-2.5 px-4 text-zinc-600 font-medium text-xs">
                        {row.label}
                      </td>
                      <td className="py-2.5 px-4 num text-zinc-900">{row.a}</td>
                      <td className="py-2.5 px-4 num text-zinc-900">{row.b}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <section className="bg-white border border-zinc-200 rounded-lg p-5 space-y-3">
            <h3 className="text-sm font-semibold text-zinc-900">
              24-Hour Traffic Curve Comparison (req/s)
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trafficData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                  <XAxis dataKey="hour" tick={{ fontSize: 10, fill: "#52525b" }} interval={2} />
                  <YAxis tick={{ fontSize: 11, fill: "#52525b" }} width={40} />
                  <Tooltip
                    contentStyle={{
                      fontSize: 12,
                      borderRadius: 6,
                      border: "1px solid #e4e4e7",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line
                    type="monotone"
                    dataKey="leftRps"
                    name={left.name}
                    stroke="#1d4ed8"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="rightRps"
                    name={right.name}
                    stroke="#d97706"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
