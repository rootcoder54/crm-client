"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { toast } from "sonner";
import type { VariantProps } from "class-variance-authority";
import { Button, type buttonVariants } from "@/components/ui/button";
import { ContextMenuItem } from "@/components/ui/context-menu";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type ReadyAction = {
  run: (ids: string[]) => Promise<void | string>;
  details?: ReactNode;
};

type BatchAction = { description: string; successMessage?: string } & (
  | ReadyAction
  | { prepare: (ids: string[]) => Promise<ReadyAction | { error: string }> }
);

export type SelectionAction = {
  label: string;
  icon?: ReactNode;
  variantbtn: VariantProps<typeof buttonVariants>["variant"];
} & (
  | { url: string | ((id: string) => string); multiple?: BatchAction }
  | { url?: never; multiple: BatchAction }
);

export type PendingAction = NonNullable<SelectionAction["multiple"]> & {
  label: string;
  variant: SelectionAction["variantbtn"];
  ids: string[];
};

export function SelectionActions({ actions, ids, inMenu, onMultiple }: {
  actions: SelectionAction[];
  ids: string[];
  inMenu?: boolean;
  onMultiple: (action: PendingAction) => void;
}) {
  return actions.map(({ label, icon, url, variantbtn, multiple }) => {
    const content = (
      <>
        {icon}
        <span className={inMenu ? undefined : "sr-only md:not-sr-only"}>{label}</span>
      </>
    );
    if (ids.length === 1 && url) {
      const link = <Link href={typeof url === "function" ? url(ids[0]) : url}>{content}</Link>;
      return inMenu
        ? <ContextMenuItem key={label} asChild>{link}</ContextMenuItem>
        : <Button key={label} asChild size="sm" variant={variantbtn}>{link}</Button>;
    }
    if (!multiple || ids.length === 0) return null;
    const confirm = () => onMultiple({ ...multiple, label, variant: variantbtn, ids });
    return inMenu
      ? <ContextMenuItem key={label} onSelect={confirm}>{content}</ContextMenuItem>
      : <Button key={label} size="sm" variant={variantbtn} onClick={confirm}>{content}</Button>;
  });
}

export function SelectionConfirmation({ action, onCancel, onDone }: {
  action: PendingAction;
  onCancel: () => void;
  onDone: (ids: string[]) => void;
}) {
  const running = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [prepared, setPrepared] = useState<ReadyAction>();
  const count = action.ids.length;
  const ready = "run" in action ? action : prepared;

  useEffect(() => {
    if (!("prepare" in action)) return;
    let cancelled = false;
    action.prepare(action.ids).then((result) => {
      if (cancelled) return;
      if ("error" in result) setError(result.error);
      else setPrepared(result);
    }).catch(() => {
      if (!cancelled) setError("Vérification impossible. Actualisez la liste et réessayez.");
    });
    return () => { cancelled = true; };
  }, [action]);

  async function confirm() {
    if (running.current || !ready) return;
    running.current = true;
    setPending(true);
    setError(undefined);
    try {
      const message = await ready.run(action.ids);
      if (message) {
        setError(message);
        setPrepared(undefined);
        return;
      }
      toast.success(action.successMessage ?? `Action effectuée sur ${count} ligne${count > 1 ? "s" : ""}.`);
      onDone(action.ids);
    } catch {
      setError("L’action a échoué. Vérifiez vos droits et actualisez la liste avant de réessayer.");
    } finally {
      running.current = false;
      setPending(false);
    }
  }

  return (
    <AlertDialog open onOpenChange={(open) => {
      if (!open && !running.current) onCancel();
    }}>
      <AlertDialogContent className="max-h-[90dvh] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle>
            {action.label} {count === 1 ? "cet élément" : `les ${count} lignes sélectionnées`} ?
          </AlertDialogTitle>
          <AlertDialogDescription>{action.description}</AlertDialogDescription>
        </AlertDialogHeader>
        {!ready && !error && <p role="status" className="text-sm">Vérification de la sélection…</p>}
        {ready?.details}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Annuler</AlertDialogCancel>
          <Button variant={action.variant} onClick={confirm} disabled={pending || !ready}>
            {pending ? "Traitement en cours…" : action.label}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
