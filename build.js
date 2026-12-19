const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8').trimEnd();
const scripts = ['inference/pipeline.js','web/src/signal.js','web/src/examples.js','web/src/app.js'];
const html = read('web/src/template.html')
  .replace('/*CSS*/', () => read('web/src/style.css'))
  .replace('/*JS*/', () => scripts.map(read).join('\n'));
fs.mkdirSync(path.join(__dirname, 'docs'), {recursive:true});
fs.writeFileSync(path.join(__dirname, 'docs/index.html'), html+'\n');
