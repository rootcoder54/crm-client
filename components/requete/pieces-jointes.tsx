"use client";

import { useId, useState } from "react";
import { Paperclip } from "lucide-react";
import { v4 as uuid } from "uuid";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CartePieceJointe } from "./carte-piece-jointe";
import { MAX_FILE_BYTES, MAX_FILE_MIB, type PieceJointe } from "@/lib/pieces-jointes";

type Selection = { id: string; file: File };
type Props = {
  requeteId: string;
  initialPieces?: PieceJointe[];
  canAdd: boolean;
  ready?: boolean;
  onPendingChange?: (pending: boolean) => void;
};

export function PiecesJointes({ requeteId, initialPieces = [], canAdd, ready = true, onPendingChange }: Props) {
  const inputId = useId();
  const [added, setAdded] = useState<PieceJointe[]>([]);
  const pieces = new Map([...initialPieces, ...added].map((piece) => [piece.id, piece]));
  const [remaining, setRemaining] = useState<Selection[]>([]);
  const [uploading, setUploading] = useState("");
  const [error, setError] = useState("");
  const baseUrl = `/api/requete/${encodeURIComponent(requeteId)}/pieces-jointes`;

  async function upload(selection: Selection[]) {
    setError("");
    setRemaining(selection);
    onPendingChange?.(selection.length > 0);
    for (const [index, { id, file }] of selection.entries()) {
      setUploading(id);
      try {
        if (!file.size) throw new Error("Le fichier est vide.");
        if (file.size > MAX_FILE_BYTES) throw new Error(`Le fichier dépasse ${MAX_FILE_MIB} Mo.`);
        const response = await fetch(`${baseUrl}/${id}`, {
          method: "PUT",
          headers: { "X-File-Name": encodeURIComponent(file.name) },
          body: file,
        });
        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(data.error || "Le serveur a refusé le fichier.");
        }
        const piece: PieceJointe = await response.json();
        setAdded((current) => [...current, piece]);
        setRemaining(selection.slice(index + 1));
      } catch (cause) {
        setError(cause instanceof Error && !(cause instanceof TypeError)
          ? cause.message
          : "L’envoi a été interrompu. Vérifiez votre connexion.");
        setRemaining(selection.slice(index));
        setUploading("");
        return;
      }
    }
    setRemaining([]);
    setUploading("");
    onPendingChange?.(false);
  }

  return (
    <section className="crm-panel space-y-3 p-5" aria-labelledby={inputId + "-title"}>
      <h3 id={inputId + "-title"} className="flex items-center gap-2 text-lg font-semibold">
        <Paperclip className="size-5" aria-hidden="true" />
        Pièces jointes
      </h3>
      {pieces.size || remaining.length ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,12rem),1fr))] gap-3">
          {Array.from(pieces.values(), (piece) => (
            <CartePieceJointe key={piece.id} piece={piece} downloadUrl={`${baseUrl}/${piece.id}`} />
          ))}
          {remaining.map(({ id, file }, index) => (
            <CartePieceJointe key={id} piece={{ id, nom: file.name, taille: file.size }}
              status={id === uploading ? "Envoi en cours…" : error && index === 0 ? "Échec de l’envoi" : "En attente"} />
          ))}
        </ul>
      ) : <p className="text-sm text-muted-foreground">Aucune pièce jointe.</p>}
      {canAdd && (
        <div className="space-y-2">
          <Label htmlFor={inputId}>Joindre des fichiers</Label>
          <Input id={inputId} type="file" multiple aria-describedby={inputId + "-help"}
            disabled={!ready || !!uploading || remaining.length > 0}
            onChange={(event) => {
              const files = Array.from(event.target.files ?? [], (file) => ({ id: uuid(), file }));
              event.target.value = "";
              if (files.length) void upload(files);
            }}
          />
          <p id={inputId + "-help"} className="text-sm text-muted-foreground">
            Les fichiers sont enregistrés dès la sélection. Maximum {MAX_FILE_MIB} Mo par fichier.
          </p>
          {uploading && <p role="status" className="sr-only">Envoi de {remaining[0]?.file.name}…</p>}
          {error && remaining.length > 0 && (
            <div className="space-y-2">
              <p role="alert" className="text-sm text-destructive">{remaining[0].file.name} — {error}</p>
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => void upload(remaining)}>Réessayer</Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => void upload(remaining.slice(1))}>Ignorer ce fichier</Button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
