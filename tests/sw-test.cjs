const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const version=fs.readFileSync('VERSION','utf8').trim(),scope='https://example.test/museum/',prefix='museum-tabletop-companion-',release=prefix+'v'+version;
const handlers={},bundles=new Map([[prefix+'v0.3.1',new Map()],['unrelated-cache',new Map()]]),calls=[];
let offline=false,failServer=false,skipped=false,claimed=false;
const self={registration:{scope},addEventListener:(type,fn)=>{handlers[type]=fn},skipWaiting:async()=>{skipped=true},clients:{claim:async()=>{claimed=true}}};
const urlOf=r=>typeof r==='string'?r:r.url;
const cache={
 addAll:async requests=>{for(const r of requests){assert.equal(r.cache,'reload');bundles.get(release).set(r.url,{ok:true,source:'bundle',url:r.url});}},
 match:async request=>bundles.get(release).get(urlOf(request))
};
const caches={open:async name=>{assert.equal(name,release);if(!bundles.has(name))bundles.set(name,new Map());return cache;},keys:async()=>[...bundles.keys()],delete:async name=>bundles.delete(name)};
const context=vm.createContext({self,caches,URL,Request,Response,fetch:async(req,options)=>{calls.push({url:req.url,cache:options.cache});if(offline)throw Error('offline');return {ok:!failServer,source:'network'};}});
vm.runInContext(fs.readFileSync('docs/sw.js','utf8'),context);
const lifecycle=type=>{let task;handlers[type]({waitUntil:p=>{task=p;}});return task;};
const request=(url,mode='cors',method='GET')=>{let task;handlers.fetch({request:{url,mode,method},respondWith:p=>{task=p;}});return task;};
(async()=>{
 await lifecycle('install');assert(skipped);assert.equal(bundles.get(release).size,5);
 const index=scope+'index.html?v='+version,asset=scope+'app.js?v='+version;
 const html=fs.readFileSync('docs/index.html','utf8');for(const name of ['style.css','engine.js','app.js','manifest.webmanifest'])assert(html.includes(name+'?v='+version));
 await lifecycle('activate');assert(claimed);assert(!bundles.has(prefix+'v0.3.1'));assert(bundles.has('unrelated-cache'));
 const nav=await request(scope+'?refresh=123','navigate');assert.equal(nav.source,'network');assert.equal(calls.at(-1).cache,'no-store');
 failServer=true;assert.equal((await request(scope,'navigate')).url,index);failServer=false;
 offline=true;assert.equal((await request(scope+'?refresh=456','navigate')).url,index);
 const before=calls.length;assert.equal((await request(asset)).source,'bundle');assert.equal(calls.length,before);
 offline=false;assert.equal((await request(scope+'app.js?v=next')).source,'network');assert.equal(calls.at(-1).cache,'no-store');
 assert.equal(request('https://other.test/','navigate'),undefined);assert.equal(request(scope,'cors','POST'),undefined);
 console.log('Passed versioned cache installation, activation, updated navigation, offline fallback, exact asset cache and scope checks.');
})().catch(error=>{console.error(error);process.exitCode=1});
