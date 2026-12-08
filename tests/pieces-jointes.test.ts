import assert from "node:assert/strict";
import { test } from "node:test";
import { attachmentDisposition, readFileBytes, readFileName } from "../lib/piece-jointe-upload";
import { MAX_FILE_BYTES } from "../lib/pieces-jointes";

test("les noms accentués et les caractères réservés restent téléchargeables", () => {
  const name = 'Relevé (mars) 30% "signé".pdf';
  assert.equal(readFileName(encodeURIComponent(name)), name);
  const disposition = attachmentDisposition(name);
  const [fallback, encoded] = disposition.split("; filename*=UTF-8''");
  assert.match(fallback, /^attachment; filename="[^"]+"$/);
  assert.equal(decodeURIComponent(encoded), name);
});

test("les noms vides, chemins et en-têtes mal formés sont refusés", () => {
  for (const value of [null, "..", "%", "a%0Ab", "..%2Fdoc", "dossier%5Cdoc", "a".repeat(256)]) {
    assert.throws(() => readFileName(value), { status: 400 });
  }
});

test("les octets du fichier sont conservés et un fichier vide est signalé", async () => {
  const bytes = Uint8Array.of(0, 13, 10, 128, 255);
  const request = new Request("http://localhost", { method: "PUT", body: bytes });
  assert.deepEqual(await readFileBytes(request), Buffer.from(bytes));
  await assert.rejects(readFileBytes(new Request("http://localhost", { method: "PUT" })), { status: 400 });
});

test("la limite s’applique au flux même sans taille annoncée", async () => {
  const chunks = [new Uint8Array(MAX_FILE_BYTES), Uint8Array.of(1)];
  const body = new ReadableStream({ pull(controller) {
    const next = chunks.shift();
    if (next) controller.enqueue(next);
    else controller.close();
  } });
  const request = new Request("http://localhost", { method: "PUT", body, duplex: "half" } as RequestInit);
  assert.equal(request.headers.has("content-length"), false);
  await assert.rejects(readFileBytes(request), { status: 413 });
});
