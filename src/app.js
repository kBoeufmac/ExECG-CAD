(() => {
'use strict';
const $=id=>document.getElementById(id);
const profiles=[[52,0,23,1,0,0],[61,1,26,0,0,1],[47,1,24,0,0,0]];
const vars=Pipeline.features[1];
const group=id=>Array.from($(id).querySelectorAll('button'));
const mark=(buttons,i)=>buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
let example, current=0, index=0, model=3, clean=false;
const time=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
const line=(x,y,a,b,color,attrs='')=>`<path d="M${x} ${y}L${a} ${b}" stroke="${color}" ${attrs}/>`;
const label=(x,y,t,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="12" fill="#566b87">${t}</text>`;
function draw(id,w,h,body,title){
  $(id).innerHTML=`<svg role="img" aria-label="${title}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}
function drawTrace(){
  const w=Math.max(260,$('trace').clientWidth),h=w<480?170:202;
  const data=Pipeline.segment(clean?example.clean:example.record.samples,index);
  const x=t=>10+(w-20)*t/10, y=v=>(h-26)*(.76-v*.58);
  let g='';
  for(let j=0;j<=50;j++)g+=line(x(j/5),2,x(j/5),h-25,j%5?'#eef3fb':'#d9e4f3');
  for(let j=0;j<=16;j++)g+=line(10,2+(h-27)*j/16,w-10,2+(h-27)*j/16,j%4?'#eff3f9':'#dde7f4');
  let path='';
  for(let j=0;j<data.length;j++)path+=(j?'L':'M')+x(j/500).toFixed(2)+' '+y(data[j]).toFixed(2);
  g+=`<path d="${path}" stroke="#2058d5" fill="none" stroke-width="${w<480?1.1:1.45}" stroke-linejoin="round"/>`;
  for(let t=0;t<=10;t+=w<500?2:1)g+=label(x(t),h-5,t===10?'10 s':t);
  draw('trace',w,h,g,'Synthetic ECG in arbitrary units, starting at '+time(5*index));
}
function drawCurve(){
  const w=Math.max(260,$('curve').clientWidth),h=w<480?192:220;
  const n=example.scores.length,x=i=>34+(w-57)*i/(n-1),y=v=>12+(h-40)*(1-v);
  let g='<defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#159f94" stop-opacity=".26"/><stop offset="1" stop-color="#159f94" stop-opacity=".02"/></linearGradient></defs>';
  for(let j=0;j<=4;j++){
    const v=j/4;
    g+=line(x(0),y(v),x(n-1),y(v),'#e3eaf1')+label(27,y(v)+4,v.toFixed(2),'end');
  }
  for(let j=0;j<n;j+=w<510?24:12)g+=label(x(j),h-6,time(j*5));
  const path=example.scores.map((v,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(v).toFixed(1)).join('');
  const sx=x(index),sy=y(example.scores[index]);
  g+=`<path d="${path}L${x(n-1)} ${y(0)}L34 ${y(0)}Z" fill="url(#area)"/>`;
  g+=line(34,y(example.mean),w-23,y(example.mean),'#788da2','stroke-dasharray="5 4" stroke-width="1.5"');
  g+=`<path d="${path}" stroke="#00887c" fill="none" stroke-width="2.4" stroke-linejoin="round"/>`;
  g+=line(sx,12,sx,y(0),'#00887c','stroke-dasharray="3 3"');
  g+=`<circle cx="${sx}" cy="${sy}" r="10" fill="#00887c25"/><circle cx="${sx}" cy="${sy}" r="5.5" fill="#00887c" stroke="white" stroke-width="2"/>`;
  draw('curve',w,h,g,'Illustrative AIS by segment start time. Use the waveform slider for keyboard navigation.');
}
function seek(i) {
  const last=example.scores.length-1;
  index=Math.min(last,Math.max(0,i));
  $('prev').disabled=index===0;
  $('next').disabled=index===last;
  $('window').max=last;
  $('window').value=index;
  $('stamp').textContent=time(index*5)+' – '+time(index*5+10);
  $('window').setAttribute('aria-valuetext',$('stamp').textContent);
  $('selected').textContent='Window '+(index+1)+' / '+(last+1)+' · '+example.scores[index].toFixed(3);
  drawTrace();drawCurve();
}
function updateInputs(){
  const [a,s,b,...rest]=vars.map($);
  const names=['Demographic model','Clinical Model','Demographics + AIS','AIS-Fusion Model'];
  $('modelName').textContent=names[model];
  const values={age:'Age '+(a.validity.valid?a.value:'—'),sex:s.value==='1'?'Male':'Female',bmi:'BMI '+(b.validity.valid?b.value:'—'),ais:'AIS '+example.mean.toFixed(3)};
  rest.forEach((el,i)=>values[el.id]=['HTN','DM','HLD'][i]+(el.checked?' +':' −'));
  $('terms').replaceChildren(...Pipeline.features[model].map(k=>{
    const item=document.createElement('span');item.textContent=values[k];return item;
  }));
}
function reset(){
  vars.forEach((k,j)=>{const v=profiles[current][j];if(j<3)$(k).value=v;else $(k).checked=Boolean(v)});
  updateInputs();
}
function choose(i){
  current=i;example=makeExample(i);
  mark(group('choices'),i);
  $('meta').textContent='Lead I · 500 Hz · '+example.seconds/60+' min · 10 s window';
  $('mean').textContent=example.mean.toFixed(3);
  reset();seek(Math.floor(example.scores.length*.4));
}
group('choices').forEach((b,i)=>b.onclick=()=>choose(i));
group('tabs').forEach((b,i)=>b.onclick=()=>{model=i;mark(group('tabs'),i);updateInputs()});
[$('raw'),$('clean')].forEach((b,i)=>b.onclick=()=>{clean=!!i;mark([$('raw'),$('clean')],i);drawTrace()});
$('prev').onclick=()=>seek(index-1);
$('next').onclick=()=>seek(index+1);
$('window').oninput=e=>seek(Number(e.target.value));
$('curve').onclick=e=>{
  const r=$('curve').querySelector('svg').getBoundingClientRect();
  const w=Math.max(260,$('curve').clientWidth);
  seek(Math.round(((e.clientX-r.left)*w/r.width-34)/(w-57)*(example.scores.length-1)));
};
document.addEventListener('keydown',e=>{
  if($('help').open || e.altKey || e.ctrlKey || e.metaKey || ['INPUT','SELECT'].includes(e.target.tagName))return;
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();seek(index+(e.key==='ArrowLeft'?-1:1))}
});
$('profile').onsubmit=e=>e.preventDefault();
$('profile').oninput=updateInputs;
$('reset').onclick=reset;
$('print').onclick=()=>window.print();
$('about').onclick=()=>$('help').showModal();
$('close').onclick=()=>$('help').close();
$('download').onclick=()=>{
  const rows=['time_s,lead_I_au'];
  example.record.samples.forEach((v,i)=>rows.push((i/500).toFixed(3)+','+v.toFixed(6)));
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([rows.join('\n')+'\n'],{type:'text/csv'}));
  link.download='synthetic-ecg-'+(current+1)+'.csv';link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),10000);
};
choose(0);
window.addEventListener('resize',()=>{drawTrace();drawCurve()});
})();
