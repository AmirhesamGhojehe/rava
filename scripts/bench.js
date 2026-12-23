'use strict';
// Time the full public run(source) call, including parsing. No disk I/O or printing in the timer.
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const {performance} = require('node:perf_hooks');
const current = require('../rava.js');
const versions = process.argv[2] ? [require(path.resolve(process.argv[2])), current] : [current];
const cases = [
  ['profit + why', 1200, 'price=80\ncost=50\nqty=4\nprofit=(price-cost)*qty\nwhy profit', '120'],
  ['Persian + why', 1200, 'قیمت=۸۰\nهزینه=۵۰\nتعداد=۴\nسود=(قیمت-هزینه)×تعداد\nچرا سود', '120'],
  ['exact decimals', 400, 'x=0.1+0.2\ny=round(2.675,2)\ncheck x == 0.3\nshow y','2.68'],
  ['integer loop', 5, 'total=0\nfor i in range(1,2000)\ntotal=total+i\nend\nshow total', '2001000'],
  ['filter + sum', 14, 'x=range(1,2000)\nshow sum(x[x>1000])', '1500500'],
  ['vector + mean', 10, 'x=range(1,2000)\nshow mean((x-1)*3)', '2998.5'],
  ['function loop', 6, 'fn twice(x)=x*2\ns=0\nfor x in range(1,1000)\ns=s+twice(x)\nend\nshow s','1001000'],
];
const median = xs => xs.slice().sort((a,b)=>a-b)[Math.floor(xs.length/2)];
console.log('Node',process.version, process.platform, process.arch, os.cpus()[0].model);
console.log('Microseconds/run, medians of 11 batches after 4 warmups. Versions', versions.map(x=>x.version).join(' → '));
for (const [label, count, source, answer] of cases) {
  const values = versions.map(()=>[]);
  for(let n=-4;n<11;n++){
    for(let i=0;i<versions.length;i++){
      const index=(i+Math.abs(n))%versions.length;
      const engine=versions[index];
      let last;
      const then=performance.now();
      for(let j=0;j<count;j++) last=engine.run(source);
      const time=(performance.now()-then)*1000/count;
      assert.equal(last.at(-1).text,answer);
      if(n>=0) values[index].push(time);
    }
  }
  const times=values.map(median);
  console.log(label.padEnd(18), String(count).padStart(4), ...times.map(n=>n.toFixed(2).padStart(10)),
    times.length===2?(times[0]/times[1]).toFixed(2)+'x':'');
}
