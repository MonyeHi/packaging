const version="pp-18fcdb899a18",assets={"NOTICE.txt": 48015, "app192.png": 4007, "code.js": 44087, "piper_phonemize.wasm": 635212, "rec.tar.0": 8350720, "app512.png": 3168, "app.webmanifest": 416, "voice.js": 139544, "voice.json": 4164, "voice.onnx.0": 10314406, "ocr.js": 10536855, "ort-wasm-simd-threaded.wasm": 11210254, "det.tar": 4843520, "zxing_reader.wasm": 958792, "voice.onnx.1": 10314407, "piper_phonemize.data.0": 9038624, "piper_phonemize.data.1": 9038625, "ort-wasm-simd-threaded.mjs": 20856, "rec.tar.1": 8350720, "index.html": 290258, "local.js": 12562};
const core=['index.html','app.webmanifest','app512.png','app192.png','local.js','code.js','zxing_reader.wasm']
let job
async function report(msg){for(const c of await clients.matchAll({includeUncontrolled:true}))c.postMessage(msg)}
async function save(cache,file){
 if(await cache.match("./"+file))return
 const r=await fetch(file==="index.html"?"./":"./"+file,{cache:"reload"})
 const size=(await r.clone().arrayBuffer()).byteLength
 if(!r.ok||r.redirected||size!==assets[file]&&!(file==="index.html"&&(await r.clone().text()).includes("packHeader")))throw Error(file+" 文件不完整")
 await cache.put("./"+file,r)
}
function prepare(){return job??=(async()=>{
 const cache=await caches.open(version)
 try{for(const file of core)await save(cache,file)}catch(e){await report("基础缓存不足 · 请保持本机服务运行 "+e.message);throw e}
 const extra=Object.keys(assets).filter(f=>!core.includes(f))
 try{for(const file of extra)await save(cache,file)
 await report("应用与模型已缓存 · 可离线使用")
 }catch(e){await report("基础工作台已缓存 · 模型未存全，请保持本机服务或网络连接。"+e.message)}
})().finally(()=>job=null)}
self.addEventListener("install",e=>e.waitUntil(prepare().then(()=>self.skipWaiting())))
self.addEventListener("message",e=>{if(e.data==="check")e.waitUntil(prepare())})
self.addEventListener("activate",e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith("pp-")&&k!==version)await caches.delete(k);await clients.claim()})()))
self.addEventListener("fetch",e=>{
 const u=new URL(e.request.url),root=self.registration.scope
 if(!u.href.startsWith(root)||e.request.method!=="GET")return
 const file=u.href.slice(root.length).split("?")[0]||"index.html"
 if(Object.hasOwn(assets,file))e.respondWith(caches.open(version).then(c=>c.match("./"+file)).then(r=>r||fetch(e.request)))
})
