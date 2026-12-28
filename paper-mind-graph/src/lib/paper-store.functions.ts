import { createServerFn } from "@tanstack/react-start";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import type { PaperAnalysis, PaperRecord } from "./analysis";

type SavePaperInput = { ownerKey: string; title: string; fileName: string; pageCount: number; paperText: string; analysis: PaperAnalysis };
const STORE_DIR = join(process.cwd(), "data");
const STORE_FILE = join(STORE_DIR, "papers.json");
function validOwnerKey(value: unknown): string {
  if (typeof value !== "string" || !/^[a-zA-Z0-9_-]{32,128}$/.test(value)) throw new Error("This browser session is invalid. Refresh the page and try again.");
  return value;
}
function validId(value: unknown): string {
  if (typeof value !== "string" || !/^[0-9a-f-]{36}$/i.test(value)) throw new Error("Invalid paper id.");
  return value;
}
async function readStore(): Promise<PaperRecord[]> {
  await mkdir(STORE_DIR, { recursive: true });
  try { return JSON.parse(await readFile(STORE_FILE, "utf8")) as PaperRecord[]; }
  catch { return []; }
}
async function writeStore(rows: PaperRecord[]) {
  await mkdir(STORE_DIR, { recursive: true });
  await writeFile(STORE_FILE, JSON.stringify(rows, null, 2), "utf8");
}
export const savePaper = createServerFn({ method: "POST" }).inputValidator((input: SavePaperInput) => {
  if (!input || typeof input.paperText !== "string" || input.paperText.length < 80) throw new Error("Paper text is too short to save.");
  if (input.paperText.length > 400_000) throw new Error("Paper text is too large.");
  return { ...input, ownerKey: validOwnerKey(input.ownerKey), title: String(input.title || "Untitled paper").slice(0, 500), fileName: String(input.fileName || "").slice(0, 300), pageCount: Math.max(0, Math.trunc(Number(input.pageCount) || 0)) };
}).handler(async ({ data }): Promise<{ id: string }> => {
  const rows = await readStore(); const id = randomUUID();
  rows.unshift({ id, owner_key: data.ownerKey, title: data.title, file_name: data.fileName, page_count: data.pageCount, paper_text: data.paperText, analysis: data.analysis, created_at: new Date().toISOString() } as PaperRecord);
  await writeStore(rows); return { id };
});
export const listPapers = createServerFn({ method: "POST" }).inputValidator((input: { ownerKey: string }) => ({ ownerKey: validOwnerKey(input?.ownerKey) })).handler(async ({ data }) => {
  return (await readStore()).filter((row) => (row as PaperRecord & { owner_key: string }).owner_key === data.ownerKey).slice(0, 30).map(({ id, title, file_name, page_count, created_at }) => ({ id, title, file_name, page_count, created_at }));
});
export const getPaper = createServerFn({ method: "POST" }).inputValidator((input: { id: string; ownerKey: string }) => ({ id: validId(input?.id), ownerKey: validOwnerKey(input?.ownerKey) })).handler(async ({ data }) => {
  const row = (await readStore()).find((item) => item.id === data.id && (item as PaperRecord & { owner_key: string }).owner_key === data.ownerKey);
  if (!row) throw new Error("This analysis is not available in this browser."); return row;
});
export const deletePaper = createServerFn({ method: "POST" }).inputValidator((input: { id: string; ownerKey: string }) => ({ id: validId(input?.id), ownerKey: validOwnerKey(input?.ownerKey) })).handler(async ({ data }) => {
  const rows = await readStore(); const next = rows.filter((item) => !(item.id === data.id && (item as PaperRecord & { owner_key: string }).owner_key === data.ownerKey));
  await writeStore(next); return { ok: true };
});
