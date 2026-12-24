// Optional local preview. Double-clicking index.html also works.
const {createServer} = require('node:http')
const {readFile} = require('node:fs')
const {extname,join} = require('node:path')
const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.woff2':'font/woff2','.txt':'text/plain'}
const port = Number(process.env.PORT || 4173)
const allowed = /^(?:index\.html|(?:base|style|store|tokens)\.css|src\/[\w-]+\.js|assets\/(?:fonts\/)?[\w-]+\.(?:woff2|txt|svg)|zzoouuqq\/[\w-]+\.jpg)$/
createServer((req,res) => {
  const url = req.url.split('?')[0]
  const filename = url==='/' ? 'index.html' : url.slice(1)
  if(!allowed.test(filename)) return res.writeHead(404).end()
  readFile(join(__dirname,filename),(err,file)=>{
    if(err) return res.writeHead(404).end()
    res.writeHead(200,{'Content-Type':types[extname(filename)],'X-Content-Type-Options':'nosniff'})
    res.end(file)
  })
}).listen(port,'127.0.0.1',()=>console.log('ZOUQ  http://127.0.0.1:'+port))
