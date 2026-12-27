import AdvisorClient from "@/components/AdvisorClient";
import { WORKLOAD_TEMPLATES } from "@/lib/config";
import { calculateEstimate } from "@/lib/engine";

export default function HomePage() {
  const firstTemplate = WORKLOAD_TEMPLATES[0];
  const initialResult = calculateEstimate({
    name: firstTemplate.name,
    users: firstTemplate.users,
    storageGb: firstTemplate.storageGb,
    dataOutGb: firstTemplate.dataOutGb,
    needsOsControl: firstTemplate.needsOsControl,
    dataOnCampus: firstTemplate.dataOnCampus,
    isAcademicConsortium: firstTemplate.isAcademicConsortium,
    trafficCurve: firstTemplate.trafficCurve,
  });

  return <AdvisorClient initialResult={initialResult} />;
}
