'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const R=require('../rava.js');
const csv=fs.readFileSync(require.resolve('../examples/orders.csv'),'utf8');
const read=(src,data=csv)=>R.run('t=csv()\n'+src,{csv:data});
const values=(...args)=>read(...args).map(x=>x.text);
const bad=(data,re,row=1,src='show t')=>assert.throws(()=>read(src,data),e=>e instanceof R.RavaError&&e.line===row&&re.test(e.message));
const net='profit=(t.price-t.cost)*t.qty\n';
test('read columns and compute exact total profit',()=>{
  assert.deepEqual(values(net+'show count(t)\nshow profit\nshow sum(profit)'),['5','[14, 8, 9, 7, 6]','44']);
});
test('filter on a column then read another column',()=>{
  assert.deepEqual(values('subset=t[t.qty>=5]\nshow subset.product\nshow subset.qty'),['["Pencil", "Pen"]','[10, 6]']);
});
test('empty filter preserves headers',()=>{
  const result=read('show t[t.qty>100]')[0];
  assert.deepEqual(result.table.columns,['city','product','price','cost','qty']);
  assert.deepEqual(result.table.rows,[]);assert.equal(result.table.total,0);
});
test('group by city, stable keys, exact average and count',()=>{
  const [result,chart]=read(net+'g=group(t.city,profit)\nshow g\nchart g.sum');
  assert.deepEqual(result.table.columns,['key','count','sum','mean']);
  assert.deepEqual(result.table.rows,[['Berlin','2','23','11.5'],['Hamburg','2','14','7'],['Leipzig','1','7','7']]);
  assert.deepEqual(chart.values.map(v=>v.n),[23,14,7]);
});
test('quoted embedded comma, escaped quote, newline and CRLF',()=>{
  const out=read('show t','\uFEFFcity,name\r\n"Berlin, DE","a ""small"" pen"\r\nx,"a\nb"\r\n');
  assert.deepEqual(out[0].table.rows,[['Berlin, DE','a "small" pen'],['x','a\nb']]);
});
test('Persian headers, Arabic digits and decimal separator',()=>{
 const src='فروش=جدول()\nدرآمد=فروش.قیمت×فروش.تعداد\nگزارش=گروه(فروش.شهر، درآمد)\nچرا جمع(گزارش.sum)';
 const out=R.run(src,{csv:'شهر,قیمت,تعداد\nتهران,۳٫۵,٢\nشیراز,۲,۴'});
 assert.equal(out[0].text,'15');
});
test('headers with spaces or keyword names work through brackets',()=>{
 assert.deepEqual(values('show t["net sales"]\nshow t["if"]','net sales,if\n12,OK'),['[12]','["OK"]']);
});
test('zero padded IDs stay text and explicit numeric conversion works',()=>{
 assert.deepEqual(values('show t.id\nshow number(t.id)','id\n001\n012'),['["001", "012"]','[1, 12]']);
});
test('semicolon delimiter supports decimal commas, TSV supports negative numbers',()=>{
 assert.deepEqual(values('show sum(t.cost)','name;cost\nA;2,80\nB;1,20'),['4']);
 assert.deepEqual(values('show t.cost','name\tcost\nA\t-0.1\nB\t+2'),['[-0.1, 2]']);
});
test('quotes and BOM do not leak across separate executions',()=>{
 const run=R.compile('t=csv()\nshow sum(t.x)');
 assert.equal(run.run({csv:'x\n1'})[0].text,'1');
 assert.equal(run.run({csv:'x\n11'})[0].text,'11');
});
test('CSV source is supplied as text, paths have no special meaning',()=>{
 assert.throws(()=>R.run('show csv()'),e=>e instanceof R.RavaError&&/CSV/.test(e.message));
 assert.equal(R.run('show count(csv("x\\n1\\n2"))')[0].text,'2');
 assert.throws(()=>R.run('show csv("/tmp/abc.csv").x'),R.RavaError);
});
test('projection of an unknown column suggests nearby names',()=>{
 assert.throws(()=>read('show t.prce'),e=>e.line===2&&e.hint.includes('price'));
});
test('bad rows and duplicate, empty and normalized column names',()=>{
 bad('x,x\n1,2',/تکراری/);bad('ي,ی\n1,2',/تکراری/);bad('x,\n1,2',/نام/);
 bad('a,b\nx',/ستون/);bad('a,b\n1,',/خالی/);bad('a\n"open',/گیومه/);
 bad('a\n"un"quoted',/گیومه/);bad('a\na"b',/گیومه/);bad('',/خالی/);
});
test('quoted empty text is explicit and missing fields raise an error',()=>{
 assert.deepEqual(values('show t.tag','tag,n\n"",1'),['[""]']);
 bad('a,b\n2,   ',/خالی/);
});
test('row filters check length and type',()=>{
 bad(csv,/طول|تعداد/,2,'show t[[true]]');bad(csv,/شرط/,2,'show t[t.price]');
 bad(csv,/ستون|شرط/,2,'show t[1]');
});
test('table and list type errors point to their own line',()=>{
 bad(csv,/فهرست/,2,'show sum(t)');bad(csv,/جدول/,2,'show [t]');
 bad(csv,/جدول/,2,'show [1].x');bad(csv,/عدد/,2,'show number(t.city)');
 bad(csv,/طول|تعداد/,2,'show group(t.city,[1])');
});
test('group aggregates keep fractional values exact and types separate',()=>{
 const x=R.run('g=group([1,"1",1],[0.1,2,0.2])\nshow g.mean\nshow g.sum[1]==0.3');
 assert.deepEqual(x.map(v=>v.text),['[0.15, 2]','true']);
});
test('tables keep all rows for operations but bound displayed rows and cells',()=>{
 const data='x\n'+Array(2000).fill('1').join('\n');
 const [out,total]=read('show t\nshow sum(t.x)',data);
 assert.equal(out.table.total,2000);assert.equal(out.table.rows.length,30);assert.equal(total.text,'2000');
 bad(data+'\n2',/۲۰۰۰/);bad('a'.repeat(260000),/حجم/);
});
test('statistics, order and distinct values',()=>{
 assert.deepEqual(values('show median(t.qty)\nshow unique(t.city)\nshow sort(t.qty)'),['4','["Berlin", "Hamburg", "Leipzig"]','[2, 4, 4, 6, 10]']);
 assert.equal(R.run('show median([1,4,3,2])')[0].text,'2.5');
 assert.throws(()=>R.run('show median([])'),R.RavaError);
});
