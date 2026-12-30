import { notFound } from "next/navigation";
import EditeVideo from "@/components/video/edite-video";
import { getVideoById } from "@/services/video.service";

interface pageProps {
  params: Promise<{ id: string }>;
}
const EditeVideoPage = async ({ params }: pageProps) => {
  const { id } = await params;
  const video = await getVideoById(id);
  if (!video) notFound();
  return (
    <div>
      <EditeVideo video={video} />
    </div>
  );
};

export default EditeVideoPage;
