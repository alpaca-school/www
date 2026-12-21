"use strict";
(() => {
const W=595.304,H=841.89;
const $=id=>document.getElementById(id);
const ids=["shares","applied","kana","name","gender","birth","zip","address","tel","fax","ref","refTel"];
const fake=[
 {shares:"5",applied:"2026-12-21",kana:"ミホン ハナ",name:"見本 はな",gender:"female",birth:"1955-07-14",zip:"0000000",address:"沖縄県 見本市 見本町1-2-3\n見本ハイツ101",tel:"000-0000-0000",fax:"000-0000-0001",ref:"紹介 見本",refTel:"000-0000-0002"},
 {shares:"7",applied:"2026-12-22",kana:"ミホン ソラ",name:"見本 そら",gender:"male",birth:"1963-10-23",zip:"000-1234",address:"沖縄県 見本市 試作通り4-5-6\n試作ハイツ202",tel:"000-0000-0010",fax:"000-0000-0011",ref:"別の 見本",refTel:"000-0000-0012"}
];
const marks=[
 ["shares","口数",286,188,61,19],["shares","金額",412,188,96,19,"money"],
 ["applied","申込年月日",389,220,135,17],
 ["kana","フリガナ",139,263,206,19],["name","氏名",146,294,196,20],
 ["gender","男",395,296,27,18,"male"],["gender","女",458,296,29,18,"female"],
 ["birth","生年月日",254,324,160,20],["zip","郵便番号",149,353,129,18],
 ["address","住所",149,383,319,19],["address","住所（続き）",149,414,319,19,"address2"],
 ["tel","電話",148,443,153,19],["fax","FAX",373,443,162,19],
 ["ref","ご紹介者名",148,473,153,19],["refTel","紹介者の電話",405,473,130,19]
];
const place={
 shares:[287,190,58,15],money:[412,190,96,15],
 appliedYear:[391,220,48,16],appliedMonth:[455,220,26,16],appliedDay:[496,220,26,16],
 kana:[140,265,205,16],name:[146,294,196,20],
 birthYear:[256,326,54,17],birthMonth:[326,326,36,17],birthDay:[378,326,36,17],
 zipFirst:[151,356,49,16],zipLast:[216,356,60,16],
 address:[149,385,319,17],address2:[149,415,319,17],
 tel:[149,445,152,17],fax:[373,445,162,17],
 ref:[149,475,152,17],refTel:[405,475,129,17]
};
const status=$("status"),make=$("generate"),open=$("open"),save=$("save");
let url=null,count=0,ready=false,busy=false,demo=false;
const normalize=s=>s.normalize("NFKC").replace(/[‐‑‒–—−]/g,"-").trim();
const fmt=new Intl.NumberFormat("ja-JP");
const moneyFor=(n)=>/^\d{1,6}$/.test(n)&&Number(n)>0 ? fmt.format(Number(n)*1000):"";
const text=id=>$(id).value.trim();
const markElements=[];
for(const [id,label,x,y,w,h,sub] of marks){
 const b=document.createElement("button");b.type="button";b.className="hot"+(id==="gender"?" mark":"");
 b.style.left=(100*x/W)+"%";b.style.top=(100*y/H)+"%";
 b.style.width=(100*w/W)+"%";b.style.height=(100*h/H)+"%";
 b.setAttribute("aria-label",label+"の入力欄へ");
 b.addEventListener("click",()=>$(id).focus());
 $("paper").append(b);markElements.push({b,id,label,sub});
}
function refresh(){
 $("clear").hidden=!demo;
 const money=moneyFor(normalize(text("shares")));
 $("money").textContent=money?money+" 円":"未入力";
 for(const {b,id,label,sub} of markElements){
   if(id==="gender"){b.textContent=text(id)===sub?"✓ "+label:label;continue;}
   if(sub==="money"){b.textContent=money||label;continue;}
   if(id==="address"){
     const lines=text(id).split(/\n/);
     b.textContent=(sub?lines[1]:lines[0])||label;continue;
   }
   b.textContent=text(id)||label;
 }
}
function hide(){
 if(url)URL.revokeObjectURL(url);
 url=null;
 for(const a of [open,save]){a.hidden=true;a.removeAttribute("href");}
}
function announce(message,error=false){
 status.textContent=message;status.classList.toggle("error",error);
}
function changed(){hide();refresh();if(ready&&!busy)announce("入力内容を確認したら「PDFを作る」を押してください。");}
for(const id of ids) $(id).addEventListener("input",changed);
for(const [button,n] of [["sample",0],["second",1]])
 $(button).addEventListener("click",()=>{demo=true;for(const id of ids) $(id).value=fake[n][id];changed();});
$("clear").addEventListener("click",()=>{demo=false;for(const id of ids)$(id).value="";changed();$("shares").focus();});
refresh();
const template=fetch("template.pdf",{credentials:"same-origin"}).then(res=>{
 if(!res.ok)throw new Error("template");return res.arrayBuffer();
});
template.then(()=>{ready=true;make.disabled=false;changed();}).catch(()=>announce("用紙を読み込めませんでした。ページを再読み込みしてください。",true));
const font=t=>t+'px "Hiragino Sans","Yu Gothic","Noto Sans CJK JP",sans-serif';
const measurer=document.createElement("canvas").getContext("2d");
const width=(s,t)=>{measurer.font=font(t);return measurer.measureText(s).width;};
const graphemes=s=>typeof Intl.Segmenter==="function"?Array.from(new Intl.Segmenter("ja",{granularity:"grapheme"}).segment(s),r=>r.segment):Array.from(s);
function addrLines(input) {
 if(!input)return [];
 const limit=place.address[2]-5, maxPer=2;
 const lines=[];
 for(const original of input.split(/\r?\n/)){
   let row="";
   for(const c of graphemes(original.trim())){
     if(row&&width(row+c,11.5)>limit){lines.push(row);row="";}
     row+=c;
   }
   lines.push(row);
 }
 if(lines.length>maxPer)throw new FieldError("address","住所が用紙の2行に収まりません。改行や表記を調整してください。");
 return lines;
}
class FieldError extends Error {constructor(id,msg){super(msg);this.field=id;}}
function pieces(){
 const vals=Object.fromEntries(ids.map(id=>[id,text(id)]));
 const cols=[];
 const add=(where,value,field=where)=>{if(value)cols.push({where,value,field});};
 const n=normalize(vals.shares);
 if(n&&!moneyFor(n))throw new FieldError("shares","出資口数は1以上の数字で入力してください。");
 add("shares",n?String(Number(n)):"");add("money",moneyFor(n),"shares");
 for(const id of ["applied","birth"]){
   if($(id).validity.badInput || ($(id).value && !$(id).validity.valid))throw new FieldError(id,"年月日を確認してください。");
   if(!vals[id])continue;
   const match=/^(\d{4})-(\d{2})-(\d{2})$/.exec(vals[id]);
   if(!match)throw new FieldError(id,"年月日を確認してください。");
   for(const [i,key] of ["Year","Month","Day"].entries())add(id+key,String(Number(match[i+1])),id);
 }
 for(const key of ["kana","name","ref"])add(key,vals[key]);
 for(const key of ["tel","fax","refTel"]){
   const v=normalize(vals[key]);if(v&&!/^[+0-9() -]+$/.test(v))throw new FieldError(key,"電話・FAXには数字、ハイフンなどを使ってください。");add(key,v);
 }
 if(vals.zip){
   const zip=normalize(vals.zip).replace(/-/g,"");
   if(!/^\d{7}$/.test(zip))throw new FieldError("zip","郵便番号は7桁の数字を入力してください。");
   add("zipFirst",zip.slice(0,3),"zip");add("zipLast",zip.slice(3),"zip");
 }
 const address=addrLines(vals.address);
 add("address",address[0]);add("address2",address[1],"address");
 return {cols,gender:vals.gender};
}
function nameImage(value,box,startSize,rightAlign,label){
 const [, ,w,h]=box,scale=5;
 const canvas=document.createElement("canvas");canvas.width=Math.ceil(w*scale);canvas.height=Math.ceil(h*scale);
 const ctx=canvas.getContext("2d");ctx.scale(scale,scale);
 let size=startSize;
 while(size>8.5&&width(value,size)>w-5)size-=.5;
 if(width(value,size)>w-5) throw new FieldError(label,"用紙の欄に収まりません。文字数を減らしてから、もう一度お試しください。");
 ctx.font=font(size);ctx.textBaseline="middle";ctx.textAlign=rightAlign?"right":"left";ctx.fillStyle="#111";
 ctx.fillText(value,rightAlign?w-2:2,h/2);
 return canvas.toDataURL("image/png");
}
async function paint(doc,page,record){
 for(const {where,value,field} of record.cols){
   const box=place[where],[x,y,w,h]=box;
   const right=/Year$|Month$|Day$/.test(where)||where==="money"||where==="shares";
   const size=where==="name"?13:where==="address"||where==="address2"?11.5:11;
   const img=await doc.embedPng(nameImage(value,box,size,right,field));
   page.drawImage(img,{x,y:H-y-h,width:w,height:h});
 }
 if(record.gender==="male"||record.gender==="female"){
   const x=record.gender==="male"?399.2:462.8,y=H-307;
   const tick={thickness:1.1,color:PDFLib.rgb(.05,.05,.05)};
   page.drawLine({...tick,start:{x,y},end:{x:x+2,y:y-2}});
   page.drawLine({...tick,start:{x:x+2,y:y-2},end:{x:x+6.4,y:y+3}});
 }
}
const controls=ids.map($).concat($("sample"),$("second"),$("clear"));
make.addEventListener("click",async()=>{
 hide();let values;
 try{values=pieces();}catch(e){announce(e.message,true);$(e.field)?.focus();return;}
 if(!values.cols.length&&!values.gender){announce("見本を入れるか、どれか1項目を入力してください。",true);return;}
 make.disabled=true;busy=true;for(const el of controls)el.disabled=true;announce("PDFを作っています。");
 try {
   const doc=await PDFLib.PDFDocument.load((await template).slice(0));
   const page=doc.getPage(0);await paint(doc,page,values);
   if(demo){
     const font=await doc.embedFont(PDFLib.StandardFonts.Helvetica);
     page.drawText("SAMPLE - DO NOT SUBMIT",{x:18,y:H-17,size:8,font,color:PDFLib.rgb(.57,.10,.07)});
   }
   save.download=demo?"高齢協-組合加入申込書-見本.pdf":"高齢協-組合加入申込書.pdf";
   const bytes=await doc.save();
   url=URL.createObjectURL(new Blob([bytes],{type:"application/pdf"}));
   open.href=save.href=url;open.hidden=save.hidden=false;
   announce((demo?"見本・提出不可：":"")+ ++count+"回目のPDFができました。「PDFを開く」または「PDFを保存」を選んでください。");
 } catch(e) {
   announce(e instanceof FieldError?e.message:"PDFを作れませんでした。もう一度お試しください。",true);
   if(e instanceof FieldError){const target=$(e.field);target.disabled=false;target.focus();}
 } finally {
   for(const el of controls)el.disabled=false;busy=false;make.disabled=false;
 }
});
})();
