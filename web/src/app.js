(() => {
'use strict';
const $ = id => document.getElementById(id);
const modes = ['raw','filtered','normalized'];
const controls = Pipeline.features.slice(0,6).map($);
const color = '#b51c2c', blue = '#214f72';
const time = t => [Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':');
const interval = i => time(i*5)+' – '+time(i*5+10);
const round = n => +n.toFixed(2);
const svg = (w,h,label,body) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;
const line = (x,y,X,Y,stroke='#e0e1df',more='') => `<path d="M${x} ${y}L${X} ${Y}" stroke="${stroke}" ${more}/>`;
const label = (x,y,value,anchor='middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}">${value}</text>`;
let data, report, current=0, local=false, segment=0, point=0, mode='filtered', token=0;
let chartBounds;

function waveform() {
  const w=Math.max(220,$('trace').clientWidth), h=w<550?200:238;
  const left=w<550?39:50, right=w-6, top=16, bottom=h-28, span=right-left;
  const values=Signal.view(data,segment,mode);
  const low=Math.min(...values), high=Math.max(...values);
  const range=Math.max(high-low,.001,Math.abs(high)*1e-6);
  // Keep ticks aligned to the measurement scale as the selected segment changes.
  const power=10**Math.floor(Math.log10(range/3.5));
  const step=power*[1,2,2.5,5,10].find(k=>k*power>=range/3.5);
  const lo=Math.floor((low-range*.06)/step)*step, hi=Math.ceil((high+range*.06)/step)*step;
  const x=i=>round(left+span*i/values.length);
  const y=v=>round(bottom-(v-lo)*(bottom-top)/(hi-lo));
  const ticks=Math.round((hi-lo)/step), divisions=w<550?2:5;
  const decimals=Math.max(0,Math.min(4,Math.ceil(-Math.log10(step))+(step/power===2.5?1:0)));
  let art='';
  for(let j=0;j<=50*divisions;j++) {
    const X=round(left+span*j/(50*divisions));
    art+=line(X,top,X,bottom,j%divisions?'#f9ebeb':'#f1d5d6', 'stroke-width=".85"');
    if(j%(divisions*(w<550?10:5))===0)
      art+=label(X,h-6,time(segment*5+j/(divisions*5)),j===50*divisions?'end':j?'middle':'start');
  }
  for(let j=0;j<=ticks*5;j++) {
    const v=lo+j*step/5, Y=y(v);
    art+=line(left,Y,right,Y,j%5?'#f9ebeb':'#f1d5d6', 'stroke-width=".85"');
    if(j%5===0) {
      const val=Math.abs(v)<step*.001?'0':Math.abs(v)>=1000||step<.001?v.toExponential(0):v.toFixed(decimals);
      art+=label(left-7,Y+4,val,'end');
    }
  }
  if(lo<0 && hi>0) art+=line(left,y(0),right,y(0),'#dfafb0');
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
  art+=`<path d="${path}" stroke="${color}" stroke-width="1.6" stroke-linejoin="round" fill="none"/>`;
  $('trace').innerHTML=svg(w,h,mode+' ECG waveform, '+interval(segment),art);
  $('stamp').textContent=interval(segment);
  $('count').textContent='Segment '+(segment+1)+' / '+data.count;
  const units=mode==='normalized'?'z-score':'mV';
  const hz=data.rate===500?'500 Hz':data.rate+' → 500 Hz';
  $('source').textContent=(local?'Local CSV':'Synthetic')+' · Lead I · '+units+' · '+hz;
  $('settings').textContent={
    raw:'Unfiltered, sampled at 500 Hz. Each 10 s segment overlaps the next by 5 s.',
    filtered:'0.5–40 Hz band-pass and 50 Hz notch. Each 10 s segment overlaps the next by 5 s.',
    normalized:'Filtered signal standardized to zero mean and unit variance within each 10 s segment.'
  }[mode];
  $('window').value=segment;
  $('window').setAttribute('aria-valuetext',interval(segment));
  $('prev').disabled=segment===0;
  $('next').disabled=segment===data.count-1;
}
function trajectory() {
  const w=Math.max(220,$('curve').clientWidth), h=w<550?166:183;
  const left=w<550?39:50,right=w-6,top=13,bottom=h-28;
  const {seconds}=Examples.cases[current], {scores,mean}=report;
  chartBounds={left,right,w,seconds};
  const x=t=>round(left+(right-left)*t/seconds);
  const y=a=>round(bottom-a*(bottom-top));
  const X=x(5+point*5), Y=y(scores[point]);
  let art=`<rect x="${x(point*5)}" y="${top}" width="${round((right-left)*10/seconds)}" height="${bottom-top}" fill="#e7eef2"/>`;
  for(let j=0;j<=4;j++) {
    const Y=y(j/4);
    art+=line(left,Y,right,Y)+label(left-7,Y+4,(j/4).toFixed(2),'end');
  }
  const spacing=w<550?120:60;
  for(let t=0;t<seconds;t+=spacing) {
    if(t && x(seconds)-x(t)<48)continue;
    art+=label(x(t),h-6,time(t),t?'middle':'start');
  }
  art+=label(x(seconds),h-6,time(seconds),'end');
  const path=scores.map((v,i)=>(i?'L':'M')+x(5+i*5)+' '+y(v)).join('');
  art+=line(left,y(mean),right,y(mean),'#797675','stroke-dasharray="6 4" stroke-width="1.5"');
  art+=`<path d="${path}" stroke-linejoin="round" stroke-linecap="round" stroke="${blue}" stroke-width="2.2" fill="none"/>`;
  art+=line(X,top,X,bottom,blue,'stroke-dasharray="3 3"');
  art+=`<circle cx="${X}" cy="${Y}" r="5" fill="${blue}" stroke="white" stroke-width="1.5"/>`;
  $('curve').innerHTML=svg(w,h,'Simulated segment AIS over '+time(seconds)+', mean '+mean.toFixed(3),art);
  $('selected').textContent=scores[point].toFixed(3);
  $('mean').textContent=mean.toFixed(3);
  $('cursor').textContent=interval(point);
  $('marker').value=point;
  $('marker').setAttribute('aria-valuetext',interval(point)+', AIS '+scores[point].toFixed(3));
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
  $('follow').hidden=!valid;
  if(!valid) return;
  const values=controls.map((el,i)=>i<3?Number(el.value):Number(el.checked));
  const {percent,tier}=Examples.illustrate(values,report.mean);
  $('probability').textContent=percent.toFixed(1)+'%';
  [...$('tier').children].forEach((el,i)=>el.setAttribute('aria-current',String(i===tier)));
  $('advice').textContent=[
    'Cardiovascular health could be discussed at a routine visit.',
    'A clinician could review the medical history to assess the need for follow-up.',
    'Symptoms and medical history could guide a discussion about further assessment.'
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
  $('localOption').hidden=!local;
  $('localOption').disabled=!local;
  $('recording').value=local?'local':String(id);
  $('marker').hidden=!local;
  $('aisOrigin').textContent=local?'Simulated · '+name:'Simulated AI-ECG Ischemia Score';
  $('hint').textContent=local?'Exercise AIS is the mean of the segment scores.':
    'Select a point to view its ECG segment. Exercise AIS averages all segments.';
  controls.forEach((el,i)=>{if(i<3) el.value=profile[i]; else el.checked=!!profile[i];});
  setView('filtered');
  trajectory();
  updateProfile();
}

$('recording').onchange=e=>{
  if(e.target.value!=='local') show(Number(e.target.value));
};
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
  status.textContent='Reading locally…';
  try{
    if(!/\.csv$/i.test(file.name)||!file.size||file.size>Signal.maxBytes) throw new Error('Choose a non-empty .csv file up to 16 MiB.');
    const text=await file.text();
    if(version!==token)return;
    const imported=Signal.prepare(Signal.parseCSV(text));
    show(0,imported);
  }catch(e){
    if(version!==token)return;
    status.textContent='File not loaded. '+(e instanceof Error && e.name==='Error'?e.message:'Check the CSV format and try again.');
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
