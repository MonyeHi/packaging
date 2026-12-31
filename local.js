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
 const t=lines.map(clean),all=t.join("\n"),hdr=all.split(/预计送达|收货人|商品名称/)[0]
 const matches=[...hdr.matchAll(/[WARTMB][\- ]?\d{1,5}(?!\d)/ig)]
 const raw=hdr.match(/(?:顾客|用户|客户|订单)?备[注汪][:：]?([\s\S]*?)(?=\n\d{12,}|预计|收货|$)/)?.[1]||""
 const j={...notes(raw),number:matches[0]?.[0]?.toUpperCase()||"",order_barcode_text:hdr.match(/(?:^|\n)(\d{14,28})(?=\n|$)/)?.[1]||"",delivery_eta:all.match(/预计送达[^\n]*?(\d{1,2}:\d\d)/)?.[1]||"",multiple:matches.length>1||t.filter(l=>l.includes("顾客备注")).length>1,incomplete:true,items:[],total_units:all.match(/实际发货数量[:]?(\d+)/)?.[1]||all.match(/订单有(\d+)件/)?.[1]||""}
 let name="",start=lines.findIndex(l=>/商品名称|订量|发货.*单价|编码.*小计/.test(clean(l)))
 for(let k=start+1;k<lines.length;k++){
 const l=t[k],sp=lines[k].normalize("NFKC").trim()
 if(/^(汇总|合计|商品总价|运费|用户实付|操作人)/.test(l)){const m=sp.match(/(?:汇总|合计)\s*(\d+)\s+(\d+)(?:\*|\s|$)/);if(m)j.total_units=m[2];break}
 if(!l||/备注|配送|收货|电话|地址|订单|预计|发货金额|含运费|冷冻冷藏|沃尔玛|准时达|备货|缺货|^\d{14,}$|^[A-Z-]+\d+$/i.test(l))continue
 const m=sp.match(/^(\d{8,14})\s+(\d{1,3})\s+(\d{1,3})/)||l.match(/^(\d{12})(\d)(\d)[*＊]?\d{1,4}\.\d{2}/)
 if(m){if(+m[3])j.items.push({name:name||"待核对商品",code:m[1],quantity:+m[3],uncertain:!name||+m[3]>+m[2]});name="";continue}
 if(/^\d{8,}/.test(l)){if(name)j.items.push({name,code:l.slice(0,12),quantity:"",uncertain:true});name="";continue}
 if(/[\u4e00-\u9fff]/.test(l)&&!/(?:\d+栋|\d+号楼|手机|路\d|小区|街道|收件)/.test(l))name=(name+l).slice(-140)
 }
 if(!j.items.length)for(const line of lines.slice(start+1)){let m=line.match(/^(.+?)\s+(\d{4,14})\s+[xX×]?(\d+)$/);if(m&&+m[3])j.items.push({name:m[1],code:m[2],quantity:m[3],uncertain:true})}
 return j
}
async function read(file){
 const r=await (await import('./ocr.js')).read(file),rows=[]
 for(const item of r.items){
 const ys=item.poly.map(p=>p[1]),h=Math.max(...ys)-Math.min(...ys),y=Math.min(...ys)+h/2
 let row=rows.find(a=>Math.abs(a.y-y)<Math.max(a.h,h)*.55)
 if(!row)rows.push(row={y,h,cells:[]})
 row.cells.push([item.poly[0][0],item.text])
 }
 return rows.sort((a,b)=>a.y-b.y).map(a=>a.cells.sort((a,b)=>a[0]-b[0]).map(c=>c[1]).join(" "))
}
async function recognize(data,signal,multi,part){
 const lines=await read(await(await fetch(data)).blob());signal.throwIfAborted()
 const j=parse(lines);if(j.multiple)throw Error("检测到多张小票，请分别裁切后多选。")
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
 let cache;try{cache=await caches.open("pack-voices-1");const res=await cache.match(url);if(res)return new Float32Array(await res.arrayBuffer())}catch{}
 const pcm=await new Promise((resolve,reject)=>{
 w??=new Worker("./voice.js",{type:"module"})
 const id=++seq,t=setTimeout(()=>{w?.terminate();w=null;reject(Error("合成超时"))},40000)
 w.onmessage=({data})=>{if(data.id!==id)return;clearTimeout(t);data.pcm?.length?resolve(data.pcm):reject(Error(data.error||"合成失败"))}
 w.onerror=e=>{clearTimeout(t);w=null;reject(Error(e.message||"语音加载失败"))}
 w.postMessage({id,text})
 })
 try{const keys=await cache.keys();if(keys.length>=100)await cache.delete(keys[0]);await cache.put(url,new Response(pcm.buffer))}catch{}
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
 const data=await get(txt);if(token!==epoch||!important&&last!==txt)return
 if(!ac||ac.state!=="running")throw Error("请点按屏幕后重播")
 const buf=ac.createBuffer(1,data.length,16000);buf.copyToChannel(data,0)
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
let status="离线资源准备中…"
function update(msg){if(status.startsWith("缓存失败 ·")&&msg.startsWith("缓存失败，请"))return;status=msg;const node=document.getElementById("localStatus");if(node)node.textContent=msg}
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e})
navigator.serviceWorker?.addEventListener("message",e=>{if(typeof e.data==="string")update(e.data)})
if("serviceWorker"in navigator)navigator.serviceWorker.register("./sw.js").then(reg=>{
 reg.installing?.addEventListener("statechange",e=>{if(e.target.state==="redundant")update("缓存安装失败，请检查空间并刷新")})
 navigator.serviceWorker.ready.then(r=>r.active?.postMessage("check"))
}).catch(()=>update("未能安装离线缓存，请使用本机 HTTP 服务")) 
else update("请从 localhost 或 HTTPS 打开")
return {notes,parse,score,read,recognize,say,guide,get,unlock,stop,get enabled(){return enabled},set enabled(x){enabled=x;stop();localStorage.packSpeech=x?"on":"off"},get status(){return status},async install(){if(installPrompt){await installPrompt.prompt();installPrompt=null}else alert("在 Chrome 菜单选择「添加到主屏幕」→「安装」。若无安装选项，请在独立 Chrome 窗口中打开。")}}
})()
