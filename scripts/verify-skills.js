'use strict';
// Read only local, unfiltered Git objects. Never load code from the skill sources.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const lock = require('../docs/ai/SKILLS.lock.json');

const [trail, openai, installed] = process.argv.slice(2);
if (!trail || !openai || process.argv.length > 5) {
  console.error('Usage: node scripts/verify-skills.js TRAIL_GIT OPENAI_GIT [LOCAL_SKILLS]');
  process.exit(2);
}
const repos = new Map([
  ['https://github.com/trailofbits/skills', trail],
  ['https://github.com/openai/skills', openai],
]);
const seen = new Set();

function blobId(bytes) {
  return createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
}

function checkScope(source, files, scope) {
  const { repository, commit } = source;
  const dir = repos.get(repository);
  assert(dir, 'Unknown upstream repository');
  assert.match(commit, /^[0-9a-f]{40}$/);
  assert.match(scope, /^[a-zA-Z0-9_.\/-]+$/);
  const git = (...args) => execFileSync('git', ['--no-replace-objects', '-C', dir, ...args], {
    env: { ...process.env, GIT_NO_LAZY_FETCH: '1', GIT_LITERAL_PATHSPECS: '1' },
  });
  const expected = new Map(files.map(f => [f.path, f.git_blob_sha]));
  assert.equal(expected.size, files.length, 'Duplicate path in ' + scope);
  const tree = git('ls-tree', '-rz', commit, '--', scope).toString().split('\0').filter(Boolean);
  assert.equal(tree.length, expected.size, 'Scope size changed in ' + scope);
  for (const entry of tree) {
    const row = /^100(?:644|755) blob ([a-f0-9]{40})\t(.+)$/.exec(entry);
    assert(row, 'Expected a regular Git file in ' + scope);
    const [, sha, name] = row;
    assert.equal(sha, expected.get(name), name);
    assert.equal(blobId(git('cat-file', 'blob', sha)), sha, name);
    const id = repository + '/' + name;
    assert(!seen.has(id), 'Overlapping scope for ' + name);
    seen.add(id);
  }
  if (source.name) {
    assert.equal(expected.get(source.path + '/SKILL.md'), source.skill_blob_sha, source.name);
    if (installed && source.installed) checkLocal(source, expected);
  }
}

function checkLocal(source, expected) {
  assert.match(source.name, /^[a-z0-9-]+$/);
  assert.equal(source.path, source.scope, 'Only standalone skills can be installed here');
  const root = path.join(installed, source.name);
  assert(fs.lstatSync(root).isDirectory(), root);
  const found = new Map();
  function walk(dir) {
    for (const file of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, file.name);
      if (file.isDirectory()) walk(full);
      else {
        assert(file.isFile(), 'Unexpected entry ' + full);
        const relative = path.relative(root, full).split(path.sep).join('/');
        found.set(source.path + '/' + relative, blobId(fs.readFileSync(full)));
      }
    }
  }
  walk(root);
  assert.deepEqual(found, expected, 'Local files differ for ' + source.name);
  console.log('Local copy verified for ' + source.name);
}

assert.equal(lock.project, 'RAVA');
assert.equal(new Set(lock.sources.map(s => s.name)).size, lock.sources.length);
assert.deepEqual(lock.sources.filter(s => s.installed).map(s => s.name).sort(),
  [...lock.verification.installed_in_checkout].sort());
for (const source of lock.sources) checkScope(source, source.files, source.scope);
for (const license of lock.repository_licenses) checkScope(license, [license], license.path);
assert.equal(seen.size, lock.verified_source_files);
console.log('Verified ' + lock.sources.length + ' locked skills and ' + seen.size + ' upstream files.');
