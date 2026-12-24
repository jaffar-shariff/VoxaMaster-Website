const $=s=>document.querySelector(s), art=$('#art'), ribs=$('#ribs'), model=$('#model')
for(let i=0;i<53;i++){let d=document.createElement('div');d.style.animationDelay=-i*.14+'s';ribs.append(d)}
let last=-1
function scrollFX(){
 art.style.setProperty('--s',Math.min(scrollY*.06,40)+'px')
 let k=0
 document.querySelectorAll('.steps article').forEach((a,i)=>{if(a.getBoundingClientRect().top<innerHeight*.65)k=i})
 if(last===k)return
 last=k
 model.style.transform=['rotateX(17deg) rotateY(-16deg)','rotateX(2deg) rotateY(12deg)','rotateX(-8deg) rotateY(-6deg)'][k]
 $('.knob').style.transform='rotate('+(k*98-86)+'deg)'
 $('#meter').textContent=['Download inbox','Auto mastering','Export WAV'][k]
 $('#readout').textContent=['Narration.mp3','Voice EQ  /  De-esser','48 kHz  ·  24 bit'][k]
 Array.from(ribs.children).forEach((d,i)=>d.style.height=5+Math.abs(Math.sin(i*.31)*Math.cos(i*.75)*(k===0?86:48)) + k*14+'%')
}
addEventListener('scroll',scrollFX,{passive:true});scrollFX()
art.onpointermove=e=>{let r=art.getBoundingClientRect();art.style.setProperty('--y',((e.clientX-r.x)/r.width-.5)*23+'deg');art.style.setProperty('--x',(.5-(e.clientY-r.y)/r.height)*18+'deg')}
art.onpointerleave=()=>art.removeAttribute('style')
let observer=new IntersectionObserver(items=>items.forEach(i=>{if(i.isIntersecting){i.target.classList.add('reveal');observer.unobserve(i.target)}}))
document.querySelectorAll('h2,article,.tools').forEach(a=>observer.observe(a))
const play=$('#play'),seek=$('#seek'),canvas=$('canvas'),statusEl=$('#status'),demo=$('#demo'),listen=$('#listen'),input=$('#input')
let ctx,src,tracks=[],mode=0,pos=0,start=0,duration=0,job=0,frame,peaks=[],busy
const fmt=x=>'0:'+String(Math.floor(x)).padStart(2,'0')
function plot(){
 if(!duration)return
 let w=canvas.clientWidth,h=canvas.clientHeight
 canvas.width=w*2; canvas.height=h*2
 let a=tracks[mode].getChannelData(0),n=Math.floor(w/4),max=.001
 peaks=[]
 for(let i=0;i<n;i++){let p=0;for(let j=Math.floor(i*a.length/n);j<(i+1)*a.length/n;j++)p=Math.max(p,Math.abs(a[j]));peaks.push(p);max=Math.max(max,p)}
 peaks=peaks.map(x=>Math.pow(x/max,.68)*h*.97)
 paint()
}
function paint(){
 let g=canvas.getContext('2d'),h=canvas.height,w=canvas.width
 g.clearRect(0,0,w,h)
 let tint=getComputedStyle(document.body).getPropertyValue('--o').trim();peaks.forEach((p,i)=>{g.fillStyle=i/peaks.length<pos/duration?'#fff':tint;g.fillRect(i*w/peaks.length,h/2-Math.max(2,p),5,Math.max(4,p*2))})
 seek.value=pos/duration*1000||0
 $('output').textContent=fmt(pos)+' / '+fmt(Math.round(duration))
}
function update(){
 play.setAttribute('aria-label',src?'Pause':'Play')
 $('#play path').setAttribute('d',src?'M5 3h5v18H5zM14 3h5v18h-5z':'M6 3v18l15-9Z')
 $('#listen span').textContent=src?'Pause audio':'Hear the difference'
}
function stop(){
 if(src){pos=Math.min(duration,ctx.currentTime-start);src.onended=null;src.stop();src=null}
 cancelAnimationFrame(frame);update()
}
function tick(){if(src){pos=Math.min(duration,ctx.currentTime-start);paint();frame=requestAnimationFrame(tick)}}
function run(){
 if(pos>=duration)pos=0
 src=ctx.createBufferSource();src.buffer=tracks[mode];src.connect(ctx.destination);start=ctx.currentTime-pos
 src.onended=()=>{src=null;cancelAnimationFrame(frame);pos=0;paint();update()}
 src.start(0,pos);update();tick()
}
async function toggle(){
 if(src)return stop()
 ctx??=new AudioContext();await ctx.resume()
 await busy
 if(duration&&!src)run()
}
play.onclick=toggle;listen.onclick=()=>{demo.scrollIntoView({block:'center'});toggle()}
function select(k){
 let live=!!src;stop();mode=k
 $('#raw').setAttribute('aria-pressed',!mode);$('#wet').setAttribute('aria-pressed',!!mode);plot();if(live)run()
}
$('#raw').onclick=()=>select(0);$('#wet').onclick=()=>select(1)
seek.oninput=()=>{let live=!!src;stop();pos=duration*seek.value/1000;paint();if(live)run()}
async function load(file){
 let id=++job;stop();play.disabled=$('#save').disabled=true;statusEl.textContent='Preparing audio…'
 try{
 if(file&&file.size>20*1024*1024)throw Error('Choose a file under 20 MB.')
 let data=file?await file.arrayBuffer():await (await fetch('dawn.mp3')).arrayBuffer()
 let audio=await new OfflineAudioContext(1,1,48000).decodeAudioData(data)
 let n=Math.min(audio.length,48000*30),ch=Math.min(2,audio.numberOfChannels)
 let c=new OfflineAudioContext(ch,n,48000),raw=c.createBuffer(ch,n,48000)
 for(let j=0;j<ch;j++)raw.copyToChannel(audio.getChannelData(j).subarray(0,n),j)
 let node=c.createBufferSource();node.buffer=raw;let head=node
 for(let [t,f,g] of [['highpass',80,0],['peaking',185,2.5],['peaking',3400,-2.6],['highshelf',6200,-4]]){
 let b=c.createBiquadFilter();b.type=t;b.frequency.value=f;b.gain.value=g;head.connect(b);head=b}
 let comp=c.createDynamicsCompressor();comp.threshold.value=-25;comp.ratio.value=3;comp.knee.value=14;comp.attack.value=.004;comp.release.value=.16;head.connect(comp);comp.connect(c.destination);node.start()
 let master=await c.startRendering()
 if(job!==id)return
 let peak=.0001
 for(let j=0;j<ch;j++){let a=master.getChannelData(j);a.copyWithin(0,288);a.fill(0,Math.max(0,n-288));for(let v of a)peak=Math.max(peak,Math.abs(v))}
 for(let j=0;j<ch;j++){let a=master.getChannelData(j),gain=Math.min(5,.85/peak);for(let i=0;i<n;i++)a[i]*=gain}
 tracks=[raw,master];duration=raw.duration;pos=0;select(0)
 $('#title').textContent=file?file.name:'City at dawn';$('#type').textContent=file?'Local preview':'Voiceover demo';$('#sample').hidden=!file
 statusEl.textContent=file?'Local preview · '+(audio.duration>30?'First 30 seconds':'Full clip')+' · 16-bit WAV':'Compare both takes, or drop your own audio here · 30 sec preview'
 }catch(e){statusEl.textContent=e.message.includes('20 MB')?e.message:'Couldn’t open audio. Try an MP3 or WAV under 20 MB.';$('#sample').hidden=false}
 finally{if(job===id)play.disabled=$('#save').disabled=!duration}
}
function openFile(f){if(f){demo.scrollIntoView({block:'center'});busy=load(f)}}
$('#choose').onclick=$('#file').onclick=()=>input.click()
input.onchange=()=>{openFile(input.files[0]);input.value=''}
demo.ondragover=e=>e.preventDefault();demo.ondrop=e=>{e.preventDefault();openFile(e.dataTransfer.files[0])}
$('#sample').onclick=()=>busy=load()
$('#save').onclick=()=>{
 let b=tracks[1],ch=b.numberOfChannels,n=b.length*2*ch,d=new DataView(new ArrayBuffer(44+n))
 function str(i,s){for(let x of s)d.setUint8(i++,x.charCodeAt(0))}
 str(0,'RIFF');str(8,'WAVEfmt ');str(36,'data')
 for(let [i,v] of [[4,n+36],[16,16],[24,48000],[28,96000*ch],[40,n]])d.setUint32(i,v,true)
 for(let [i,v] of [[20,1],[22,ch],[32,ch*2],[34,16]])d.setUint16(i,v,true)
 for(let j=0;j<ch;j++){let a=b.getChannelData(j);for(let i=0;i<a.length;i++)d.setInt16(44+2*(i*ch+j),Math.round(a[i]*32767),true)}
 let a=document.createElement('a');a.download='VoxaMaster-preview.wav';a.href=URL.createObjectURL(new Blob([d],{type:'audio/wav'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
new ResizeObserver(plot).observe(canvas);busy=load()
const words=$('.words')
words.innerHTML=words.innerHTML.split(' ').map(s=>'<span>'+s+'</span>').join(' ')
function fadeWords(){
 let y=$('.interlude').getBoundingClientRect().top/innerHeight
 if(y>1||y< -1.7)return
 Array.from(words.children).forEach((s,i)=>s.style.color=(.31-y)*1.34>i/words.children.length?(i===words.children.length-1?'#ff6023':'white'):'#636365')
}
addEventListener('scroll',fadeWords,{passive:true});fadeWords()
const dots=[...document.querySelectorAll('.palette button')]
const colors=['#ff531b','#ffca09','#175ce5']
const tones=[
[1,0,0,0,0,0,1,0,0,0,0,0,1,0,0],
[1,0,0,0,0,.68,.32,0,0,0,0,0,1,0,0],
[0,0,1,0,0,.12,1,-.12,0,0,1,0,0,0,0]]
let picked=0,tintIndex=0
function tint(k){
 if(tintIndex===k)return
 tintIndex=k
 document.body.style.setProperty('--o',colors[k])
 document.body.style.setProperty('--ink',k===2?'white':'#111')
 $('#matrix').setAttribute('values',tones[k].join(' ')+' 0 0 0 1 0')
 dots.forEach((d,i)=>d.setAttribute('aria-pressed',k===i))
 if(duration)paint()
}
dots.forEach((d,i)=>{
 d.onpointerenter=()=>tint(i)
 d.onclick=()=>{picked=i;tint(i)}
})
art.addEventListener('pointermove',e=>{
 if(e.pointerType==='touch'||e.target.closest('.palette'))return
 let r=art.getBoundingClientRect()
 tint(Math.max(0,Math.min(2,Math.floor((e.clientX-r.left)/r.width*3))))
})
art.addEventListener('pointerleave',()=>tint(picked))
art.querySelector('img').onclick=()=>{picked=(picked+1)%3;tint(picked)}
document.querySelectorAll('.logo').forEach(l=>{
 l.onpointerenter=()=>tint((picked+1)%3)
 l.onpointerleave=()=>tint(picked)
})
