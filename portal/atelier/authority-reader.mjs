// SPDX-License-Identifier: Apache-2.0

export const officialStorybookIndex = "https://design.tcrn-platform.com/storybook/index.json";
export const officialStorybookRead = "/api/design-authority/index";

export function summarizeStorybookIndex(document, url) {
  if (!Number.isSafeInteger(document?.v) || typeof document.entries !== "object" || Array.isArray(document.entries)
    || !Object.keys(document.entries ?? {}).length) throw new Error("DESIGN_AUTHORITY_INDEX_INVALID");
  return { indexVersion: document.v, entryCount: Object.keys(document.entries).length, docsUrl: new URL("./", url).href };
}

// Called only from Atelier's user-triggered design authority form.
export async function publishedIndex(value, read) {
  const origin = new URL(value);
  if (origin.protocol !== "https:" || origin.username || origin.password) throw new Error("DESIGN_AUTHORITY_URL_INVALID");
  const url = origin.pathname.endsWith("/index.json") ? origin : new URL("storybook/index.json", origin.origin + "/");
  if (url.href === officialStorybookIndex && typeof read === "function") return read(officialStorybookRead);
  const response = await fetch(url, {
    credentials: "omit",
    redirect: "error",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(7000),
  });
  if (!response.ok) throw new Error("DESIGN_AUTHORITY_HTTP_FAILED");
  return summarizeStorybookIndex(await response.json(), url);
}
