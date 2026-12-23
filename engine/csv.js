'use strict';
// Parse text already provided by the host. There is deliberately no filesystem API.
const RavaCSV = (() => {
  function separator(text){
    const hits=new Map([[',',0],[';',0],['\t',0]]);
    let quoted=false;
    for(const c of text){
      if(c==='"')quoted=!quoted;
      if(quoted)continue;
      if(c==='\n')break;
      if(hits.has(c))hits.set(c,hits.get(c)+1);
    }
    return [...hits].sort((a,b)=>b[1]-a[1])[0][0];
  }

  function read(input,{error,normalize,limits,convert}){
    if(typeof input!=='string')error('دادهٔ CSV لازم است.','فایل را از بخش «داده‌ها» انتخاب کن یا در ترمینال از --csv استفاده کن.');
    if(input.length>limits.csv)error('حجم CSV بیش از حد مجاز است.');
    const text=input.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
    if(!text.trim())error('دادهٔ CSV خالی است.');
    const sep=separator(text.replace(/^\n+/,'')),names=[],columns=[];
    let i=0,row=0;
    while(i<text.length){
      if(text[i]==='\n'){i++;continue;}
      const fields=[];
      row++;
      const invalid=message=>error('ردیف '+row+' در CSV — '+message);
      while(true){
        let field='';
        const quoted=text[i]==='"';
        if(quoted){
          i++;
          for(;;){
            const end=text.indexOf('"',i);
            if(end<0)invalid('گیومه بسته نشده است.');
            field+=text.slice(i,end);i=end+1;
            if(text[i]!=='"')break;
            i++;field+='"';
          }
          if(i<text.length&&text[i]!==sep&&text[i]!=='\n')invalid('بعد از گیومه جداکننده لازم است.');
        }else{
          const start=i;
          while(i<text.length&&text[i]!==sep&&text[i]!=='\n'){
            if(text[i]==='"')invalid('گیومه باید ابتدای خانه باشد.');
            i++;
          }
          field=text.slice(start,i).trim();
        }
        if(row>1&&!quoted&&!field)invalid('خانهٔ خالی در ستون '+(names[fields.length]||fields.length+1)+' پیدا شد. برای متن خالی "" بنویس.');
        if(field.length>limits.string)invalid('متن یک خانه بیش از حد بلند است.');
        fields.push(field);
        if(fields.length>limits.columns)invalid('جدول حداکثر ۳۲ ستون دارد.');
        if(text[i]!==sep)break;
        i++;
      }
      if(text[i]==='\n')i++;
      if(row===1){
        for(const raw of fields){
          const name=normalize(raw.trim());
          if(!name||name.length>80||/[\n\t]/.test(name))invalid('برای هر ستون یک نام کوتاه بنویس.');
          if(names.includes(name))invalid('نام ستون «'+name+'» تکراری است.');
          names.push(name);columns.push([]);
        }
      }else{
        if(fields.length!==names.length)invalid('تعداد ستون‌ها باید '+names.length+' باشد.');
        if(row>limits.list+1)invalid('هر جدول حداکثر ۲۰۰۰ ردیف دارد.');
        if((row-1)*names.length>limits.cells)invalid('جدول بیش از ۱۶۰۰۰ خانه دارد.');
        fields.forEach((v,j)=>columns[j].push(v));
      }
    }
    // Infer a number column only when every cell is numeric and no ID would lose leading zeros.
    columns.forEach((col,j)=>{
      const numbers=col.map(s=>convert(s,sep===';'));
      if(numbers.every(x=>x!==null))columns[j]=numbers;
    });
    return {names,columns};
  }
  return Object.freeze({read});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=RavaCSV;
