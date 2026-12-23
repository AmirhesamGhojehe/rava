'use strict';
// Speculatively lower straight-line integer loops to a small register machine.
// Registers and results are private until the last iteration is successful.
// Returning null leaves the original program, globals and step budget untouched.
const RavaIntegers = (() => {
  const MOVE=0, ADD=1, SUB=2, MUL=3;
  const integer = v => v?.d===1n ? Number(v.n) : NaN;
  const safe = Number.isSafeInteger;
  function tryLoop(st,globals,functions,budget) {
    if(!st.body.length||st.body.some(s=>s.kind!=='assign'||s.name===st.name))return null;
    const source=st.expr;
    let count,start,increment,items,base;
    if(source.kind==='var'){
      items=globals.get(source.t.v)?.v;
      if(!Array.isArray(items))return null;
      count=items.length;
      base=1;
    }else if(source.kind==='call'&&['range','بازه'].includes(source.t.v)&&source.args.length===2){
      function bound(node){
        if(node.kind==='const')return integer(node.value);
        if(node.kind==='var')return integer(globals.get(node.t.v)?.v);
        if(node.kind==='unary'&&node.t.v==='-')return -bound(node.x);
        return NaN;
      }
      function cost(node){return node.kind==='unary'?1+cost(node.x):1;}
      start=bound(source.args[0]);
      const stop=bound(source.args[1]);
      if(!safe(start)||!safe(stop))return null;
      increment=start<=stop?1:-1;
      count=Math.abs(start-stop)+1;
      base=1+cost(source.args[0])+cost(source.args[1])+count;
    }else return null;
    if(count<16||count>2000||count>budget)return null;

    const code=[], initial=[0], slots=new Map([[st.name,0]]), writes=new Map();
    const alloc=n=>initial.push(n)-1;
    let work=1,nodes=0;
    function lower(node,locals=null,depth=0,calls=0){
      if(++nodes>512||depth>96)return -1;
      work++;
      const name=node.t.v;
      if(node.kind==='var'){
        if(locals?.has(name))return locals.get(name);
        if(slots.has(name))return slots.get(name);
        const v=integer(globals.get(name)?.v);
        if(!safe(v))return -1;
        slots.set(name,alloc(v));
        return slots.get(name);
      }
      if(node.kind==='const'){
        const v=integer(node.value);
        return safe(v)?alloc(v):-1;
      }
      if(node.kind==='call'){
        const f=functions.get(name);
        if(!f||calls>=32||f.params.length!==node.args.length)return -1;
        const params=new Map();
        for(let i=0;i<f.params.length;i++){
          const arg=lower(node.args[i],locals,depth+1,calls);
          if(arg<0)return -1;
          params.set(f.params[i],arg);
        }
        // Callees see only their own parameters and the global slots.
        return lower(f.expr,params,depth+1,calls+1);
      }
      const unary=node.kind==='unary'&&name==='-';
      if(!unary&&node.kind!=='binary')return -1;
      const op=name==='+'?ADD:name==='-'?SUB:name==='*'?MUL:0;
      if(!op)return -1;
      const a=unary?alloc(0):lower(node.left,locals,depth+1,calls);
      if(a<0)return -1;
      const b=lower(unary?node.x:node.right,locals,depth+1,calls);
      if(b<0)return -1;
      const result=alloc(0);
      code.push(op,a,b,result);
      return result;
    }
    for(const s of st.body){
      work++; // statement
      const value=lower(s.expr);
      if(value<0)return null;
      if(s.expr.kind==='var')work--; // reference interpreter's alias shortcut
      if(!slots.has(s.name))slots.set(s.name,alloc(0));
      const dest=slots.get(s.name);
      code.push(MOVE,value,0,dest);
      writes.set(s.name,dest);
    }
    const charge=base+work*count;
    if(charge>budget)return null;
    const regs=new Float64Array(initial);
    for(let i=0;i<count;i++){
      const index=items?integer(items[i]):start+i*increment;
      if(!safe(index))return null;
      regs[0]=index;
      for(let pc=0;pc<code.length;pc+=4){
        const op=code[pc],a=regs[code[pc+1]],b=regs[code[pc+2]];
        const value=op===ADD?a+b:op===SUB?a-b:op===MUL?a*b:a;
        if(!safe(value))return null;
        regs[code[pc+3]]=value;
      }
    }
    const results=[];
    for(const [name,index] of writes)results.push([name,BigInt(regs[index])]);
    return {results,charge};
  }
  return Object.freeze({tryLoop});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=RavaIntegers;
