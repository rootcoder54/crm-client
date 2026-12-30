import { notFound } from "next/navigation";
import DetailArticle from "@/components/article/detail-article";
import { getArticleById } from "@/services/article.service";

interface pageProps {
  params: Promise<{ id: string }>;
}
const DetailQuestionPage = async ({ params }: pageProps) => {
  const { id } = await params;
  const article = await getArticleById(id);
  if (!article) notFound();
  return <DetailArticle article={article} />;
};

export default DetailQuestionPage;
