// Two caches: code (changes every update, small) and models (large, stable).
// Updating the app only replaces the code cache; model files already on the
// device are migrated/reused and never re-downloaded unless their size
// changed (i.e. the model itself was replaced).
const assets={"NOTICE.txt":48015,"app192.png":4007,"code.js":44087,"piper_phonemize.wasm":635212,"rec.tar.0":8350720,"app512.png":3168,"app.webmanifest":416,"voice.js":139544,"voice.json":4164,"voice.onnx.0":10314406,"ocr.js":10536855,"ort-wasm-simd-threaded.wasm":11210254,"det.tar":4843520,"zxing_reader.wasm":958792,"voice.onnx.1":10314407,"piper_phonemize.data.0":9038624,"piper_phonemize.data.1":9038625,"ort-wasm-simd-threaded.mjs":20856,"rec.tar.1":8350720,"index.html":290901,"local.js":13532};
const models=new Set(["det.tar","rec.tar.0","rec.tar.1","voice.onnx.0","voice.onnx.1","piper_phonemize.data.0","piper_phonemize.data.1","piper_phonemize.wasm","ort-wasm-simd-threaded.wasm","ort-wasm-simd-threaded.mjs","zxing_reader.wasm","ocr.js","voice.js","voice.json"]);
// Model cache name derives from model sizes: a replaced model (size change)
// gets a fresh cache, but unchanged files are copied over, not re-downloaded.
const modelTag=[...models].sort().map(f=>f+":"+assets[f]).join("|");
let mh=0;for(let i=0;i<modelTag.length;i++)mh=(mh*31+modelTag.charCodeAt(i))>>>0;
const MODEL_CACHE="pp-models-"+mh.toString(16);
const CODE_CACHE="pp-code-077cddb4ba2d";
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
async function save(file){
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
 const r=await fetch(file==="index.html"?"./":"./"+file,{cache:"reload"});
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
 if(buf.size!==assets[file]&&!(file==="index.html"&&(await buf.text()).includes("packHeader")))throw Error(file+" 文件不完整");
 await cache.put("./"+file,new Response(buf,{headers:r.headers}));
 progress.doneFiles++;reportProgress();
}
function prepare(){return job??=(async()=>{
 progress={doneBytes:0,totalBytes,doneFiles:0,totalFiles,file:"",reusedBytes:0,downloadedBytes,phase:"检查已缓存模型"};
 reportProgress();
 await migrateModels();
 try{for(const file of core)await save(file)}
 catch(e){await report("基础缓存不足 · 请保持本机服务运行 "+e.message);throw e}
 self.skipWaiting();
 const extra=Object.keys(assets).filter(f=>!core.includes(f));
 try{
  for(const file of extra)await save(file);
  progress.phase="完成";progress.downloadedBytes=downloadedBytes;progress.file="";reportProgress();
  await report(progress.reusedBytes>=totalBytes*0.9&&downloadedBytes<totalBytes*0.1?"应用与模型已缓存 · 可离线使用（模型复用，未重新下载）":"应用与模型已缓存 · 可离线使用");
 }catch(e){await report("基础工作台已缓存 · 模型未存全，请保持本机服务或网络连接。"+e.message)}
})().finally(()=>job=null)}
self.addEventListener("install",e=>e.waitUntil(prepare()));
self.addEventListener("message",e=>{
 if(e.data==="check")e.waitUntil(prepare());
 if(e.data==="progress")e.waitUntil(reportProgress());
});
self.addEventListener("activate",e=>e.waitUntil((async()=>{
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
  const cache=await caches.open(cacheNameFor(file));
  const hit=await cache.match("./"+file);
  if(hit)return hit;
  // Model may still live in a previous cache during an update: serve it
  // from there instead of hitting the network.
  if(models.has(file)){const any=await caches.match("./"+file);if(any)return any}
  const r=await fetch(e.request);
  if(r.ok)cache.put("./"+file,r.clone()).catch(()=>{});
  return r;
 })());
});
