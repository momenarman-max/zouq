// Optional preview server. The same routes serve the built site during tests.
const { createServer } = require('node:http')
const { readFile } = require('node:fs')
const { extname, join } = require('node:path')

const types = {
  '.html':'text/html; charset=utf-8', '.css':'text/css', '.js':'text/javascript',
  '.svg':'image/svg+xml', '.jpg':'image/jpeg', '.woff2':'font/woff2', '.txt':'text/plain', '.glb':'model/gltf-binary'
}
const allowed = /^(?:index\.html|(?:base|style|store|tokens|manager|studio|reviews)\.css|src\/[\w-]+\.js|assets\/(?:fonts\/)?[\w-]+\.(?:woff2|txt|svg)|assets\/products\/[\w-]+\.jpg|assets\/studio\/model\.glb)$/

function previewServer(root = __dirname) {
  return createServer((req,res) => {
    const url = req.url.split('?')[0]
    const filename = url==='/' ? 'index.html' : url.slice(1).replace(/^zzoouuqq\//,'assets/products/')
    if (!allowed.test(filename)) return res.writeHead(404).end()
    readFile(join(root, filename), (err,file) => {
      if (err) return res.writeHead(404).end()
      res.writeHead(200, {'Content-Type':types[extname(filename)], 'X-Content-Type-Options':'nosniff'})
      res.end(file)
    })
  })
}

if (require.main===module) {
  const port = Number(process.env.PORT || 4173)
  previewServer().listen(port,'127.0.0.1',()=>console.log('ZOUQ  http://127.0.0.1:'+port))
}
module.exports = { previewServer }
