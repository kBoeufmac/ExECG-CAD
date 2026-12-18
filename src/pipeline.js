// The default page has no inference provider, network dependency or fitted data.
const Pipeline = (() => {
  const rate=500, size=5000, stride=2500;
  const keys=['age','sex','bmi','hypertension','diabetes','hyperlipidemia','ais'];
  const features=[keys.slice(0,3), keys.slice(0,6), [...keys.slice(0,3),'ais'], keys];
  function requireValue(ok, message) { if(!ok) throw new Error(message); }
  function validate(record) {
    requireValue(record?.rate===rate && record.lead==='I','Expected Lead I at 500 Hz');
    const x=record.samples;
    requireValue(x instanceof Float32Array && x.length>=size && x.length<=rate*3600 && x.every(Number.isFinite),'Invalid ECG array or duration');
    return 1+Math.floor((x.length-size)/stride);
  }
  function segment(samples,i) {
    requireValue(Number.isInteger(i) && i>=0 && i*stride+size<=samples.length,'Incomplete segment');
    return samples.subarray(i*stride,i*stride+size);
  }
  function summarize(values, count) {
    const scores=Array.from(values);
    requireValue(count>0 && scores.length===count && scores.every(v=>Number.isFinite(v)&&v>=0&&v<=1),'Invalid scores');
    return {scores,mean:scores.reduce((a,b)=>a+b,0)/count};
  }
  const sigmoid=x=>1/(1+Math.exp(-x));
  // Provider owns filtering, normalization and model-specific tensor preparation.
  async function run(record,provider) {
    const count=validate(record);
    requireValue(typeof provider?.preprocess==='function' && typeof provider.logits==='function','No ECG model connected');
    const windows=await provider.preprocess(record,{size,stride,count});
    requireValue(windows.length===count && Array.from(windows).every(w=>w instanceof Float32Array && w.length===size && w.every(Number.isFinite)),'Invalid preprocessed windows');
    const logits=Array.from(await provider.logits(windows));
    requireValue(logits.length===count && logits.every(Number.isFinite),'Expected one logit per segment');
    return summarize(logits.map(sigmoid),count);
  }
  // Each ordered term has explicit scaling, including identity transformations.
  function predict(clinical,ais,config) {
    requireValue(config?.models?.length===4,'No fitted models connected');
    const x={...clinical,ais};
    requireValue(keys.every(k=>Number.isFinite(x[k])) && x.age>0 && x.bmi>0 && ais>=0 && ais<=1 &&
      ['sex',...keys.slice(3,6)].every(k=>[0,1].includes(x[k])),'Invalid inputs');
    const {low,high}=config;
    requireValue(Number.isFinite(low)&&Number.isFinite(high)&&low>=0&&low<high&&high<=1,'Invalid thresholds');
    const scores=features.map((list,i)=>{
      const m=config.models[i];
      requireValue(Number.isFinite(m?.intercept)&&m.terms?.length===list.length,'Invalid model');
      let z=m.intercept;
      list.forEach((k,j)=>{
        const t=m.terms[j];
        requireValue(t?.key===k && [t.beta,t.center,t.scale].every(Number.isFinite) && t.scale>0,'Invalid coefficient or feature order');
        z+=t.beta*(x[k]-t.center)/t.scale;
      });
      requireValue(Number.isFinite(z),'Invalid linear predictor');
      return sigmoid(z);
    });
    return {scores,tier:scores[3]>=high?'High':scores[3]>=low?'Intermediate':'Low'};
  }
  return {rate,size,stride,features,validate,segment,summarize,run,predict};
})();
