import { notFound } from "next/navigation";
import MoveToTrashDialog from "@/components/crm/move-to-trash-dialog";
import { deleteArticle, getArticleById } from "@/services/article.service";

export default async function DeletePage({ params }: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const article = await getArticleById(id);
  if (!article) notFound();

  return (
    <MoveToTrashDialog
      title={article.titre}
      returnUrl="/frequents"
      action={deleteArticle.bind(null, id)}
    />
  );
}
