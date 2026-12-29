import {build} from 'esbuild'
import {mkdir,readFile,writeFile} from 'node:fs/promises'

// Keep the offline release self-contained. Toy caps the uncompressed HTML
// at 1 MB, so the uploaded version uses relative paths for code and textures.
const toy=process.argv.includes('--toy')
const outdir='toy/game'
const [result,template,avatar,notices,touch]=await Promise.all([
  build({
    entryPoints:['src/game.js'],bundle:true,write:false,minify:true,
    ...(toy?{outdir,assetNames:'assets/[name]'}:{}),
    loader:{'.webp':toy?'file':'dataurl'},format:'iife',target:'es2022',legalComments:'inline'
  }),
  readFile('src/page.html','utf8'),
  readFile('assets/yuguanhai.png','base64'),
  readFile('THIRD_PARTY.txt','utf8'),
  readFile('src/touch.css','utf8')
])
const credits=notices.replaceAll('&','&amp;').replaceAll('<','&lt;')
let html=template
if(toy){
  // Toy disallows external navigation. Keep the map attribution as plain text.
  const shell=await readFile('src/toy.html','utf8')
  html=html.replace(/ *<a class="repo".*?<\/a>\n/,'')
    .replace(/<a ([^>]*?)href="https:\/\/www\.openstreetmap\.org\/copyright"[^>]*>([^<]+)<\/a>/g,'<span $1>$2</span>')
    .replace('</head>',()=>shell+'</head>')
  if(/<a\s/i.test(html))throw Error('Toy does not support external links')
  html=html.replace('<script>/*BUNDLE*/</script>','<script src="./game.js"></script>')
  await mkdir(outdir+'/assets',{recursive:true})
  await Promise.all(result.outputFiles.map(f=>writeFile(f.path,f.contents)))
}
const page=html
  .replace('<link rel="stylesheet" href="touch.css">',()=>'<style>'+touch+'</style>')
  .replace('../assets/yuguanhai.png','data:image/png;base64,'+avatar)
  .replace('</body>',()=>'<template id="credits">'+credits+'</template></body>')
  .replace('/*BUNDLE*/',()=>result.outputFiles[0].text.replaceAll('</script','<\\/script'))
if(toy&&Buffer.byteLength(page)>1000000)throw Error('Toy HTML too large')
await writeFile(toy?outdir+'/index.html':'index.html',page)
