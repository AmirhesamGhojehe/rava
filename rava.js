/*
 * Rava v0.3.0 — educational tree-walking interpreter.
 * No generated code and no JS evaluation. Host I/O lives outside this module.
 */
'use strict';
const Rava = (() => {
  const ints=typeof module!=='undefined'&&module.exports?require('./engine/integers.js'):RavaIntegers;
  const csvParser=typeof module!=='undefined'&&module.exports?require('./engine/csv.js'):RavaCSV;
  const limits = Object.freeze({chars:24000, lines:600, list:2000, string:4000, steps:80000, outputs:250, history:48, csv:256000, columns:32, cells:16000});
  const keywords = new Map(Object.entries({
    'نمایش':'show', 'چرا':'why', 'اگر':'if', 'وگرنه':'else', 'پایان':'end',
    'برای':'for', 'در':'in', 'تابع':'fn', 'نمودار':'chart', 'بررسی':'check',
    'درست':'true','نادرست':'false','و':'and','یا':'or','نه':'not'
  }));
  const builtins = new Map(Object.entries({
    'جمع':'sum','میانگین':'mean','کمینه':'min','بیشینه':'max','تعداد':'count',
    'قدر‌مطلق':'abs','قدرمطلق':'abs','بازه':'range','گرد':'round',
    'جدول':'csv','گروه':'group','میانه':'median','یکتا':'unique','مرتب':'sort','عدد':'number'
  }));
  const builtinNames = new Set(builtins.values());
  const reserved = new Set(keywords.values());
  const normalize = s => s.normalize('NFC').replaceAll('ك','ک').replaceAll('ي','ی');
  const digit = c => String((c.charCodeAt(0) & 15));
  class RavaError extends Error {
    constructor(pos, msg, hint='') {
      super(msg); this.name='RavaError'; this.line=pos.row||1; this.column=pos.col||1; this.hint=hint;
    }
  }
  const fail=(pos,msg,hint)=>{throw new RavaError(pos,msg,hint);};
  function scan(s,row){
    const ts=[]; let i=0;
    function put(kind,v,start){ ts.push({kind,v,row,col:start+1,end:i}); }
    while(i<s.length){
      const start=i, c=s[i++];
      if(/\s/u.test(c))continue;
      if(c==='#'){put('comment',s.slice(start),start); ts[ts.length-1].end=s.length; break;}
      if(/["'«“‘]/u.test(c)){
        const end=({'«':'»','“':'”','‘':'’'})[c]||c;
        let v='';
        while(i<s.length&&s[i]!==end){
          let a=s[i++];
          if(a==='\\'){
            if(i===s.length)fail({row,col:i},'متن کامل نشده است.');
            a=s[i++]; a=a==='n'?'\n':a==='t'?'\t':a;
          }
          v+=a;
        }
        if(i===s.length)fail({row,col:start+1},'علامت پایانی متن جا افتاده است.', 'برای نمونه بنویس  show "سلام"');
        i++;put('text',v,start);continue;
      }
      if(/[0-9۰-۹٠-٩]/u.test(c)){
        while(i<s.length&&/[0-9۰-۹٠-٩]/u.test(s[i]))i++;
        if(s[i]==='.'||s[i]==='٫'){
          i++;
          if(i===s.length||!/[0-9۰-۹٠-٩]/u.test(s[i]))fail({row,col:i},'بعد از ممیز یک رقم بنویس.');
          while(i<s.length&&/[0-9۰-۹٠-٩]/u.test(s[i]))i++;
        }
        const num=s.slice(start,i).replace(/[۰-۹٠-٩]/g,digit).replace('٫','.');
        if(num.length>80)fail({row,col:start+1},'این عدد برای نسخهٔ آموزشی زیادی بزرگ است.');
        put('num',num,start);continue;
      }
      if(/[\p{L}_]/u.test(c)){
        while(i<s.length&&/[\p{L}\p{M}\p{N}_\u200c]/u.test(s[i]))i++;
        const name=normalize(s.slice(start,i));
        if(name.length>80)fail({row,col:start+1},'نام را کوتاه‌تر بنویس.');
        const v=keywords.get(name)||name;
        put(reserved.has(v)?'kw':'id',v,start);continue;
      }
      let op=({'×':'*','÷':'/','−':'-','،':',','≤':'<=','≥':'>=','≠':'!=','＝':'='})[c]||c;
      if('=<>!'.includes(op)&&s[i]==='='){op+='=';i++;}
      if(!['=','+','-','*','/','(',')','[',']','==','!=','<','>','<=','>=',',','.'].includes(op)){
        fail({row,col:start+1},'علامت «'+c+'» را نمی‌شناسم.', c===':'?'بعد از شرط، مستقیم به خط بعد برو. آخر بلوک end بنویس.':c===';'?'هر دستور را در یک خط جدا بنویس.':'برای ضرب از * و برای تقسیم از / استفاده کن.');
      }
      put('op',op,start);
    }
    return ts;
  }
  const precedence={'or':1,'and':2,'==':3,'!=':3,'<':3,'>':3,'<=':3,'>=':3,'+':4,'-':4,'*':5,'/':5};
  function parse(src){
    if(typeof src!=='string'||src.length>limits.chars)fail({},'کد باید متنی با حداکثر ۲۴۰۰۰ نویسه باشد.');
    const lines=src.replace(/\r\n?/g,'\n').split('\n');
    if(lines.length>limits.lines)fail({},'در این نسخه حداکثر ۶۰۰ خط قابل اجراست.');
    const program=[], stack=[];let body=program;
    lines.forEach((s,index)=>{
      const row=index+1,ts=scan(s,row).filter(t=>t.kind!=='comment');
      if(!ts.length)return;
      if(ts.length>420)fail(ts[420],'این خط طولانی است. آن را به چند محاسبهٔ کوچک تقسیم کن.');
      const eol={kind:'eol',v:'',row,col:s.length+1};
      let i=0;
      const at=(d=0)=>ts[i+d]||eol;
      const is=(v)=>['kw','op'].includes(at().kind)&&at().v===v;
      const eat=(v)=>is(v)?ts[i++]:null;
      const take=(v)=>eat(v)||fail(at(),'اینجا «'+v+'» لازم است.', v===')'||v===']'?'پرانتز یا کروشهٔ باز را ببند.':'');
      function name(){if(at().kind!=='id')fail(at(),'اینجا یک نام لازم است.','نام را با یک حرف شروع کن.');return ts[i++].v;}
      function expr(min=1,depth=0){
        if(depth>56)fail(at(),'پرانتزها یا عبارت‌ها بیش از حد تو در تو هستند.');
        const t=at();let a;
        if(eat('(')){
          a=expr(1,depth+1);take(')');
        }else if(eat('[')){
          const args=[];
          if(!is(']'))do{args.push(expr(1,depth+1));}while(eat(','));
          take(']');a={kind:'list',args,t};
        }else if(eat('-')||eat('+')||eat('not')){
          a={kind:'unary',x:expr(t.v==='not'?3:6,depth+1),t};
        }else if(t.kind==='num'||t.kind==='text'||is('true')||is('false')){
          i++;a={kind:'const',t,value:t.kind==='num'?decimal(t.v,t):t.kind==='text'?t.v:t.v==='true'};
        }else if(t.kind==='id'){
          i++;a={kind:'var',t};
          if(eat('(')){
            const args=[];
            if(!is(')'))do{args.push(expr(1,depth+1));}while(eat(','));
            take(')');a={kind:'call',t,args};
          }
        }else fail(t,t===eol?'این خط هنوز کامل نیست.':'اینجا یک مقدار یا نام لازم است.','مثلاً  price = 80');
        for(;;){
          if(eat('.')){
            const field=at();
            if(field.kind!=='id'&&field.kind!=='kw')fail(field,'بعد از نقطه، نام ستون را بنویس.');
            i++;
            a={kind:'column',base:a,name:normalize(s.slice(field.col-1,field.end)),t:field};
            continue;
          }
          if(eat('[')){let key=expr(1,depth+1);take(']');a={kind:'select',base:a,key,t};continue;}
          const op=at(),p=(op.kind==='kw'||op.kind==='op')?precedence[op.v]:0;
          if(!p||p<min)break;
          i++;a={kind:'binary',left:a,right:expr(p+1,depth+1),t:op,prec:p};
        }
        return a;
      }
      const t=at();
      let st={t,kind:t.v};
      if(eat('else')){
        const prev=stack.at(-1);
        if(!prev||prev.st.kind!=='if'||prev.st.alt)fail(t,'این else شرط باز ندارد.');
        body=prev.st.alt=[];
      }else if(eat('end')){
        if(!stack.length)fail(t,'برای این end بلوک بازی وجود ندارد.');
        body=stack.pop().parent;
      }else if(eat('for')||eat('if')){
        if(stack.length>=32)fail(t,'تعداد بلوک‌های تو در تو زیاد است.');
        if(t.v==='for'){st.name=name();take('in');}
        st.expr=expr();st.body=[];body.push(st);stack.push({parent:body,st});body=st.body;
      }else if(eat('fn')){
        if(stack.length)fail(t,'تابع را بیرون شرط و حلقه تعریف کن.');
        st.name=name();take('(');st.params=[];
        if(!is(')'))do{
          const param=name();if(st.params.includes(param))fail(t,'نام ورودی تابع تکراری است.');
          st.params.push(param);
        }while(eat(','));
        take(')');take('=');st.expr=expr();body.push(st);
      }else{
        if(t.kind==='id'&&at(1).kind==='op'&&at(1).v==='='){
          st.kind='assign';st.name=name();take('=');
        }else if(!(eat('show')||eat('why')||eat('check')||eat('chart'))){st.kind='value';}
        st.expr=expr();body.push(st);
      }
      if(at()!==eol)fail(at(),'بخش «'+at().v+'» در اینجا اضافه است.',is('=')?'برای مقایسه از == استفاده کن.':'هر دستور را در خط خودش بنویس. شاید بین دو مقدار یک عملگر جا افتاده باشد.');
    });
    if(stack.length)fail(stack.at(-1).st.t,'این بلوک بسته نشده است.','در خط آخرِ این بخش end یا پایان بنویس.');
    return program;
  }

  // Exact fractions until display. No binary floating-point conversions in arithmetic.
  const big=10n**120n;
  const absN=x=>x<0n?-x:x;
  class Q {
    constructor(n,d=1n,pos={}){
      if(!d)fail(pos,'تقسیم بر صفر ممکن نیست.','قبل از تقسیم، صفر نبودن مخرج را با if بررسی کن.');
      if(d<0n){n=-n;d=-d;}
      if(d!==1n) {
        let a=absN(n),b=d;
        while(b){const rem=a%b;a=b;b=rem;}
        n/=a;d/=a;
      }
      this.n=n;this.d=d;
      if(absN(this.n)>=big||this.d>=big)fail(pos,'عدد یا کسر برای این نسخه زیادی بزرگ شد.','محاسبه را به چند بخش کوچک‌تر تقسیم کن یا از round استفاده کن.');
    }
  }
  function decimal(s,pos){
    if(!s.includes('.'))return new Q(BigInt(s),1n,pos);
    const [a,b='']=s.split('.');
    return new Q(BigInt(a+b),10n**BigInt(b.length),pos);
  }
  function rounded(q,places=0){
    const m=10n**BigInt(places);
    const k=(absN(q.n)*m*2n+q.d)/(2n*q.d);
    return q.n<0n?-k:k;
  }
  function fmt(q){
    if(q.d===1n)return q.n.toString();
    const n=rounded(q,12), k=absN(n).toString().padStart(13,'0');
    const d=k.slice(-12).replace(/0+$/,'');
    return (n*q.d!==q.n*1000000000000n?'≈ ':'')+(n<0n?'-':'')+k.slice(0,-12)+(d?'.'+d:'');
  }
  const list=Array.isArray;
  function show(v,quoted=false){
    if(v instanceof Q)return fmt(v);
    if(list(v))return '['+v.map(k=>show(k,true)).join(', ')+']';
    if(typeof v==='boolean')return String(v);
    return quoted?JSON.stringify(v):v;
  }
  const trunc=(s,k=108)=>s.length>k?s.slice(0,k-1)+'…':s;
  // Column data stays inside the evaluator. Dot access and string access both
  // resolve through a Map, so a header can never traverse a host object.
  class Table {
    constructor(names,columns){
      this.names=names;
      this.columns=new Map(names.map((name,i)=>[name,columns[i]]));
      this.length=columns[0].length;
    }
  }
  function preview(table){
    const columns=table.names.slice();
    const rows=Array.from({length:Math.min(table.length,30)},(_,i)=>
      columns.map(name=>trunc(show(table.columns.get(name)[i]),80)));
    return {columns,rows,total:table.length};
  }
  function asText(view){
    const lines=[view.columns,...view.rows].map(row=>row.map(s=>s.replace(/[\x00-\x1f\x7f]/g,' ')).join('\t'));
    if(view.total>view.rows.length)lines.push('… '+view.rows.length+' / '+view.total);
    return lines.join('\n');
  }
  function toNumber(value,t,strict=false,comma=false){
    if(value instanceof Q)return value;
    if(typeof value==='string'){
      let s=value.trim().replace(/[۰-۹٠-٩]/g,digit).replace('٫','.').replace('−','-');
      if(comma)s=s.replace(',','.');
      const raw=s.replace(/^[+-]/,'');
      if(/^\d+(?:\.\d+)?$/.test(raw)&&raw.length<=80&&(strict||!/^0\d/.test(raw))){
        const q=decimal(raw,t);
        return s.startsWith('-')?new Q(-q.n,q.d,t):q;
      }
    }
    if(strict)fail(t,'این مقدار به عدد تبدیل نمی‌شود.',trunc(describe(value),65));
    return null;
  }
  function keyOf(x){
    if(x instanceof Q)return 'n'+x.n+'/'+x.d;
    return typeof x+':'+x;
  }
  function order(a,b){
    const left=a.n*b.d,right=b.n*a.d;
    return left<right?-1:left>right?1:0;
  }
  function describe(v){
    if(v instanceof Table)return 'table('+v.length+' × '+v.names.length+')';
    if(list(v)&&v.length>8)return '['+v.slice(0,6).map(k=>trunc(show(k,true),24)).join(', ')+', …]';
    return trunc(show(v,true));
  }
  function expectNum(x,t){if(!(x instanceof Q))fail(t,'اینجا عدد لازم است.','«50» با 50 فرق دارد. برای عدد، گیومه را بردار.');return x;}
  function expectBool(x,t){if(typeof x!=='boolean')fail(t,'این شرط باید درست یا نادرست باشد.','مثلاً بنویس  if profit > 0');return x;}
  function expectList(x,t){if(!list(x))fail(t,'اینجا فهرست لازم است.','مثلاً  [10, 20, 30]');return x;}
  function asInt(x,t){
    const n=expectNum(x,t);
    if(n.d!==1n)fail(t,'برای این کار عدد صحیح لازم است.');
    return n.n;
  }
  function calc(op,a,b,t){
    if(a instanceof Table||b instanceof Table)fail(t,'ابتدا یک ستون از جدول انتخاب کن.','مثلاً  t.price');
    if(op==='=='||op==='!='){
      const same=a instanceof Q&&b instanceof Q?a.n===b.n&&a.d===b.d:a===b;
      return op==='=='?same:!same;
    }
    if(op==='+'&&typeof a==='string'&&typeof b==='string'){
      if(a.length+b.length>limits.string)fail(t,'متن حاصل بسیار بلند است.');
      return a+b;
    }
    expectNum(a,t);expectNum(b,t);
    if(op==='*')return new Q(a.n*b.n,a.d*b.d,t);
    if(a.d===b.d){
      if(op==='+')return new Q(a.n+b.n,a.d,t);
      if(op==='-')return new Q(a.n-b.n,a.d,t);
      if(op==='/')return new Q(a.n,b.n,t);
    }
    const l=a.n*b.d,r=b.n*a.d,d=a.d*b.d;
    switch(op){
      case '+':return new Q(l+r,d,t);
      case '-':return new Q(l-r,d,t);
      case '/':return new Q(l,r,t);
      case '>':return l>r;
      case '<':return l<r;
      case '>=':return l>=r;
      case '<=':return l<=r;
    }
    fail(t,'عملگر ناشناخته است.');
  }
  // Substitutions record the actual operands when a line ran. A later reassignment
  // must never change an earlier explanation. No function is called a second time.
  const glyph=op=>({'*':'×','/':'÷'})[op]||op;
  const empty=Object.freeze([]);
  const item=(v,steps=empty,p=10,id=0)=>({v,steps,p,id});
  const atom=v=>item(v);
  function proofPair(op,p,a,b){
    function side(v,right){
      const simple=describe(v.v);
      const full=v.steps[0]||simple;
      const parens=v.p<p||(right&&v.p===p);
      return [parens?'('+full+')':full,simple];
    }
    const [x,x1]=side(a,false),[y,y1]=side(b,true);
    const build=(l,r)=>trunc(l+' '+glyph(op)+' '+r,200);
    const proof=[build(x,y)];
    if(x!==x1||y!==y1)proof.push(build(x1,y1));
    return [...new Set(proof)];
  }
  function nearby(key,options){
    let best='',score=key.length>4?3:2;
    for(const word of options){
      if(Math.abs(word.length-key.length)>=score)continue;
      let a=Array.from({length:word.length+1},(_,i)=>i);
      for(let i=1;i<=key.length;i++){
        const b=[i];for(let j=1;j<=word.length;j++)
          b[j]=Math.min(a[j]+1,b[j-1]+1,a[j-1]+Number(key[i-1]!==word[j-1]));
        a=b;
      }
      if(a.at(-1)<score){score=a.at(-1);best=word;}
    }
    return best?'شاید منظورت «'+best+'» بود.':'';
  }
  // Only evaluated operands enter the trace. ID links keep a rolling history
  // bounded even for x=x+1 inside a long loop. No snapshots hold live values.
  function recorder() {
    const ring=new Array(limits.history);
    let next=0, reads=null;
    return {
      begin(){reads=new Set();},
      read(id){if(id)reads.add(id);},
      mark(){return [...reads];},
      bind(r,name,t,expr,refs=[...reads]){
        const id=++next;
        ring[id%ring.length]={id,refs,record:Object.freeze({
          line:t.row,name,expression:trunc(expr,200),text:describe(r.v)
        })};
        return item(r.v,r.steps,r.p,id);
      },
      collect(){
        const todo=[...reads], seen=new Map();
        let truncated=false;
        while(todo.length){
          const id=todo.pop();
          if(seen.has(id))continue;
          const slot=ring[id%ring.length];
          if(!slot||slot.id!==id){truncated=true;continue;}
          seen.set(id,slot.record);
          for(const ref of slot.refs)todo.push(ref);
        }
        const history=[...seen.keys()].sort((a,b)=>a-b).map(k=>seen.get(k));
        return {history,truncated};
      }
    };
  }
  function needsProof(program){
    return program.some(s=>s.kind==='why'||(s.body&&needsProof(s.body))||(s.alt&&needsProof(s.alt)));
  }
  function compile(src){
    const program=parse(src), explain=needsProof(program);
    return Object.freeze({run:(options={})=>execute(program,explain,options)});
  }
  function run(src,options={}){
    const program=parse(src);
    return execute(program,needsProof(program),options);
  }
  function execute(program,explain,options){
    const globals=new Map(),funcs=new Map(),out=[];
    const trace=explain&&options.trace!==false?recorder():null;
    let proof=false;
    const optimized=!explain&&options.optimize!==false;
    if(options.stats)options.stats.optimizedLoops=0;
    let budget=limits.steps,total=0,calls=0,last=null;
    function spend(t,n=1){
      budget-=n;
      if(budget<0)fail(t,'این برنامه بیش از حد طولانی شد.','بازه یا تعداد تکرارهای حلقه را کمتر کن.');
    }
    function validList(a,t){
      if(a.length>limits.list)fail(t,'هر فهرست حداکثر ۲۰۰۰ عضو دارد.');
      let size=0;
      for(const x of a){
        if(x instanceof Table)fail(t,'جدول را نمی‌توان داخل فهرست گذاشت.');
        if(list(x))fail(t,'این نسخه فهرست یک‌بعدی می‌پذیرد.');
        if(typeof x==='string')size+=x.length;
      }
      if(size>24000)fail(t,'مجموع متن‌های درون فهرست زیاد است.');
      spend(t,a.length+Math.ceil(size/8));return a;
    }
    function lookup(scope,t){
      const v=scope.get(t.v)||globals.get(t.v);
      if(!v)fail(t,'«'+t.v+'» هنوز مقداری ندارد.',nearby(t.v,new Set([...scope.keys(),...globals.keys()]))||'ابتدا به این نام مقدار بده. مثلاً  '+t.v+' = 10');
      if(trace)trace.read(v.id);
      return v;
    }
    function column(table,name,t){
      if(!(table instanceof Table))fail(t,'برای گرفتن ستون، یک جدول لازم است.');
      const values=table.columns.get(normalize(name));
      if(!values)fail(t,'ستون «'+trunc(name,55)+'» پیدا نشد.',
        nearby(name,table.names)||'ستون‌ها '+trunc(table.names.join('، ')));
      return values;
    }
    function tableFromCSV(input,t){
      const error=(msg,hint)=>fail(t,msg,hint);
      if(typeof input==='string')spend(t,Math.ceil(Math.min(input.length,limits.csv)/16));
      const {names,columns}=csvParser.read(input,{error,normalize,limits,convert:(x,comma)=>toNumber(x,t,false,comma)});
      for(const col of columns)validList(col,t);
      return new Table(names,columns);
    }
    function filterRows(table,mask,t){
      if(!list(mask))fail(t,'نام ستون یا فهرست شرط لازم است.','مثلاً  t["price"]  یا  t[t.price > 10]');
      if(mask.length!==table.length)fail(t,'تعداد شرط‌ها و ردیف‌ها برابر نیست.');
      for(const k of mask)expectBool(k,t);
      spend(t,mask.length*table.names.length);
      return new Table(table.names,table.names.map(k=>table.columns.get(k).filter((_,i)=>mask[i])));
    }
    function group(keys,values,t){
      expectList(keys,t);expectList(values,t);
      if(keys.length!==values.length)fail(t,'طول ستون گروه و ستون عددها باید یکی باشد.');
      spend(t,keys.length*2);
      const groups=new Map();
      for(let i=0;i<keys.length;i++){
        const key=keyOf(keys[i]), value=expectNum(values[i],t);
        let row=groups.get(key);
        if(!row){row={key:keys[i],count:0n,sum:new Q(0n)};groups.set(key,row);}
        row.sum=calc('+',row.sum,value,t);
        row.count++;
      }
      const cols=[[],[],[],[]];
      for(const row of groups.values()){
        const n=new Q(row.count);
        cols[0].push(row.key);cols[1].push(n);cols[2].push(row.sum);
        cols[3].push(calc('/',row.sum,n,t));
      }
      return new Table(['key','count','sum','mean'],cols);
    }
    function fnCall(t,inputs,level){
      const name=t.v,f=funcs.get(name);
      const expect=(min,max=min)=>{
        if(inputs.length<min||inputs.length>max)
          fail(t,'تعداد ورودی‌های «'+name+'» باید '+(min===max?min:min+' یا '+max)+' باشد.');
      };
      if(f){
        expect(f.params.length);
        if(calls>=32)fail(t,'فراخوانی تابع بیش از حد تکرار شد.','تعریف تابع و فراخوانی خودش را بررسی کن.');
        const locals=new Map(f.params.map((p,i)=>[p,atom(inputs[i])]));
        calls++;try{return evaluate(f.expr,locals,level+1);}finally{calls--;}
      }
      const code=builtins.get(name)||name;
      if(!builtinNames.has(code))fail(t,'تابع «'+name+'» تعریف نشده است.',nearby(name,[...funcs.keys(),...builtinNames,...builtins.keys()])||'تابع را با fn تعریف کن.');
      let v;
      const x=inputs[0];
      if(code==='csv'){
        expect(0,1);
        v=tableFromCSV(inputs.length?x:options.csv,t);
        // Keep the entire raw CSV out of compact explanations.
        return proof?item(v,[name+'()']):atom(v);
      }else if(code==='group'){
        expect(2);v=group(x,inputs[1],t);
      }else if(code==='number'){
        expect(1);v=list(x)?validList(x.map(a=>toNumber(a,t,true)),t):toNumber(x,t,true);
      }else if(code==='count'&&x instanceof Table){
        expect(1);v=new Q(BigInt(x.length));
      }else if(code==='sort'||code==='median'||code==='unique'){
        expect(1);const seq=expectList(x,t);
        if(code==='unique'){
          spend(t,seq.length);
          v=[...new Map(seq.map(a=>[keyOf(a),a])).values()];
        }else{
          spend(t,seq.length*Math.ceil(Math.log2(seq.length+1)));
          for(const a of seq)expectNum(a,t);
          const sorted=seq.slice().sort(order);
          if(code==='sort')v=sorted;
          else{
            if(!sorted.length)fail(t,'فهرست خالی میانه ندارد.');
            const mid=Math.floor(sorted.length/2);
            v=sorted.length%2?sorted[mid]:calc('/',calc('+',sorted[mid-1],sorted[mid],t),new Q(2n),t);
          }
        }
      }else if(code==='range'){
        expect(2);
        const first=asInt(x,t),end=asInt(inputs[1],t),step=first<=end?1n:-1n;
        if(absN(end-first)>=BigInt(limits.list))fail(t,'این بازه بیش از ۲۰۰۰ عدد دارد.');
        const seq=[];
        for(let i=first;i!==end+step;i+=step)seq.push(new Q(i));
        v=validList(seq,t);
      }else if(code==='abs'||code==='round'){
        expect(1,code==='round'?2:1);
        const d=inputs.length===2?asInt(inputs[1],t):0n;
        if(d<0n||d>12n)fail(t,'تعداد رقم اعشار باید بین ۰ و ۱۲ باشد.');
        function roundOne(val){
          expectNum(val,t);
          return code==='abs'?new Q(absN(val.n),val.d,t):new Q(rounded(val,d),10n**d,t);
        }
        v=list(x)?validList(x.map(roundOne),t):roundOne(x);
      }else{
        expect(1);const seq=expectList(x,t);spend(t,seq.length);
        if(code==='count')v=new Q(BigInt(seq.length));
        else if(code==='sum'||code==='mean'){
          if(code==='mean'&&!seq.length)fail(t,'فهرست خالی میانگین ندارد.');
          v=seq.reduce((a,b)=>calc('+',a,expectNum(b,t),t),new Q(0n));
          if(code==='mean')v=calc('/',v,new Q(BigInt(seq.length)),t);
        }else{
          if(!seq.length)fail(t,'فهرست خالی کمینه یا بیشینه ندارد.');
          seq.forEach(k=>expectNum(k,t));
          v=seq.reduce((a,b)=>calc(code==='min'?'<':'>',a,b,t)?a:b);
        }
        if(proof&&['sum','mean'].includes(code)&&seq.length>=2&&seq.length<=8){
          let text=seq.map(q=>describe(q)).join(' + ');
          if(code==='mean')text='('+text+') ÷ '+seq.length;
          return item(v,[trunc(text,180)],code==='sum'?4:5);
        }
      }
      if(!proof)return atom(v);
      return item(v,[trunc(name+'('+inputs.map(describe).join(', ')+')',180)]);
    }
    function evaluate(node,scope,level=0){
      const t=node.t;spend(t);
      if(level>96)fail(t,'عبارت بیش از حد تو در تو است.','با چند نام جدا به محاسبات میانی مقدار بده.');
      const get=x=>evaluate(x,scope,level+1);
      const op=t.v;
      if(node.kind==='const'){
        if(typeof node.value==='string'&&node.value.length>limits.string)fail(t,'حداکثر طول هر متن ۴۰۰۰ نویسه است.');
        return atom(node.value);
      }
      if(node.kind==='var'){const binding=lookup(scope,t);return proof?atom(binding.v):binding;}
      if(node.kind==='list')return atom(validList(node.args.map(x=>get(x).v),t));
      if(node.kind==='call')return fnCall(t,node.args.map(x=>get(x).v),level);
      if(node.kind==='column'){
        const result=column(get(node.base).v,node.name,t);
        return proof?item(result,[trunc(node.base.kind==='var'?node.base.t.v+'.'+node.name:'['+JSON.stringify(node.name)+']')]):atom(result);
      }
      if(node.kind==='select'){
        const values=get(node.base).v,key=get(node.key).v;
        if(values instanceof Table){
          const result=typeof key==='string'?column(values,key,t):filterRows(values,key,t);
          return proof?item(result,[trunc(describe(values)+'['+describe(key)+']',180)]):atom(result);
        }
        expectList(values,t);
        const steps=proof?[trunc(describe(values)+'['+describe(key)+']',180)]:empty;
        if(list(key)){
          if(key.length!==values.length)fail(t,'تعداد شرط‌ها و اعضای فهرست برابر نیست.');
          const subset=values.filter((_,i)=>expectBool(key[i],t));
          return item(validList(subset,t),steps);
        }
        const index=asInt(key,t);
        if(index<1n||index>BigInt(values.length))fail(t,'شمارهٔ عضو خارج از فهرست است.','در روا اولین عضو شمارهٔ ۱ دارد.');
        return item(values[Number(index)-1],steps);
      }
      if(node.kind==='unary'){
        const a=get(node.x).v;
        const unary=v=>op==='not'?!expectBool(v,t):op==='-'?calc('-',new Q(0n),v,t):expectNum(v,t);
        return item(list(a)?validList(a.map(unary),t):unary(a),proof?[op+(op==='not'?' ':'')+describe(a)]:empty,6);
      }
      const a=get(node.left);
      if(op==='and'||op==='or'){
        const x=expectBool(a.v,t);
        if(op==='and'?!x:x)return item(x,proof?[String(x)+' '+op+' …']:empty,node.prec);
        const b=get(node.right);
        return item(expectBool(b.v,t),proof?proofPair(op,node.prec,a,b):empty,node.prec);
      }
      const b=get(node.right);
      const la=list(a.v),lb=list(b.v);
      let value;
      if(la||lb){
        if(la&&lb&&a.v.length!==b.v.length)fail(t,'طول دو فهرست یکی نیست.','به ازای هر مقدار در فهرست اول، یک مقدار در فهرست دوم بنویس.');
        const seq=la?a.v:b.v;
        value=validList(seq.map((_,i)=>calc(op,la?a.v[i]:a.v,lb?b.v[i]:b.v,t)),t);
      }else value=calc(op,a.v,b.v,t);
      return item(value,proof?proofPair(op,node.prec,a,b):empty,node.prec);
    }
    function emit(kind,r,label,t){
      if(kind==='check'&&!expectBool(r.v,t))fail(t,'نتیجه با چیزی که انتظار داشتی یکی نیست.',r.steps.at(-1)||'شرط را بازبینی کن.');
      if(kind==='chart'){
        const arr=expectList(r.v,t);
        if(!arr.length||arr.length>40)fail(t,'نمودار بین ۱ تا ۴۰ عدد لازم دارد.');
        for(const v of arr)expectNum(v,t);
      }
      const table=r.v instanceof Table?preview(r.v):null;
      const text=table?asText(table):show(r.v);
      total+=text.length;
      if(total>44000||out.length>=limits.outputs)fail(t,'خروجی خیلی طولانی شد.','بخشی از فهرست را نمایش بده یا از جمع و میانگین استفاده کن.');
      out.push({kind,text,label,line:t.row,steps:kind==='why'?[...r.steps]:[],values:kind==='chart'?r.v.map(q=>({text:fmt(q),n:Number(q.n)/Number(q.d)})):undefined});
      if(table)out.at(-1).table=table;
      if(trace&&kind==='why')Object.assign(out.at(-1),trace.collect());
    }
    function block(statements){
      for(const st of statements){
        const {t,kind,name}=st;spend(t);
        if(kind==='fn'){
          if(funcs.has(name)||builtins.has(name)||builtinNames.has(name))fail(t,'نام این تابع قبلاً استفاده شده است.');
          funcs.set(name,st);continue;
        }
        proof=kind==='why'||kind==='check'||(explain&&kind==='assign');
        if(trace)trace.begin();
        if(optimized&&kind==='for'){
          const fast=ints.tryLoop(st,globals,funcs,budget);
          if(fast){
            spend(t,fast.charge);
            for(const [key,n] of fast.results)globals.set(key,atom(new Q(n)));
            const tail=st.body.at(-1);
            last={r:globals.get(tail.name),name:tail.name,t:tail.t};
            if(options.stats)options.stats.optimizedLoops++;
            continue;
          }
        }
        const varName=st.expr.kind==='var'?st.expr.t.v:'';
        const r=((kind==='why'||kind==='assign')&&varName)?lookup(globals,st.expr.t):evaluate(st.expr,globals);
        if(kind==='if'){block(expectBool(r.v,t)?st.body:st.alt||[]);continue;}
        if(kind==='for'){
          const seq=expectList(r.v,t),saved=globals.get(name);
          const refs=trace?.mark();
          for(const el of seq){
            spend(t);
            const binding=atom(el);
            globals.set(name,trace?trace.bind(binding,name,t,'',refs):binding);
            block(st.body);
          }
          if(saved)globals.set(name,saved);else globals.delete(name);
          continue;
        }
        if(kind==='assign'){
          const binding=trace?trace.bind(r,name,t,varName||r.steps[0]||''):r;
          globals.set(name,binding);last={r:binding,name,t};continue;
        }
        emit(kind==='value'?'show':kind,r,varName,t);
      }
    }
    block(program);
    if(!out.length&&last)emit('show',last.r,last.name,last.t);
    return out;
  }
  return Object.freeze({run,compile,scan,parse,version:'0.3.0',RavaError,limits});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Rava;
