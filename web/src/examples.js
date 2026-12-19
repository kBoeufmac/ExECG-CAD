// Each case is mathematical. No study subjects, fitted parameters or study cutoffs.
const Examples = (() => {
  const cases = [
    {name:'Gradual rise', seconds:420, profile:[52,0,24.5,0,0,0]},
    {name:'Intervals', seconds:360, profile:[58,1,26.2,1,0,0]},
    {name:'Early recovery', seconds:240, profile:[66,1,29.3,1,1,1]}
  ];
  function pattern(id,x) {
    if(id===1) return Math.max(...[.25,.50,.75].map(c=>Math.exp(-((x-c)**2)/.007)));
    const peak=id===0?.73:.54;
    return x<peak?Math.max(0,(x-.09)/(peak-.09)):Math.exp(-(x-peak)*6.8);
  }
  function recording(id) {
    const {seconds}=cases[id], rate=Pipeline.rate;
    const pulse=(x,c,w)=>Math.exp(-.5*((x-c)/w)**2);
    const samples=new Float32Array(seconds*rate);
    let phase=0, seed=37+id;
    for(let j=0;j<samples.length;j++){
      const t=j/rate, effort=pattern(id,t/seconds);
      phase=(phase+(71+effort*68+2*Math.sin(t*1.8))/(60*rate))%1;
      const beat=.11*pulse(phase,.15,.032)-.12*pulse(phase,.284,.015)
        +1.04*pulse(phase,.32,.012)-.24*pulse(phase,.35,.018)+.26*pulse(phase,.62,.066);
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      samples[j]=beat+.11*Math.sin(t*2.1)+(.055+effort*.09)*(seed/4294967296-.5)+.028*Math.sin(100*Math.PI*t);
    }
    return {samples,rate,lead:'I'};
  }
  // Deliberately takes only a scenario ID. Never accept an imported waveform.
  function trajectory(id) {
    const {seconds}=cases[id], count=1+Math.floor((seconds-10)/5);
    const values=Array.from({length:count},(_,i)=>
      [.12,.24,.37][id]+[.31,.43,.47][id]*pattern(id,(i*5+5)/seconds)
      +.028*Math.sin(i*.6)+.034*Math.cos(i*1.8)+.017*Math.sin(i*4.1));
    return Pipeline.summarize(values,count);
  }
  // Fictional UI behavior only. This recipe is unrelated to the fitted model.
  function illustrate(profile,mean) {
    const [age,sex,bmi,htn,dm,hlp]=profile;
    const points=mean*28 + (age-45)*.36 + sex*2 + (bmi-23)*.42 + htn*4 + dm*5 + hlp*3;
    const percent=Math.round(Math.min(99,Math.max(1,points))*10)/10;
    return {percent,tier:percent<15?0:percent<30?1:2};
  }
  return {cases,pattern,recording,trajectory,illustrate};
})();
