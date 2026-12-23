'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {run} = require('../rava.js');
const root = path.join(__dirname, '..');
const expected = new Map([
  ['README.md', [['120'], ['210'], ['[120, 150]', '135']]],
  ['README.fa.md', [['120'], ['120'], ['کوچک', 'کوچک', '3', '4'], ['[120, 150]', '135', '[-10, 30, 0, 60]'], ['true', '100']]],
  ['docs/NEXT.md', [['120']]],
  ['docs/LANGUAGE.md', [['320'], ['270'], ['true', '[-30]']]]
]);
let programs=0,links=0;
const files = fs.readdirSync(root).filter(n => n.endsWith('.md')).concat(
  fs.readdirSync(path.join(root, 'docs')).filter(n => n.endsWith('.md')).map(n=>'docs/'+n));
for (const name of files) {
  const full = path.join(root, name);
  const text = fs.readFileSync(full, 'utf8');
  for (const [,url] of text.matchAll(/\]\(([^)]+)\)/g)) {
    if (/^(https?:|#)/.test(url)) continue;
    const dest = path.resolve(path.dirname(full), url.split('#')[0]);
    assert(fs.existsSync(dest), name+' has a missing link to '+url);
    links++;
  }
  const snippets = [...text.matchAll(/^```rava\n([\s\S]*?)^```/gm)].map(m=>m[1]);
  const outputs = snippets.map(code=>run(code).map(x=>x.text));
  assert.deepEqual(outputs,expected.get(name)||[],name+' example output changed');
  programs+=snippets.length;
}
for (const name of expected.keys()) assert(files.includes(name), 'Missing '+name);
console.log(programs+' documented programs and '+links+' local links verified.');
