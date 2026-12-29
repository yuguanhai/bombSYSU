import {build} from 'esbuild'
import {mkdir,readFile,writeFile} from 'node:fs/promises'

// The release is a single offline file. Keep source assets external in dev.
const [result,template,avatar,notices,touch]=await Promise.all([
  build({
    entryPoints:['src/game.js'],bundle:true,write:false,minify:true,
    loader:{'.webp':'dataurl'},format:'iife',target:'es2022',legalComments:'inline'
  }),
  readFile('src/page.html','utf8'),
  readFile('assets/yuguanhai.png','base64'),
  readFile('THIRD_PARTY.txt','utf8'),
  readFile('src/touch.css','utf8')
])
const credits=notices.replaceAll('&','&amp;').replaceAll('<','&lt;')
const toy=process.argv.includes('--toy')
let html=template
if(toy){
  // Toy disallows external navigation. Keep the map attribution as plain text.
  const shell=await readFile('src/toy.html','utf8')
  html=html.replace(/ *<a class="repo".*?<\/a>\n/,'')
    .replace(/<a ([^>]*?)href="https:\/\/www\.openstreetmap\.org\/copyright"[^>]*>([^<]+)<\/a>/g,'<span $1>$2</span>')
    .replace('</head>',()=>shell+'</head>')
  if(/<a\s/i.test(html))throw Error('Toy does not support external links')
  await mkdir('toy',{recursive:true})
}
const page=html
  .replace('<link rel="stylesheet" href="touch.css">',()=>'<style>'+touch+'</style>')
  .replace('../assets/yuguanhai.png','data:image/png;base64,'+avatar)
  .replace('</body>',()=>'<template id="credits">'+credits+'</template></body>')
  .replace('/*BUNDLE*/',()=>result.outputFiles[0].text.replaceAll('</script','<\\/script'))
await writeFile(toy?'toy/index.html':'index.html',page)
