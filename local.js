window.Local=(()=>{
const clean=x=>x.normalize("NFKC").replace(/\s/g,"")
function notes(raw){
 const src=clean(raw).replace(/如遇缺货[,，]?其他商品继续配送(\(缺货商品退款\))?|缺货商品退款|【?[A-Za-z]{0,5}\d{7,}】?|无备注|无需备注/g,"").replace(/[【】()[\]]/g,"，")
 const out=[],check=[]
 for(let c of src.split(/[,，。!！;；、\n]/).filter(Boolean)){
 c=c.replace(/(?:请)?(?:骑手|外卖员|配送员|小哥|到达后|到了|送到|放在?门口|放在?前台|放在?保安|不要敲门|别敲门|不要打电话|不用打电话|不要按门铃|请按门铃|送货前|联系我取货|电话通知|送上楼|放外卖柜).*?(?=请加冰袋|不要加冰袋|请分开装|鸡蛋|牛奶|$)/g,"")
 if(!c||/^(谢谢|无|好的|请|麻烦了)$/.test(c))continue
 if(/(缺货|无货).*(沟通|电话|联系|退款|配送)|电话|手机号|地址|楼栋|门牌|送达|敲门|门铃|外卖柜|门卫|单元/.test(c)){check.push(c);continue}
 if(/冰品|冰袋|保温|保冷|袋子|打包|包装|餐具|筷子|吸管|勺子|分开|分袋|装袋|多装|不要装|少装|单独|隔开|放上|放下|放底|轻放|易碎|防碎|别压|勿压|不要压|防漏|封口|密封|小票|发票|日期|新鲜|临期|帮挑|挑选|冷藏|冷冻|加热|替换|换成|不要换|不要辣|切开|去皮|备货|打结|保质期|打冰|加冰|不要冰|多给|赠品|标签/.test(c))out.push(c)
 else check.push(c)
 }
 return {packNote:[...new Set(out)].join("，"),customerNote:[...new Set(check)].join("，").slice(0,200)}
}
function parse(lines){
 const rowsIn=lines.rows||lines.map(text=>({text,cells:[{x:0,y:0,w:0,h:0,text,score:1}],y:0,h:0,score:1}))
 const W=lines.image?.width||0,H=lines.image?.height||0
 // Column filter: when a second receipt intrudes (order2 photo), keep the
 // column holding most product codes; drop cells far right of it.
 let rows=rowsIn,secondReceipt=false
 if(W){
  const codeCells=rowsIn.flatMap(r=>r.cells.filter(c=>/^\D{0,3}\d{11,13}\D{0,2}$/.test(clean(c.text))))
  if(codeCells.length>=3){
   const xs=codeCells.map(c=>c.x).sort((a,b)=>a-b),mainX=xs[Math.floor(xs.length/2)]
   const cut=mainX+W*.34
   if(rowsIn.some(r=>r.cells.some(c=>c.x>cut&&/顾客备注|商品名称|汇总/.test(clean(c.text))))){
    secondReceipt=true
    rows=rowsIn.map(r=>{const cells=r.cells.filter(c=>c.x<=cut);return {...r,cells,text:cells.map(c=>c.text).join(" ")}}).filter(r=>r.text.trim())
   }
  }
 }
 const t=rows.map(r=>clean(r.text)),all=t.join("\n"),hdr=all.split(/预计送达|收货人|商品名称|单价\(元\)/)[0]
 const numMatch=hdr.match(/[A-Z]-[A-Z]{1,3}\d{1,5}/i)||hdr.match(/[WARTMB][\- ]?\d{1,5}(?!\d)/i)
 const raw=hdr.match(/(?:顾客|用户|客户|订单)?备[注汪][:：]?([\s\S]*?)(?=\n\d{12,}|预计|收货|$)/)?.[1]||""
 const noteBox=(()=>{const r=rows.find(r=>/备注|冰袋|缺货时/.test(clean(r.text)));return r&&W?boxOf([r],W,H):null})()
 const j={...notes(raw),rawNote:clean(raw).slice(0,200),noteBox,secondReceipt,
  number:numMatch?.[0]?.toUpperCase()||"",
  order_barcode_text:hdr.match(/(?:^|\n)(\d{14,28})(?=\n|$)/)?.[1]||"",
  delivery_eta:all.match(/预计送达[^\n]*?(\d{1,2}:\d\d)/)?.[1]||"",
  multiple:false,incomplete:true,items:[],skippedZero:0,
  total_units:all.match(/实际发货数量[:]?\s*(\d+)/)?.[1]||""}
 if(/冰袋|请加冰|含冰品/.test(hdr)&&!/冰袋/.test(j.packNote))j.packNote=(j.packNote+"，含冰品，请加冰袋").replace(/^，/,"")
 if(/缺货时电话|货时电话|缺货.*电话.*沟通/.test(hdr)&&!/缺货/.test(j.customerNote))j.customerNote=(j.customerNote+"，缺货时电话与我沟通").replace(/^，/,"")
 if(/冰袋/.test(raw)&&!/冰袋/.test(j.packNote))j.packNote=(j.packNote+"，含冰品，请加冰袋").replace(/^，/,"")
 let start=rows.findIndex(r=>/单价|小计|订量|商品名称|编码|城码/.test(clean(r.text)))
 if(start<0)start=rows.findIndex(r=>/\d{11,13}/.test(clean(r.text)))-1
 let nameRows=[]
 const flushName=()=>nameRows.map(r=>clean(r.text)).join("").slice(-140)
 for(let k=start+1;k<rows.length;k++){
  const l=t[k],sp=rows[k].text.normalize("NFKC")
  if(/^(汇总|合计|商品总价|运费|用户实付|操作人)/.test(l)){
   const m=sp.match(/(?:汇总|合计)\s*(\d+)\s+(\d+)\s*\*?\s+[\d.]+/)||sp.match(/(?:汇总|合计)\s*(\d+)(\d)\*\s/)
   if(m)j.total_units=m[2];break}
  if(!l||/^(备注|配送|收货|电话|地址|订单|预计|发货金额|含运费|冷冻冷藏|沃尔玛|准时达|备货|缺货|下载|咨询)/.test(l))continue
  const cm=sp.match(/([0-9]{8,14})(?![0-9])/)
  if(cm&&cm[1].length>=10){
   const rest=sp.slice(cm.index+cm[1].length)
   const toks=[...rest.matchAll(/(\d+(?:\.\d+)?)(\*)?/g)].map(m=>({v:parseFloat(m[1]),dec:m[1].includes("."),star:!!m[2]}))
   const ints=toks.filter(x=>!x.dec),prices=toks.filter(x=>x.dec)
   let ordered=null,shipped=null,inferred=false
   if(ints.length>=2){ordered=ints[0].v;shipped=ints[1].v}
   else if(ints.length===1)shipped=ints[0].v
   if(prices.length>=2&&prices[0].v>0){
    const ratio=Math.round(prices[1].v/prices[0].v)
    if(Math.abs(ratio*prices[0].v-prices[1].v)<.07){
     if(shipped===null){shipped=ratio;inferred=true}
     else if(shipped!==ratio&&ints.length<2){shipped=ratio;inferred=true}
    }
   }
   if(shipped===null&&prices.length>=2&&prices[0].v>0&&prices[1].v/prices[0].v>.5&&prices[1].v/prices[0].v<1.6){shipped=1;inferred=true}
   if(prices.length&&prices[prices.length-1].v===0&&ints.some(x=>x.star))shipped=0
   if(shipped!==null&&(shipped>60||ordered!==null&&shipped>ordered&&shipped>20))shipped=null
   const name=flushName(),nameList=nameRows;nameRows=[];nameRowsCache=[]
   if(shipped===0){j.skippedZero++;continue}
   const score=Math.min(rows[k].score??1,...nameList.map(r=>r.score??1))
   // Per-field check reasons + sub-boxes: tell the user WHAT to verify
   // (品名/编码/件数) and box only that field on the receipt, not the row.
   const cells=rows[k].cells||[]
   const codeCell=cells.find(c=>clean(c.text).includes(cm[1]))||cells.find(c=>/\d{8,}/.test(clean(c.text)))
   const qtyCells=cells.filter(c=>c!==codeCell&&/\d/.test(c.text))
   const nameScore=nameList.length?Math.min(...nameList.map(r=>r.score??1)):0
   const boxes=W?{name:nameList.length?boxOf(nameList,W,H):null,
    code:codeCell?boxOf([{cells:[codeCell]}],W,H):null,
    quantity:qtyCells.length?boxOf([{cells:qtyCells}],W,H):null}:null
   const checks=[]
   if(!name)checks.push({field:"name",label:"品名没读到"})
   else if(nameScore<.82)checks.push({field:"name",label:"品名可能有错字"})
   if(cm[1].length<12)checks.push({field:"code",label:"编码不完整，只有"+cm[1].length+"位"})
   else if(codeCell&&(codeCell.score??1)<.82)checks.push({field:"code",label:"编码可能读错一位"})
   if(shipped===null)checks.push({field:"quantity",label:"件数没读到"})
   else if(inferred)checks.push({field:"quantity",label:"件数"+shipped+"是按金额推算的"})
   else if(ordered!==null&&shipped>ordered)checks.push({field:"quantity",label:"发货"+shipped+"比订量"+ordered+"还多"})
   else if(qtyCells.length&&Math.min(...qtyCells.map(c=>c.score??1))<.7)checks.push({field:"quantity",label:"件数可能读错"})
   j.items.push({name:name||"待核对商品",code:cm[1],quantity:shipped??"",
    ordered,uncertain:checks.length>0,checks,boxes,
    score:Math.round(score*100)/100,box:W?boxOf([...nameList,rows[k]],W,H):null})
   continue
  }
  if(/[\u4e00-\u9fff]/.test(l)&&!/(\d+栋|\d+号楼|手机|小区|街道|收件|APP|规则)/.test(l)){
   nameRows.push(rows[k]);if(nameRows.length>2)nameRows=nameRows.slice(-2)}
 }
 if(!j.total_units)j.total_units=all.match(/订单有(\d+)件/)?.[1]||""
 if(!j.packNote&&!j.customerNote&&j.rawNote&&!/电话[:：]?\d|收货地址/.test(j.rawNote))j.customerNote=j.rawNote
 let sum=j.items.reduce((a,i)=>a+(+i.quantity||0),0)
 const blanks=j.items.filter(i=>i.quantity==="")
 if(j.total_units!==""&&blanks.length&&+j.total_units-sum===blanks.length){
  for(const i of blanks){i.quantity=1;i.uncertain=true;i.inferredFromTotal=true;(i.checks??=[]).push({field:"quantity",label:"件数1是按票面总数推算的"})}
  sum=+j.total_units
 }
 j.parsedUnits=sum;j.totalMismatch=j.total_units!==""&&+j.total_units!==sum
 if(j.totalMismatch)for(const i of j.items)if(i.quantity==="")i.uncertain=true
 return j
}
function boxOf(rs,W,H){
 const cells=rs.flatMap(r=>r.cells||[]).filter(c=>c.w>0)
 if(!cells.length)return null
 const x=Math.min(...cells.map(c=>c.x)),y=Math.min(...cells.map(c=>c.y))
 const x2=Math.max(...cells.map(c=>c.x+c.w)),y2=Math.max(...cells.map(c=>c.y+c.h))
 const r=v=>Math.round(v*1000)/1000
 return {x:r(Math.max(0,x/W-.01)),y:r(Math.max(0,y/H-.004)),w:r(Math.min(1,(x2-x)/W+.02)),h:r(Math.min(1,(y2-y)/H+.008))}
}
async function read(file,fast){
 const m=await import('./ocr.js'),r=await (fast?m.readFast(file):m.read(file)),rows=[]
 const items=[...r.items].sort((a,b)=>Math.min(...a.poly.map(p=>p[1]))-Math.min(...b.poly.map(p=>p[1])))
 for(const item of items){
  const xs=item.poly.map(p=>p[0]),ys=item.poly.map(p=>p[1])
  const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y
  const cy=y+h/2
  let row=rows.find(a=>Math.abs(a.cy-cy)<Math.max(10,Math.min(a.h,h)*.6))
  if(!row)rows.push(row={y,h,cy,cells:[]})
  row.y=Math.min(row.y,y);row.h=Math.max(row.y+row.h,y+h)-row.y
  row.cells.push({x,y,w,h,text:item.text,score:item.score??1})
 }
 rows.sort((a,b)=>a.y-b.y)
 for(const row of rows){row.cells.sort((a,b)=>a.x-b.x);row.text=row.cells.map(c=>c.text).join(" ");row.score=Math.min(...row.cells.map(c=>c.score))}
 const lines=rows.map(r=>r.text);lines.rows=rows;lines.image=r.image;lines.metrics=r.metrics
 return lines
}
async function recognize(data,signal,multi,part,catalogCodes){
 const blob=await(await fetch(data)).blob();
 // Fast pass (PP-OCRv6 tiny): accept when the parse is structurally complete
 // and quantities reconcile with the printed total. Do NOT gate on
 // item.uncertain: it includes score<.82, and tiny scores sit below that on
 // most rows even when codes/quantities are right (measured 15-16 of 16 rows
 // uncertain on a receipt whose 16/16 units reconciled), so the old gate
 // upgraded almost every receipt and paid tiny+small in series. Uncertain
 // rows stay flagged for the check UI. Require a printed total: without one
 // totalMismatch is false even if rows were missed.
 try{
  const fast=parse(await read(blob,true));signal.throwIfAborted();
  const structural=fast.items.filter(i=>i.quantity===""||!i.name||i.name==="待核对商品"||i.code.length<10).length;
  const garbled=fast.items.filter(i=>i.score<.6).length;
  // Known-product fast lane: if most codes are in the confirmed catalog, the
  // name comes from the catalog, so garbled name OCR no longer forces the
  // slow small-model pass. Digits (code/qty/total) are what tiny must get right.
  const known=catalogCodes?fast.items.filter(i=>catalogCodes.has(i.code)).length:0;
  const catalogLane=fast.items.length>=3&&known>=Math.ceil(fast.items.length*.8);
  if(fast.items.length>=3&&fast.number&&fast.total_units!==""&&!fast.totalMismatch
     &&structural===0&&(garbled<=Math.ceil(fast.items.length/4)||catalogLane)){fast.fastPass=true;fast.catalogLane=catalogLane;
     // Build small sessions now (idle, after this receipt) so a later receipt
     // that does need the upgrade does not pay fetch+untar+session-create
     // inside recognize(). Not during warm(): that competed with tiny.
     import("./ocr.js").then(m=>m.warmSmall?.()).catch(()=>{});
     return fast;}
 }catch(e){if(e.name==="AbortError")throw e;}
 const lines=await read(blob);signal.throwIfAborted()
 const j=parse(lines)
 if(!part&&!j.items.length)throw Error("没读清商品列，请靠近拍摄或手动录入。")
 return j
}
function score(a,b){a=clean(a).toLowerCase();b=clean(b).toLowerCase();if(!a||!b)return 0;if(b.includes(a))return 1;let n=0;for(let i=1;i<a.length;i++)if(b.includes(a.slice(i-1,i+1)))n++;return n/Math.max(1,a.length-1)}
let ac,w,seq=0,source,installPrompt,enabled=true,epoch=0,chain=Promise.resolve(),last="",busy=new Map()
try{enabled=localStorage.packSpeech!=="off"}catch{}
function unlock(){try{ac??=new AudioContext();ac.resume()}catch{}}
document.addEventListener("pointerdown",unlock,true)
async function make(text){
 const url=new URL("tts/"+encodeURIComponent(text),location.href)
 let cache;try{cache=await caches.open("pack-voices-4");const res=await cache.match(url);if(res)return new Float32Array(await res.arrayBuffer())}catch{}
 const pcm=await new Promise((resolve,reject)=>{
 w??=new Worker("./voice.js",{type:"module"})
 const id=++seq,t=setTimeout(()=>{w?.terminate();w=null;reject(Error("合成超时"))},40000)
 w.onmessage=({data})=>{if(data.id!==id)return;clearTimeout(t);data.pcm?.length?resolve(data.pcm):reject(Error(data.error||"合成失败"))}
 w.onerror=e=>{clearTimeout(t);w=null;reject(Error(e.message||"语音加载失败"))}
 w.postMessage({id,text})
 })
 try{const keys=await cache.keys();if(keys.length>=800)for(const k of keys.slice(0,100))await cache.delete(k);await cache.put(url,new Response(pcm.buffer))}catch{}
 return pcm
}
let synth=Promise.resolve()
function get(txt){if(!busy.has(txt)){const job=synth.then(()=>make(txt)).finally(()=>busy.delete(txt));busy.set(txt,job);synth=job.catch(()=>{})}return busy.get(txt)}
function stop(){epoch++;source?.stop();last="";chain=Promise.resolve()}
function say(txt,important=false){
 if(!txt)return
 const token=epoch
 return chain=chain.then(async()=>{
 if(token!==epoch||!important&&last!==txt)return
 // Fragment cache: split into clauses ("第2行" / product name / "2件" /
 // fixed phrases) so each fragment is synthesized once and reused across
 // orders. Sentence-final punctuation gets a longer pause than commas.
 const frags=[];
 for(const seg of txt.split(/(?<=[。！？；])/).map(x=>x.trim()).filter(Boolean)){
   const clauses=seg.replace(/[。！？；]$/,"").split(/[，、]/).map(x=>x.trim()).filter(Boolean);
   clauses.forEach((c,i)=>frags.push({text:c,gap:i<clauses.length-1?.07:.25}));
 }
 const parts=[];for(const f of frags){parts.push({pcm:await get(f.text),gap:Math.round(22050*f.gap)});if(token!==epoch)return;}
 const data=new Float32Array(parts.reduce((a,p)=>a+p.pcm.length+p.gap,0));
 let off=0;for(const p of parts){data.set(p.pcm,off);off+=p.pcm.length+p.gap;}
 if(token!==epoch||!important&&last!==txt)return
 if(!ac||ac.state!=="running")throw Error("请点按屏幕后重播")
 const buf=ac.createBuffer(1,data.length,22050);buf.copyToChannel(data,0)
 const a=source=ac.createBufferSource();a.guideItem=!important;a.buffer=buf;a.connect(ac.destination)
 await new Promise(ok=>{a.onended=ok;a.start()})
 }).catch(e=>{const el=document.querySelector("#speechStatus");if(el)el.textContent="语音不可用，请看文字 · "+e.message;else console.warn(e)})
}
let active="",flags=new Set()
function guide(id,note,end,txt,next){
 if(id!==active){stop();active=id}
 if(!enabled||!id||ac?.state!=="running")return
 if(note){let key="note:"+id+":"+end+":"+note
 if(!flags.has(key)){flags.add(key);get((end?"装齐了，封袋前复核。":"顾客备注。")+note).catch(()=>{});say((end?"装齐了，封袋前复核。":"顾客备注。")+note,true);if(!end)get("装齐了，封袋前复核。"+note).catch(()=>{})}}
 if(txt!==last){if(source?.guideItem)source.stop();last=txt;say(txt);if(next)get(next).catch(()=>{})}
}
let status="离线资源准备中…",progress=null
function update(msg){if(status.startsWith("缓存失败 ·")&&msg.startsWith("缓存失败，请"))return;status=msg;const node=document.getElementById("localStatus");if(node)node.textContent=msg}
function updateProgress(p){
 progress=p;
 const pct=p.totalBytes?Math.min(100,Math.floor(p.doneBytes/p.totalBytes*100)):0;
 const mb=n=>(n/1048576).toFixed(1);
 const label=p.phase==="完成"?`离线资源已准备好 · ${mb(p.totalBytes)} MB${p.reusedBytes>=p.totalBytes*0.9&&(p.downloadedBytes||0)<p.totalBytes*0.1?"（模型复用，未重新下载）":""}`
  :`离线资源准备中 ${pct}% · ${mb(p.doneBytes)} / ${mb(p.totalBytes)} MB · ${p.doneFiles}/${p.totalFiles} 个文件${p.file?" · "+p.file:""}`;
 status=label;
 const node=document.getElementById("localStatus");if(node)node.textContent=label;
 const bar=document.getElementById("offlineProgress"),fill=document.getElementById("offlineProgressFill");
 if(bar&&fill){bar.hidden=false;fill.style.width=pct+"%";bar.setAttribute("aria-valuenow",pct)}
}
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e})
navigator.serviceWorker?.addEventListener("message",e=>{
 if(typeof e.data==="string")update(e.data);
 else if(e.data?.type==="offline-progress")updateProgress(e.data);
})
if("serviceWorker"in navigator)navigator.serviceWorker.register("./sw.js").then(reg=>{
 reg.installing?.addEventListener("statechange",e=>{if(e.target.state==="redundant")update("缓存安装失败，请检查空间并刷新")})
 navigator.serviceWorker.ready.then(r=>{if(!reg.installing&&!reg.waiting)r.active?.postMessage("check");
 if(!window.crossOriginIsolated&&navigator.serviceWorker.controller){const n=+(sessionStorage.packCoi||0);if(n<3){sessionStorage.packCoi=n+1;location.reload();}}})
}).catch(()=>update("未能安装离线缓存，请使用本机 HTTP 服务")) 
else update("请从 localhost 或 HTTPS 打开")
let preloaded=false;
function preload(){if(preloaded)return;preloaded=true;
 // App-open preload so scanning/reading is ready immediately: OCR tiny
 // sessions first, then TTS worker+sessions, then common fragments idle.
 import("./ocr.js").then(m=>m.warm?.()).catch(()=>{});
 get("你好").catch(()=>{});
 const common=["请加冰袋","含冰品","顾客备注","核对品名","核对编码","核对件数","件数待核对",
  ...Array.from({length:20},(_,i)=>(i+1)+"件"),...Array.from({length:20},(_,i)=>"第"+(i+1)+"行")];
 const idle=window.requestIdleCallback||(f=>setTimeout(f,1500));
 idle(()=>{for(const t of common)get(t).catch(()=>{});});
}
return {notes,parse,score,read,recognize,say,guide,get,unlock,stop,preload,warm(){import("./ocr.js").then(m=>m.warm?.()).catch(()=>{})},get enabled(){return enabled},set enabled(x){enabled=x;stop();localStorage.packSpeech=x?"on":"off"},get status(){return status},get progress(){return progress},async install(){if(installPrompt){await installPrompt.prompt();installPrompt=null}else alert("在 Chrome 菜单选择「添加到主屏幕」→「安装」。若无安装选项，请在独立 Chrome 窗口中打开。")}}
})()
