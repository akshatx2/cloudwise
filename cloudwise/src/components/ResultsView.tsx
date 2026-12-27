"use client";

import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle, CheckCircle2, Printer, TrendingDown } from "lucide-react";
import type { EstimateResult } from "@/lib/types";
import { formatINR, formatINRCompact } from "@/lib/format";

interface ResultsViewProps {
  result: EstimateResult;
  title?: string;
  showPrintButton?: boolean;
}

export default function ResultsView({
  result,
  title,
  showPrintButton = true,
}: ResultsViewProps) {
  const costChartData = result.options.map((opt) => ({
    name: opt.label
      .replace("On-Demand ", "OD ")
      .replace("Reserved ", "Res. ")
      .replace("IaaS VM ", "VM ")
      .replace("App Instance", "")
      .replace("Subscription", "")
      .replace("Server (= VM Large)", ""),
    Compute: opt.computeCost,
    Storage: opt.storageCost,
    Transfer: opt.transferCost,
  }));

  const mixedChartData = result.mixedPlan.candidates.map((c) => ({
    reserved: `${c.reservedCount} res`,
    Reserved: c.reservedCost,
    OnDemand: c.onDemandCost,
    Total: c.totalCompute,
  }));

  const elasticity = result.elasticity;

  return (
    <div className="space-y-6">
      {/* Header strip for print & standalone view */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900">
            {title || "Cost & Architecture Estimate"}
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Simulated for a 30-day month ({result.parameters.hoursPerMonth} hrs) ·{" "}
            {Math.round(result.parameters.targetUtilisation * 100)}% target utilisation ·{" "}
            {result.parameters.scaleUpDelayHours} hr scale-up delay · min{" "}
            {result.parameters.minInstances} instance
          </p>
        </div>

        {showPrintButton && (
          <button
            type="button"
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-zinc-300 bg-white text-xs font-medium text-zinc-700 hover:bg-zinc-50 transition-colors cursor-pointer self-start"
          >
            <Printer className="w-3.5 h-3.5" />
            Export PDF Report
          </button>
        )}
      </div>

      {/* Recommendation Card */}
      <section className="print-break-avoid bg-white border border-zinc-200 rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-3 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                Recommended Model
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200">
                {result.recommendation.serviceModel}
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-zinc-100 text-zinc-800 border border-zinc-300">
                {result.recommendation.deploymentModel} Cloud
              </span>
              {result.recommendation.appliedRules.map((rule) => (
                <Link
                  key={rule}
                  href="/how-we-decide"
                  className="text-xs font-mono text-zinc-500 hover:text-blue-700 underline decoration-zinc-300"
                >
                  Rule {rule}
                </Link>
              ))}
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="font-medium text-zinc-800 mb-1">
                  Why {result.recommendation.serviceModel}?
                </p>
                <p className="text-zinc-600 leading-relaxed text-xs sm:text-sm">
                  {result.recommendation.serviceReason}
                </p>
              </div>
              <div>
                <p className="font-medium text-zinc-800 mb-1">
                  Why {result.recommendation.deploymentModel} deployment?
                </p>
                <p className="text-zinc-600 leading-relaxed text-xs sm:text-sm">
                  {result.recommendation.deploymentReason}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 print-break-avoid">
        <div className="bg-white border border-zinc-200 rounded-lg p-4">
          <p className="text-xs text-zinc-500">Cheapest Option</p>
          <p className="text-lg font-semibold text-zinc-900 num mt-1">
            {formatINR(result.summary.cheapestMonthlyCost)}
            <span className="text-xs font-normal text-zinc-500">/mo</span>
          </p>
          <p className="text-xs text-zinc-600 mt-1 truncate">
            {result.summary.cheapestOptionLabel}
          </p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-lg p-4">
          <p className="text-xs text-zinc-500">Traffic Profile</p>
          <p className="text-lg font-semibold text-zinc-900 num mt-1">
            {result.summary.peakReqPerSec} req/s peak
          </p>
          <p className="text-xs text-zinc-600 mt-1 num">
            Avg {result.summary.avgReqPerSec} req/s ({result.summary.peakToAvgRatio}× burst)
          </p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-lg p-4">
          <p className="text-xs text-zinc-500">Over-Provision Waste Avoided</p>
          <p className="text-lg font-semibold text-emerald-700 num mt-1">
            {elasticity.overProvisioningWastePercent}%
          </p>
          <p className="text-xs text-zinc-600 mt-1 num">
            Saves {formatINR(elasticity.moneySavedMonthly)}/mo vs peak
          </p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-lg p-4">
          <p className="text-xs text-zinc-500">SLA Breach Hours</p>
          <p
            className={`text-lg font-semibold num mt-1 ${
              elasticity.slaBreachHours.length > 0
                ? "text-amber-700"
                : "text-emerald-700"
            }`}
          >
            {elasticity.slaBreachHours.length} hr / day
          </p>
          <p className="text-xs text-zinc-600 mt-1">
            {elasticity.slaBreachHours.length > 0
              ? `At ${elasticity.slaBreachHours
                  .map((h) => `${String(h).padStart(2, "0")}:00`)
                  .join(", ")}`
              : "No scale-up lag breaches"}
          </p>
        </div>
      </div>

      {/* Monthly Cost Comparison Table + Stacked Bar Chart */}
      <section className="print-break-avoid bg-white border border-zinc-200 rounded-lg p-5 space-y-5">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900">
            Monthly Cost Breakdown (30-day month)
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Compute, storage (₹2/GB-mo), and outbound transfer (₹5/GB) shown separately.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 text-left text-xs font-medium text-zinc-500">
                <th className="py-2 pr-4">Option</th>
                <th className="py-2 px-3 text-right">Compute</th>
                <th className="py-2 px-3 text-right">Storage</th>
                <th className="py-2 px-3 text-right">Transfer</th>
                <th className="py-2 pl-3 text-right">Total / month</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {result.options.map((opt) => {
                const isCheapest = opt.id === result.summary.cheapestOptionId;
                return (
                  <tr
                    key={opt.id}
                    className={isCheapest ? "bg-emerald-50/60" : ""}
                  >
                    <td className="py-2.5 pr-4">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-zinc-900">
                          {opt.label}
                        </span>
                        {isCheapest && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                            Lowest
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-500">{opt.subtitle}</p>
                    </td>
                    <td className="py-2.5 px-3 text-right num text-zinc-700">
                      {formatINR(opt.computeCost)}
                    </td>
                    <td className="py-2.5 px-3 text-right num text-zinc-700">
                      {formatINR(opt.storageCost)}
                    </td>
                    <td className="py-2.5 px-3 text-right num text-zinc-700">
                      {formatINR(opt.transferCost)}
                    </td>
                    <td className="py-2.5 pl-3 text-right num font-semibold text-zinc-900">
                      {formatINR(opt.totalMonthly)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="h-64 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={costChartData} margin={{ top: 8, right: 8, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#52525b" }} />
              <YAxis
                tickFormatter={(v) => formatINRCompact(v)}
                tick={{ fontSize: 11, fill: "#52525b" }}
                width={64}
              />
              <Tooltip
                formatter={(value: number) => formatINR(value)}
                contentStyle={{
                  fontSize: 12,
                  borderRadius: 6,
                  border: "1px solid #e4e4e7",
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Compute" stackId="a" fill="#1d4ed8" />
              <Bar dataKey="Storage" stackId="a" fill="#0f766e" />
              <Bar dataKey="Transfer" stackId="a" fill="#d97706" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Elasticity Simulator */}
      <section className="print-break-avoid bg-white border border-zinc-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900">
              24-Hour Elasticity Simulator ({elasticity.optionLabel})
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Compares auto-scaled instances against fixed peak provisioning (
              {elasticity.peakNeeded} instances × 24 hrs ={" "}
              {elasticity.totalFixedInstanceHoursDay} instance-hrs/day).
            </p>
          </div>
          <div className="text-xs text-zinc-600 num">
            Scaled: <strong>{elasticity.totalScaledInstanceHoursDay}</strong>{" "}
            instance-hrs/day
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={elasticity.hourly}
              margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#52525b" }} interval={2} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#52525b" }} width={36} />
              <Tooltip
                contentStyle={{
                  fontSize: 12,
                  borderRadius: 6,
                  border: "1px solid #e4e4e7",
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line
                type="stepAfter"
                dataKey="fixedPeak"
                name="Fixed Peak"
                stroke="#94a3b8"
                strokeDasharray="5 5"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="stepAfter"
                dataKey="needed"
                name="Needed Instances"
                stroke="#1d4ed8"
                strokeWidth={2}
                dot={{ r: 2 }}
              />
              <Line
                type="stepAfter"
                dataKey="active"
                name="Active (1h lag)"
                stroke="#d97706"
                strokeWidth={2}
                dot={(props) => {
                  const { cx, cy, payload } = props as {
                    cx: number;
                    cy: number;
                    payload: { slaBreach: boolean };
                  };
                  if (!payload?.slaBreach) return <g key={`empty-${cx}-${cy}`} />;
                  return (
                    <circle
                      key={`breach-${cx}-${cy}`}
                      cx={cx}
                      cy={cy}
                      r={4}
                      fill="#dc2626"
                      stroke="#ffffff"
                      strokeWidth={1.5}
                    />
                  );
                }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* SLA Breach Notice */}
        {elasticity.slaBreachHours.length > 0 ? (
          <div className="flex items-start gap-2.5 p-3 rounded-md bg-amber-50 border border-amber-200 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">
                {elasticity.slaBreachHours.length} SLA breach hour(s) caused by
                the {elasticity.scaleUpDelayHours}-hour scale-up delay:
              </p>
              <p className="mt-1 num">
                {elasticity.slaBreachHours
                  .map((h) => {
                    const row = elasticity.hourly[h];
                    return `${row.label} (${row.active}/${row.needed} active for ${row.reqPerSec} req/s)`;
                  })
                  .join(" · ")}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 p-3 rounded-md bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              No SLA breaches occurred. Demand stayed within available capacity at
              every hour despite the {elasticity.scaleUpDelayHours}-hour scale-up
              delay.
            </span>
          </div>
        )}
      </section>

      {/* Bonus Features Grid: Mixed Plan + Break-even Chart */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Mixed Plan Optimizer */}
        <section className="print-break-avoid bg-white border border-zinc-200 rounded-lg p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-zinc-900">
                  Optimal Mixed Plan (Bonus)
                </h3>
              </div>
              <p className="text-xs text-zinc-500 mt-0.5">
                Reserved instances for base load + On-Demand for peaks (
                {result.mixedPlan.vmLabel}).
              </p>
            </div>
            <TrendingDown className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-md border border-zinc-200 bg-zinc-50 p-2.5">
              <p className="text-[11px] text-zinc-500">Reserved Base</p>
              <p className="text-base font-semibold text-zinc-900 num">
                {result.mixedPlan.reservedInstances}
              </p>
            </div>
            <div className="rounded-md border border-zinc-200 bg-zinc-50 p-2.5">
              <p className="text-[11px] text-zinc-500">Monthly Total</p>
              <p className="text-base font-semibold text-blue-800 num">
                {formatINR(result.mixedPlan.totalMonthly)}
              </p>
            </div>
            <div className="rounded-md border border-zinc-200 bg-zinc-50 p-2.5">
              <p className="text-[11px] text-zinc-500">vs On-Demand</p>
              <p className="text-base font-semibold text-emerald-700 num">
                {result.mixedPlan.savingsVsOnDemand >= 0 ? "-" : "+"}
                {formatINR(Math.abs(result.mixedPlan.savingsVsOnDemand))}
              </p>
            </div>
          </div>

          <p className="text-xs text-zinc-600">
            Compute split:{" "}
            <strong className="num">
              {formatINR(result.mixedPlan.reservedComputeMonthly)}
            </strong>{" "}
            reserved +{" "}
            <strong className="num">
              {formatINR(result.mixedPlan.onDemandBurstMonthly)}
            </strong>{" "}
            on-demand burst. Saves{" "}
            <strong className="num">
              {formatINR(Math.max(0, result.mixedPlan.savingsVsReserved))}
            </strong>{" "}
            compared to reserving all {result.mixedPlan.peakInstances} peak
            instances.
          </p>

          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mixedChartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                <XAxis dataKey="reserved" tick={{ fontSize: 10, fill: "#52525b" }} />
                <YAxis
                  tickFormatter={(v) => formatINRCompact(v)}
                  tick={{ fontSize: 10, fill: "#52525b" }}
                  width={56}
                />
                <Tooltip
                  formatter={(value: number) => formatINR(value)}
                  contentStyle={{
                    fontSize: 11,
                    borderRadius: 6,
                    border: "1px solid #e4e4e7",
                  }}
                />
                <Bar dataKey="Reserved" stackId="m" fill="#1d4ed8" />
                <Bar dataKey="OnDemand" stackId="m" fill="#93c5fd" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Break-Even Chart */}
        <section className="print-break-avoid bg-white border border-zinc-200 rounded-lg p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900">
              On-Premise vs Cloud Break-Even (Bonus)
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Cumulative 48-month cost: {result.breakEven.onPremServers} server(s) (
              {formatINR(result.breakEven.onPremUpfrontTotal)} upfront +{" "}
              {formatINR(result.breakEven.onPremMonthlyOngoing)}/mo) vs{" "}
              {result.breakEven.cloudOptionLabel}.
            </p>
          </div>

          <div className="text-xs">
            {result.breakEven.breakEvenMonth ? (
              <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-blue-50 text-blue-800 border border-blue-200 font-medium">
                On-premise breaks even in Month {result.breakEven.breakEvenMonth} (
                {(result.breakEven.breakEvenMonth / 12).toFixed(1)} yrs)
              </span>
            ) : (
              <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium">
                Cloud stays cheaper than On-Premise for all 48 months
              </span>
            )}
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={result.breakEven.points}
                margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 10, fill: "#52525b" }}
                  tickFormatter={(m) => `M${m}`}
                  interval={5}
                />
                <YAxis
                  tickFormatter={(v) => formatINRCompact(v)}
                  tick={{ fontSize: 10, fill: "#52525b" }}
                  width={60}
                />
                <Tooltip
                  labelFormatter={(m) => `Month ${m}`}
                  formatter={(value: number) => formatINR(value)}
                  contentStyle={{
                    fontSize: 11,
                    borderRadius: 6,
                    border: "1px solid #e4e4e7",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {result.breakEven.breakEvenMonth && (
                  <ReferenceLine
                    x={result.breakEven.breakEvenMonth}
                    stroke="#dc2626"
                    strokeDasharray="4 4"
                    label={{
                      value: `M${result.breakEven.breakEvenMonth}`,
                      position: "top",
                      fontSize: 10,
                      fill: "#dc2626",
                    }}
                  />
                )}
                <Line
                  type="monotone"
                  dataKey="onPremiseCumulative"
                  name="On-Premise"
                  stroke="#dc2626"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="cloudCumulative"
                  name="Cheapest Cloud"
                  stroke="#1d4ed8"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
