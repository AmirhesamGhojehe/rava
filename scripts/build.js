'use strict';
// Run from any working directory. Build only from files in this checkout.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const read64 = file => fs.readFileSync(path.join(root, file), 'base64');
const {run, version} = require('../rava.js');
assert.equal(version, require('../package.json').version);
const shell = read('playground/template.html');
const sample = read('examples/orders.csv');
const lessons = JSON.parse(read('playground/lessons.json'));
const files = fs.readdirSync(path.join(root, 'examples')).filter(f => f.endsWith('.rava')).sort();
assert.deepEqual(lessons.slice(0, -1).map(l => l.file).sort(), files,
  'Every example needs one entry in playground/lessons.json');
assert.equal(lessons.at(-1).file, 'my-program.rava');
for (const lesson of lessons) {
  lesson.src = lesson.file === 'my-program.rava' ? '' : read('examples/' + lesson.file).trimEnd();
  run(lesson.src,lesson.data?{csv:sample}:{});
}
const faces = [
  ['Regular', 'raFa', 400], ['Bold', 'raFa', 700],
  ['mono', 'raMono', 400], ['head', 'raLatin', 700]
];
const fonts = faces.map(([file, family, weight]) => {
  const blob = read64('playground/fonts/' + file + '.woff');
  return "@font-face{font-family:" + family + ";font-weight:" + weight +
    ";font-display:swap;src:url('data:font/woff;base64," + blob + "') format('woff')}";
}).join('\n') + '\n/*\n' + read('playground/fonts/OFL.txt').replaceAll('*/','* /') + '\n*/';
const inserts = {
  FONTS: fonts,
  CORE: (read('engine/integers.js')+'\n'+read('engine/csv.js')+'\n'+read('rava.js')).replace(/<\/script/gi,'<\\/script'),
  SAMPLE: JSON.stringify(sample).replaceAll('<','\\u003c'),
  EXAMPLES: JSON.stringify(lessons).replaceAll('<','\\u003c')
};
const seen = new Set();
const page = shell.replace(/@@([A-Z]+)@@/g, (tag, key) => {
  assert(Object.hasOwn(inserts, key) && !seen.has(key), 'Unexpected marker ' + tag);
  seen.add(key);
  return inserts[key];
});
assert.equal(seen.size, 4, 'Missing a template marker');
const scriptBodies = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(scriptBodies.length, 2);
for (const script of scriptBodies) {
  // Syntax check the generated editor. No user programs are compiled as JS.
  new (require('node:vm').Script)(script[1]);
}
if (process.argv.includes('--check')) {
  assert(read('Rava.html') === page, 'Rava.html is out of date. Run node scripts/build.js');
  console.log('The offline editor matches the interpreter and examples.');
} else {
  fs.writeFileSync(path.join(root, 'Rava.html'), page);
  console.log('Built Rava.html');
}
