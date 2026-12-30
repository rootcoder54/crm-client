"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

export default function MoveToTrashDialog({ title, returnUrl, action }: {
  title: string;
  returnUrl: string;
  action: () => Promise<unknown>;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  function confirm() {
    setFailed(false);
    startTransition(async () => {
      try {
        await action();
        await queryClient.invalidateQueries();
        toast.success("Élément déplacé dans la corbeille.");
        router.replace(returnUrl);
      } catch {
        setFailed(true);
      }
    });
  }

  return (
    <AlertDialog open onOpenChange={(open) => { if (!open && !pending) router.back(); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="break-words">Mettre « {title} » à la corbeille ?</AlertDialogTitle>
          <AlertDialogDescription>
            Vous pourrez restaurer cette fiche et ses éléments associés depuis la corbeille.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {failed && (
          <p role="alert" className="text-sm text-destructive">
            Impossible de déplacer cette fiche. Vérifiez vos droits et actualisez la liste.
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Annuler</AlertDialogCancel>
          <Button variant="danger" disabled={pending} onClick={confirm}>
            <Trash2 /> {pending ? "Déplacement en cours…" : "Mettre à la corbeille"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
