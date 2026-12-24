// Demo inventory counts physical units by design, colour and size.
const themes = {
  art: ['palm','wave','starry','city'],
  words: ['peace','faith','soft','good','timing'],
  studio: ['atelier','orbit']
}
const couponCode = 'ZOUQ10'
const freeDelivery = 75
const statuses = ['placed','packed','sent','complete']
const validDesign = i => Number.isInteger(i) && !!collection[i]
const isVariant = line => line && validDesign(line.i) &&
  Object.hasOwn(collection[line.i].photos,line.colour) && sizes.includes(line.size)
const validLine = line => isVariant(line) && Number.isInteger(line.qty) && line.qty>0 && line.qty<=10
const stockKey = ({i,colour,size}) => [collection[i].id,colour,size].join('-')
function readLedger(raw) {
  const products=readProducts(raw?.products)
  const stock = {}
  collection.forEach(({photos},i)=>{
    for(const colour of Object.keys(photos)) for(const size of sizes) {
      const key=stockKey({i,colour,size})
      const n=raw?.stock?.[key]
      stock[key]=Number.isSafeInteger(n) && n>=0 ? n : 10
    }
  })
  const orders = (Array.isArray(raw?.orders) ? raw.orders : []).filter(o=>
    o && Number.isSafeInteger(o.id) && o.id>0 && Number.isFinite(new Date(o.time).getTime()) &&
    [0,5,9].includes(o.delivery) && ['cash','card'].includes(o.payment) &&
    [...statuses,'cancelled'].includes(o.status) && Array.isArray(o.lines) &&
    o.lines.length && o.lines.every(line=>validLine(line) && Number.isFinite(line.unit) && line.unit>0))
  for (const order of orders) {
    for(const line of order.lines) line.design=lineDesign(line)
  }
  return {stock,orders,products}
}
function available(line) {
  return ledger.stock[stockKey(line)] ?? 0
}
function canOrder(lines) {
  return lines.length>0 && lines.every(row=>validLine(row) && row.qty<=available(row))
}
function optionAvailable(i,colour,size) {
  return size ? available({i,colour,size})>0 : sizes.some(s=>available({i,colour,size:s})>0)
}
// Merge identical variants without mutating a bag if any requested size is unavailable.
function combineLines(lines, extra) {
  const next = lines.map(row=>({...row}))
  for (const {i,colour,size,qty} of extra) {
    const row = {i,colour,size,qty}
    const same = next.find(item=>stockKey(item)===stockKey(row))
    if (same) same.qty+=qty
    else next.push(row)
    if ((same||row).qty>Math.min(10,available(row))) return null
  }
  return next
}
function billFor(lines,delivery=0,promo=false) {
  const cents = lines.reduce((sum,line)=>sum+Math.round((line.unit??collection[line.i].price)*100)*line.qty,0)
  const discount = promo ? Math.round(cents*.10) : 0
  const shipping = delivery===5 && cents>=freeDelivery*100 ? 0 : delivery
  return {subtotal:cents/100, discount:discount/100, shipping, total:(cents-discount+shipping*100)/100}
}
function recordOrder(lines,delivery,payment,promo) {
  if (!canOrder(lines) || ![0,5,9].includes(delivery) || !['card','cash'].includes(payment)) return null
  const order = {
    id:(ledger.orders[0]?.id || 1000)+1, time:Date.now(), status:'placed',
    lines:lines.map(({i,colour,size,qty})=>({i,colour,size,qty,unit:collection[i].price,design:receiptDesign(i,colour)})),
    delivery,payment,promo
  }
  for(const line of order.lines) ledger.stock[stockKey(line)]-=line.qty
  ledger.orders.unshift(order)
  return order
}
function changeStatus(order,cancel=false) {
  const step = statuses.indexOf(order.status)
  if (step<0 || step>=statuses.length-1 || (cancel && step>1)) return
  if (cancel) {
    order.status='cancelled'
    for(const line of order.lines) ledger.stock[stockKey(line)]+=line.qty
  } else order.status=statuses[step+1]
  order.updated=Date.now()
}
