// SPDX-License-Identifier: Apache-2.0
const textHeader = (data) => JSON.stringify(data).replace(/[^\x00-\x7f]/gu, (text) => {
  let escaped = "";
  for (let index = 0; index < text.length; index++) escaped += "\\u" + text.charCodeAt(index).toString(16).padStart(4, "0");
  return escaped;
});

export const queryPath = (path, fields) => {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(fields)) if (value !== undefined && value !== null && value !== "") query.set(key, String(value));
  const encoded = query.toString();
  return encoded ? path + "?" + encoded : path;
};

const targetOf = ({ library, epoch }) => ({
  epoch, libraryId: library?.libraryId ?? null, projectId: library?.configurationProjectId ?? null, projectPath: library?.projectPath ?? null,
});

const sameScope = (first, second) =>
  first?.libraryId === second?.libraryId && (first?.projectId ?? null) === (second?.projectId ?? null)
  && (first?.projectPath === undefined || first.projectPath === second?.projectPath);

export class AtelierError extends Error {
  constructor(reasonCode, result, status) {
    super(reasonCode);
    this.name = "AtelierError";
    this.reasonCode = reasonCode;
    this.result = result;
    this.status = status;
  }
}

/** Bind each read and write to the visible selection, including the configuration epoch. */
export function openAtelier(boot, transport = globalThis.fetch) {
  let selection = { library: boot.library, epoch: boot.epoch, proseRoot: boot.proseRoot, outputBindingStatus: boot.outputBindingStatus };
  let confirmedDirectory = { libraries: boot.libraries ?? [], selected: boot.library, epoch: boot.epoch };
  let directorySequence = 0;
  let switchInFlight = false;
  function adoptDirectory(directory) {
    if (directory !== confirmedDirectory || directory.epoch < selection.epoch) return false;
    selection = { library: directory.selected, epoch: directory.epoch, proseRoot: directory.proseRoot };
    return true;
  }
  async function call(path, { method = "GET", body, signal, switchTarget = false, retry = true } = {}) {
    if (!path.startsWith("/api/")) throw new TypeError("Atelier requires a local API path");
    const directoryRead = method === "GET" && path === "/api/libraries";
    const sequence = directoryRead ? ++directorySequence : null;
    const target = targetOf(selection);
    const headers = {
      "x-portal-token": boot.token,
      "x-configuration-target": textHeader(target),
    };
    if (body !== undefined) headers["content-type"] = "application/json";
    let response;
    let result;
    try {
      response = await transport(path, { method, headers, signal, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
      result = await response.json();
    } catch (error) {
      if (error.name === "AbortError") throw error;
      throw new AtelierError(method === "GET" ? "ATELIER_READ_FAILED" : "ATELIER_RESPONSE_UNKNOWN", null);
    }
    if (result === null || typeof result !== "object" || Array.isArray(result)) {
      throw new AtelierError("ATELIER_INVALID_RESPONSE", null, response.status);
    }
    if (directoryRead && response.ok && result.ok === true && Number.isSafeInteger(result.epoch)) {
      if (sequence !== directorySequence || result.epoch < selection.epoch) {
        throw new AtelierError("ATELIER_STALE_SELECTION", null, response.status);
      }
      if (result.catalogStatus?.ok === false) return { ...confirmedDirectory, catalogStatus: result.catalogStatus };
      if (!Array.isArray(result.libraries) || !Object.hasOwn(result, "selected")) {
        throw new AtelierError("ATELIER_INVALID_RESPONSE", result, response.status);
      }
      confirmedDirectory = result;
      return result;
    }
    const latest = targetOf(selection);
    if (retry && !response.ok && method === "GET" && result.reasonCode === "PORTAL_CONFIGURATION_TARGET_CHANGED"
        && sameScope(target, latest) && sameScope(result.target, latest)
        && Number.isSafeInteger(result.target?.epoch) && result.target.epoch > target.epoch
        && result.target.epoch >= latest.epoch) {
      selection = { ...selection, epoch: result.target.epoch };
      return call(path, { signal, retry: false });
    }
    if (!response.ok) throw new AtelierError(result.reasonCode ?? "ATELIER_REQUEST_REFUSED", result, response.status);
    if (switchTarget) {
      if (result.ok !== true || typeof result.library?.libraryId !== "string" || !Number.isSafeInteger(result.epoch)) {
        throw new AtelierError("ATELIER_INVALID_RESPONSE", result, response.status);
      }
      if (path === "/api/library") {
        const directory = await call("/api/libraries");
        const current = targetOf({ library: directory.selected, epoch: directory.epoch });
        if (directory.catalogStatus?.ok !== true || directory.epoch < result.epoch || !sameScope(targetOf(result), current) || !adoptDirectory(directory)) {
          const reason = directory.catalogStatus?.ok === false ? directory.catalogStatus.reasonCode : "ATELIER_STALE_SELECTION";
          throw new AtelierError(reason, directory, response.status);
        }
        selection = { ...selection, outputBindingStatus: result.outputBindingStatus };
        return { ...result, library: directory.selected, epoch: directory.epoch };
      }
      selection = { library: result.library, epoch: result.epoch, proseRoot: result.proseRoot, outputBindingStatus: result.outputBindingStatus };
      return result;
    }
    if (!sameScope(target, targetOf(selection))) throw new AtelierError("ATELIER_STALE_SELECTION", null, response.status);
    const servedHeader = response.headers.get("x-portal-served-target");
    if (servedHeader) {
      let served;
      try { served = JSON.parse(servedHeader); }
      catch { throw new AtelierError("ATELIER_INVALID_RESPONSE", result, response.status); }
      const latest = targetOf(selection);
      if (!sameScope(served, latest) || served.epoch < latest.epoch) throw new AtelierError("ATELIER_STALE_SELECTION", null, response.status);
      if (Number.isSafeInteger(served.epoch) && served.epoch > latest.epoch) selection = { ...selection, epoch: served.epoch };
    }
    return result;
  }
  return {
    get selection() { return selection; },
    get registryStatus() { return boot.registryStatus; },
    get actor() { return boot.actor; },
    get defaults() { return boot.machineDefaults; },
    adoptDirectory,
    read(path, signal) { return call(path, { signal }); },
    async write(path, body, method = "POST") {
      if (switchInFlight) throw new AtelierError("ATELIER_STALE_SELECTION", null);
      const result = await call(path, { method, body });
      if (result.ok === false) throw new AtelierError(result.reasonCode ?? "ATELIER_REQUEST_REFUSED", result);
      return result;
    },
    async select(path, body) {
      if (switchInFlight) throw new AtelierError("ATELIER_STALE_SELECTION", null);
      switchInFlight = true;
      try { return await call(path, { method: "POST", body, switchTarget: true }); }
      finally { switchInFlight = false; }
    },
  };
}
