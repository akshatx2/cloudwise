import { RATE_CARD, SYSTEM_PARAMS } from "@/lib/config";
import { DECISION_RULES } from "@/lib/engine";

export default function HowWeDecidePage() {
  const serviceRules = DECISION_RULES.filter((r) => r.group === "Service Model");
  const deploymentRules = DECISION_RULES.filter(
    (r) => r.group === "Deployment Model"
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 tracking-tight">
          How We Decide
        </h1>
        <p className="text-sm text-zinc-600 mt-1 max-w-2xl">
          Every recommendation, scaling number, and monthly cost in CloudWise
          comes directly from deterministic rules and the single configuration
          file{" "}
          <code className="font-mono text-xs bg-zinc-100 px-1.5 py-0.5 rounded">
            src/lib/config.ts
          </code>
          .
        </p>
      </div>

      {/* System Parameters */}
      <section className="bg-white border border-zinc-200 rounded-lg p-5 space-y-3">
        <h2 className="text-sm font-semibold text-zinc-900">
          System Parameters (from problem statement)
        </h2>
        <div className="grid sm:grid-cols-3 gap-3 text-sm">
          <div className="p-3 rounded-md bg-zinc-50 border border-zinc-200">
            <p className="text-xs text-zinc-500">Target utilisation</p>
            <p className="font-semibold text-zinc-900 num mt-0.5">
              {Math.round(SYSTEM_PARAMS.targetUtilisation * 100)}% per instance
            </p>
          </div>
          <div className="p-3 rounded-md bg-zinc-50 border border-zinc-200">
            <p className="text-xs text-zinc-500">Minimum instances</p>
            <p className="font-semibold text-zinc-900 num mt-0.5">
              {SYSTEM_PARAMS.minInstances}, at every hour
            </p>
          </div>
          <div className="p-3 rounded-md bg-zinc-50 border border-zinc-200">
            <p className="text-xs text-zinc-500">Scale-up delay</p>
            <p className="font-semibold text-zinc-900 num mt-0.5">
              {SYSTEM_PARAMS.scaleUpDelayHours} hour
            </p>
          </div>
        </div>
        <p className="text-xs text-zinc-600 font-mono bg-zinc-50 border border-zinc-200 rounded px-3 py-2">
          instances_needed(h) = max({SYSTEM_PARAMS.minInstances}, ceil(req_per_sec(h) / (instance_capacity × {SYSTEM_PARAMS.targetUtilisation})))
        </p>
      </section>

      {/* Service Model Rules */}
      <section className="bg-white border border-zinc-200 rounded-lg p-5 space-y-3">
        <h2 className="text-sm font-semibold text-zinc-900">
          Service Model Rules (evaluated top to bottom)
        </h2>
        <div className="divide-y divide-zinc-100">
          {serviceRules.map((rule) => (
            <div key={rule.id} className="py-3 grid sm:grid-cols-12 gap-2 text-sm">
              <div className="sm:col-span-1 font-mono text-xs text-zinc-500 pt-0.5">
                {rule.id}
              </div>
              <div className="sm:col-span-2">
                <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200">
                  {rule.outcome}
                </span>
              </div>
              <div className="sm:col-span-9 space-y-1">
                <p className="font-medium text-zinc-900 text-xs sm:text-sm">
                  If {rule.condition}
                </p>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  {rule.explanation}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Deployment Model Rules */}
      <section className="bg-white border border-zinc-200 rounded-lg p-5 space-y-3">
        <h2 className="text-sm font-semibold text-zinc-900">
          Deployment Model Rules (evaluated top to bottom)
        </h2>
        <div className="divide-y divide-zinc-100">
          {deploymentRules.map((rule) => (
            <div key={rule.id} className="py-3 grid sm:grid-cols-12 gap-2 text-sm">
              <div className="sm:col-span-1 font-mono text-xs text-zinc-500 pt-0.5">
                {rule.id}
              </div>
              <div className="sm:col-span-2">
                <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-semibold bg-zinc-100 text-zinc-800 border border-zinc-300">
                  {rule.outcome}
                </span>
              </div>
              <div className="sm:col-span-9 space-y-1">
                <p className="font-medium text-zinc-900 text-xs sm:text-sm">
                  If {rule.condition}
                </p>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  {rule.explanation}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ABES Cloud Rate Card */}
      <section className="bg-white border border-zinc-200 rounded-lg p-5 space-y-3">
        <h2 className="text-sm font-semibold text-zinc-900">
          ABES Cloud Rate Card (fictional)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 text-left text-xs font-medium text-zinc-500">
                <th className="py-2 pr-4">Option</th>
                <th className="py-2 px-3">Price</th>
                <th className="py-2 pl-3">Capacity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-xs sm:text-sm">
              <tr>
                <td className="py-2 pr-4 font-medium text-zinc-900">
                  {RATE_CARD.iaas.small.label} ({RATE_CARD.iaas.small.specs})
                </td>
                <td className="py-2 px-3 num">₹{RATE_CARD.iaas.small.hourlyRate} / hour</td>
                <td className="py-2 pl-3 num">{RATE_CARD.iaas.small.capacityReqPerSec} req/s</td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-medium text-zinc-900">
                  {RATE_CARD.iaas.medium.label} ({RATE_CARD.iaas.medium.specs})
                </td>
                <td className="py-2 px-3 num">₹{RATE_CARD.iaas.medium.hourlyRate} / hour</td>
                <td className="py-2 pl-3 num">{RATE_CARD.iaas.medium.capacityReqPerSec} req/s</td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-medium text-zinc-900">
                  {RATE_CARD.iaas.large.label} ({RATE_CARD.iaas.large.specs})
                </td>
                <td className="py-2 px-3 num">₹{RATE_CARD.iaas.large.hourlyRate} / hour</td>
                <td className="py-2 pl-3 num">{RATE_CARD.iaas.large.capacityReqPerSec} req/s</td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-medium text-zinc-900">
                  Reserved IaaS (any size)
                </td>
                <td className="py-2 px-3 num">
                  {RATE_CARD.reserved.discountPercent}% off, charged all {RATE_CARD.reserved.billedHours} hrs/mo
                </td>
                <td className="py-2 pl-3">Same as on-demand</td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-medium text-zinc-900">
                  {RATE_CARD.paas.label}
                </td>
                <td className="py-2 px-3 num">₹{RATE_CARD.paas.hourlyRate} / hour</td>
                <td className="py-2 pl-3 num">{RATE_CARD.paas.capacityReqPerSec} req/s</td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-medium text-zinc-900">
                  {RATE_CARD.saas.label}
                </td>
                <td className="py-2 px-3 num">₹{RATE_CARD.saas.monthlyPerUser} / user / month</td>
                <td className="py-2 pl-3">{RATE_CARD.saas.capacityLabel}</td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-medium text-zinc-900">
                  {RATE_CARD.onPremise.label}
                </td>
                <td className="py-2 px-3 num">
                  ₹2,40,000 over {RATE_CARD.onPremise.amortisationMonths} mo + ₹
                  {RATE_CARD.onPremise.monthlyUpkeepPerServer.toLocaleString("en-IN")}/mo upkeep
                </td>
                <td className="py-2 pl-3 num">{RATE_CARD.onPremise.capacityReqPerSec} req/s</td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-medium text-zinc-900">Storage</td>
                <td className="py-2 px-3 num">₹{RATE_CARD.storage.monthlyPerGb} / GB-month</td>
                <td className="py-2 pl-3">—</td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-medium text-zinc-900">
                  Data transfer out
                </td>
                <td className="py-2 px-3 num">₹{RATE_CARD.dataTransferOut.perGb} / GB</td>
                <td className="py-2 pl-3">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
