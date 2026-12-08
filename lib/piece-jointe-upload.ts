import { MAX_FILE_BYTES, MAX_FILE_MIB } from "./pieces-jointes";

export class AttachmentError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export function readFileName(header: string | null) {
  let name: string;
  try {
    name = decodeURIComponent(header ?? "").trim();
  } catch {
    throw new AttachmentError("Nom de fichier invalide.", 400);
  }
  if (!name || name.length > 255 || name === "." || name === ".." || /[\\/\p{Cc}]/u.test(name)) {
    throw new AttachmentError("Nom de fichier invalide.", 400);
  }
  return name;
}

export function attachmentDisposition(name: string) {
  const fallback = name.replace(/[^a-zA-Z0-9._ -]/g, "_");
  const encoded = encodeURIComponent(name).replace(/['()*]/g, (c) =>
    "%" + c.charCodeAt(0).toString(16).toUpperCase(),
  );
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}

export async function readFileBytes(request: Request) {
  const tooLarge = () => new AttachmentError(`Le fichier dépasse ${MAX_FILE_MIB} Mo.`, 413);
  if (Number(request.headers.get("content-length")) > MAX_FILE_BYTES) throw tooLarge();
  if (!request.body) throw new AttachmentError("Le fichier est vide.", 400);

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_FILE_BYTES) {
        await reader.cancel();
        throw tooLarge();
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  if (!size) throw new AttachmentError("Le fichier est vide.", 400);
  return Buffer.concat(chunks, size);
}
