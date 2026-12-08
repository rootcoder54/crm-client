export type PieceJointe = { id: string; nom: string; taille: number };

export const MAX_FILE_MIB = 10;
export const MAX_FILE_BYTES = MAX_FILE_MIB * 1024 * 1024;

export function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} octets`;
  const inMiB = bytes >= 1024 * 1024;
  const size = bytes / (inMiB ? 1024 * 1024 : 1024);
  return `${size.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} ${inMiB ? "Mo" : "Ko"}`;
}
