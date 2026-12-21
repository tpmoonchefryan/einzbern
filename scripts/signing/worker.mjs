// SPDX-License-Identifier: Apache-2.0

import { audience, encoder, origin, signingPath, statementBytes } from "../../skill/mana-orchestrate/scripts/release-statement.mjs";

const repository = "tpmoonchefryan/einzbern";
const issuer = "https://token.actions.githubusercontent.com";
const job = "official-signing";
const workflow = repository + "/.github/workflows/official-signing.yml@refs/heads/main";
const curve = { name: "ECDSA", namedCurve: "P-256" };
const signAlgorithm = { name: "ECDSA", hash: "SHA-256" };
const decoder = new TextDecoder("utf-8", { fatal: true });

function bytesFromBase64(value) {
  return Uint8Array.from(atob(value.replaceAll("-", "+").replaceAll("_", "/")), c => c.charCodeAt(0));
}

function requireValid(condition) {
  if (!condition) throw new Error("REJECTED");
}

async function readJson(stream, limit) {
  const reader = stream.getReader();
  const bytes = new Uint8Array(limit);
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    if (size + value.length > limit) {
      await reader.cancel();
      throw new Error("TOO_LARGE");
    }
    bytes.set(value, size);
    size += value.length;
  }
  return JSON.parse(decoder.decode(bytes.subarray(0, size)));
}

async function authorize(token, statement) {
  requireValid(token.length <= 16384 && /^[\w-]+\.[\w-]+\.[\w-]+$/u.test(token));
  const [head, body, signature] = token.split(".");
  const header = JSON.parse(decoder.decode(bytesFromBase64(head)));
  const claims = JSON.parse(decoder.decode(bytesFromBase64(body)));
  const now = Math.floor(Date.now() / 1000);
  requireValid(header.alg === "RS256" && typeof header.kid === "string" && !header.crit &&
    !header.jku && !header.jwk && !header.x5u && header.b64 === undefined);
  requireValid(claims.iss === issuer && claims.aud === await audience(statement) &&
    claims.repository === repository && claims.repository_id === "1297123276" &&
    claims.repository_owner_id === "253097889" && claims.actor_id === "253097889" &&
    claims.runner_environment === "github-hosted" && claims.event_name === "workflow_dispatch" &&
    claims.environment === job && claims.ref === "refs/heads/main" && claims.ref_type === "branch" &&
    claims.workflow_ref === workflow && claims.workflow_sha === statement.commit &&
    claims.sha === statement.commit && (!claims.job_workflow_ref || claims.job_workflow_ref === workflow) &&
    (!claims.job_workflow_sha || claims.job_workflow_sha === statement.commit) &&
    typeof claims.sub === "string" && claims.sub.endsWith(":environment:" + job));
  requireValid([claims.iat, claims.exp, claims.nbf].every(Number.isSafeInteger) &&
    claims.exp > now && claims.nbf <= now + 30 && claims.iat <= now + 30 &&
    claims.iat >= now - 600 && claims.exp > claims.iat && claims.exp - claims.iat <= 900);

  // Only this fixed issuer is queried. Never follow key locations from JWT headers.
  const keys = await fetch(issuer + "/.well-known/jwks", {
    redirect: "error", signal: AbortSignal.timeout(5000), cf: { cacheTtl: 300, cacheEverything: true },
  });
  requireValid(keys.ok);
  const jwks = await readJson(keys.body, 65536);
  const matches = jwks.keys.filter(k => k.kid === header.kid && k.kty === "RSA" &&
    (!k.alg || k.alg === "RS256") && (!k.use || k.use === "sig"));
  requireValid(matches.length === 1);
  const algorithm = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
  const key = await crypto.subtle.importKey("jwk", matches[0], algorithm, false, ["verify"]);
  requireValid(await crypto.subtle.verify(algorithm, key, bytesFromBase64(signature), encoder.encode(head + "." + body)));
}

async function sign(env, bytes) {
  const key = await crypto.subtle.importKey("pkcs8", bytesFromBase64(env.SIGNING_PKCS8), curve, false, ["sign"]);
  const signature = await crypto.subtle.sign(signAlgorithm, key, bytes);
  return btoa(String.fromCharCode(...new Uint8Array(signature)));
}

function respond(data, status = 200) {
  return Response.json(data, { status, headers: {
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    "content-security-policy": "default-src 'none'; frame-ancestors 'none'",
  } });
}

export default {
  fetch: async (request, env) => {
    const url = new URL(request.url);
    if (url.origin !== origin || url.search) return respond({ error: "NOT_FOUND" }, 404);
    if (request.method === "GET" && url.pathname === "/healthz") {
      return respond({ service: "tcrn-sign", keyId: env.KEY_ID, ready: Boolean(env.SIGNING_PKCS8) });
    }
    if (request.method === "GET" && url.pathname === "/v1/public-key") {
      // Fixed, domain-separated possession proof. No request data enters it.
      const proof = "tcrn.key-check.v1\n" + origin + "\n" + env.PUBLIC_SPKI;
      return respond({ keyId: env.KEY_ID, algorithm: "ES256", spki: env.PUBLIC_SPKI,
        proof: await sign(env, encoder.encode(proof)) });
    }
    if (url.pathname !== signingPath) return respond({ error: "NOT_FOUND" }, 404);
    if (request.method !== "POST") return respond({ error: "METHOD" }, 405);
    const authorization = request.headers.get("authorization");
    if (!authorization?.startsWith("Bearer ")) return respond({ error: "UNAUTHORIZED" }, 401);
    if (request.headers.get("content-type") !== "application/json" || !request.body ||
        Number(request.headers.get("content-length")) > 2048) return respond({ error: "BAD_REQUEST" }, 400);

    let statement;
    try {
      statement = await readJson(request.body, 2048);
      await authorize(authorization.slice(7), statement);
    } catch {
      return respond({ error: "FORBIDDEN" }, 403);
    }
    const signature = await sign(env, statementBytes(statement));
    console.log(JSON.stringify({ event: "release_signed", keyId: env.KEY_ID, commit: statement.commit, version: statement.version }));
    return respond({ keyId: env.KEY_ID, statement, signature });
  },
};
