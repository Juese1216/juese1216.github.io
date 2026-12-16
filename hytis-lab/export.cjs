'use strict';
/* Build a self-contained HTML document without a package manager or external libraries. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const dist = __dirname;
function file(name) {
  if (!/^(?:src\/)?[A-Za-z0-9_-]+\.[A-Za-z]+$/.test(name)) throw Error('Unexpected file reference');
  return fs.readFileSync(path.join(dist, name),'utf8');
}
function packAssets(){
  const embedded={};
  const root=path.join(dist,'data');
  const names=fs.readdirSync(root,{withFileTypes:true})
    .filter(d=>d.isFile()&&/^[a-z0-9-]+\.csv$/.test(d.name)).map(d=>d.name).sort();
  if(names.length!==12)throw Error('Missing or extra CSV assets');
  for(const name of names){
    embedded['data/'+name]='data:text/csv;charset=utf-8;base64,'+fs.readFileSync(path.join(root,name)).toString('base64');
  }
  return embedded;
}
function offlineDocument() {
  const js = [];
  const icon = 'data:image/svg+xml;base64,'+Buffer.from(file('mark.svg')).toString('base64');
  let html = file('index.html')
    .replace(/<link rel="stylesheet" href="([^"?]+)(?:\?v=\d+)?">/g,(_,name)=>'<style>\n'+file(name)+'\n</style>')
    .replace(/ +<script defer src="([^"?]+)(?:\?v=\d+)?"><\/script>\s*$/gm,(_,name)=>{
      let code=file(name);
      if(name==='src/paper.js'){
        if(!code.includes('{/*offlineAssets*/}'))throw Error('Cannot embed assets');
        code=code.replace('{/*offlineAssets*/}',()=>JSON.stringify(packAssets()));
      }
      new vm.Script(code,{filename:name});
      if(/<\/script/i.test(code))throw Error('Unescaped script closer in '+name);
      js.push('<script>\n'+code+'\n</script>');
      return '';
    })
    .replace('</body>',()=>js.join('\n')+'\n</body>')
    .replaceAll('mark.svg',icon);
  if (!js.length || /<script[^>]* src=|<link rel="stylesheet"|(?:href|src)="mark\.svg"/i.test(html))
    throw Error('Offline package still references files');
  return html;
}
if (require.main===module) {
  const target=path.resolve(process.argv[2]||path.join(__dirname,'HyTiS-Lab.html'));
  if (path.extname(target).toLowerCase()!=='.html'||target===path.join(dist,'index.html'))
    throw Error('Choose a separate HTML file');
  const html=offlineDocument();
  if (fs.existsSync(target)&&!fs.readFileSync(target,'utf8').includes('HyTiS Lab · GPU 矩阵乘法交互实验室'))
    throw Error('Refusing to overwrite an unrelated file');
  fs.writeFileSync(target,html,'utf8');
  console.log('Exported',path.basename(target),Buffer.byteLength(html),'bytes');
}
module.exports={offlineDocument,packAssets};
