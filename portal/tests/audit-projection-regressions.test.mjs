// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { canonicalJson } from "../../scripts/lib/canonical-json.mjs";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";
const server = await readFile(new URL("../portal.mjs", import.meta.url), "utf8");
function declaration(source, name) {
  const parsed = ts.createSourceFile("source.js", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  let found;
  const visit = node => {
    if (ts.isFunctionDeclaration(node) && node.name?.text === name) found = node.getText(parsed);
    if (ts.isVariableDeclaration(node) && node.name.getText(parsed) === name) found = `const ${node.getText(parsed)};`;
    ts.forEachChild(node, visit);
  };
  visit(parsed); assert.ok(found, name); return found;
}
function extract(source, name, bindings) {
  bindings = { canonicalJson, createHash, ...bindings };
  return new Function(...Object.keys(bindings), `${declaration(source, name)}\nreturn ${name};`)(...Object.values(bindings));
}

test("knowledge inventory reads every page and refuses incomplete or changing inventories", async () => {
  const all = Array.from({length: 205}, (_, n) => ({id: `knowledge:${n}`}));
  const calls = [];
  const projection = extract(server, "knowledgeProjection", {
    currentLibrary: () => ({libraryPath: "/fixture"}), readInstant: () => "2026-10-18T00:00:00Z",
    cliResult: async args => { const offset = Number(args[args.indexOf('--offset') + 1]); calls.push(offset); return {ok:true, body:{total:all.length, records:all.slice(offset, offset+100)}}; },
  });
  const result = await projection(); assert.equal(result.ok,true); assert.equal(result.records.length,205); assert.deepEqual(calls,[0,100,200]);
  for (const body of [{total:2,records:[]},{total:2,records:[{id:'same'},{id:'same'}]}]) {
    const bad = extract(server, "knowledgeProjection", {currentLibrary:()=>({libraryPath:'/fixture'}),readInstant:()=>'',cliResult:async()=>({ok:true,body})});
    assert.equal((await bad()).ok,false);
  }
});
test("reconciliation consumes verified text only and never rereads the path", async () => {
  const project = { currentProseRoot: () => "/fixture", ambiguousProse: () => null, proseTarget: () => "/fixture/AGENTS.md" };
  const reconcile = extract(server, "reconcile", {
    ...project, settingsCatalog: async () => ({ settings: [{ key: "a.c" }] }), cli: async () => ({ variables: [] }),
    currentLibrary: () => ({ libraryPath: "/fixture" }), scopeArguments: () => [], PROSE_FILES: ["AGENTS.md"],
    readFile: () => assert.fail("unexpected second read"), KEY_PATTERN: /\b(a\.b)\b/gu,
  });
  for (const code of ["ENOENT", "EACCES", "EIO", "EISDIR", null]) {
    const read = extract(server, "agentsRead", { ...project, readProse: async () => {
      if (code) throw Object.assign(new Error("PRIVATE"), { code });
      return "a.b";
    } });
    const source = await read("AGENTS.md");
    assert.equal(source.status, !code || code === "ENOENT" ? 200 : 500);
    assert.ok(!JSON.stringify(source).includes("PRIVATE"));
    if (!source.body.ok) continue;
    const result = await reconcile("/fixture", source.body.text);
    assert.equal(result.ok, code === "ENOENT");
    assert.equal(result.mismatchCount, code ? 0 : 1);
  }
});
test("Portal gate projection shares strict shape and nanosecond ordering with engine",async()=>{
 const {isGateRunRecord,compareGateRuns}=await import('../../scripts/lib/gate-run.mjs');
 const admit=extract(server,'isGateRun',{isGateRunRecord});
 const libraryId='library:'+'a'.repeat(24);
 const run={schemaVersion:'einzbern.gate-run.v1',libraryId,runId:'z-old',at:'2026-10-18T00:00:00.000000001Z',release:false,base:null,workIds:[],treeDigest:'tree',declarationsDigest:'declarations',trees:[],gates:[],reds:[]};
 assert.equal(admit(run,libraryId,null),true);
 for(const key of ['release','base','workIds','trees']) {const bad={...run};delete bad[key];assert.equal(admit(bad,libraryId,null),false,key);}
 const gate={name:'gate',ok:true,required:true,root:'.',exitCode:0,signal:null,timedOut:false,outputFile:'fixture.log',outputBytes:0,truncated:false,matched:[],matchedWorkIds:[]};
 assert.equal(admit({...run,gates:[gate]},libraryId,null),true);
 for(const key of ['root','exitCode']) {const bad={...gate};delete bad[key];assert.equal(admit({...run,gates:[bad]},libraryId,null),false,key);}
 const newer={...run,runId:'a-new',at:'2026-10-18T00:00:00.000000002Z'};assert.ok(compareGateRuns(newer,run)<0);
 const project=extract(server,'latestGateRunProjection',{currentLibrary:()=>({libraryId,configurationProjectId:null}),cachePath:id=>{assert.equal(id,libraryId);return '/fixture';},join:(...parts)=>parts.join('/'),readdir:async()=>['old.json','new.json','bad.json'].map(name=>({name,isFile:()=>true})),readFile:async path=>JSON.stringify(path.endsWith('new.json')?newer:path.endsWith('old.json')?run:{...newer,release:undefined}),isGateRun:admit,compareGateRuns});
 assert.equal((await project()).run.runId,'a-new');
});

test("knowledge store disappearance after a page is not a green prefix",async()=>{
 let calls=0;
 const project=extract(server,'knowledgeProjection',{currentLibrary:()=>({libraryPath:'/fixture'}),readInstant:()=>'',cliResult:async()=>++calls===1?{ok:true,body:{total:2,records:[{id:'first'}]}}:{ok:true,body:{knowledgeStore:'absent',records:[],total:0}}});
 const result=await project();assert.equal(result.ok,false);assert.deepEqual(result.records,[]);assert.equal(calls,2);
});
