(() => {
'use strict';
const $ = id => document.getElementById(id);
const cases = [...document.querySelectorAll('.case')];
const modes = ['raw','filtered','normalized'];
const controls = Pipeline.features.slice(0,6).map($);
const color = '#076f69', blue = '#4259b6';
const time = t => [Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':');
const interval = i => time(i*5)+' – '+time(i*5+10);
const round = n => +n.toFixed(2);
const svg = (w,h,label,body) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;
const line = (x,y,X,Y,stroke='#d7e3e8',more='') => `<path d="M${x} ${y}L${X} ${Y}" stroke="${stroke}" ${more}/>`;
const label = (x,y,value,anchor='middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}">${value}</text>`;
let data, report, current=0, local=false, segment=0, point=0, mode='filtered', token=0;
let chartBounds;

function waveform() {
  const w = Math.max(220,$('trace').clientWidth), h = w<550?174:196;
  const left=43, right=w-8, top=27, bottom=h-25, span=right-left;
  const values = Signal.view(data,segment,mode);
  let lo=Math.min(...values), hi=Math.max(...values);
  const pad=Math.max(.04,(hi-lo)*.11);
  lo-=pad; hi+=pad;
  const x=i=>round(left+span*i/values.length);
  const y=v=>round(bottom-(v-lo)*(bottom-top)/(hi-lo));
  let art=label(left-7,12,mode==='normalized'?'z':'mV','end');
  for(let j=0;j<=50;j++) {
    const X=left+span*j/50;
    art+=line(X,top,X,bottom,j%5?'#eff4f6':'#dbe7eb');
    if(j%(w<550?10:5)===0) art+=label(X,h-5,j/5+'s',j===50?'end':j?'middle':'start');
  }
  for(let j=0;j<=16;j++) {
    const v=hi-(hi-lo)*j/16, Y=y(v);
    art+=line(left,Y,right,Y,j%4?'#eff4f6':'#dbe7eb');
    if(j%4===0) art+=label(left-7,Y+4,Math.abs(v)>=100?'…':v.toFixed(1),'end');
  }
  if(lo<0 && hi>0) art+=line(left,y(0),right,y(0),'#c5d7db');
  // Preserve the narrow QRS peaks when reducing the path for smaller screens.
  const bucket=Math.max(1,Math.floor(values.length/span));
  let path='';
  for(let i=0;i<values.length;i+=bucket) {
    let a=i,b=i;
    for(let j=i+1;j<Math.min(values.length,i+bucket);j++) {
      if(values[j]<values[a])a=j;
      if(values[j]>values[b])b=j;
    }
    if(a>b)[a,b]=[b,a];
    path+=(i?'L':'M')+x(a)+' '+y(values[a]);
    if(a!==b) path+='L'+x(b)+' '+y(values[b]);
  }
  art+=`<path d="${path}" stroke="${color}" stroke-width="1.45" stroke-linejoin="round" fill="none"/>`;
  $('trace').innerHTML=svg(w,h,mode+' ECG waveform, '+interval(segment),art);
  $('stamp').textContent=interval(segment);
  $('window').value=segment;
  $('window').setAttribute('aria-valuetext',interval(segment));
  $('prev').disabled=segment===0;
  $('next').disabled=segment===data.count-1;
}
function trajectory() {
  const w=Math.max(220,$('curve').clientWidth), h=w<550?188:208;
  const left=43,right=w-8,top=13,bottom=h-28;
  const {seconds}=Examples.cases[current], {scores,mean}=report;
  chartBounds={left,right,w,seconds};
  const x=t=>round(left+(right-left)*t/seconds);
  const y=a=>round(bottom-a*(bottom-top));
  let art=`<defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="#5f79d9" stop-opacity=".22"/><stop offset="1" stop-color="#5f79d9" stop-opacity=".025"/></linearGradient></defs>`;
  for(let j=0;j<=4;j++) {
    const Y=y(j/4);
    art+=line(left,Y,right,Y)+label(left-7,Y+4,(j/4).toFixed(2),'end');
  }
  const ticks=w<420?3:w<640?4:seconds/60;
  for(let j=0;j<=ticks;j++) {
    const t=Math.round(j*seconds/ticks);
    art+=label(x(t),h-6,time(t),j===ticks?'end':j===0?'start':'middle');
  }
  const path=scores.map((v,i)=>(i?'L':'M')+x(5+i*5)+' '+y(v)).join('');
  art+=`<path d="${path}L${x(seconds-5)} ${bottom}L${x(5)} ${bottom}Z" fill="url(#area)"/>`;
  art+=line(left,y(mean),right,y(mean),color,'stroke-dasharray="6 4" stroke-width="1.7"');
  art+=`<path d="${path}" stroke-linejoin="round" stroke-linecap="round" stroke="${blue}" stroke-width="2.4" fill="none"/>`;
  const X=x(5+point*5), Y=y(scores[point]);
  art+=line(X,top,X,bottom,blue,'stroke-dasharray="3 3"');
  art+=`<circle cx="${X}" cy="${Y}" r="10" fill="${blue}" opacity=".15"/><circle cx="${X}" cy="${Y}" r="5.5" fill="${blue}" stroke="white" stroke-width="2"/>`;
  $('curve').innerHTML=svg(w,h,'Simulated segment AIS over '+time(seconds)+', mean '+mean.toFixed(3),art);
  $('selected').textContent=scores[point].toFixed(3);
  $('mean').textContent=mean.toFixed(3);
  $('cursor').textContent=interval(point);
  $('marker').value=point;
  $('marker').setAttribute('aria-valuetext',interval(point)+', AIS '+scores[point].toFixed(3));
  $('count').textContent='Segment '+(point+1)+' of '+scores.length;
}
function moveWave(i) {
  segment=Math.max(0,Math.min(i,data.count-1));
  waveform();
  if(!local) {point=segment;trajectory();}
}
function movePoint(i) {
  point=Math.max(0,Math.min(i,report.scores.length-1));
  trajectory();
  if(!local) {segment=point;waveform();}
}
function updateProfile() {
  const valid=controls.every(el=>el.validity.valid);
  $('error').hidden=valid;
  $('report').hidden=!valid;
  if(!valid) return;
  const values=controls.map((el,i)=>i<3?Number(el.value):Number(el.checked));
  const {percent,tier}=Examples.illustrate(values,report.mean);
  $('probability').textContent=percent.toFixed(1)+'%';
  [...$('tier').children].forEach((el,i)=>el.setAttribute('aria-current',String(i===tier)));
  $('advice').textContent=[
    'In this fictional case, cardiovascular health could be discussed at a routine visit.',
    'In this fictional case, a clinician could review the broader history and discuss whether follow-up might be useful.',
    'In this fictional case, a clinician could consider a more detailed assessment in light of symptoms and medical history.'
  ][tier];
}
function setView(name) {
  mode=name;
  modes.forEach(m=>$(m).setAttribute('aria-pressed',String(m===mode)));
  waveform();
}
function show(id,imported=null) {
  ++token;
  current=id;
  local=!!imported;
  data=imported || Signal.prepare(Examples.recording(id));
  report=Examples.trajectory(id);
  const {profile,name}=Examples.cases[id];
  segment=local?0:Math.floor(data.count*.42);
  point=local?0:segment;
  $('window').max=data.count-1;
  $('window').disabled=data.count===1;
  $('marker').max=report.scores.length-1;
  $('file').value='';
  $('fileStatus').hidden=true;
  $('localNote').hidden=!local;
  $('open').setAttribute('aria-pressed',String(local));
  cases.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===id&&!local)));
  $('source').textContent=(local?'Local CSV':name+' · Synthetic')+' · '+time(data.seconds)+' · '+
    (data.rate===500?'500 Hz':data.rate+' Hz → 500 Hz')+' · '+data.count+' complete '+(data.count===1?'segment':'segments');
  for(const key of ['aisOrigin','resultOrigin']) $(key).textContent='Simulated · '+name;
  $('hint').textContent=local?'Explore the synthetic example below the local preview. The two charts are independent.':
    'Select a point or move either slider to inspect the corresponding ECG segment. The scores are simulated independently of the signal.';
  controls.forEach((el,i)=>{if(i<3) el.value=profile[i]; else el.checked=!!profile[i];});
  setView('filtered');
  trajectory();
  updateProfile();
}

cases.forEach((btn,id)=>{
  const d=Array.from({length:61},(_,i)=>(i?'L':'M')+(i+2)+' '+round(31-26*Examples.pattern(id,i/60))).join('');
  btn.insertAdjacentHTML('beforeend',`<svg viewBox="0 0 65 36" aria-hidden="true"><path d="${d}L62 35H2Z" stroke="none" fill="currentColor" opacity=".07"/><path d="${d}" stroke-linecap="round" fill="none"/></svg>`);
  btn.onclick=()=>show(id);
});
modes.forEach(m=>$(m).onclick=()=>setView(m));
$('reset').onclick=()=>{show(0);document.querySelector('details').open=false;};
$('print').onclick=()=>window.print();
$('prev').onclick=()=>moveWave(segment-1);
$('next').onclick=()=>moveWave(segment+1);
$('window').oninput=e=>moveWave(+e.target.value);
$('marker').oninput=e=>movePoint(+e.target.value);
$('curve').onclick=e=>{
  const box=$('curve').getBoundingClientRect();
  const {w,left,right,seconds}=chartBounds;
  const sec=((e.clientX-box.left)*w/box.width-left)/(right-left)*seconds;
  movePoint(Math.round(sec/5)-1);
};
$('profile').onsubmit=e=>e.preventDefault();
$('profile').oninput=updateProfile;
$('open').onclick=()=>$('file').click();
$('file').onchange=async()=>{
  const file=$('file').files[0];
  if(!file)return;
  const version=++token;
  $('file').value='';
  const status=$('fileStatus');
  status.hidden=false;
  status.dataset.failed='false';
  status.textContent='Reading locally…';
  try{
    if(!/\.csv$/i.test(file.name)||!file.size||file.size>Signal.maxBytes) throw new Error('Choose a non-empty .csv file up to 16 MiB.');
    const text=await file.text();
    if(version!==token)return;
    const imported=Signal.prepare(Signal.parseCSV(text));
    show(0,imported);
    status.hidden=false;
    status.textContent='Local preview ready. Only the signal processing panel uses this file. Scores and risk groups below belong to a fictional example.';
  }catch(e){
    if(version!==token)return;
    status.dataset.failed='true';
    status.textContent='File not loaded. '+(e instanceof Error && e.name==='Error'?e.message:'Check the CSV format and try again.')+' The previous selection is unchanged.';
  }
};
$('download').onclick=()=>{
  const samples=Examples.recording(current).samples;
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([Signal.csv(samples)],{type:'text/csv'}));
  link.download='ExECG-CAD-synthetic-'+(current+1)+'.csv';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
window.addEventListener('resize',()=>{waveform();trajectory();});
show(0);
})();
