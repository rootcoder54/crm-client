import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/permissions";
import ClotureRequete from "@/components/requete/cloture-requete";
import { getRequeteById } from "@/services/requete.service";

interface ClotureRequeteProps {
  params: Promise<{ id: string }>;
}
const ClotureRequetePage = async ({ params }: ClotureRequeteProps) => {
  await requirePermission("/requete", "update", "requete_cloture");
  const { id } = await params;
  const requete = await getRequeteById(id);
  if (!requete) notFound();
  return (
    <div>
      <ClotureRequete requete={requete} />
    </div>
  );
};

export default ClotureRequetePage;
