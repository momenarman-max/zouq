// Browser smoke checks. Pass an optional URL to exercise a local server.
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const { resolve } = require('node:path')
const playwright = require('playwright')
const url = process.argv[2] || pathToFileURL(resolve(__dirname, '../index.html')).href
const engine = process.env.ENGINE || 'chromium'

async function verifyPreview(page) {
  await page.waitForSelector('#sheet.view-preview[open] .solo')
  await page.evaluate(async()=>{
    await Promise.all(document.getAnimations().map(a=>a.finished.catch(()=>{})))
  })
  const frame = await page.evaluate(()=>{
    const picture = document.querySelector('.view-preview .solo').getBoundingClientRect()
    const neighbours = [...document.querySelectorAll('.hanger:not([hidden],.current)')]
    const details = document.querySelector('.preview-details').getBoundingClientRect()
    return {
      centred:Math.abs(picture.left+picture.width/2-innerWidth/2)<2,
      larger:picture.height>document.querySelector('.stage').clientHeight*1.15,
      fits:picture.top>=0 && picture.bottom<innerHeight && details.bottom<=innerHeight+1,
      blurred:neighbours.length>=2 && neighbours.every(n=>getComputedStyle(n).filter.includes('blur(')),
      sharp:getComputedStyle(document.querySelector('.solo')).filter==='none'
    }
  })
  assert.deepEqual(frame,{centred:true,larger:true,fits:true,blurred:true,sharp:true})
}

async function exercise(browser) {
  const page = await browser.newPage({viewport:{width:1280,height:800}, reducedMotion:'reduce'})
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  page.on('response', res => { if(res.status()>=400) errors.push(res.url()) })
  page.setDefaultTimeout(12000)
  const click = selector => page.locator(selector).first().click()
  const press = key=>page.keyboard.press(key)
  const value = selector=>page.locator(selector).textContent()
  const tap = action=>click('#sheet [data-do="'+action+'"]')
  async function layout() {
    // Wait for viewport units, media queries and the rail's ResizeObserver to agree.
    await page.evaluate(async()=>{
      await document.fonts.ready
      for(let i=0;i<4;i++) await new Promise(requestAnimationFrame)
    })
    const test = await page.evaluate(()=>{
      const root = document.querySelector('dialog[open]') || document.body
      return {
        fits:root.scrollWidth<=innerWidth+1,
        actionFits:document.querySelector('dialog[open]')!==null || document.querySelector('.product-open').getBoundingClientRect().bottom <= innerHeight+1
      }
    })
    assert.deepEqual(test,{fits:true,actionFits:true},JSON.stringify([page.viewportSize(),test]))
  }
  await page.goto(url)
  await page.evaluate(()=>document.fonts.ready)
  await layout()
  assert.equal(await value('h1'),'غروب النخيل')
  const shirt = i => page.locator('.hanger[data-index="'+i+'"]')
  const width = async i => (await shirt(i).locator('.pivot').boundingBox()).width
  const sideWidth = await width(3)
  const side = await shirt(3).boundingBox()
  const x = side.x + side.width/2, y = side.y + side.height/2
  await page.mouse.move(x,y)
  assert.equal(await value('#position'),'04')
  await layout()
  assert.ok(await width(3)>sideWidth*2)
  assert.ok(await width(0)<await width(3)/2)
  assert.equal(await page.locator('dialog[open]').count(),0)
  // Click at the same coordinates. The shirt should still be under the mouse.
  await page.mouse.click(x,y)
  assert.equal(await value('#sheet-title'),'راحة البال')
  await verifyPreview(page)
  await tap('enlarge')
  await page.waitForSelector('#quick.enlarge[open]')
  await press('Escape')
  await press('Escape')
  await shirt(8).hover()
  assert.equal(await value('#position'),'09')
  await shirt(0).hover()
  assert.equal(await value('#position'),'01')
  await press('ArrowLeft')
  assert.equal(await value('#position'),'02')
  await press('ArrowRight')
  await click('.flip')
  assert.equal(await value('.flip span'),'عرض الأمام')
  await click('.flip')
  await click('#language')
  assert.equal(await page.locator('html').getAttribute('dir'),'ltr')
  assert.equal(await value('h1'),'Palm Sunset')
  await click('.next')
  assert.equal(await value('h1'),'The Great Wave')
  await click('.prev')
  await layout()

  await page.mouse.move(625,320)
  await page.mouse.down()
  await page.mouse.move(450,320,{steps:8})
  await page.mouse.up()
  assert.equal(await value('#position'),'02')
  assert.equal(await page.locator('dialog[open]').count(),0)
  await click('.step:nth-child(7)')
  await page.setViewportSize({width:375,height:812})
  await layout()
  await click('.hanger.current')
  assert.equal(await value('#sheet-title'),'Stay Soft, Stay Strong')
  await verifyPreview(page)
  await click('#sheet [data-side=back]')
  await tap('product')
  assert.equal(await page.locator('#sheet [data-side=back]').getAttribute('aria-pressed'),'true')
  await click('#sheet [data-side=front]')
  await tap('return')
  assert.equal(await page.locator('.view-preview [data-side=front]').getAttribute('aria-pressed'),'true')
  await press('Escape')
  await click('.step:first-child')
  await click('.product-open')
  await tap('add')
  assert.match(await value('#issue'),/size/)
  await tap('guide')
  assert.equal(await page.locator('#quick tbody tr').count(),6)
  await press('Escape')
  await click('#sheet [data-colour=white]')
  await click('#sheet [data-side=back]')
  assert.equal(await value('#shade-name'),'White')
  await tap('enlarge')
  await click('#quick [data-do=original]')
  assert.match(await page.locator('.big-photo img').getAttribute('src'),/22-34.jpg/)
  await press('Escape')
  await tap('like')
  await click('[data-size=M]')
  await tap('add')
  await tap('more')
  assert.equal(await value('.bill-total .price'),'$56')
  await page.reload()
  assert.equal(await value('h1'),'Palm Sunset')
  assert.equal(await value('#count'),'2')
  await click('.saved')
  assert.equal(await page.locator('.gallery-card').count(),1)
  await tap('close')
  await click('#language')
  await click('main [data-do=all]')
  assert.equal(await page.locator('.gallery-card').count(),11)
  await page.locator('input[type=search]').fill('غروب')
  assert.equal(await page.locator('.gallery-card').count(),1)
  await page.locator('input[type=search]').fill('abcde')
  await tap('reset')
  await click('[data-key=white]')
  assert.equal(await page.locator('.gallery-card').count(),9)
  await page.locator('input[type=search]').fill('space')
  await tap('item')
  assert.equal(await value('#sheet-title'),'خارج المدار')
  await tap('enlarge')
  await click('#quick [data-do=original]')
  assert.match(await page.locator('.big-photo img').getAttribute('src'),/23-02.jpg/)
  await press('Escape')
  await tap('return')
  assert.equal(await page.locator('input[type=search]').inputValue(),'space')
  await tap('item')
  await click('[data-size=XL]')
  await tap('add')
  assert.equal(await value('.bill-total .price'),'$86')
  await tap('less')
  assert.equal(await value('.bill-total .price'),'$58')
  await tap('remove')
  assert.equal(await value('.bill-total .price'),'$30')
  await tap('checkout')
  await page.locator('input[value="5"]').check()
  assert.equal(await value('.bill-total .price'),'$35')
  await tap('confirm')
  assert.match(await value('#sheet-title'),/التجريبي/)
  assert.equal(await value('#count'),'0')
  await tap('close')
  await click('.bag')
  assert.equal(await page.locator('.bag-line').count(),0)
  await press('Escape')
  for(const [width,height] of [[320,568],[360,640],[390,844],[428,926],[600,820],[768,1024],[1024,768],[1366,768],[1920,1080]]) {
    await page.setViewportSize({width,height})
    await layout()
  }
  assert.deepEqual(errors,[])
  console.log(engine,'passed. Hover, centred preview, blur, dragging, 2 languages, photos, sizes, favourites, quantity, checkout, persistence, 9 viewport sizes.')
}

async function touchRail(browser) {
  const page = await browser.newPage({viewport:{width:390,height:844}, isMobile:true, hasTouch:true})
  const session = await page.context().newCDPSession(page)
  const touch = (type,x)=>session.send('Input.dispatchTouchEvent',{
    type, touchPoints:x===undefined ? [] : [{x,y:310}]
  })
  async function swipe(start,end,expected,cancel=false) {
    await touch('touchStart',start)
    await touch('touchMove',(start+end)/2)
    await touch('touchMove',end)
    await touch(cancel?'touchCancel':'touchEnd')
    await page.waitForFunction(index=>{
      const shirt = document.querySelector('.hanger.current')
      const rect = shirt.getBoundingClientRect()
      return Number(shirt.dataset.index)===index &&
        Math.abs(rect.x+rect.width/2-innerWidth/2)<1 && rect.width>innerWidth/2
    },expected,{timeout:4000})
    assert.equal(await page.locator('dialog[open]').count(),0)
  }
  await page.goto(url)
  await page.evaluate(()=>document.fonts.ready)
  await page.locator('.hanger[data-index="1"]').tap()
  await verifyPreview(page)
  assert.equal(await page.locator('#sheet-title').textContent(),'الموجة الكبيرة')
  await page.locator('.colour-tag.black').tap()
  assert.equal(await page.locator('.colour-tag.black').getAttribute('aria-pressed'),'true')
  await page.setViewportSize({width:844,height:390})
  await verifyPreview(page)
  await page.setViewportSize({width:390,height:844})
  await verifyPreview(page)
  await page.touchscreen.tap(18,400)
  await page.waitForSelector('#sheet',{state:'hidden',timeout:3000})
  await swipe(260,120,0)
  await swipe(50,340,1)
  await swipe(255,145,0)
  await swipe(170,250,0,true)
  await page.locator('#language').tap()
  await swipe(260,130,1)
  assert.equal(await page.locator('h1').textContent(),'The Great Wave')
  console.log('Touch passed. Long swipe, reverse, cancellation, RTL and LTR.')
}
;(async()=>{
  const browser=await playwright[engine].launch()
  try {
    await exercise(browser)
    if (engine==='chromium') await touchRail(browser)
  } finally { await browser.close() }
})().catch(err=>{console.error(err);process.exitCode=1})
