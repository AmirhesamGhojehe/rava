'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('../rava.js');
const source='price=80\ncost=50\nmargin=price-cost\nqty=4\nprofit=margin*qty\nprice=100\nwhy profit';
const trace=src=>R.run(src).at(-1);
test('why expands frozen assignments in execution order',()=>{
  const {text,steps,history,truncated}=trace(source);
  assert.equal(text,'120');assert.deepEqual(steps,['30 × 4']);
  assert.deepEqual(history.map(s=>[s.line,s.name,s.expression,s.text]),[
    [1,'price','','80'],[2,'cost','','50'],[3,'margin','80 - 50','30'],
    [4,'qty','','4'],[5,'profit','30 × 4','120']
  ]);
  assert.equal(truncated,false);
});
test('a change before the calculation changes the answer',()=>{
  const entry=trace(source.replace('qty=4','qty=7'));
  assert.equal(entry.text,'210');assert.equal(entry.history.at(-1).expression,'30 × 7');
});
test('Persian program explains the same numbers',()=>{
  const fa='قیمت=۸۰\nهزینه=۵۰\nحاشیه=قیمت-هزینه\nتعداد=۴\nسود=حاشیه×تعداد\nقیمت=۱۰۰\nچرا سود';
  assert.deepEqual(trace(fa).history.map(r=>r.text),trace(source).history.map(r=>r.text));
});
test('function bodies use the globals they read, parameters shadow names',()=>{
  const e=trace('x=123\ny=2\nz=5\nfn f(x)=x*y\na=f(z)\ny=9\nwhy a');
  assert.deepEqual(e.history.map(r=>r.name),['y','z','a']);
  assert.equal(e.text,'10');
});
test('two references to the same binding do not duplicate it',()=>{
  const e=trace('a=5\nb=a*2\nc=a*3\nwhy b+c');
  assert.deepEqual(e.history.map(v=>v.name),['a','b','c']);
});
test('short-circuited names and untaken branches are absent',()=>{
  const e=trace('a=7\nif false\nb=a\nend\nok=true or a>0\nwhy ok');
  assert.deepEqual(e.history.map(v=>v.name),['ok']);
});
test('alias keeps the original steps and original line',()=>{
  const e=trace('a=5*2\nb=a\na=4\nwhy b');
  assert.deepEqual(e.history.map(r=>r.line),[1,2]);assert.equal(e.history[1].expression,'a');
  assert.deepEqual(e.steps,['5 × 2']);
});
test('result snapshots are independent of later assignments',()=>{
  const [a,b]=R.run('x=1\nwhy x\nx=x+1\nwhy x');
  assert.equal(a.history[0].text,'1');assert.equal(b.history.at(-1).text,'2');
});
test('two thousand iterations have bounded history and an explicit cut marker',()=>{
  const e=trace('s=0\nfor i in range(1,2000)\ns=s+i\nend\nwhy s');
  assert.equal(e.text,'2001000');assert.ok(e.truncated);assert.equal(e.history.length,R.limits.history);
  assert.equal(e.history.at(-1).text,e.text);
});
test('overwriting an unrelated binding may expire an old record',()=>{
  const e=trace('old=1\nfor x in range(1,80)\ny=x\nend\nwhy old');
  assert.equal(e.text,'1');assert.ok(e.truncated);assert.deepEqual(e.history,[]);
});
test('disabling history preserves compact answers',()=>{
 const e=R.run(source,{trace:false})[0];assert.deepEqual(e.steps,['30 × 4']);assert.equal(e.history,undefined);
 assert.equal(trace('a=5\nshow a').history,undefined);
});
test('compiled programs isolate repeated invocations',()=>{
 const p=R.compile(source), a=p.run();a[0].steps[0]='changed';
 assert.equal(p.run()[0].steps[0],'30 × 4');assert.deepEqual(p.run(),R.run(source));
});
