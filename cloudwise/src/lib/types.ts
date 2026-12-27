import type { VmSizeKey } from "./config";

export type ServiceModel = "IaaS" | "PaaS" | "SaaS";
export type DeploymentModel = "Public" | "Private" | "Hybrid" | "Community";

export interface WorkloadInput {
  name?: string;
  users: number;
  trafficCurve: number[]; // 24 hourly req/s values
  storageGb: number;
  dataOutGb: number;
  needsOsControl: boolean;
  dataOnCampus: boolean;
  isAcademicConsortium?: boolean;
  preferredVmSize?: VmSizeKey;
}

export interface RecommendationResult {
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  serviceReason: string;
  deploymentReason: string;
  appliedRules: string[];
}

export interface CostOption {
  id: string;
  label: string;
  category: "IaaS" | "PaaS" | "SaaS" | "On-Premise";
  subtitle: string;
  computeCost: number;
  storageCost: number;
  transferCost: number;
  totalMonthly: number;
  peakInstances: number;
  avgInstances: number;
  instanceHoursPerMonth: number;
  notes?: string;
}

export interface HourlySimulationRow {
  hour: number;
  label: string;
  reqPerSec: number;
  needed: number;
  active: number;
  fixedPeak: number;
  slaBreach: boolean;
  effectiveCapacity: number;
  utilisationPercent: number;
  hourlyCostScaled: number;
  hourlyCostFixed: number;
}

export interface ElasticitySimulation {
  optionLabel: string;
  instanceCapacityReqPerSec: number;
  hourlyRate: number;
  targetUtilisation: number;
  minInstances: number;
  scaleUpDelayHours: number;
  peakNeeded: number;
  avgNeeded: number;
  totalScaledInstanceHoursDay: number;
  totalFixedInstanceHoursDay: number;
  overProvisioningWastePercent: number;
  moneySavedMonthly: number;
  slaBreachHours: number[];
  hourly: HourlySimulationRow[];
}

export interface MixedPlanResult {
  vmSize: VmSizeKey;
  vmLabel: string;
  reservedInstances: number;
  peakInstances: number;
  reservedComputeMonthly: number;
  onDemandBurstMonthly: number;
  storageCost: number;
  transferCost: number;
  totalMonthly: number;
  savingsVsOnDemand: number;
  savingsVsReserved: number;
  candidates: Array<{
    reservedCount: number;
    reservedCost: number;
    onDemandCost: number;
    totalCompute: number;
  }>;
}

export interface BreakEvenPoint {
  month: number;
  onPremiseCumulative: number;
  cloudCumulative: number;
}

export interface BreakEvenResult {
  cloudOptionLabel: string;
  cloudMonthlyCost: number;
  onPremServers: number;
  onPremUpfrontTotal: number;
  onPremMonthlyOngoing: number;
  breakEvenMonth: number | null; // null if not reached within 48 months
  points: BreakEvenPoint[];
}

export interface EstimateResult {
  workload: WorkloadInput;
  selectedVmSize: VmSizeKey;
  summary: {
    peakReqPerSec: number;
    avgReqPerSec: number;
    peakToAvgRatio: number;
    storageCost: number;
    transferCost: number;
    cheapestOptionId: string;
    cheapestOptionLabel: string;
    cheapestMonthlyCost: number;
  };
  recommendation: RecommendationResult;
  options: CostOption[];
  elasticity: ElasticitySimulation;
  paasElasticity: ElasticitySimulation;
  mixedPlan: MixedPlanResult;
  breakEven: BreakEvenResult;
  parameters: {
    targetUtilisation: number;
    minInstances: number;
    scaleUpDelayHours: number;
    hoursPerMonth: number;
  };
}

export interface SavedScenario {
  id: string;
  name: string;
  workload: WorkloadInput;
  result: EstimateResult;
  createdAt: string;
}
