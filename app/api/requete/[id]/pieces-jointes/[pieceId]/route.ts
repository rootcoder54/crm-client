import { active } from "@/lib/active-records";
import { makeAttachmentThumbnail } from "@/lib/piece-jointe-thumbnail";
import { Prisma } from "@prisma/client";
import { validate as isUuid } from "uuid";
import { auditedMutation, auditRead } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { PermissionError, requirePermission } from "@/lib/permissions";
import {
  AttachmentError, attachmentDisposition, readFileBytes, readFileName,
} from "@/lib/piece-jointe-upload";

type Context = { params: Promise<{ id: string; pieceId: string }> };

function errorResponse(error: unknown) {
  if (error instanceof PermissionError || error instanceof AttachmentError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  console.error("Pièce jointe de requête", error);
  return Response.json({ error: "Impossible de traiter la pièce jointe." }, { status: 500 });
}

export async function GET(request: Request, { params }: Context) {
  try {
    await requirePermission("/requete", "read");
    const { id, pieceId } = await params;
    const piece = await prisma.pieceJointeRequete.findUnique({
      where: { id: pieceId, requeteId: id, requete: active.requete },
      select: { nom: true, fichier: true },
    });
    if (!piece) throw new AttachmentError("Pièce jointe introuvable.", 404);

    if (new URL(request.url).searchParams.get("apercu") === "1") {
      const thumbnail = await makeAttachmentThumbnail(piece.fichier);
      if (!thumbnail) throw new AttachmentError("Miniature indisponible.", 415);
      return new Response(new Uint8Array(thumbnail), {
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    await auditRead({
      entity: "Requete", entityId: id, route: `/requete/detail/${id}/pieces-jointes/${pieceId}`,
      details: "Consultation de la pièce jointe à la requête",
    });
    return new Response(piece.fichier, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Length": String(piece.fichier.byteLength),
        "Content-Disposition": attachmentDisposition(piece.nom),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: Request, { params }: Context) {
  try {
    await requirePermission("/requete", "read");
    const { id, pieceId } = await params;
    if (!isUuid(pieceId)) throw new AttachmentError("Identifiant de pièce jointe invalide.", 400);
    const requete = await prisma.requete.findUnique({
      where: { id, ...active.requete }, select: { sujet: true, status: true, etat: true, dateCloture: true },
    });
    if (!requete) throw new AttachmentError("Requête introuvable.", 404);
    if (requete.status === "draft") {
      await requirePermission("/requete", "create");
    } else {
      await requirePermission("/requete", "update", "requete_edite");
    }
    if (requete.etat === "CLOTURER" || requete.dateCloture) {
      throw new AttachmentError("Cette requête est clôturée.", 409);
    }

    const nom = readFileName(request.headers.get("X-File-Name"));
    const fichier = await readFileBytes(request);
    const piece = { id: pieceId, nom, taille: fichier.byteLength };
    try {
      await auditedMutation(
        "UPDATE",
        {
          entity: "Requete", route: `/requete/detail/${id}`,
          details: `Modification de la requête${requete.sujet ? " « " + requete.sujet.slice(0, 160) + " »" : ""} (ajout d’une pièce jointe)`,
        },
        (tx) => tx.requete.update({
          // Une clôture ou une validation concurrente doit annuler cet ajout.
          where: { id, ...active.requete, status: requete.status, etat: requete.etat, dateCloture: null },
          data: { piecesJointes: { create: { ...piece, fichier } } },
          select: { id: true },
        }),
        (result) => result.id,
      );
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError)) throw error;
      if (error.code === "P2025") {
        throw new AttachmentError("La requête a changé. Rechargez la fiche avant de réessayer.", 409);
      }
      if (error.code !== "P2002") throw error;
      // Garder le même fichier lors d’une reprise après une réponse perdue.
      const existing = await prisma.pieceJointeRequete.findUnique({
        where: { id: pieceId, requeteId: id, requete: active.requete }, select: { nom: true, fichier: true },
      });
      if (existing?.nom === nom && fichier.equals(existing.fichier)) return Response.json(piece);
      throw new AttachmentError("Cet identifiant de pièce jointe est déjà utilisé.", 409);
    }
    return Response.json(piece, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
