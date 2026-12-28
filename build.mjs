import {build} from 'esbuild'
import {readFile,writeFile} from 'node:fs/promises'

// The release is a single offline file. Keep source assets external in dev.
const [result,template,avatar,notices]=await Promise.all([
  build({
    entryPoints:['src/game.js'],bundle:true,write:false,minify:true,
    loader:{'.webp':'dataurl'},format:'iife',target:'es2022',legalComments:'inline'
  }),
  readFile('src/page.html','utf8'),
  readFile('assets/yuguanhai.png','base64'),
  readFile('THIRD_PARTY.txt','utf8')
])
const credits=notices.replaceAll('&','&amp;').replaceAll('<','&lt;')
const page=template
  .replace('../assets/yuguanhai.png','data:image/png;base64,'+avatar)
  .replace('</body>',()=>'<template id="credits">'+credits+'</template></body>')
  .replace('/*BUNDLE*/',()=>result.outputFiles[0].text.replaceAll('</script','<\\/script'))
await writeFile('index.html',page)
