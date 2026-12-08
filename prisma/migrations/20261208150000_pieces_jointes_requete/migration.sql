CREATE TABLE "PieceJointeRequete" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "requeteId" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "taille" INTEGER NOT NULL,
    "fichier" BLOB NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PieceJointeRequete_requeteId_fkey" FOREIGN KEY ("requeteId") REFERENCES "Requete" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "PieceJointeRequete_requeteId_createdAt_idx" ON "PieceJointeRequete"("requeteId", "createdAt");
