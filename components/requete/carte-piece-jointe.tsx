"use client";

import Image from "next/image";
import { useState } from "react";
import { Archive, Download, File, FileImage, FileSpreadsheet, FileText, Presentation } from "lucide-react";
import { formatFileSize, type PieceJointe } from "@/lib/pieces-jointes";

function fileAppearance(extension: string) {
  if (["JPG", "JPEG", "GIF", "WEBP", "PNG"].includes(extension)) {
    return { icon: FileImage, color: "bg-violet-500/10 text-violet-700 dark:text-violet-300", image: true };
  }
  if (extension === "PDF") return { icon: FileText, color: "bg-red-500/10 text-red-700 dark:text-red-300" };
  if (["XLS", "XLSX", "CSV", "ODS"].includes(extension)) return { icon: FileSpreadsheet, color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" };
  if (["DOC", "DOCX", "ODT", "RTF", "TXT"].includes(extension)) return { icon: FileText, color: "bg-blue-500/10 text-blue-700 dark:text-blue-300" };
  if (["PPT", "PPTX", "ODP"].includes(extension)) return { icon: Presentation, color: "bg-orange-500/10 text-orange-700 dark:text-orange-300" };
  if (["ZIP", "7Z", "RAR", "GZ"].includes(extension)) return { icon: Archive, color: "bg-amber-500/10 text-amber-700 dark:text-amber-300" };
  return { icon: File, color: "bg-muted text-muted-foreground" };
}

type Props = { piece: PieceJointe; downloadUrl?: string; status?: string };

export function CartePieceJointe({ piece, downloadUrl, status }: Props) {
  const [previewFailed, setPreviewFailed] = useState(false);
  const extension = piece.nom.match(/\.([a-z\d]{1,10})$/i)?.[1].toUpperCase() || "Fichier";
  const { icon: Icon, color, image } = fileAppearance(extension);
  const content = (
    <>
      <div className={`relative flex h-28 items-center justify-center overflow-hidden ${color}`}>
        {image && downloadUrl && !previewFailed ? (
          <Image src={downloadUrl + "?apercu=1"} alt="" fill sizes="240px" unoptimized
            className="object-contain" onError={() => setPreviewFailed(true)} />
        ) : (
          <div className="flex flex-col items-center gap-1" aria-hidden="true">
            <Icon className="size-9" strokeWidth={1.5} />
            <span className="text-xs font-bold tracking-wide">{extension}</span>
          </div>
        )}
      </div>
      <div className="flex items-center gap-2 border-t px-3 py-2.5">
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 break-all text-sm font-medium leading-tight" title={piece.nom}>{piece.nom}</p>
          <p className="mt-1 text-xs text-muted-foreground">{status || formatFileSize(piece.taille)}</p>
        </div>
        {downloadUrl && <Download className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground" aria-hidden="true" />}
      </div>
    </>
  );
  return (
    <li className="min-w-0 overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm">
      {downloadUrl ? (
        <a href={downloadUrl} download={piece.nom} aria-label={`Télécharger ${piece.nom}`}
          className="group block h-full rounded-xl hover:bg-muted/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
          {content}
        </a>
      ) : content}
    </li>
  );
}
