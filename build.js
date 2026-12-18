const fs=require('node:fs');
const read=name=>fs.readFileSync(__dirname+'/src/'+name,'utf8');
const html=read('template.html').replace('/*CSS*/',()=>read('style.css')).replace('/*JS*/',()=>['pipeline.js','examples.js','app.js'].map(read).join('\n'));
fs.mkdirSync(__dirname+'/docs',{recursive:true});
fs.writeFileSync(__dirname+'/docs/index.html',html);
