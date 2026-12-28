const STORAGE_KEY = "paper-mind-graph-owner-key";

export function getOwnerKey(): string {
  if (typeof window === "undefined") return "";

  const existing = window.localStorage.getItem(STORAGE_KEY);
  if (existing && /^[a-zA-Z0-9_-]{32,128}$/.test(existing)) return existing;

  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const key = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  window.localStorage.setItem(STORAGE_KEY, key);
  return key;
}