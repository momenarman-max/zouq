// ZOUQ fitting room. This loader handles the one static, indexed GLB shipped
// with the shop. Product photography stays separate from the reusable mesh.
let studioAsset
async function textureImage(src) {
  if(!src) throw Error('Image not available')
  const image=new Image()
  image.src=src
  await image.decode()
  return image
}
async function readModel() {
  const response=await fetch('assets/studio/model.glb')
  if (!response.ok) throw Error('Could not load model')
  const data=await response.arrayBuffer()
  const jsonLength=new DataView(data).getUint32(12,true)
  const gltf=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,jsonLength)))
  function buffer(index,Type) {
    const view=gltf.bufferViews[index]
    return new Type(data,28+jsonLength+view.byteOffset,view.byteLength/Type.BYTES_PER_ELEMENT)
  }
  const mesh=gltf.meshes[0].primitives[0]
  const attribute=key=>buffer(gltf.accessors[mesh.attributes[key]].bufferView,Float32Array)
  const indices=buffer(gltf.accessors[mesh.indices].bufferView,Uint16Array)
  const image=gltf.images[0]
  const src=URL.createObjectURL(new Blob([buffer(image.bufferView,Uint8Array)],{type:image.mimeType}))
  try {
    const pos=attribute('POSITION')
    return {pos,grade:shirtGrade(pos),shape:bodyShape(pos),norm:attribute('NORMAL'),uv:attribute('TEXCOORD_0'),
      indices,skin:await textureImage(src)}
  } finally { URL.revokeObjectURL(src) }
}
function studioModel() {
  studioAsset??=readModel().catch(error=>{studioAsset=null;throw error})
  return studioAsset
}

function smooth(lo,hi,value) {
  const t=Math.min(1,Math.max(0,(value-lo)/(hi-lo)))
  return t*t*(3-2*t)
}
// The base mesh wears M. Build one displacement field in its local coordinates.
// Width grades X and Z, length grades Y. The shirt shares vertices with the
// jeans and arms, so taper each seam instead of cutting the mesh there.
function shirtGrade(pos) {
  const grade=new Float32Array(pos.length)
  for(let i=0;i<pos.length;i+=3) {
    const x=pos[i],y=pos[i+1],z=pos[i+2],side=Math.abs(x)
    if(y<-.32 || y>.68) continue
    const shoulder=(1-smooth(.49,.68,y))*(1-smooth(.53,.59,y)*(1-smooth(.085,.15,side)))
    const sleeve=smooth(.188,.224,side-.18*Math.max(0,.30-y))
    const cuff=.35+.30*(side-.19)
    const seam=y-cuff
    const arm=sleeve*shoulder*smooth(-.145,.002,seam)
    const flare=sleeve*shoulder*smooth(0,.009,seam)
    const torso=(1-sleeve)*shoulder
    const edge=smooth(.003,.012,y)
    const hem=torso*(.31*smooth(-.10,.004,y)+.69*edge)
    // Most extra fabric hangs at the side seams and waist. Keep the collar
    // pinned and give each sleeve its own centreline and sloping opening.
    const ease=(.46+.54*smooth(.08,.19,side))*(.81+.19*smooth(.01,.12,y)-.29*smooth(.19,.45,y))
    grade[i]=x*ease*hem+Math.sign(x)*(.073*arm+Math.max(0,side-.235)*1.18*flare)
    const drop=(.665-Math.max(0,y))*Math.min(1,(y+.32)/.329)
    grade[i+1]=-drop*(torso+1.20*arm)
    grade[i+2]=(z+.016)*.76*torso*edge+(z+.074)*1.20*flare
  }
  return grade
}

// XYZ displace the silhouette around the spine and each limb. W controls
// stature. The soles stay planted and the head travels with the shoulders.
// Both renderers use this same field, including while turning in profile.
function bodyShape(pos) {
  const shape=new Float32Array(pos.length/3*4)
  for(let i=0,k=0;i<pos.length;i+=3,k+=4) {
    const x=pos[i],y=pos[i+1],z=pos[i+2],side=Math.abs(x)
    const arm=smooth(.185,.231,side-.18*Math.max(0,.30-y))*smooth(-.31,-.16,y)
    const waist=smooth(-.20,.12,y)*(1-smooth(.18,.5,y))
    const head=smooth(.55,.72,y)
    const limbs=smooth(-.91,-.51,y)
    const chest=smooth(.27,.60,y)
    const torso=.73+.30*waist-.25*chest
    const breadth=(torso*(1-arm)+.74*arm)*(1-head)+.09*head
    const depth=(torso*(1-arm)+.58*arm)*(1-head)+.08*head
    const belly=waist*(1-arm)*smooth(-.08,.12,z)
    shape[k]=x*breadth*(.14+.86*limbs)
    shape[k+1]=-.038*belly
    shape[k+2]=(z+.016)*depth*limbs+.07*belly
    const leg=(y+.958)/.958
    shape[k+3]=y<0?leg*(1.36+.28*(1-leg)):1.36+.547*Math.min(1,y/.665)
  }
  return shape
}

// Use the very same collar and hem measurements as the hanger. Each half of
// the texture has an independent print, so letters on the back read correctly.
async function printMap(photo,colour) {
  const tile=document.createElement('canvas')
  tile.width=1024
  tile.height=768
  const ctx=tile.getContext('2d',{willReadFrequently:true})
  const base=typeof photo==='number'?photo:photo.base
  let source
  const sides=await Promise.all(['front','back'].map(async (side,n)=>{
    const key=photo[side] || (!base && photo.front)
    if(key) {
      const image=await textureImage(await requestPhoto(key))
      const w=image.naturalWidth,h=image.naturalHeight
      // Uploaded images contain one view. Keep the central torso and allow
      // for folded sleeves and extra breathing room around a product shot.
      const span=Math.min(w,h*.58)
      return {image,x:(w-span)/2,y:0,w:span,h}
    }
    const [cx,top,hem]=frames[base][n]
    source??=textureImage(photoURL(base))
    return {image:await source,x:cx-(hem-top)*.267,y:top,w:(hem-top)*.534,h:hem-top}
  }))
  sides.forEach(({image,x,y,w,h},n)=>{
    const offset=n*512
    ctx.drawImage(image,x,y,w,h,offset,0,512,768)
    // Feather the print into the sleeves, collar and hem in model space.
    ctx.save()
    ctx.beginPath()
    ctx.rect(offset,0,512,768)
    ctx.clip()
    ctx.globalCompositeOperation='destination-in'
    const horizontal=ctx.createLinearGradient(offset,0,offset+512,0)
    const vertical=ctx.createLinearGradient(0,0,0,768)
    for (const [gradient,start,end] of [[horizontal,.004,.065],[vertical,n ? .041 : .133,n ? .084 : .174]]) {
      gradient.addColorStop(0,'transparent')
      gradient.addColorStop(start,'transparent')
      gradient.addColorStop(end,'black')
      gradient.addColorStop(.927,'black')
      gradient.addColorStop(.996,'transparent')
      ctx.fillStyle=gradient
      ctx.fillRect(offset,0,512,768)
    }
    ctx.restore()
  })
  // Under the shoulder line the original photo shows the tabletop. Remove
  // those corners and blend low-contrast cotton with the lit fabric underneath.
  const map=ctx.getImageData(0,0,tile.width,tile.height)
  const pixels=map.data
  const white=colour==='white'
  for(let y=0,k=0;y<768;y++) for(let x=0;x<1024;x++,k+=4) {
    if(!pixels[k+3]) continue
    const shoulder=Math.max(0,Math.abs((x%512)/512-.5)-.135)*.29+.064
    const fade=Math.max(0,Math.min(1,(y/768-shoulder)*33))
    const contrast=white?255-Math.min(pixels[k],pixels[k+1],pixels[k+2]):
      Math.max(pixels[k],pixels[k+1],pixels[k+2])
    const ink=Math.min(1,Math.max(0,(contrast-24)/56))
    pixels[k+3]*=fade*(.23+.77*ink)
  }
  ctx.putImageData(map,0,0)
  return tile
}

function studioCamera(aspect,zoom,{stature,frame,personal}) {
  const rise=1.907*stature
  const space=Math.max(0,frame)*.55
  const [centre,height,width]=[
    [.22*personal,2.08+.48*personal,.83+space],
    [.377+rise,1.205,.785+space],
    [.34+rise,.788,.57+space]
  ][zoom]
  const scale=2/Math.max(height,width/aspect)
  return {centre,x:scale/aspect,y:scale}
}

// Orthographic turntable about the spine. Lighting stays fixed in the studio.
const studioVertex=`
  attribute vec3 position, normal, grade;
  attribute vec4 shape;
  attribute vec2 uv;
  uniform vec2 turn, fit, build;
  uniform vec3 camera;
  varying vec3 body;
  varying vec2 tex;
  varying vec3 facing;
  vec2 rotate(vec2 p) {
    return vec2(dot(p,turn),dot(p,vec2(-turn.y,turn.x)));
  }
  void main() {
    // Sample the print in the original shirt coordinates at every size.
    body=position;
    tex=uv;
    vec3 fitted=position+grade*fit.xyx+shape.xyz*build.x;
    fitted.y+=shape.w*build.y;
    vec2 r=rotate(fitted.xz+vec2(0.,.013));
    vec2 n=rotate(normal.xz);
    facing=vec3(n.x,normal.y,n.y);
    gl_Position=vec4(r.x*camera.x,(fitted.y-camera.z)*camera.y,-r.y,1.);
  }`
const studioFragment=`
  precision highp float;
  varying vec3 body, facing;
  varying vec2 tex;
  uniform sampler2D person, art;
  uniform vec3 cotton;
  void main() {
    vec3 N=normalize(facing);
    vec3 c=texture2D(person,tex).rgb;
    float key=max(0.,dot(N,normalize(vec3(-.58,.72,.76))));
    float fill=max(0.,dot(N,normalize(vec3(.75,.32,.56))));
    float rim=pow(1.-clamp(N.z,0.,1.),3.)*.16;
    float shade=.53+.51*key+.18*fill+.08*N.y;
    // The CC0 mesh wears a plain green tee. This colour mask follows the
    // actual neck, sleeves and seams, leaving hair, arms and denim untouched.
    float cloth=smoothstep(-.016,.054,min(c.g-c.r,c.g-c.b));
    if(body.y>.725 || body.y<-.035) cloth=0.;
    if(cloth>0.0) {
      float back=step(body.z,-.018);
      float u=.5+mix(body.x,-body.x,back)/.342;
      float v=(.666-body.y)/.667;
      vec4 print=texture2D(art,vec2((clamp(u,.001,.999)+back)*.5,v));
      float factor=print.a*step(.0,u)*step(u,1.)*step(.0,v)*step(v,1.);
      vec3 fabric=mix(cotton,print.rgb,factor);
      fabric*=clamp(.48+1.11*c.g,.6,1.15);
      c=mix(c,fabric,cloth);
    }
    // A soft key and a cooler edge light keep a black sleeve legible in profile.
    vec3 lit=c*shade+vec3(.78,.84,.94)*rim*(.45+.55*c);
    gl_FragColor=vec4(lit,1.);
  }`

function webglModel(gl,mesh) {
  const program=gl.createProgram()
  for (const [type,code] of [[gl.VERTEX_SHADER,studioVertex],[gl.FRAGMENT_SHADER,studioFragment]]) {
    const shader=gl.createShader(type)
    gl.shaderSource(shader,code)
    gl.compileShader(shader)
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const buffers=[]
  function upload(data,target=gl.ARRAY_BUFFER) {
    const buffer=gl.createBuffer()
    buffers.push(buffer)
    gl.bindBuffer(target,buffer)
    gl.bufferData(target,data,gl.STATIC_DRAW)
  }
  for (const [key,data,width] of [['position',mesh.pos,3],['grade',mesh.grade,3],['shape',mesh.shape,4],['normal',mesh.norm,3],['uv',mesh.uv,2]]) {
    const location=gl.getAttribLocation(program,key)
    upload(data)
    gl.enableVertexAttribArray(location)
    gl.vertexAttribPointer(location,width,gl.FLOAT,false,0,0)
  }
  upload(mesh.indices,gl.ELEMENT_ARRAY_BUFFER)
  const uniform=key=>gl.getUniformLocation(program,key)
  const camera=uniform('camera'),turn=uniform('turn'),cotton=uniform('cotton'),fit=uniform('fit')
  const build=uniform('build')
  const textures=[gl.createTexture(),gl.createTexture()]
  function texture(i,image) {
    gl.activeTexture(gl.TEXTURE0+i)
    gl.bindTexture(gl.TEXTURE_2D,textures[i])
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
  }
  gl.uniform1i(uniform('person'),0)
  gl.uniform1i(uniform('art'),1)
  texture(0,mesh.skin)
  gl.enable(gl.DEPTH_TEST)
  gl.enable(gl.CULL_FACE)
  return {
    dress(tile,white) {
      texture(1,tile)
      gl.uniform3fv(cotton,white?[.937,.934,.93]:[.099,.097,.103])
    },
    draw(angle,zoom,cut) {
      const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
      const view=studioCamera(w/h,zoom,cut)
      gl.viewport(0,0,w,h)
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      gl.uniform3f(camera,view.x,view.y,view.centre)
      gl.uniform2f(fit,cut.width,cut.length)
      gl.uniform2f(build,cut.frame,cut.stature)
      gl.uniform2f(turn,Math.cos(angle),Math.sin(angle))
      gl.drawElements(gl.TRIANGLES,mesh.indices.length,gl.UNSIGNED_SHORT,0)
    },
    destroy() {
      textures.forEach(t=>gl.deleteTexture(t))
      buffers.forEach(b=>gl.deleteBuffer(b))
      gl.deleteProgram(program)
    }
  }
}

// Browsers without WebGL still get the same mesh, two-sided artwork and free
// rotation. Rasterise the visible triangles at a lower resolution while moving.
function canvasModel(canvas,{pos,grade,shape,norm,uv,indices,skin}) {
  const context=canvas.getContext('2d')
  const temp=document.createElement('canvas')
  temp.width=skin.width
  temp.height=skin.height
  const source=temp.getContext('2d',{willReadFrequently:true})
  source.drawImage(skin,0,0)
  const map=source.getImageData(0,0,skin.width,skin.height).data
  temp.width=temp.height=1
  const vertices=new Float32Array(pos.length/3*4)
  let print,base,pixels,depth
  function draw(angle,zoom,cut) {
    const w=canvas.width,h=canvas.height
    const {width,length,frame,stature}=cut
    const view=studioCamera(w/h,zoom,cut)
    const scale=view.y*h/2
    const cos=Math.cos(angle),sin=Math.sin(angle)
    if(!pixels || w!==pixels.width || h!==pixels.height) {
      pixels=context.createImageData(w,h)
      depth=new Float32Array(w*h)
    }
    const out=pixels.data
    out.fill(0)
    depth.fill(-1)
    for(let i=0,k=0;i<pos.length;i+=3,k+=4) {
      const X=pos[i]+grade[i]*width+shape[k]*frame
      const Y=pos[i+1]+grade[i+1]*length+shape[k+1]*frame+shape[k+3]*stature
      const Z=pos[i+2]+grade[i+2]*width+shape[k+2]*frame+.013
      vertices[k]=w/2+(cos*X+sin*Z)*scale
      vertices[k+1]=h/2-(Y-view.centre)*scale
      vertices[k+2]=cos*Z-sin*X
      const nx=norm[i]*cos+norm[i+2]*sin,ny=norm[i+1],nz=norm[i+2]*cos-norm[i]*sin
      vertices[k+3]=.53+.08*ny+.51*Math.max(0,-.485*nx+.6*ny+.635*nz)+.18*Math.max(0,.76*nx+.325*ny+.57*nz)
    }
    const v=vertices
    for(let i=0;i<indices.length;i+=3) {
      const a=indices[i]*4,b=indices[i+1]*4,c=indices[i+2]*4
      const x1=v[b]-v[a],y1=v[b+1]-v[a+1],x2=v[c]-v[a],y2=v[c+1]-v[a+1]
      const area=x1*y2-x2*y1
      if(area>=0) continue
      const left=Math.max(0,Math.ceil(Math.min(v[a],v[b],v[c])))
      const right=Math.min(w-1,Math.max(v[a],v[b],v[c]))
      const top=Math.max(0,Math.ceil(Math.min(v[a+1],v[b+1],v[c+1])))
      const bottom=Math.min(h-1,Math.max(v[a+1],v[b+1],v[c+1]))
      const pa=indices[i]*3,pb=indices[i+1]*3,pc=indices[i+2]*3
      for(let y=top;y<=bottom;y++) {
        for(let x=left;x<=right;x++) {
          const s=((x-v[a])*y2-(y-v[a+1])*x2)/area
          const t=((y-v[a+1])*x1-(x-v[a])*y1)/area
          const u=1-s-t
          if(u<0 || s<0 || t<0)continue
          const z=v[a+2]*u+v[b+2]*s+v[c+2]*t,index=y*w+x
          if(z<=depth[index]) continue
          depth[index]=z
          const tx=(uv[a/2]*u+uv[b/2]*s+uv[c/2]*t)*skin.width|0
          const row=(uv[a/2+1]*u+uv[b/2+1]*s+uv[c/2+1]*t)*skin.height|0
          const offset=4*(tx+skin.width*row)
          let r=map[offset],g=map[offset+1],blue=map[offset+2]
          let light=v[a+3]*u+v[b+3]*s+v[c+3]*t
          const bodyY=pos[pa+1]*u+pos[pb+1]*s+pos[pc+1]*t
          if(g>r+4 && g>blue+4 && bodyY<.725 && bodyY>-.035) {
            const back=pos[pa+2]*u+pos[pb+2]*s+pos[pc+2]*t<-.018
            const objectX=pos[pa]*u+pos[pb]*s+pos[pc]*t
            const ty=Math.floor((.666-bodyY)/.667*768)
            const col=Math.floor(512*(.5+objectX*(back?-1:1)/.342))
            light*=Math.min(1.15,.48+1.11*g/255)
            r=g=blue=base
            if(ty>=0 && ty<768 && col>=0 && col<512) {
              const p=4*(ty*1024+col+(back?512:0)),alpha=print[p+3]/255
              r+=alpha*(print[p]-base)
              g+=alpha*(print[p+1]-base)
              blue+=alpha*(print[p+2]-base)
            }
          }
          out[index*4]=r*light
          out[index*4+1]=g*light
          out[index*4+2]=blue*light
          out[index*4+3]=255
        }
      }
    }
    context.putImageData(pixels,0,0)
  }
  return {
    software:true,draw,
    dress(tile,white) {
      print=tile.getContext('2d').getImageData(0,0,tile.width,tile.height).data
      base=white?238:25
    },
    destroy() { pixels=depth=print=null }
  }
}
