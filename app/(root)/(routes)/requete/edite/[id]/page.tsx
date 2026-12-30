import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/permissions";
import EditeRequete from "@/components/requete/edite-requete";
import { getRequeteById } from "@/services/requete.service";

interface EditeRequeteProps {
  params: Promise<{ id: string }>;
}
const EditeRequetePage = async ({ params }: EditeRequeteProps) => {
  await requirePermission("/requete", "update", "requete_edite");
  const { id } = await params;
  const requete = await getRequeteById(id);
  if (!requete) notFound();
  return (
    <div>
      <EditeRequete requete={requete} />
    </div>
  );
};

export default EditeRequetePage;
