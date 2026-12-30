import { notFound } from "next/navigation";
import MoveToTrashDialog from "@/components/crm/move-to-trash-dialog";
import { deleteVideo, getVideoById } from "@/services/video.service";

export default async function DeletePage({ params }: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const video = await getVideoById(id);
  if (!video) notFound();

  return (
    <MoveToTrashDialog
      title={video.nom}
      returnUrl="/video"
      action={deleteVideo.bind(null, id)}
    />
  );
}
