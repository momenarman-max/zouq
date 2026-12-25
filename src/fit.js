// Measurements live only in this page's memory. Never include them in a
// product link, stored order, bag line or inventory record.
let shopperFit=null

function measurementNumber(raw) {
  const digits=raw.trim().replace(/[٠-٩۰-۹]/g,d=>String(d.charCodeAt(0)%16)).replace(/[٫,،]/g,'.')
  return /^\d+(\.\d+)?$/.test(digits)?Number(digits):NaN
}

// A shop-specific illustration, calibrated to the demo M at 175 cm / 74 kg.
// Compare flat tee dimensions, giving width more weight than hem length.
// Score every size before checking stock so a sell-out can't alter advice.
function estimateFit(height,weight) {
  const stature=height/175-1
  const build=Math.sqrt(weight/74/(1+stature))-1
  const width=sizeChart.M.width+40*build+12*stature
  const length=sizeChart.M.length+.30*(height-175)+6*Math.max(0,build)
  function distance(size) {
    const w=(width-sizeChart[size].width)/3
    const l=Math.abs(length-sizeChart[size].length)/2
    // Penalise a too-narrow tee and limit the pull of an extreme length.
    return (w>0?3:2)*w*w+(l>1.5?3*l-2.25:l*l)
  }
  const ranked=[...sizes].sort((a,b)=>distance(a)-distance(b))
  const outside=width<sizeChart.XS.width-1.5 || width>sizeChart.XXL.width+1.5 ||
    length<sizeChart.XS.length-2 || length>sizeChart.XXL.length+2
  // Taper the extremes of this one mesh without changing the size ranking.
  const limit=build<0 ? .26 : .46
  return {height,weight,stature,frame:limit*Math.tanh(build/limit),ranked,outside}
}

// A larger body takes up some of the ease of a given tee. The wearer and
// the garment remain independent when comparing sizes on the same model.
function modelFit(size,profile) {
  const {frame=0,stature=0}=profile || {}
  const {width,length}=sizeChart[size]
  const cut=width/sizeChart.M.width-1
  return {
    width:cut-.45*frame,
    length:length/sizeChart.M.length-1-.50*stature-.12*frame,
    frame,stature,
    personal:profile?1:0
  }
}

function measureForm() {
  const field=(key,label,example,unit)=>`<label>
    <span>${label}</span>
    <span class="measure-value">
      <input id="measure-${key}" inputmode="decimal" autocomplete="off" dir="ltr" placeholder="${example}"
        aria-describedby="measure-message" required maxlength="8">
      <span>${unit}</span>
    </span>
  </label>`
  return `<form class="measure-form" id="measure-form" hidden autocomplete="off" novalidate>
    <div class="measure-heading">
      <h3>${icon('ruler')} ${word('جرّب على قياساتك','Try your measurements')}</h3>
      <button type="button" data-measure-cancel>${word('رجوع','Back')}</button>
    </div>
    <p class="measure-help">${word('أدخل طولك ووزنك لمعاينة القَصّة واقتراح مقاس تقريبي.','Enter your height and weight for a preview and a size estimate.')}</p>
    <div class="measure-fields">
      ${field('height',word('الطول','Height'),175,word('سم','cm'))}
      ${field('weight',word('الوزن','Weight'),74,word('كغ','kg'))}
    </div>
    <p id="measure-message" role="status"></p>
    <button type="submit" class="primary measure-apply">${word('اعرض المقاس المقترح','Find my size')}</button>
    <button type="button" data-measure-clear>${word('مسح قياساتي','Clear my measurements')}</button>
    <p class="measure-privacy">${word('تبقى قياساتك في هذه الصفحة وتُمسح عند تحديثها.','Your measurements stay on this page and clear on reload.')}</p>
  </form>`
}
