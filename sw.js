// Two caches: code (changes every update, small) and models (large, stable).
// Updating the app only replaces the code cache; model files already on the
// device are migrated/reused and never re-downloaded unless their size
// changed (i.e. the model itself was replaced).
const assets={"NOTICE.txt": 47907, "app192.png": 4007, "app512.png": 3168, "app.webmanifest": 416, "code.js": 44087, "g2p.js": 293298, "index.html": 316489, "local.js": 14900, "ort-wasm-simd-threaded.mjs": 20856, "ort-wasm-simd-threaded.wasm": 11210254, "voice.js": 139651, "voice.json": 4433, "zxing_reader.wasm": 958792, "voice.onnx.0": 9453077, "voice.onnx.1": 9453077, "voice.onnx.2": 9453077, "voice.onnx.3": 9453077, "voice.onnx.4": 9453077, "voice.onnx.5": 9453077, "voice.onnx.6": 9453077, "voice.onnx.7": 9453073, "vocoder.onnx": 3749714, "lexicon.txt": 1363705, "tokens.txt": 19591, "matcha-g2p.js": 8072};
const models=new Set(["ort-wasm-simd-threaded.wasm", "ort-wasm-simd-threaded.mjs", "zxing_reader.wasm", "voice.js", "voice.json", "g2p.js", "voice.onnx.0", "voice.onnx.1", "voice.onnx.2", "voice.onnx.3", "voice.onnx.4", "voice.onnx.5", "voice.onnx.6", "voice.onnx.7", "vocoder.onnx", "lexicon.txt", "tokens.txt"]);
// Model cache name derives from model sizes: a replaced model (size change)
// gets a fresh cache, but unchanged files are copied over, not re-downloaded.
const modelTag=[...models].sort().map(f=>f+":"+assets[f]).join("|");
let mh=0;for(let i=0;i<modelTag.length;i++)mh=(mh*31+modelTag.charCodeAt(i))>>>0;
const MODEL_CACHE="pp-models-"+mh.toString(16);
const CODE_CACHE="pp-code-af574c0aa534";
const core=["index.html","app.webmanifest","app512.png","app192.png","local.js","code.js"];
const totalBytes=Object.values(assets).reduce((a,b)=>a+b,0);
const totalFiles=Object.keys(assets).length;
let job,downloadedBytes=0,progress={doneBytes:0,totalBytes,doneFiles:0,totalFiles,file:"",reusedBytes:0,phase:"准备中"};
async function report(msg){for(const c of await clients.matchAll({includeUncontrolled:true}))c.postMessage(msg)}
function reportProgress(){report({type:"offline-progress",...progress})}
const cacheNameFor=file=>models.has(file)?MODEL_CACHE:CODE_CACHE;
async function cachedSize(cache,file){
 const r=await cache.match("./"+file);if(!r)return -1;
 const len=Number(r.headers.get("content-length"));
 if(len>0)return len;
 return (await r.clone().arrayBuffer()).byteLength;
}
// Copy model files from any previous cache (old single-cache versions or an
// older model cache) into the current model cache. Same size = same model.
async function migrateModels(){
 const target=await caches.open(MODEL_CACHE);
 for(const name of await caches.keys()){
  if(name===MODEL_CACHE||!name.startsWith("pp-"))continue;
  const old=await caches.open(name);
  for(const file of models){
   if(await target.match("./"+file))continue;
   const r=await old.match("./"+file);if(!r)continue;
   const size=(await r.clone().arrayBuffer()).byteLength;
   if(size===assets[file])await target.put("./"+file,r);
  }
 }
}
async function save(file,tolerant){
 const cache=await caches.open(cacheNameFor(file));
 const have=await cachedSize(cache,file);
 if(have===assets[file]||(file==="index.html"&&have>0)){
  progress.doneBytes+=assets[file];progress.reusedBytes+=assets[file];progress.doneFiles++;reportProgress();return;
 }
 if(models.has(file)){ // last-resort reuse: same-size copy in any old cache
  const any=await caches.match("./"+file);
  if(any&&(await any.clone().arrayBuffer()).byteLength===assets[file]){
   await cache.put("./"+file,any);
   progress.doneBytes+=assets[file];progress.reusedBytes+=assets[file];progress.doneFiles++;reportProgress();return;
  }
 }
 progress.file=file;progress.phase="下载中";reportProgress();
 const r=await fetch(file==="index.html"?"./?v="+CODE_CACHE:"./"+file+(models.has(file)?"":"?v="+CODE_CACHE),{cache:"reload"});
 if(!r.ok||r.redirected)throw Error(file+" 下载失败");
 // Stream so the progress bar moves during large model downloads.
 const reader=r.body?.getReader();
 let buf;
 if(reader){
  const chunks=[];let got=0,lastReport=0;
  for(;;){
   const{done,value}=await reader.read();if(done)break;
   chunks.push(value);got+=value.byteLength;
   if(got-lastReport>262144){progress.doneBytes+=got-lastReport;lastReport=got;reportProgress()}
  }
  progress.doneBytes+=got-lastReport;downloadedBytes+=got;
  buf=new Blob(chunks);
 }else{buf=await r.blob();downloadedBytes+=buf.size}
 if(buf.size!==assets[file]&&!(file==="index.html"&&(await buf.text()).includes("packHeader"))){
  // During an update the OLD service worker intercepts these fetches and
  // serves the previous version, so sizes mismatch through no fault of the
  // network. Throwing here would fail install and trap the device on the
  // old version forever. For core code files, skip caching the stale copy
  // and let this worker activate; the network-first fetch handler below
  // then pulls the fresh file on next load.
  if(tolerant&&!models.has(file)){progress.doneFiles++;reportProgress();return}
  throw Error(file+" 文件不完整");
 }
 await cache.put("./"+file,new Response(buf,{headers:r.headers}));
 progress.doneFiles++;reportProgress();
}
function prepare(){return job??=(async()=>{
 progress={doneBytes:0,totalBytes,doneFiles:0,totalFiles,file:"",reusedBytes:0,downloadedBytes,phase:"检查已缓存模型"};
 reportProgress();
 await migrateModels();
 try{for(const file of core)await save(file,true)}
 catch(e){await report("基础缓存不足 · 请保持本机服务运行 "+e.message);throw e}
 self.skipWaiting();
 const extra=Object.keys(assets).filter(f=>!core.includes(f));
 try{
  for(const file of extra)await save(file,true);
  progress.phase="完成";progress.downloadedBytes=downloadedBytes;progress.file="";reportProgress();
  await report(progress.reusedBytes>=totalBytes*0.9&&downloadedBytes<totalBytes*0.1?"语音与扫码已缓存 · 图片识别需联网（模型复用，未重新下载）":"语音与扫码已缓存 · 图片识别需联网");
 }catch(e){await report("基础工作台已缓存 · 模型未存全，请保持本机服务或网络连接。"+e.message)}
})().finally(()=>job=null)}
self.addEventListener("install",e=>e.waitUntil(prepare()));
self.addEventListener("message",e=>{
 if(e.data==="check")e.waitUntil(prepare());
 if(e.data==="progress")e.waitUntil(reportProgress());
});
self.addEventListener("activate",e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith("pp-")&&k!==MODEL_CACHE&&k!==CODE_CACHE){
   const stale=await caches.open(k);
   for(const f of ["ocr.js", "det.tar", "det-tiny.tar", "rec-tiny.tar", "rec.tar.0", "rec.tar.1", "rec.tar.2"])await stale.delete("./"+f);
 }
 await migrateModels();
 const mc=await caches.open(MODEL_CACHE);
 let complete=true;
 for(const f of models)if(!(await mc.match("./"+f))){complete=false;break}
 if(complete)for(const k of await caches.keys())
  if(k.startsWith("pp-")&&k!==CODE_CACHE&&k!==MODEL_CACHE)await caches.delete(k);
 await clients.claim();
})()));
self.addEventListener("fetch",e=>{
 const u=new URL(e.request.url),root=self.registration.scope;
 if(!u.href.startsWith(root)||e.request.method!=="GET")return;
 const file=u.href.slice(root.length).split("?")[0]||"index.html";
 if(!Object.hasOwn(assets,file))return;
 e.respondWith((async()=>{
  // Cross-origin isolation headers (GitHub Pages cannot set them): unlocks
  // SharedArrayBuffer so ONNX wasm can use multiple threads.
  const coi=r=>{if(!r)return r;const h=new Headers(r.headers);
   h.set("Cross-Origin-Opener-Policy","same-origin");
   h.set("Cross-Origin-Embedder-Policy","require-corp");
   h.set("Cross-Origin-Resource-Policy","same-origin");
   return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h});};
  const cache=await caches.open(cacheNameFor(file));
  const hit=await cache.match("./"+file);
  if(!models.has(file)){
   // Code files: network-first so an update is never masked by the cache
   // (cache-first here is what trapped devices on stale local.js). Offline
   // falls back to the cached copy.
   try{
    const r=await fetch(e.request);
    if(r.ok){cache.put("./"+file,r.clone()).catch(()=>{});return coi(r)}
    throw 0;
   }catch(_){if(hit)return coi(hit);throw _}
  }
  if(hit)return coi(hit);
  // Model may still live in a previous cache during an update: serve it
  // from there instead of hitting the network.
  if(models.has(file)){const any=await caches.match("./"+file);if(any)return coi(any)}
  const r=await fetch(e.request);
  if(r.ok)cache.put("./"+file,r.clone()).catch(()=>{});
  return coi(r);
 })());
});
