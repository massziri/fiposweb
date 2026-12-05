const {mkdirSync, copyFileSync} = require('node:fs');
const {join,dirname} = require('node:path');
const root=join(__dirname,'..');
const out=join(root,'public','ocr-v5');
mkdirSync(out,{recursive:true});
const base=p=>dirname(require.resolve(`${p}/package.json`));
for(const [pkg,file] of [['tesseract.js','dist/worker.min.js'],['tesseract.js','dist/worker.min.js.LICENSE.txt'],...['lstm','simd-lstm'].map(v=>['tesseract.js-core',`tesseract-core-${v}.wasm.js`]),...['fra','eng'].map(v=>[`@tesseract.js-data/${v}`,`4.0.0_best_int/${v}.traineddata.gz`])])copyFileSync(join(base(pkg),file),join(out,file.split('/').pop()));
