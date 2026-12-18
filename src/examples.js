// Analytic teaching signals. No source recordings, learned values or clinical labels.
function makeExample(id) {
  const seconds=[420,360,240][id];
  const ramp=x=>Math.max(0,Math.min(x,1));
  const load=t=>{
    const x=t/seconds;
    if(id===1) return Math.max(...[.25,.50,.75].map(c=>Math.exp(-((x-c)**2)/.007)));
    const peak=id===0?.73:.54;
    return x<peak?ramp((x-.09)/(peak-.09)):Math.exp(-(x-peak)*6.8);
  };
  const pulse=(x,c,w)=>Math.exp(-.5*((x-c)/w)**2);
  const samples=new Float32Array(seconds*500), clean=new Float32Array(samples.length);
  let phase=0, seed=37+id;
  for(let j=0;j<samples.length;j++){
    const t=j/500, effort=load(t);
    phase=(phase+(71+effort*68+2*Math.sin(t*1.8))/30000)%1;
    clean[j]=.11*pulse(phase,.15,.032)-.12*pulse(phase,.284,.015)
      +1.04*pulse(phase,.32,.012)-.24*pulse(phase,.35,.018)+.26*pulse(phase,.62,.066);
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    samples[j]=clean[j]+.07*Math.sin(t*2.1)+(.035+effort*.05)*(seed/4294967296-.5)+.009*Math.sin(314*t);
  }
  const record={samples,rate:500,lead:'I'};
  const n=Pipeline.validate(record);
  // This invented sequence is independent of the waveform. It never feeds predict().
  const values=Array.from({length:n},(_,i)=>.14+.52*load(i*5+5)+.028*Math.sin(i*.6)+.034*Math.cos(i*1.8)+.017*Math.sin(i*4.1));
  return {record,clean,seconds,...Pipeline.summarize(values,n)};
}
