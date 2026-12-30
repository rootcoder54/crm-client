import { notFound } from "next/navigation";
import EditeArticle from "@/components/article/edite-article";
import { getArticleById } from "@/services/article.service";

interface pageProps {
  params: Promise<{ id: string }>;
}
const EditeQuestionPage = async ({ params }: pageProps) => {
  const { id } = await params;
  const article = await getArticleById(id);
  if (!article) notFound();
  return (
    <div>
      <EditeArticle article={article} />
    </div>
  );
};

export default EditeQuestionPage;
