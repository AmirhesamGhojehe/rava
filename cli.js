#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const Rava = require('./rava.js');
const args=process.argv.slice(2);
let file, csvFile, trace=false, json=false, optimize=true;
function help(){
  console.log('Rava '+Rava.version+'\nnode cli.js examples/01-profit.rava\nnode cli.js --trace examples/10-history.rava\nnode cli.js --csv examples/orders.csv examples/11-orders.rava\nnode cli.js [--json] [--no-opt] - < program.rava');
}
function read(file,max){
  const fd=file==='-'?0:fs.openSync(file,'r');
  try{
    const buffer=Buffer.alloc(max*4+1);
    let at=0;
    while(at<buffer.length){
      const size=fs.readSync(fd,buffer,at,buffer.length-at,null);
      if(!size)break;
      at+=size;
    }
    if(at===buffer.length)throw Error('File is too large');
    return new TextDecoder('utf-8',{fatal:true}).decode(buffer.subarray(0,at));
  }finally{if(file!=='-')fs.closeSync(fd);}
}
function main(){
  while(args.length){
    const arg=args.shift();
    if(arg==='--help')return help();
    if(arg==='--version')return console.log(Rava.version);
    if(arg==='--trace'){trace=true;continue;}
    if(arg==='--json'){json=true;continue;}
    if(arg==='--no-opt'){optimize=false;continue;}
    if(arg==='--csv'){
      if(csvFile||!args.length)throw Error('Expected one CSV file after --csv');
      csvFile=args.shift();continue;
    }
    if(file||(arg.startsWith('-')&&arg!=='-'))throw Error('Unexpected argument '+arg);
    file=arg;
  }
  if(!file){
    if(csvFile)throw Error('A Rava program is required');
    return help();
  }
  if(file==='-'&&csvFile==='-')throw Error('Use stdin for the program or the CSV, only once');
  const source=read(file,Rava.limits.chars);
  const csv=csvFile?read(csvFile,Rava.limits.csv):undefined;
  const results=Rava.run(source,{trace,csv,optimize});
  if(json)return console.log(JSON.stringify(results));
  for(const entry of results){
      if(entry.kind==='check'){console.log('✓  '+entry.line);continue;}
      if(entry.kind==='chart'){
        const max=Math.max(1e-120,...entry.values.map(x=>Math.abs(x.n)));
        entry.values.forEach(({text,n},i)=>{
          const len=Math.max(n===0?0:1,Math.round(20*Math.abs(n)/max));
          console.log(String(i+1).padStart(2)+'  '+(n<0?'−':' ')+'█'.repeat(len).padEnd(20)+'  '+text);
        });
        continue;
      }
      if(entry.kind==='why'){
        if(trace){
          if(entry.truncated)console.log('… Earlier steps omitted | بخشی از مراحل قدیمی حذف شده است.');
          for(const row of entry.history){
            const parts=row.expression?[row.name,row.expression,row.text]:[row.name,row.text];
            console.log('L'+row.line+'  '+parts.join(' = '));
          }
        }
        const pre=entry.label?entry.label+' = ':'';
        console.log(pre+[...entry.steps,entry.text].join('\n'+' '.repeat(entry.label?entry.label.length+1:0)+'= '));
      }else console.log(entry.text);
  }
}
try{main();}catch(e){
    if(json){console.error(JSON.stringify({message:e.message,line:e.line,column:e.column,hint:e.hint}));}
    else if(e instanceof Rava.RavaError){
      console.error(file+' ['+e.line+','+e.column+'] '+e.message);
      if(e.hint)console.error(e.hint);
    }else console.error(e.message);
    process.exitCode=1;
  }
