-- CreateTable
CREATE TABLE "TrashEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "deletedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedBy" TEXT NOT NULL,
    "clientId" TEXT,
    "requeteId" TEXT,
    "factureId" TEXT,
    "contactId" TEXT,
    "contratId" TEXT,
    "baseId" TEXT,
    "logicielId" TEXT,
    "interventionId" TEXT,
    "itemInterventionId" TEXT,
    "itemFactureId" TEXT,
    "documentId" TEXT,
    "articleId" TEXT,
    "videoId" TEXT,
    CONSTRAINT "TrashEntry_one_target" CHECK (
        ("clientId" IS NOT NULL) + ("requeteId" IS NOT NULL) + ("factureId" IS NOT NULL) +
        ("contactId" IS NOT NULL) + ("contratId" IS NOT NULL) + ("baseId" IS NOT NULL) +
        ("logicielId" IS NOT NULL) + ("interventionId" IS NOT NULL) + ("itemInterventionId" IS NOT NULL) +
        ("itemFactureId" IS NOT NULL) + ("documentId" IS NOT NULL) + ("articleId" IS NOT NULL) +
        ("videoId" IS NOT NULL) = 1
    ),
    CONSTRAINT "TrashEntry_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "TrashEntry_requeteId_fkey" FOREIGN KEY ("requeteId") REFERENCES "Requete" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "TrashEntry_factureId_fkey" FOREIGN KEY ("factureId") REFERENCES "Facture" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "TrashEntry_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "Contact" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "TrashEntry_contratId_fkey" FOREIGN KEY ("contratId") REFERENCES "Contrat" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "TrashEntry_baseId_fkey" FOREIGN KEY ("baseId") REFERENCES "Base" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "TrashEntry_logicielId_fkey" FOREIGN KEY ("logicielId") REFERENCES "Logiciel" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "TrashEntry_interventionId_fkey" FOREIGN KEY ("interventionId") REFERENCES "Intervention" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "TrashEntry_itemInterventionId_fkey" FOREIGN KEY ("itemInterventionId") REFERENCES "ItemIntervention" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "TrashEntry_itemFactureId_fkey" FOREIGN KEY ("itemFactureId") REFERENCES "ItemFacture" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "TrashEntry_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "TrashEntry_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "Article" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "TrashEntry_videoId_fkey" FOREIGN KEY ("videoId") REFERENCES "Video" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "TrashEntry_clientId_key" ON "TrashEntry"("clientId");

-- CreateIndex
CREATE UNIQUE INDEX "TrashEntry_requeteId_key" ON "TrashEntry"("requeteId");

-- CreateIndex
CREATE UNIQUE INDEX "TrashEntry_factureId_key" ON "TrashEntry"("factureId");

-- CreateIndex
CREATE UNIQUE INDEX "TrashEntry_contactId_key" ON "TrashEntry"("contactId");

-- CreateIndex
CREATE UNIQUE INDEX "TrashEntry_contratId_key" ON "TrashEntry"("contratId");

-- CreateIndex
CREATE UNIQUE INDEX "TrashEntry_baseId_key" ON "TrashEntry"("baseId");

-- CreateIndex
CREATE UNIQUE INDEX "TrashEntry_logicielId_key" ON "TrashEntry"("logicielId");

-- CreateIndex
CREATE UNIQUE INDEX "TrashEntry_interventionId_key" ON "TrashEntry"("interventionId");

-- CreateIndex
CREATE UNIQUE INDEX "TrashEntry_itemInterventionId_key" ON "TrashEntry"("itemInterventionId");

-- CreateIndex
CREATE UNIQUE INDEX "TrashEntry_itemFactureId_key" ON "TrashEntry"("itemFactureId");

-- CreateIndex
CREATE UNIQUE INDEX "TrashEntry_documentId_key" ON "TrashEntry"("documentId");

-- CreateIndex
CREATE UNIQUE INDEX "TrashEntry_articleId_key" ON "TrashEntry"("articleId");

-- CreateIndex
CREATE UNIQUE INDEX "TrashEntry_videoId_key" ON "TrashEntry"("videoId");

-- CreateIndex
CREATE INDEX "TrashEntry_deletedAt_idx" ON "TrashEntry"("deletedAt");
