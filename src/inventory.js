// The shipped designs never move. New entries append so existing bag and receipt
// indices still refer to the same shirt, including after a reload.
const originals = collection.slice()
const shades = ['black','white']
function productIndices() {
  const ids=collection.map((_,i)=>i)
  return [...ids.slice(originals.length).reverse(),...ids.slice(0,originals.length)]
}
const escapeHTML = value => String(value).replace(/[&<>"']/g,ch=>({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
}[ch]))
const validUpload = key => typeof key==='string' && /^img-[a-f0-9-]{36}$/.test(key)
const libraryShot = n => Number.isInteger(n) && n>=1 && n<=18
function validPhoto(photo) {
  return libraryShot(photo) || (photo && typeof photo==='object' &&
    (libraryShot(photo.base) || (photo.base===0 && validUpload(photo.front))) &&
    (!photo.front || validUpload(photo.front)) && (!photo.back || validUpload(photo.back)))
}
function designTheme(item) {
  return item.theme || Object.keys(themes).find(key=>themes[key].includes(item.id))
}
function readProducts(raw) {
  const changes=[]
  const items=originals.slice()
  if (Array.isArray(raw)) for (const item of raw) {
    if (!item || typeof item.id!=='string' || changes.some(p=>p.id===item.id) ||
      !['ar','en'].every(k=>Array.isArray(item[k]) && item[k].length===3 &&
        item[k].every(s=>typeof s==='string') && item[k][0].trim()) ||
      !Number.isFinite(item.price) || item.price<=0 || item.price>99999 ||
      !Object.hasOwn(themes,item.theme) || typeof item.back!=='boolean' ||
      !item.photos || !Object.keys(item.photos).length ||
      !Object.keys(item.photos).every(c=>shades.includes(c) && validPhoto(item.photos[c]))) continue
    const index=originals.findIndex(p=>p.id===item.id)
    if (index>=0) {
      if (!Object.keys(originals[index].photos).every(c=>Object.hasOwn(item.photos,c))) continue
      items[index]=item
    } else if (/^tee-[a-f0-9-]{36}$/.test(item.id)) items.push(item)
    else continue
    changes.push(item)
  }
  collection.splice(0,collection.length,...items)
  return changes
}
function receiptDesign(i,colour) {
  const p=collection[i]
  return {ar:p.ar[0],en:p.en[0],photo:p.photos[colour],back:!!p.back}
}
function lineDesign(line) {
  const p=line.design
  if(p && typeof p.ar==='string' && typeof p.en==='string' &&
     typeof p.back==='boolean' && validPhoto(p.photo)) return p
  return receiptDesign(line.i,line.colour)
}

// Photos stay in this browser. Only their generated keys are kept in the ledger.
// Each replacement has a new key so earlier receipts can keep the original.
const imageURLs=new Map()
const pendingImages=new Map()
let photoDB
function localPhotos() {
  if (!photoDB) photoDB=new Promise((resolve,reject)=>{
    const req=indexedDB.open('zouq-images',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('photos')
    req.onsuccess=()=>resolve(req.result)
    req.onerror=()=>reject(req.error)
  })
  return photoDB
}
async function writePhotos(files,unused=[]) {
  if (!files.size && !unused.length) return
  // Prepare portable byte buffers before starting the IndexedDB transaction.
  // Some WebKit private sessions cannot write Blob objects to their file store.
  const records=await Promise.all([...files].map(async ([id,blob])=>
    [id,{bytes:await blob.arrayBuffer(),type:blob.type}]))
  const db=await localPhotos()
  await new Promise((resolve,reject)=>{
    const tx=db.transaction('photos','readwrite')
    const store=tx.objectStore('photos')
    for (const [id,record] of records) store.put(record,id)
    for (const id of unused) store.delete(id)
    tx.oncomplete=resolve
    tx.onabort=()=>reject(tx.error)
  })
}
function forgetPhoto(key) {
  if (imageURLs.get(key)) URL.revokeObjectURL(imageURLs.get(key))
  imageURLs.delete(key)
}
function requestPhoto(key) {
  if(imageURLs.get(key)) return Promise.resolve(imageURLs.get(key))
  if(!pendingImages.has(key)) pendingImages.set(key,loadPhoto(key).finally(()=>pendingImages.delete(key)))
  return pendingImages.get(key)
}
async function loadPhoto(key) {
  try {
    const db=await localPhotos()
    const record=await new Promise((resolve,reject)=>{
      const req=db.transaction('photos').objectStore('photos').get(key)
      req.onsuccess=()=>resolve(req.result)
      req.onerror=()=>reject(req.error)
    })
    if (!(record?.bytes instanceof ArrayBuffer) || !/^image\/(png|jpeg|webp)$/.test(record.type)) throw Error()
    const url=URL.createObjectURL(new Blob([record.bytes],{type:record.type}))
    imageURLs.set(key,url)
    document.querySelectorAll('[data-image="'+key+'"]').forEach(el=>el.setAttribute('href',url))
    return url
  } catch {
    imageURLs.delete(key)
    document.querySelectorAll('[data-image="'+key+'"]').forEach(el=>{
      el.closest('svg').replaceWith(document.createTextNode(word('الصورة غير متاحة','Photo unavailable')))
    })
  }
}
function uploadedShirt(key) {
  if (!imageURLs.has(key)) {
    imageURLs.set(key,null)
    requestPhoto(key)
  }
  const url=imageURLs.get(key)
  return `<svg class="tee uploaded" aria-hidden="true" viewBox="0 0 1140 1000">
    <image data-image="${key}" ${url?'href="'+url+'"':''} width="1140" height="1000" preserveAspectRatio="xMidYMin meet"/>
  </svg>`
}
async function preparePhoto(file) {
  if (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size>12*1024*1024) throw Error()
  const url=URL.createObjectURL(file)
  try {
    const image=new Image()
    image.src=url
    try {
      await image.decode()
    } catch {
      // A file-backed blob URL can fail to load in WebKit. Retry from the bytes.
      image.src=await new Promise((resolve,reject)=>{
        const reader=new FileReader()
        reader.onload=()=>resolve(reader.result)
        reader.onerror=()=>reject(reader.error)
        reader.readAsDataURL(file)
      })
      await image.decode()
    }
    const scale=Math.min(1,1440/Math.max(image.naturalWidth,image.naturalHeight))
    const canvas=document.createElement('canvas')
    canvas.width=Math.max(1,Math.round(image.naturalWidth*scale))
    canvas.height=Math.max(1,Math.round(image.naturalHeight*scale))
    canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.92))
    if (!blob) throw Error()
    return blob
  } finally { URL.revokeObjectURL(url) }
}
function imageKeys(photos) {
  return Object.values(photos).flatMap(p=>[p.front,p.back]).filter(validUpload)
}
