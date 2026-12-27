import { z } from "zod";
import { RATE_CARD, SYSTEM_PARAMS, type VmSizeKey } from "./config";
import type {
  BreakEvenPoint,
  BreakEvenResult,
  CostOption,
  ElasticitySimulation,
  EstimateResult,
  HourlySimulationRow,
  MixedPlanResult,
  RecommendationResult,
  WorkloadInput,
} from "./types";

export const workloadSchema = z.object({
  name: z.string().trim().max(80).optional(),
  users: z.coerce.number().int().min(1).max(1_000_000),
  trafficCurve: z
    .array(z.coerce.number().min(0).max(100_000))
    .length(24, "Traffic curve must contain exactly 24 hourly values"),
  storageGb: z.coerce.number().min(0).max(1_000_000),
  dataOutGb: z.coerce.number().min(0).max(1_000_000),
  needsOsControl: z.boolean(),
  dataOnCampus: z.boolean(),
  isAcademicConsortium: z.boolean().optional().default(false),
  preferredVmSize: z.enum(["small", "medium", "large"]).optional(),
});

export interface DecisionRule {
  id: string;
  group: "Service Model" | "Deployment Model";
  condition: string;
  outcome: string;
  explanation: string;
}

/**
 * Single source of truth for the recommendation rules.
 * Shown directly on the "How we decide" page and applied inside recommendArchitecture().
 */
export const DECISION_RULES: DecisionRule[] = [
  {
    id: "S1",
    group: "Service Model",
    condition: "OS-level control is required",
    outcome: "IaaS",
    explanation:
      "When an app needs custom OS packages, kernel tuning, or specific runtime binaries, PaaS and SaaS are too restricted. Virtual machines (IaaS) give full root access.",
  },
  {
    id: "S2",
    group: "Service Model",
    condition: "No OS control needed, users <= 250, peak <= 120 req/s, and SaaS costs <= 1.25x PaaS",
    outcome: "SaaS",
    explanation:
      "For smaller teams with moderate traffic, paying per user for a managed SaaS product removes server ops overhead while keeping monthly cost competitive.",
  },
  {
    id: "S3",
    group: "Service Model",
    condition: "No OS control needed and traffic/users exceed the SaaS sweet spot",
    outcome: "PaaS",
    explanation:
      "Managed PaaS app instances auto-scale without OS maintenance and stay far cheaper than per-user SaaS billing as the user count grows.",
  },
  {
    id: "D1",
    group: "Deployment Model",
    condition: "Data must stay on campus AND shared with partner colleges/consortium",
    outcome: "Community",
    explanation:
      "Multiple academic institutions with similar compliance needs share infrastructure costs in a Community cloud.",
  },
  {
    id: "D2",
    group: "Deployment Model",
    condition: "Data must stay on campus AND peak/avg traffic ratio >= 2.0",
    outcome: "Hybrid",
    explanation:
      "Sensitive data remains on campus (private), while elastic public-cloud capacity absorbs sharp bursts so you don't overbuy hardware for rare peaks.",
  },
  {
    id: "D3",
    group: "Deployment Model",
    condition: "Data must stay on campus AND traffic is relatively steady (peak/avg < 2.0)",
    outcome: "Private",
    explanation:
      "Without extreme bursts, a dedicated on-campus private cloud satisfies strict data residency with predictable utilisation.",
  },
  {
    id: "D4",
    group: "Deployment Model",
    condition: "Data does not need to stay on campus",
    outcome: "Public",
    explanation:
      "Public cloud delivers the lowest upfront cost, pay-as-you-go pricing, and instant elasticity for startups without strict residency rules.",
  },
];

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function requiredInstancesForHour(
  reqPerSec: number,
  instanceCapacityReqPerSec: number
): number {
  const usableCapacity =
    instanceCapacityReqPerSec * SYSTEM_PARAMS.targetUtilisation;
  const raw = Math.ceil(reqPerSec / usableCapacity);
  return Math.max(SYSTEM_PARAMS.minInstances, raw);
}

export function simulateElasticity(
  trafficCurve: number[],
  instanceCapacityReqPerSec: number,
  hourlyRate: number,
  optionLabel: string
): ElasticitySimulation {
  const needed = trafficCurve.map((rps) =>
    requiredInstancesForHour(rps, instanceCapacityReqPerSec)
  );
  const peakNeeded = Math.max(...needed);
  const delay = SYSTEM_PARAMS.scaleUpDelayHours;

  const hourly: HourlySimulationRow[] = [];
  const slaBreachHours: number[] = [];

  for (let h = 0; h < 24; h++) {
    // At hour h, a new scale-up request serves traffic only from hour h + delay.
    // So active instances at hour h cannot jump above what was already running `delay` hours ago
    // during a ramp-up; scaling down happens immediately once demand drops.
    let active = needed[h];
    if (h >= delay) {
      // Instances requested at hour (h - delay) are ready to serve now.
      // Scale-up requests made at hour h will only be ready at hour (h + delay).
      // Scale-down happens immediately once demand falls.
      const readyCapacity = needed[h - delay];
      if (needed[h] > readyCapacity) {
        active = readyCapacity;
      }
    } else {
      // Hour 0 starts at minimum/needed baseline (no prior ramp event before midnight)
      active = needed[h];
    }

    const effectiveCapacity =
      active * instanceCapacityReqPerSec * SYSTEM_PARAMS.targetUtilisation;
    const reqPerSec = trafficCurve[h];
    const slaBreach = active < needed[h];

    if (slaBreach) {
      slaBreachHours.push(h);
    }

    const totalRawCapacity = active * instanceCapacityReqPerSec;
    const utilisationPercent =
      totalRawCapacity > 0
        ? round2(Math.min(100, (reqPerSec / totalRawCapacity) * 100))
        : 0;

    hourly.push({
      hour: h,
      label: `${String(h).padStart(2, "0")}:00`,
      reqPerSec,
      needed: needed[h],
      active,
      fixedPeak: peakNeeded,
      slaBreach,
      effectiveCapacity: round2(effectiveCapacity),
      utilisationPercent,
      hourlyCostScaled: round2(needed[h] * hourlyRate),
      hourlyCostFixed: round2(peakNeeded * hourlyRate),
    });
  }

  const totalScaledInstanceHoursDay = needed.reduce((sum, n) => sum + n, 0);
  const totalFixedInstanceHoursDay = peakNeeded * SYSTEM_PARAMS.hoursPerDay;
  const wastePercent =
    totalFixedInstanceHoursDay > 0
      ? round2(
          ((totalFixedInstanceHoursDay - totalScaledInstanceHoursDay) /
            totalFixedInstanceHoursDay) *
            100
        )
      : 0;

  const dailySaved =
    (totalFixedInstanceHoursDay - totalScaledInstanceHoursDay) * hourlyRate;
  const moneySavedMonthly = round2(dailySaved * SYSTEM_PARAMS.daysPerMonth);
  const avgNeeded = round2(
    totalScaledInstanceHoursDay / SYSTEM_PARAMS.hoursPerDay
  );

  return {
    optionLabel,
    instanceCapacityReqPerSec,
    hourlyRate,
    targetUtilisation: SYSTEM_PARAMS.targetUtilisation,
    minInstances: SYSTEM_PARAMS.minInstances,
    scaleUpDelayHours: SYSTEM_PARAMS.scaleUpDelayHours,
    peakNeeded,
    avgNeeded,
    totalScaledInstanceHoursDay,
    totalFixedInstanceHoursDay,
    overProvisioningWastePercent: wastePercent,
    moneySavedMonthly,
    slaBreachHours,
    hourly,
  };
}

export function chooseBestVmSize(
  trafficCurve: number[],
  storageCost: number,
  transferCost: number
): VmSizeKey {
  const sizes: VmSizeKey[] = ["small", "medium", "large"];
  let best: VmSizeKey = "small";
  let lowest = Infinity;

  for (const key of sizes) {
    const vm = RATE_CARD.iaas[key];
    const sim = simulateElasticity(
      trafficCurve,
      vm.capacityReqPerSec,
      vm.hourlyRate,
      vm.label
    );
    const compute =
      sim.totalScaledInstanceHoursDay *
      SYSTEM_PARAMS.daysPerMonth *
      vm.hourlyRate;
    const total = compute + storageCost + transferCost;
    if (total < lowest) {
      lowest = total;
      best = key;
    }
  }
  return best;
}

export function recommendArchitecture(
  workload: WorkloadInput,
  paasMonthlyTotal: number,
  saasMonthlyTotal: number
): RecommendationResult {
  const peakReq = Math.max(...workload.trafficCurve);
  const avgReq =
    workload.trafficCurve.reduce((sum, v) => sum + v, 0) /
    workload.trafficCurve.length;
  const peakToAvg = avgReq > 0 ? peakReq / avgReq : 1;
  const appliedRules: string[] = [];

  let serviceModel: RecommendationResult["serviceModel"];
  let serviceReason: string;

  if (workload.needsOsControl) {
    serviceModel = "IaaS";
    appliedRules.push("S1");
    serviceReason =
      "OS-level control is required, so IaaS virtual machines are needed for root access and custom system configuration.";
  } else if (
    workload.users <= 250 &&
    peakReq <= 120 &&
    saasMonthlyTotal <= paasMonthlyTotal * 1.25
  ) {
    serviceModel = "SaaS";
    appliedRules.push("S2");
    serviceReason = `With ${workload.users} users, a moderate peak of ${peakReq} req/s, and no OS-level requirement, SaaS minimizes operations effort at competitive cost.`;
  } else {
    serviceModel = "PaaS";
    appliedRules.push("S3");
    serviceReason = `No OS-level control is required. With ${workload.users} users and ${peakReq} req/s peak traffic, PaaS scales cleanly without per-user SaaS pricing overhead.`;
  }

  let deploymentModel: RecommendationResult["deploymentModel"];
  let deploymentReason: string;

  if (workload.dataOnCampus && workload.isAcademicConsortium) {
    deploymentModel = "Community";
    appliedRules.push("D1");
    deploymentReason =
      "Data must stay on campus and is shared across partner institutions, which fits a Community cloud model.";
  } else if (workload.dataOnCampus && peakToAvg >= 2.0) {
    deploymentModel = "Hybrid";
    appliedRules.push("D2");
    deploymentReason = `Data must stay on campus, and traffic has a sharp burst ratio (${round2(peakToAvg)}x peak-to-average). Hybrid keeps sensitive data local while bursting compute to the public cloud.`;
  } else if (workload.dataOnCampus) {
    deploymentModel = "Private";
    appliedRules.push("D3");
    deploymentReason = `Data must stay on campus and traffic is steady (${round2(peakToAvg)}x peak-to-average), so an on-campus Private cloud is predictable and compliant.`;
  } else {
    deploymentModel = "Public";
    appliedRules.push("D4");
    deploymentReason =
      "There is no on-campus data residency requirement, so Public cloud offers pay-as-you-go elasticity with zero upfront hardware spend.";
  }

  return {
    serviceModel,
    deploymentModel,
    serviceReason,
    deploymentReason,
    appliedRules,
  };
}

export function findBestMixedPlan(
  trafficCurve: number[],
  vmSize: VmSizeKey,
  storageCost: number,
  transferCost: number,
  onDemandComputeMonthly: number,
  reservedComputeMonthly: number
): MixedPlanResult {
  const vm = RATE_CARD.iaas[vmSize];
  const needed = trafficCurve.map((rps) =>
    requiredInstancesForHour(rps, vm.capacityReqPerSec)
  );
  const peakInstances = Math.max(...needed);

  let bestReservedCount = 0;
  let bestReservedCost = 0;
  let bestOnDemandCost = onDemandComputeMonthly;
  let bestTotalCompute = onDemandComputeMonthly;

  const candidates: MixedPlanResult["candidates"] = [];

  for (let r = 0; r <= peakInstances; r++) {
    const reservedCost =
      r *
      vm.hourlyRate *
      RATE_CARD.reserved.multiplier *
      RATE_CARD.reserved.billedHours;
    const dailyOnDemandHours = needed.reduce(
      (sum, n) => sum + Math.max(0, n - r),
      0
    );
    const onDemandCost =
      dailyOnDemandHours * SYSTEM_PARAMS.daysPerMonth * vm.hourlyRate;
    const totalCompute = reservedCost + onDemandCost;

    candidates.push({
      reservedCount: r,
      reservedCost: round2(reservedCost),
      onDemandCost: round2(onDemandCost),
      totalCompute: round2(totalCompute),
    });

    if (totalCompute < bestTotalCompute) {
      bestTotalCompute = totalCompute;
      bestReservedCount = r;
      bestReservedCost = reservedCost;
      bestOnDemandCost = onDemandCost;
    }
  }

  return {
    vmSize,
    vmLabel: vm.label,
    reservedInstances: bestReservedCount,
    peakInstances,
    reservedComputeMonthly: round2(bestReservedCost),
    onDemandBurstMonthly: round2(bestOnDemandCost),
    storageCost: round2(storageCost),
    transferCost: round2(transferCost),
    totalMonthly: round2(bestTotalCompute + storageCost + transferCost),
    savingsVsOnDemand: round2(onDemandComputeMonthly - bestTotalCompute),
    savingsVsReserved: round2(reservedComputeMonthly - bestTotalCompute),
    candidates,
  };
}

export function calculateBreakEven(
  trafficCurve: number[],
  storageCost: number,
  transferCost: number,
  cloudOptionLabel: string,
  cloudMonthlyCost: number
): BreakEvenResult {
  const peakReq = Math.max(...trafficCurve);
  const onPremServers = requiredInstancesForHour(
    peakReq,
    RATE_CARD.onPremise.capacityReqPerSec
  );
  const onPremUpfrontTotal =
    onPremServers * RATE_CARD.onPremise.upfrontCostPerServer;
  const onPremMonthlyOngoing =
    onPremServers * RATE_CARD.onPremise.monthlyUpkeepPerServer +
    storageCost +
    transferCost;

  const points: BreakEvenPoint[] = [];
  let breakEvenMonth: number | null = null;

  for (let month = 1; month <= 48; month++) {
    const onPremiseCumulative = round2(
      onPremUpfrontTotal + onPremMonthlyOngoing * month
    );
    const cloudCumulative = round2(cloudMonthlyCost * month);

    if (breakEvenMonth === null && onPremiseCumulative <= cloudCumulative) {
      breakEvenMonth = month;
    }

    points.push({
      month,
      onPremiseCumulative,
      cloudCumulative,
    });
  }

  return {
    cloudOptionLabel,
    cloudMonthlyCost: round2(cloudMonthlyCost),
    onPremServers,
    onPremUpfrontTotal: round2(onPremUpfrontTotal),
    onPremMonthlyOngoing: round2(onPremMonthlyOngoing),
    breakEvenMonth,
    points,
  };
}

export function calculateEstimate(rawInput: WorkloadInput): EstimateResult {
  const workload = workloadSchema.parse(rawInput);

  const storageCost = round2(
    workload.storageGb * RATE_CARD.storage.monthlyPerGb
  );
  const transferCost = round2(
    workload.dataOutGb * RATE_CARD.dataTransferOut.perGb
  );

  const selectedVmSize: VmSizeKey =
    workload.preferredVmSize ??
    chooseBestVmSize(workload.trafficCurve, storageCost, transferCost);
  const selectedVm = RATE_CARD.iaas[selectedVmSize];

  const iaasSim = simulateElasticity(
    workload.trafficCurve,
    selectedVm.capacityReqPerSec,
    selectedVm.hourlyRate,
    selectedVm.label
  );
  const iaasOnDemandInstanceHours =
    iaasSim.totalScaledInstanceHoursDay * SYSTEM_PARAMS.daysPerMonth;
  const iaasOnDemandCompute = round2(
    iaasOnDemandInstanceHours * selectedVm.hourlyRate
  );

  const iaasReservedInstanceHours =
    iaasSim.peakNeeded * RATE_CARD.reserved.billedHours;
  const iaasReservedCompute = round2(
    iaasReservedInstanceHours *
      selectedVm.hourlyRate *
      RATE_CARD.reserved.multiplier
  );

  const paasSim = simulateElasticity(
    workload.trafficCurve,
    RATE_CARD.paas.capacityReqPerSec,
    RATE_CARD.paas.hourlyRate,
    RATE_CARD.paas.label
  );
  const paasInstanceHours =
    paasSim.totalScaledInstanceHoursDay * SYSTEM_PARAMS.daysPerMonth;
  const paasCompute = round2(paasInstanceHours * RATE_CARD.paas.hourlyRate);

  const saasCompute = round2(
    workload.users * RATE_CARD.saas.monthlyPerUser
  );

  const peakReqPerSec = Math.max(...workload.trafficCurve);
  const avgReqPerSec = round2(
    workload.trafficCurve.reduce((sum, v) => sum + v, 0) /
      workload.trafficCurve.length
  );
  const peakToAvgRatio =
    avgReqPerSec > 0 ? round2(peakReqPerSec / avgReqPerSec) : 1;

  const onPremServers = requiredInstancesForHour(
    peakReqPerSec,
    RATE_CARD.onPremise.capacityReqPerSec
  );
  const onPremAmortised =
    (RATE_CARD.onPremise.upfrontCostPerServer /
      RATE_CARD.onPremise.amortisationMonths) *
    onPremServers;
  const onPremUpkeep =
    RATE_CARD.onPremise.monthlyUpkeepPerServer * onPremServers;
  const onPremCompute = round2(onPremAmortised + onPremUpkeep);

  const options: CostOption[] = [
    {
      id: "iaas-on-demand",
      label: `On-Demand ${selectedVm.label}`,
      category: "IaaS",
      subtitle: `${selectedVm.specs} · ₹${selectedVm.hourlyRate}/hr · ${selectedVm.capacityReqPerSec} req/s`,
      computeCost: iaasOnDemandCompute,
      storageCost,
      transferCost,
      totalMonthly: round2(iaasOnDemandCompute + storageCost + transferCost),
      peakInstances: iaasSim.peakNeeded,
      avgInstances: iaasSim.avgNeeded,
      instanceHoursPerMonth: iaasOnDemandInstanceHours,
      notes: "Elastic scaling hourly based on demand",
    },
    {
      id: "iaas-reserved",
      label: `Reserved ${selectedVm.label}`,
      category: "IaaS",
      subtitle: `${RATE_CARD.reserved.discountPercent}% off · billed all ${RATE_CARD.reserved.billedHours} hrs/mo for peak (${iaasSim.peakNeeded})`,
      computeCost: iaasReservedCompute,
      storageCost,
      transferCost,
      totalMonthly: round2(iaasReservedCompute + storageCost + transferCost),
      peakInstances: iaasSim.peakNeeded,
      avgInstances: iaasSim.peakNeeded,
      instanceHoursPerMonth: iaasReservedInstanceHours,
      notes: "Fixed commitment for peak capacity",
    },
    {
      id: "paas",
      label: RATE_CARD.paas.label,
      category: "PaaS",
      subtitle: `₹${RATE_CARD.paas.hourlyRate}/hr · ${RATE_CARD.paas.capacityReqPerSec} req/s per instance`,
      computeCost: paasCompute,
      storageCost,
      transferCost,
      totalMonthly: round2(paasCompute + storageCost + transferCost),
      peakInstances: paasSim.peakNeeded,
      avgInstances: paasSim.avgNeeded,
      instanceHoursPerMonth: paasInstanceHours,
      notes: "Scales one managed app instance at a time",
    },
    {
      id: "saas",
      label: RATE_CARD.saas.label,
      category: "SaaS",
      subtitle: `₹${RATE_CARD.saas.monthlyPerUser}/user/month · unlimited capacity`,
      computeCost: saasCompute,
      storageCost,
      transferCost,
      totalMonthly: round2(saasCompute + storageCost + transferCost),
      peakInstances: 1,
      avgInstances: 1,
      instanceHoursPerMonth: SYSTEM_PARAMS.hoursPerMonth,
      notes: "Per-seat subscription, no server ops",
    },
    {
      id: "on-premise",
      label: RATE_CARD.onPremise.label,
      category: "On-Premise",
      subtitle: `${onPremServers} server(s) · ₹2.4L over 36 mo + ₹3k/mo upkeep each`,
      computeCost: onPremCompute,
      storageCost,
      transferCost,
      totalMonthly: round2(onPremCompute + storageCost + transferCost),
      peakInstances: onPremServers,
      avgInstances: onPremServers,
      instanceHoursPerMonth: onPremServers * SYSTEM_PARAMS.hoursPerMonth,
      notes: "Amortised hardware + monthly power & upkeep",
    },
  ];

  const cloudOptions = options.filter((o) => o.category !== "On-Premise");
  const cheapestCloud = cloudOptions.reduce((min, opt) =>
    opt.totalMonthly < min.totalMonthly ? opt : min
  );
  const cheapestOverall = options.reduce((min, opt) =>
    opt.totalMonthly < min.totalMonthly ? opt : min
  );

  const paasTotal = options.find((o) => o.id === "paas")!.totalMonthly;
  const saasTotal = options.find((o) => o.id === "saas")!.totalMonthly;

  const recommendation = recommendArchitecture(workload, paasTotal, saasTotal);

  const mixedPlan = findBestMixedPlan(
    workload.trafficCurve,
    selectedVmSize,
    storageCost,
    transferCost,
    iaasOnDemandCompute,
    iaasReservedCompute
  );

  const breakEven = calculateBreakEven(
    workload.trafficCurve,
    storageCost,
    transferCost,
    cheapestCloud.label,
    cheapestCloud.totalMonthly
  );

  return {
    workload,
    selectedVmSize,
    summary: {
      peakReqPerSec,
      avgReqPerSec,
      peakToAvgRatio,
      storageCost,
      transferCost,
      cheapestOptionId: cheapestOverall.id,
      cheapestOptionLabel: cheapestOverall.label,
      cheapestMonthlyCost: cheapestOverall.totalMonthly,
    },
    recommendation,
    options,
    elasticity: iaasSim,
    paasElasticity: paasSim,
    mixedPlan,
    breakEven,
    parameters: {
      targetUtilisation: SYSTEM_PARAMS.targetUtilisation,
      minInstances: SYSTEM_PARAMS.minInstances,
      scaleUpDelayHours: SYSTEM_PARAMS.scaleUpDelayHours,
      hoursPerMonth: SYSTEM_PARAMS.hoursPerMonth,
    },
  };
}
