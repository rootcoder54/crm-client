import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/permissions";
import { AddIntervention } from "@/components/intervention/add-intervention";
import { getRequeteById } from "@/services/requete.service";
interface InterventionRequeteProps {
  params: Promise<{ id: string }>;
}

const AddInterventionPage = async ({ params }: InterventionRequeteProps) => {
  await requirePermission("/requete", "update", "requete_intervention");
  const { id } = await params;
  const requete = await getRequeteById(id);
  if (!requete) notFound();
  return <AddIntervention requete={requete} />;
};

export default AddInterventionPage;
