// Exercise the real store UI. The 360 view needs an HTTP origin for its GLB.
const assert=require('node:assert/strict')
const engine=process.env.ENGINE || 'chromium'
const url=process.argv[2] || 'http://127.0.0.1:4173/'

async function exercise(browser) {
  const p=await browser.newPage({viewport:{width:1200,height:820},reducedMotion:'reduce'})
  const errors=[]
  let requests=0
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(r.url().endsWith('/model.glb')) requests++})
  p.on('response',r=>{if(r.status()>=400) errors.push(r.status()+' '+r.url())})
  p.setDefaultTimeout(15000)
  const click=s=>p.locator(s).first().click()
  const stage=p.locator('.studio-stage')
  const ready=()=>p.waitForSelector('.studio-stage[data-ready=true]')
  const range=p.locator('.angle-control input')
  const angle=async()=>Number(await range.inputValue())
  const pose=async()=>{
    await ready()
    return stage.evaluate(async el=>{
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
      const src=el.querySelector('canvas')
      const buffer=document.createElement('canvas')
      buffer.width=64
      buffer.height=96
      const ctx=buffer.getContext('2d')
      ctx.drawImage(src,0,0,64,96)
      const pixels=ctx.getImageData(0,0,64,96).data
      let count=0,light=0,signature=0
      for(let y=31;y<=72;y++)for(let x=25;x<=38;x++){
        const k=(64*y+x)*4
        if(pixels[k+3]>128)count++
        light+=pixels[k+1]
        signature=(signature+pixels[k]*(k+3)+pixels[k+1]*y+pixels[k+2]*x)%1000000007
      }
      return {count,light:light/588,signature}
    })
  }
  const fits=async()=>{
    const issues=await p.evaluate(()=>[...document.querySelectorAll('#quick,.studio-panel')].filter(e=>
      e.scrollWidth>e.clientWidth+1 || e.scrollHeight>e.clientHeight+1).map(e=>[e.className,e.clientWidth,e.scrollWidth,e.clientHeight,e.scrollHeight]))
    assert.deepEqual(issues,[])
  }

  await p.goto(url)
  await click('.hanger.current')
  assert.equal(requests,0)
  await click('.on-model')
  const first=await pose()
  assert.ok(first.count>520 && first.light<105,JSON.stringify(first))
  assert.equal(await angle(),0)
  await fits()
  const box=await stage.boundingBox()
  await p.mouse.move(box.x+box.width*.28,box.y+box.height*.52)
  await p.mouse.down()
  await p.mouse.move(box.x+box.width*.61,box.y+box.height*.52,{steps:5})
  await p.mouse.up()
  assert.ok(Math.abs(await angle()-90)<3)
  assert.notEqual((await pose()).signature,first.signature)
  await range.focus()
  await p.keyboard.press('End')
  assert.equal(await angle(),360)
  const rotated=await pose()
  assert.ok(Math.abs(first.light-rotated.light)<1)
  await click('[data-angle="180"]')
  assert.notEqual((await pose()).signature,first.signature)
  await click('[data-zoom="1"]')
  assert.equal(await stage.getAttribute('data-camera'),'2')
  await click('[data-zoom="-1"]')
  await click('[data-zoom="-1"]')
  assert.equal(await stage.getAttribute('data-camera'),'0')
  await click('.auto-spin')
  await p.waitForFunction(()=>Number(document.querySelector('.angle-control input').value)>181)
  await click('.auto-spin')
  assert.equal(await p.locator('.auto-spin').getAttribute('aria-pressed'),'false')
  await click('[data-zoom="1"]')
  await click('[data-shade=white]')
  assert.ok((await pose()).light>140)
  await click('.studio-buy')
  assert.equal(await p.locator('#sheet [data-colour=white]').getAttribute('aria-pressed'),'true')
  await click('[data-size=M]')
  await click('.on-model')
  await ready()
  await p.keyboard.press('Escape')
  assert.equal(await p.locator('[data-size=M]').getAttribute('aria-pressed'),'true')
  assert.equal(requests,1)
  await click('#sheet [data-do=return]')
  await p.keyboard.press('Escape')
  await click('#language')
  await p.setViewportSize({width:390,height:844})

  const catalog=await p.evaluate(()=>collection.map(({id,back,photos})=>({id,back:!!back,colours:Object.keys(photos)})))
  let checked=0
  const prints=new Set()
  for(const design of catalog) {
    if(engine!=='chromium' && !['starry','peace'].includes(design.id)) continue
    await p.goto(url+'?design='+design.id+'&view=360')
    await ready()
    assert.equal(await angle(),design.back?180:0)
    assert.equal(await p.locator('#quick-title').textContent(),await p.locator('#sheet-title').textContent())
    for(const colour of design.colours) {
      await click('[data-shade='+colour+']')
      await ready()
      await click('[data-angle="0"]')
      const front=await pose()
      await click('[data-angle="180"]')
      const back=await pose()
      assert.ok(front.count>480 && back.count>480,design.id+' '+colour)
      assert.notEqual(front.signature,back.signature)
      assert.ok(colour==='black'?front.light<140:front.light>110,design.id+' '+colour+' '+JSON.stringify(front))
      prints.add(front.signature+'-'+back.signature)
      checked++
    }
    await fits()
  }
  assert.equal(prints.size,checked)
  if(engine==='chromium') assert.equal(checked,18)
  for(const [width,height] of [[320,568],[844,390],[1024,768]]) {
    await p.setViewportSize({width,height})
    await pose()
    await fits()
  }
  assert.deepEqual(errors,[])
  console.log(engine,'passed. 360 rotation, zoom, playback, colour, size retention, direct links and',checked,'two-sided variants.')
}

async function touchFallback(browser) {
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  p.setDefaultTimeout(12000)
  await p.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(name,...rest){
      return name.startsWith('webgl')?null:original.call(this,name,...rest)
    }
  })
  await p.goto(url+'?design=wave&view=360')
  const stage=p.locator('[data-ready=true]')
  await stage.waitFor()
  const session=await p.context().newCDPSession(p)
  const send=(type,x)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[{x,y:232}]})
  await send('touchStart',62)
  await send('touchMove',138)
  await send('touchMove',270)
  await send('touchEnd')
  await p.waitForFunction(()=>Number(document.querySelector('.angle-control input').value)>100)
  await p.locator('[data-angle="180"]').tap()
  await p.waitForFunction(()=>{
    const c=document.querySelector('.studio-stage canvas')
    return c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data[3]===255
  })
  assert.equal(await p.locator('.angle-control input').inputValue(),'180')
  console.log('Touch rotation and the software 3D fallback passed.')
}

;(async()=>{
  const browser=await require('playwright')[engine].launch()
  try {
    await exercise(browser)
    if(engine==='chromium') await touchFallback(browser)
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
