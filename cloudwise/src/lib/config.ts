/**
 * Single configuration file for CloudWise (Problem 2).
 * All system parameters and ABES Cloud rate card values live here
 * so they are easy to inspect or change during evaluation / viva.
 */

export const PROJECT_META = {
  appName: "CloudWise",
  studentName: "Akshat Gupta",
  rollNo: "2500320100138",
  section: "CSE 1",
  problem: 2,
  courseCode: "25VA302",
  institution: "ABES Engineering College, Ghaziabad",
} as const;

export const SYSTEM_PARAMS = {
  // Target CPU/request utilisation per running instance (70%)
  targetUtilisation: 0.7,
  // Never scale below this many instances in any hour
  minInstances: 1,
  // Newly requested instances serve traffic only after this many hours
  scaleUpDelayHours: 1,
  // 30-day billing month
  daysPerMonth: 30,
  hoursPerDay: 24,
  hoursPerMonth: 720,
} as const;

export const RATE_CARD = {
  currency: "INR",
  currencySymbol: "₹",
  iaas: {
    small: {
      id: "small",
      label: "IaaS VM Small",
      specs: "2 vCPU, 4 GB RAM",
      hourlyRate: 4,
      capacityReqPerSec: 100,
    },
    medium: {
      id: "medium",
      label: "IaaS VM Medium",
      specs: "4 vCPU, 8 GB RAM",
      hourlyRate: 8,
      capacityReqPerSec: 200,
    },
    large: {
      id: "large",
      label: "IaaS VM Large",
      specs: "8 vCPU, 16 GB RAM",
      hourlyRate: 16,
      capacityReqPerSec: 400,
    },
  },
  reserved: {
    // 40% discount off on-demand, billed for all 720 hours of the month
    discountPercent: 40,
    multiplier: 0.6,
    billedHours: 720,
  },
  paas: {
    label: "PaaS App Instance",
    hourlyRate: 6,
    capacityReqPerSec: 150,
  },
  saas: {
    label: "SaaS Subscription",
    monthlyPerUser: 150,
    capacityLabel: "Unlimited",
  },
  onPremise: {
    label: "On-Premise Server (= VM Large)",
    upfrontCostPerServer: 240000,
    amortisationMonths: 36,
    monthlyUpkeepPerServer: 3000,
    capacityReqPerSec: 400,
  },
  storage: {
    monthlyPerGb: 2,
  },
  dataTransferOut: {
    perGb: 5,
  },
} as const;

export type VmSizeKey = keyof typeof RATE_CARD.iaas;

export interface WorkloadTemplate {
  id: string;
  name: string;
  description: string;
  users: number;
  storageGb: number;
  dataOutGb: number;
  needsOsControl: boolean;
  dataOnCampus: boolean;
  isAcademicConsortium: boolean;
  trafficCurve: number[];
}

export const WORKLOAD_TEMPLATES: WorkloadTemplate[] = [
  {
    id: "college-erp",
    name: "College ERP",
    description: "Sharp morning attendance & exam-portal peaks, quiet nights.",
    users: 1200,
    storageGb: 350,
    dataOutGb: 220,
    needsOsControl: false,
    dataOnCampus: true,
    isAcademicConsortium: false,
    trafficCurve: [
      12, 8, 6, 5, 8, 18, 45, 95, 210, 260, 240, 225,
      190, 230, 255, 245, 195, 120, 80, 55, 42, 32, 22, 15,
    ],
  },
  {
    id: "food-delivery",
    name: "Food Delivery Startup",
    description: "Twin spikes around lunch (12-2 PM) and dinner (7-10 PM).",
    users: 450,
    storageGb: 180,
    dataOutGb: 420,
    needsOsControl: false,
    dataOnCampus: false,
    isAcademicConsortium: false,
    trafficCurve: [
      30, 20, 12, 8, 10, 22, 48, 85, 110, 130, 165, 280,
      390, 340, 190, 120, 115, 175, 290, 440, 410, 260, 130, 60,
    ],
  },
  {
    id: "abes-incubation",
    name: "Incubation Cell SaaS App",
    description: "Steady office-hours startup platform needing OS-level packages.",
    users: 120,
    storageGb: 120,
    dataOutGb: 95,
    needsOsControl: true,
    dataOnCampus: false,
    isAcademicConsortium: false,
    trafficCurve: [
      15, 12, 10, 10, 12, 20, 35, 60, 95, 135, 155, 160,
      145, 150, 170, 165, 140, 105, 70, 48, 36, 28, 22, 18,
    ],
  },
  {
    id: "research-community",
    name: "Inter-College Research Portal",
    description: "Shared academic dataset portal across partner colleges.",
    users: 300,
    storageGb: 600,
    dataOutGb: 250,
    needsOsControl: false,
    dataOnCampus: true,
    isAcademicConsortium: true,
    trafficCurve: [
      18, 14, 12, 10, 12, 16, 28, 52, 88, 120, 140, 145,
      130, 138, 152, 148, 122, 92, 65, 50, 42, 34, 26, 20,
    ],
  },
];
