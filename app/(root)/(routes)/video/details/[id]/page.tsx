import { notFound } from "next/navigation";
import DetailVideo from "@/components/video/detail-video";
import { getVideoById } from "@/services/video.service";

interface pageProps {
  params: Promise<{ id: string }>;
}
const DetailVideoPage = async ({ params }: pageProps) => {
  const { id } = await params;
  const video = await getVideoById(id);
  if (!video) notFound();
  return <DetailVideo video={video} />;
};

export default DetailVideoPage;
