const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('docs/index.html','utf8');
const js = html.match(/<script>([\s\S]+)<\/script>/)[1];
new vm.Script(js);
const core = js.split("(() => {\n'use strict';")[0];
const {P,S,E} = vm.runInNewContext(core+'\n;({P:Pipeline,S:Signal,E:Examples})',{Float32Array});
const close = (a,b,tol=1e-6) => assert.ok(Math.abs(a-b)<tol, a+' vs '+b);
const rms = arr => Math.sqrt(arr.reduce((s,x)=>s+x*x,0)/arr.length);
const tone = (rate,hz=12,seconds=10) => Float32Array.from({length:rate*seconds},(_,i)=>Math.sin(i*hz*2*Math.PI/rate));
const csv = (rate,seconds=10) => 'time_s,lead_I_mV\n'+Array.from(tone(rate,12,seconds),(v,i)=>(i/rate).toFixed(6)+','+v).join('\n');
assert.ok(html.includes("connect-src 'none'"));
assert.doesNotMatch(html,/fetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|indexedDB|<iframe|<script src|M[1-4]\b\s*(?:model|vs)|model comparison|AUROC|DADIS|github.io\/ais-fusion/i);
const ids=Array.from(html.matchAll(/\bid="([A-Za-z]+)"/g),m=>m[1]);
assert.equal(new Set(ids).size,ids.length);
for(const m of js.matchAll(/\$\('([A-Za-z]+)'\)/g)) assert.ok(ids.includes(m[1]),m[1]);
for(const [id,n] of [83,71,47].entries()){
  const r=E.recording(id), data=S.prepare(r), t=E.trajectory(id);
  assert.equal(data.count,n);
  assert.equal(t.scores.length,n);
  assert.equal(E.illustrate(E.cases[id].profile,t.mean).tier,id);
  for(let j=0;j<n;j++) {
    const z=S.view(data,j,'normalized');
    assert.equal(z.length,5000);
    close(rms(z),1);
    close(z.reduce((s,x)=>s+x,0)/z.length,0);
  }
  close(t.mean,t.scores.reduce((a,b)=>a+b,0)/n);
  assert.throws(()=>P.segment(data.raw,n));
  assert.notDeepEqual(data.filtered,data.raw);
  const roundtrip=S.parseCSV(S.csv(r.samples));
  assert.equal(roundtrip.samples.length,r.samples.length);
  close(roundtrip.samples[400],r.samples[400]);
}
for(const rate of [100,125,250,360,500,512,1000,2000]) {
  const source=S.parseCSV(csv(rate)), data=S.prepare(source);
  assert.equal(source.rate,rate);
  assert.equal(data.count,1);
  assert.equal(data.raw.length,5000);
  close(rms(data.raw.slice(500,-500)),Math.SQRT1_2,.002);
}
assert.ok(rms(S.resample(tone(1000,380),1000).slice(100,-100))<.002);
assert.ok(rms(S.prepare({rate:500,lead:'I',samples:tone(500,50)}).filtered.slice(2000))<.005);
const good=csv(500);
for(const bad of [good.replace('lead_I_mV','label'), good.replace('0.002000','0.000000'),
  good.replace('0.002000','0.001500'),good.replace('0.004000','0.004120'),
  good.replace(',0\n',',NaN\n'),good.replace(',0\n',',\n'),good.replace(',0\n',',0,4\n'),
  csv(500,9),csv(90,20),csv(2500),csv(100,601),S.csv(new Float32Array(5000))]){
  assert.throws(()=>S.parseCSV(bad));
}
assert.equal(S.prepare(S.parseCSV(csv(360,19))).count,2);
assert.equal(S.prepare(S.parseCSV(csv(100,600))).count,119);
console.log('Pass: CSV, timing, 8 sample rates, anti-aliasing, filtering, 201 normalized segments, 3 risk groups.');
(async()=>{
  const r={rate:500,lead:'I',samples:new Float32Array(7500)};
  assert.throws(()=>P.validate({...r,rate:250}));
  assert.throws(()=>P.validate({...r,samples:new Float32Array([NaN])}));
  await assert.rejects(P.run(r));
  const provider={preprocess:({samples})=>[P.segment(samples,0),P.segment(samples,1)],logits:()=>[0,Math.log(3)]};
  const result=await P.run(r,provider);
  close(result.mean,.625);
  await assert.rejects(P.run(r,{...provider,logits:()=>[0]}));
  const x={age:50,sex:0,bmi:25,hypertension:0,diabetes:1,hyperlipidemia:0};
  const config={model:{intercept:0,terms:Array.from(P.features,key=>({key,beta:0,center:0,scale:1}))},low:.5,high:.8};
  assert.throws(()=>P.predict(x,.4));
  assert.equal(P.predict(x,.4,config).tier,'Intermediate');
  assert.equal(P.predict(x,.4,{...config,low:.2,high:.5}).tier,'High');
  assert.equal(P.predict(x,.4,{...config,low:.6}).tier,'Low');
  config.model.terms[6].beta=2;
  assert.ok(P.predict(x,.4,config).probability>.68);
  config.model.terms[6].scale=0;
  assert.throws(()=>P.predict(x,.4,config));
  console.log('Pass: provider validation, per-segment sigmoid, aggregation, feature scaling and both risk boundaries.');
})();
