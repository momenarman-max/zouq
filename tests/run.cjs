// Serve the production build on an unused local port, even if the shop is open.
const assert = require('node:assert/strict')
const { execFile } = require('node:child_process')
const { once } = require('node:events')
const { join } = require('node:path')
const { promisify } = require('node:util')
const { previewServer } = require('../serve.cjs')

async function test() {
  const server = previewServer(join(__dirname,'..','dist'))
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  try {
    const url = 'http://127.0.0.1:'+server.address().port+'/'
    const photo = 'photo_2026-06-16_03-22-36.jpg'
    const original = await fetch(url+'zzoouuqq/'+photo)
    const current = await fetch(url+'assets/products/'+photo)
    assert.equal(original.status,200)
    assert.equal(current.status,200)
    assert.deepEqual(await original.arrayBuffer(),await current.arrayBuffer())
    for (const suite of ['store.cjs','commerce.cjs','manager.cjs','studio.cjs','fit.cjs','reviews.cjs']) {
      const result = await promisify(execFile)(process.execPath,[join(__dirname,suite),url],{windowsHide:true})
      process.stdout.write(result.stdout)
    }
  } finally {
    server.close()
  }
}
test().catch(error=>{
  console.error(error.stderr || error)
  process.exitCode=1
})
