// SPDX-License-Identifier: Apache-2.0
import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, readlink, readdir, readFile, realpath, rename, stat, unlink, writeFile } from 'node:fs/promises';
import { basename, dirname, isAbsolute, relative, sep, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// The Skill root is the directory above this script, wherever the caller stands.
const skillRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sha256 = value => createHash('sha256').update(value).digest('hex');
const canonical = value => `${JSON.stringify(sortKeys(value))}\n`;

function sortKeys(value) {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, sortKeys(value[key])]));
  }
  return value;
}

function fail(message) {
  throw new Error(message);
}

function isWithin(root, candidate) {
  const fromRoot = relative(root, candidate);
  return fromRoot === '' || (fromRoot !== '..' && !fromRoot.startsWith(`..${sep}`) && !isAbsolute(fromRoot));
}

async function prospectiveRealPath(path) {
  let current = resolve(path);
  const missing = [];
  for (;;) {
    try {
      return resolve(await realpath(current), ...missing.reverse());
    } catch (error) {
      if (error?.code !== 'ENOENT' && error?.code !== 'ENOTDIR') throw error;
      const parent = dirname(current);
      if (parent === current) throw error;
      missing.push(basename(current));
      current = parent;
    }
  }
}

async function outputRealPath(path) {
  let current = resolve(path);
  for (let links = 0; links < 40; links += 1) {
    try {
      const entry = await lstat(current);
      if (entry.isSymbolicLink()) {
        current = resolve(dirname(current), await readlink(current));
        continue;
      }
    } catch (error) {
      if (error?.code !== 'ENOENT' && error?.code !== 'ENOTDIR') throw error;
      return prospectiveRealPath(current);
    }
    return prospectiveRealPath(current);
  }
  fail('ARCHIVE_OUTPUT_SYMLINK_LOOP');
}

function parse(argv) {
  if (argv.length === 1 && argv[0] === '--check') return { check: true };
  if (argv.length === 2 && argv[0] === '--output' && argv[1] && !argv[1].startsWith('--')) {
    return { output: resolve(process.cwd(), argv[1]) };
  }
  fail('ARCHIVE_CLI_INVALID');
}

async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const paths = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const path = resolve(directory, entry.name);
    if (entry.isSymbolicLink() || (!entry.isFile() && !entry.isDirectory())) fail('ARCHIVE_ENTRY_INVALID');
    if (entry.isDirectory()) {
      paths.push(...await files(path));
    } else {
      paths.push(path);
    }
  }
  return paths;
}

const options = parse(process.argv.slice(2));
const realSkillRoot = await realpath(skillRoot);
const outputPath = options.output === undefined ? undefined : await outputRealPath(options.output);
if (outputPath !== undefined && isWithin(realSkillRoot, outputPath)) fail('ARCHIVE_OUTPUT_INSIDE_TREE');
const sourceFiles = await files(skillRoot);
if (outputPath !== undefined) {
  let outputStat;
  try {
    outputStat = await stat(outputPath, { bigint: true });
  } catch (error) {
    if (error?.code !== 'ENOENT' && error?.code !== 'ENOTDIR') throw error;
  }
  if (outputStat?.isFile()) {
    for (const file of sourceFiles) {
      const sourceStat = await stat(file, { bigint: true });
      if (sourceStat.dev === outputStat.dev && sourceStat.ino === outputStat.ino) fail('ARCHIVE_OUTPUT_INSIDE_TREE');
    }
  }
}
const entries = [];
for (const file of sourceFiles) {
  const content = await readFile(file);
  entries.push({
    contentBase64: content.toString('base64'),
    path: relative(skillRoot, file).replaceAll('\\', '/'),
    sha256: sha256(content),
    type: 'file',
  });
}
entries.sort((one, two) => one.path < two.path ? -1 : one.path > two.path ? 1 : 0);
if (!entries.some(entry => entry.path === 'SKILL.md')) fail('ARCHIVE_SKILL_MISSING');
const archive = canonical({ entries, schemaVersion: 'einzbern.mana-orchestrate.archive.v1' });
if (!options.check) {
  await mkdir(dirname(outputPath), { recursive: true });
  const temporary = resolve(dirname(outputPath), `.${basename(outputPath)}.${process.pid}.${randomUUID()}.tmp`);
  await writeFile(temporary, archive, { flag: 'wx', mode: 0o600 });
  try {
    await rename(temporary, outputPath);
  } finally {
    await unlink(temporary).catch(error => { if (error?.code !== 'ENOENT') throw error; });
  }
}
console.log(sha256(archive));
