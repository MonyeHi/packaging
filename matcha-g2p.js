// Matcha-icefall-zh-baker (single female speaker) frontend.
// Longest-match over the baker lexicon keeps polyphones right
// (银行行长 -> yin2 hang2 hang2 zhang3); digits/units reuse g2p normalize.
import {normalize,numWords,DIGITS,LETTERS} from "./g2p.js";
let lex=null,tok=null;
const DOMAIN={"鸡蛋":"ji1 dan4","牛奶":"niu2 nai3","冰袋":"bing1 dai4","商品":"shang1 pin3","顾客":"gu4 ke4","备注":"bei4 zhu4","豆腐":"dou4 fu5","馄饨":"hun2 tun5","螺蛳粉":"luo2 si1 fen3","抹茶":"mo3 cha2","扎啤":"zha1 pi2","漯河":"luo4 he2","乐陵":"lao4 ling2","句容":"ju1 rong2","莆田":"pu2 tian2","沃尔玛":"wo4 er3 ma3","沃集鲜":"wo4 ji2 xian1"};
async function load(){
 if(lex)return;
 const [lx,tk]=await Promise.all([fetch(new URL("./lexicon.txt",import.meta.url)).then(r=>r.text()),
  fetch(new URL("./tokens.txt",import.meta.url)).then(r=>r.text())]);
 lex=new Map(); for(const line of lx.split("\n")){const i=line.indexOf(" ");if(i>0)lex.set(line.slice(0,i),line.slice(i+1).trim().split(/\s+/));}
 for(const [k,v] of Object.entries(DOMAIN))lex.set(k,v.split(" "));
 tok=new Map(); for(const line of tk.split("\n")){const p=line.trim().split(/\s+/);if(p.length===2)tok.set(p[0],+p[1]);}
}
export async function matchaIds(text){
 await load();
 const t=normalize(text),syls=[];
 for(let i=0;i<t.length;){
  const ch=t[i];
  if(/[0-9]/.test(ch)){let j=i;while(j<t.length&&/[0-9.]/.test(t[j]))j++;
   const num=t.slice(i,j).replace(/\.+$/,"");
   if(num.replace(".","").length>=7)syls.push(...[...num].filter(c=>c!==".").map(d=>DIGITS[+d]));
   else syls.push(...numWords(num));
   i=j;continue;}
  if(/[A-Za-z]/.test(ch)){syls.push(LETTERS[ch.toLowerCase()]);i++;continue;}
  let hit=null;
  for(let len=Math.min(6,t.length-i);len>=1;len--){const w=t.slice(i,i+len);if(lex.has(w)){hit=[w,lex.get(w)];break;}}
  if(hit){syls.push(...hit[1]);i+=hit[0].length;continue;}
  if("，。！？；：、,.!?;:".includes(ch))syls.push(ch==="，"||ch==="、"||ch==="；"||ch==="："?",":ch==="。"?".":ch);
  i++;
 }
 for(let i=0;i<syls.length-1;i++){const next=syls[i+1];
  if(syls[i]==="bu4"&&next.endsWith("4"))syls[i]="bu2";
  if(syls[i]==="yi1"&&/[12345]$/.test(next))syls[i]=next.endsWith("4")?"yi2":"yi4";}
 const ids=[];
 for(const s of syls){const id=tok.get(s);if(id!==undefined)ids.push(1,id);}
 ids.push(1);
 return ids;
}
