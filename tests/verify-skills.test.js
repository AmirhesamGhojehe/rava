'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Exercise the real CLI with a synthetic lock beside a disposable copy of the
// script. Neither the published lock nor installed skills are touched.
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rava skills '));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const home = path.join(root, 'home');
  fs.mkdirSync(home);
  // Exclude inherited Git config, repository overrides, credentials and hooks.
  // Git is prohibited from using any transport, including lazy object fetches.
  const env = {
    PATH: process.env.PATH,
    HOME: home,
    USERPROFILE: home,
    XDG_CONFIG_HOME: home,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: path.join(home, 'gitconfig'),
    GIT_ALLOW_PROTOCOL: '',
    GIT_NO_LAZY_FETCH: '1',
    GIT_TERMINAL_PROMPT: '0',
    GIT_AUTHOR_NAME: 'Fixture',
    GIT_AUTHOR_EMAIL: 'fixture@example.invalid',
    GIT_COMMITTER_NAME: 'Fixture',
    GIT_COMMITTER_EMAIL: 'fixture@example.invalid',
    LC_ALL: 'C',
  };
  if (process.platform === 'win32') {
    env.SystemRoot = process.env.SystemRoot;
    env.TEMP = root;
    env.TMP = root;
  }
  const git = (repo, ...args) => execFileSync(
    'git', ['-C', repo, ...args], { cwd: root, env, encoding: 'utf8' }
  ).trim();
  function write(file, content) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
  }
  function init(repo) {
    fs.mkdirSync(repo);
    git(repo, 'init', '--quiet', '--object-format=sha1', '--template=');
    git(repo, 'config', 'core.autocrlf', 'false');
    assert.equal(git(repo, 'remote'), '');
  }
  function commit(repo) {
    git(repo, 'add', '-A');
    return commitIndex(repo);
  }
  function commitIndex(repo) {
    git(repo, 'commit', '--quiet', '-m', 'Fixture snapshot');
    return git(repo, 'rev-parse', 'HEAD');
  }
  const trail = path.join(root, 'trail');
  const openai = path.join(root, 'openai');
  init(trail);
  init(openai);
  const scope = 'plugins/fixture/skills/fixture';
  const refScope = 'skills/reference';
  const skillFile = scope + '/SKILL.md';
  const supportFile = scope + '/support/data.bin';
  write(path.join(trail, skillFile), '# Fixture skill\n');
  write(path.join(trail, supportFile), Buffer.from([0, 255, 13, 10, 128]));
  write(path.join(trail, 'LICENSE'), 'Synthetic notice\n');
  write(path.join(trail, 'outside.txt'), 'Outside the locked scope\n');
  write(path.join(openai, refScope, 'SKILL.md'), '# Reference skill\n');
  const trailCommit = commit(trail);
  const openaiCommit = commit(openai);
  const blob = (repo, revision, file) => git(repo, 'rev-parse', revision + ':' + file);
  const file = (repo, revision, name) => ({
    path: name, git_blob_sha: blob(repo, revision, name)
  });
  const source = {
    name: 'fixture',
    repository: 'https://github.com/trailofbits/skills',
    commit: trailCommit,
    path: scope,
    scope,
    files: [file(trail, trailCommit, skillFile), file(trail, trailCommit, supportFile)],
    skill_blob_sha: blob(trail, trailCommit, skillFile),
    installed: true,
  };
  const reference = {
    name: 'reference',
    repository: 'https://github.com/openai/skills',
    commit: openaiCommit,
    path: refScope,
    scope: refScope,
    files: [file(openai, openaiCommit, refScope + '/SKILL.md')],
    skill_blob_sha: blob(openai, openaiCommit, refScope + '/SKILL.md'),
    installed: false,
  };
  const lock = {
    schema_version: 1,
    project: 'RAVA',
    sources: [source, reference],
    repository_licenses: [{
      repository: source.repository, commit: trailCommit,
      ...file(trail, trailCommit, 'LICENSE')
    }],
    verification: { installed_in_checkout: ['fixture'] },
    verified_source_files: 4,
  };
  const installed = path.join(root, 'local skills');
  const local = path.join(installed, source.name);
  fs.mkdirSync(installed);
  fs.cpSync(path.join(trail, scope), local, { recursive: true });
  const script = path.join(root, 'scripts', 'verify-skills.js');
  const lockFile = path.join(root, 'docs', 'ai', 'SKILLS.lock.json');
  write(script, fs.readFileSync(require.resolve('../scripts/verify-skills.js')));

  function run({ checkLocal = true, json = JSON.stringify(lock), args } = {}) {
    write(lockFile, json);
    const result = spawnSync(process.execPath, [
      script, ...(args || [trail, openai, ...(checkLocal ? [installed] : [])])
    ], { cwd: root, env, encoding: 'utf8', timeout: 10_000 });
    assert.ifError(result.error);
    assert.equal(result.signal, null);
    return result;
  }
  function pinLatest() {
    // Change the revision without changing the saved file hashes or path set.
    const revision = commit(trail);
    source.commit = revision;
    lock.repository_licenses[0].commit = revision;
  }
  return {
    lock, source, reference, trail, scope, skillFile, supportFile, local,
    installed, root, git, write, run, pinLatest, commitIndex
  };
}

function passes(result, local = true) {
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.equal(result.stdout.trim(), [
    ...(local ? ['Local copy verified for fixture'] : []),
    'Verified 2 locked skills and 4 upstream files.'
  ].join('\n'));
}

function rejects(result, diagnostic, status = 1) {
  assert.equal(result.status, status, result.stdout + result.stderr);
  assert.match(result.stderr, diagnostic);
  assert.doesNotMatch(result.stdout, /Verified \d+ locked skills/);
}

test('verify-skills accepts both local Git repositories and the installed copy', t => {
  passes(fixture(t).run());
});

test('verify-skills accepts upstream-only verification without a local copy', t => {
  const f = fixture(t);
  fs.rmSync(f.installed, { recursive: true });
  passes(f.run({ checkLocal: false }), false);
});

test('verify-skills uses the pinned tree despite working-tree changes and a newer commit', t => {
  const f = fixture(t);
  f.write(path.join(f.trail, f.skillFile), 'Uncommitted change\n');
  passes(f.run());
  f.git(f.trail, 'commit', '-am', 'Newer snapshot');
  passes(f.run());
});

test('verify-skills rejects missing CLI arguments', t => {
  rejects(fixture(t).run({ args: [] }), /Usage: node scripts\/verify-skills\.js/, 2);
});

test('verify-skills rejects malformed JSON', t => {
  rejects(fixture(t).run({ json: '{"project":' }), /SyntaxError/);
});

test('verify-skills rejects a lock for a different project', t => {
  const f = fixture(t);
  f.lock.project = 'Other';
  rejects(f.run(), /Other/);
});

test('verify-skills rejects duplicate source names', t => {
  const f = fixture(t);
  f.reference.name = f.source.name;
  rejects(f.run(), /AssertionError/);
});

test('verify-skills rejects inconsistent installed names', t => {
  const f = fixture(t);
  f.lock.verification.installed_in_checkout = [];
  rejects(f.run(), /AssertionError/);
});

test('verify-skills rejects an unknown repository', t => {
  const f = fixture(t);
  f.source.repository = 'https://example.invalid/skills';
  rejects(f.run(), /Unknown upstream repository/);
});

test('verify-skills rejects an invalid commit ID', t => {
  const f = fixture(t);
  f.source.commit = 'HEAD';
  rejects(f.run(), /HEAD/);
});

test('verify-skills rejects an unavailable pinned commit', t => {
  const f = fixture(t);
  f.source.commit = '0'.repeat(40);
  rejects(f.run(), /ls-tree/);
});

test('verify-skills rejects duplicate locked paths', t => {
  const f = fixture(t);
  f.source.files.push({ ...f.source.files[0] });
  rejects(f.run(), /Duplicate path in/);
});

test('verify-skills rejects an incorrect locked blob ID', t => {
  const f = fixture(t);
  f.source.files[1].git_blob_sha = '0'.repeat(40);
  rejects(f.run(), /support\/data\.bin/);
});

test('verify-skills rejects an inconsistent SKILL.md entry point', t => {
  const f = fixture(t);
  f.source.skill_blob_sha = '0'.repeat(40);
  rejects(f.run(), /fixture/);
});

test('verify-skills rejects an incorrect total number of locked files', t => {
  const f = fixture(t);
  f.lock.verified_source_files++;
  rejects(f.run(), /AssertionError/, 1);
});

test('verify-skills rejects a modified file in the pinned Git tree', t => {
  const f = fixture(t);
  f.write(path.join(f.trail, f.supportFile), 'Modified bytes');
  f.pinLatest();
  rejects(f.run(), /support\/data\.bin/);
});

test('verify-skills rejects a missing file in the pinned Git tree', t => {
  const f = fixture(t);
  fs.unlinkSync(path.join(f.trail, f.supportFile));
  f.pinLatest();
  rejects(f.run(), /Scope size changed/);
});

test('verify-skills rejects an extra file in the pinned Git tree', t => {
  const f = fixture(t);
  f.write(path.join(f.trail, f.scope, 'extra.txt'), 'Extra');
  f.pinLatest();
  rejects(f.run(), /Scope size changed/);
});

test('verify-skills rejects a Git symbolic link even when its blob is locked', t => {
  const f = fixture(t);
  // Record mode 120000 directly in the index, independent of OS symlink support.
  const target = path.join(f.trail, 'link-target.txt');
  f.write(target, 'SKILL.md');
  const sha = f.git(f.trail, 'hash-object', '-w', target);
  f.git(f.trail, 'update-index', '--cacheinfo', '120000,' + sha + ',' + f.supportFile);
  f.source.commit = f.commitIndex(f.trail);
  f.lock.repository_licenses[0].commit = f.source.commit;
  f.source.files[1].git_blob_sha = sha;
  rejects(f.run(), /Expected a regular Git file/);
});

test('verify-skills rejects a modified installed file', t => {
  const f = fixture(t);
  f.write(path.join(f.local, 'support', 'data.bin'), 'Modified bytes');
  rejects(f.run(), /Local files differ/);
});

test('verify-skills rejects a missing installed file', t => {
  const f = fixture(t);
  fs.unlinkSync(path.join(f.local, 'support', 'data.bin'));
  rejects(f.run(), /Local files differ/);
});

test('verify-skills rejects an extra installed file', t => {
  const f = fixture(t);
  f.write(path.join(f.local, 'extra.txt'), 'Extra');
  rejects(f.run(), /Local files differ/);
});

test('verify-skills rejects an installed symbolic link to matching file bytes', t => {
  const f = fixture(t);
  const file = path.join(f.local, 'SKILL.md');
  const target = path.join(f.root, 'matching-file.md');
  fs.renameSync(file, target);
  fs.symlinkSync(target, file, 'file');
  rejects(f.run(), /Unexpected entry/);
});

test('verify-skills rejects an installed symbolic link to a matching directory', t => {
  const f = fixture(t);
  const dir = path.join(f.local, 'support');
  const target = path.join(f.root, 'matching-dir');
  fs.renameSync(dir, target);
  fs.symlinkSync(target, dir, 'dir');
  rejects(f.run(), /Unexpected entry/);
});

test('verify-skills rejects a symbolic link at the installed skill root', t => {
  const f = fixture(t);
  const target = path.join(f.root, 'matching-skill');
  fs.renameSync(f.local, target);
  fs.symlinkSync(target, f.local, 'dir');
  rejects(f.run(), /AssertionError/);
});
