'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const R = require('../rava.js');
function compare(src, optimized=true){
  const stats={};
  const actual=R.run(src,{stats});
  assert.deepEqual(actual,R.run(src,{optimize:false}));
  assert.equal(stats.optimizedLoops, Number(optimized));
  return actual.at(-1)?.text;
}
test('fast ascending and descending counted loops restore a shadowed name',()=>{
  for(const bounds of ['1,2000','2000,1','-120,76','-9,-30'])
    assert.equal(compare('i=99\ns=0\nfor i in range('+bounds+')\ns=s+i\nend\nshow s\nshow i'),'99');
});
test('integer loop handles assignment order, aliases and implicit output',()=>{
  assert.equal(compare('s=0\nfor i in range(1,100)\nold=s\ns=s+i\nx=s-old\nend'),'100');
});
test('optimizes Persian names, a list binding and a function',()=>{
  assert.equal(compare('تابع دوبرابر(ن)=ن×۲\nاعداد=بازه(۱،۱۰۰)\nکل=۰\nبرای عدد در اعداد\nکل=کل+دوبرابر(عدد)\nپایان\nنمایش کل'),'10100');
});
test('parameters hide globals but callees do not capture callers',()=>{
  const src='x=3\nfn a(v)=v+x\nfn b(x)=a(x)*2\ns=0\nfor i in range(1,80)\ns=s+b(i)\nx=x+1\nend\nshow s';
  compare(src);
});
test('a late overflow discards temporary values before exact evaluation',()=>{
  const src='s=1\nfor i in range(1,90)\ns=s*2\nend\nshow s';
  assert.equal(compare(src,false),(2n**90n).toString());
});
test('fractions, division, reassigned iterators and why take the reference path',()=>{
  const prefix='s=0\nfor i in range(1,40)\n';
  for(const body of ['s=s+0.5','s=s+i/3','i=5\ns=s+i'])compare(prefix+body+'\nend\nshow s',false);
  compare(prefix+'s=s+i\nend\nwhy s',false);
});
test('missing operands still error on the correct source line',()=>{
  assert.throws(()=>compare('for i in range(1,100)\ns=s+1\nend'),e=>e.line===2&&e.column===3);
});
test('budget errors report the reference line',()=>{
  const src='s=0\nfor i in range(1,2000)\n'+'s=s+i\n'.repeat(12)+'end\nshow s';
  for(const optimize of [true,false])
    assert.throws(()=>R.run(src,{optimize}),e=>e instanceof R.RavaError&&e.line===11&&e.column===3);
});
test('seeded differential suite for integer kernels',()=>{
  let seed=341598;
  const rand=limit=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%limit;};
  for(let n=0;n<200;n++){
    const a=rand(41)-20,b=a+(rand(2)?-1:1)*(16+rand(100)),k=rand(10)-5;
    compare('a='+a+'\nb='+b+'\nk='+k+'\ns=0\nfor x in range(a,b)\np=(x-k)*(x+k)\ns=s+p\nend\nshow s');
  }
});
test('a late type mismatch preserves the reference diagnostic',()=>{
  const src='items=['+Array(20).fill('1').join(',')+',"stop"]\ns=0\nfor x in items\ns=s+x\nend';
  for(const optimize of [true,false])
    assert.throws(()=>R.run(src,{optimize}),e=>e.line===4&&e.column===4&&e.message.includes('عدد'));
});
test('functions with captured mutable globals see the current iteration',()=>{
  const src='s=1\nfn plus(g)=g+s\nfor i in range(1,36)\ns=plus(i)\nend\nshow s';
  assert.equal(compare(src),'667');
});
test('a fast inner loop charges the same budget as regular evaluation',()=>{
 const src='x=0\nfor j in range(1,100)\nfor i in range(1,200)\nx=x+i\nend\nend\nshow x';
 function reason(optimize){
   try {R.run(src,{optimize});}catch(e){return [e.line,e.column,e.message];}
   assert.fail('Budget must run out');
 }
 assert.deepEqual(reason(true),reason(false));
});
