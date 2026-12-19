const $ = s=>document.querySelector(s)
const paths={
 Camera:'M3 5h12v14H3z M15 10l6-4v12l-6-4z',
 Style:'M12 3a9 9 0 1 0 0 18c5 0-2-7 4-6 8 1 6-12-4-12 M7 11h1m2-4h1m4 1h1',
 Voice:'M3 10v4m4-8v12m5-16v20m5-16v12m4-8v4',
 Templates:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 Export:'M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6',
 Generate:'M10 3Q10 12 2 12Q10 12 10 21Q10 12 18 12Q10 12 10 3M19 2v6m-3-3h6',
 Play:'M6 4v16l14-8z',Pause:'M8 4v16m8-16v16',Full:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
 Add:'M12 4v16M4 12h16',Left:'M15 5l-7 7 7 7',Right:'M9 5l7 7-7 7',
 Duplicate:'M8 8h12v12H8zM15 5V3H3v12h2',Delete:'M3 6h18M9 3h6M6 6l1 15h10l1-15m-8 4v7m4-7v7',
 Static:'M4 5h16v14H4zM10 12h4m-2-2v4',
 'Push in':'M2 2l7 7m0-5v5H4m18-7-7 7m0-5v5h5M2 22l7-7m0 5v-5H4m18 7-7-7m0 5v-5h5',
 'Pull out':'M9 9 2 2v6M2 2h6m7 7 7-7v6m0-6h-6M9 15l-7 7v-6m0 6h6m7-7 7 7v-6m0 6h-6',
 Drone:'M3 5h5m8 0h5M5 5v5h14V5M9 10l1 4h4l1-4M3 20l6-4 4 3 3-2 5 3',
 Orbit:'M7 8C-5 12 7 19 19 14Q26 10 17 8M5 9l3-1-1-3M10 11a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
 Tracking:'M1 8h6M3 12h4m-6 4h6m3-10h8v12h-8zM19 12h4l-2-2m2 2-2 2',
 'Whip pan':'M2 8h14l-4-4m4 4-4 4M7 16h15l-4-4m4 4-4 4',
 'Crane up':'M4 19h16M12 15V3l-5 5m5-5 5 5',
 Handheld:'M5 4 2 8l2 3-2 5 3 4m14-16 3 4-2 3 2 5-3 4M7 8h10v8H7z'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'
const cast=['kitsune','oni','tsuki','kujira','arashi','tetsu']
const art=id=>'/cast/'+id+'.jpg'
const styles=['Cinematic','Retro cel','Manga','Neon noir','Watercolour','Pastel']
const filters=['none','sepia(.35) saturate(1.45) contrast(1.15)','grayscale(1) contrast(1.8)','hue-rotate(32deg) saturate(2)','brightness(1.16) saturate(.75)','brightness(1.25) contrast(.75)']
const moves=Object.keys(paths).slice(-9)
const prompts=[
 'A masked fox courier races across lantern-lit rooftops. Embers drift past as the cloak catches the midnight wind.',
 'In a rain-soaked alley, a red-horned fighter turns towards the sound of approaching footsteps.',
 'A silver-haired witch lifts her hand. A circle of moonlight ripples across the ocean.',
 'A luminous whale rises over the harbour, carrying a child in a yellow raincoat into the clouds.',
 'A sky captain grips the rail as lightning splits the clouds above her airship.',
 'An ancient mech takes its first step out of the hangar. Rust falls like snow.'
]
const templates=[
 ['Lantern Run',[0,1,2,3],['Tracking','Push in','Orbit','Drone'],0],
 ['Sky Pirates',[4,4,5,4],['Drone','Handheld','Crane up','Pull out'],1],
 ['Moonlit Spell',[2,2,3],['Static','Push in','Drone'],4],
 ['Neon Showdown',[1,0,1],['Push in','Whip pan','Handheld'],3]
]
function shot(i=0,move='Tracking',style=0){
 return {ref:cast[i],prompt:prompts[i],style:styles[style],move,seconds:5,kind:'video',frame:'Wide',angle:'Eye level',lens:35,light:'Moonlight',pace:'Natural',line:'',language:'Japanese',tone:'Calm',sound:'',custom:''}
}
function sequence([,ids,motions,style]){
 return ids.map((id,j)=>{
  const s=shot(id,motions[j],style)
  if(j && ids.indexOf(id)<j) {
    s.frame='Close-up'
    s.prompt=['','A sudden flash crosses their eyes. They turn towards the horizon.','They leap forward as the ground trembles.','Dawn breaks. The captain steers into the light.'][j]
  }
  return s
 })
}
let saved
try{saved=JSON.parse(localStorage.yumoriV1)}catch{}
let shots=saved?.shots||sequence(templates[0]), index=0, tab='Camera',ready=false
$('#name').value=saved?.name||templates[0][0]
const current=()=>shots[index]
const source=s=>s.media|| (cast.includes(s.ref)?art(s.ref):s.ref)
const data=()=>JSON.stringify({name:$('#name').value,shots})
let notice
function toast(t){$('#notice').textContent=t;clearTimeout(notice);notice=setTimeout(()=>$('#notice').textContent='',4000)}
function save(){
 try{localStorage.yumoriV1=data();$('#state').textContent='Saved locally'}
 catch{$('#state').textContent='Unsaved • export project';toast('Storage full. Export your project before leaving.')}
}
$('#name').oninput=save
const dialog=$('dialog')
function modal(title,html){
 $('#heading').textContent=title
 $('#body').innerHTML=html
 if(!dialog.open)dialog.showModal()
}
$('#close').onclick=()=>dialog.close()
const canvas=$('canvas'),ctx=canvas.getContext('2d'),video=$('video')
let pic=new Image(),voice=new Audio(),elapsed=0,playing=false,previous=0,raf
const duration=()=>shots.reduce((t,s)=>t+s.seconds,0)
const offset=()=>shots.slice(0,index).reduce((t,s)=>t+s.seconds,0)
const fmt=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')
function draw(){
 const s=current(), p=elapsed/s.seconds
 $('#time').textContent=fmt(offset()+elapsed)+' / '+fmt(duration())
 $('#seek').value=offset()+elapsed
 if(!pic.naturalWidth||!video.hidden)return
 let x=.5,y=.5,z=1
 switch(s.move){
 case 'Tracking':z=1.15;x=p;break
 case 'Whip pan':z=1.24;x=(1+Math.tanh(12*p-6))/2;break
 case 'Push in':z+=p*.32;break
 case 'Pull out':z+=(1-p)*.32;break
 case 'Crane up':z=1.2;y=1-p;break
 case 'Drone':z=1.32-.29*p;y=1-p;break
 case 'Orbit':z=1.18;x=.5+.5*Math.sin(p*6.28);y=.5+.5*Math.cos(p*6.28);break
 case 'Handheld':z=1.07;x+=.22*Math.sin(p*43);y+=.23*Math.cos(p*37)
 }
 z*=[1,1.3,1.7][['Wide','Medium','Close-up'].indexOf(s.frame)]*Math.max(1,s.lens/45)
 const scale=Math.max(1280/pic.width,720/pic.height)*z,w=pic.width*scale,h=pic.height*scale
 ctx.filter=s.media?'none':filters[styles.indexOf(s.style)]
 ctx.drawImage(pic,(1280-w)*x,(720-h)*y,w,h)
 ctx.filter='none'
}
function load(){
 voice.pause();video.pause();video.removeAttribute('src');video.load()
 voice=new Audio()
 const s=current()
 if(s.audio)voice.src=s.audio
 video.hidden=s.type!=='video'
 canvas.hidden=!video.hidden
 ctx.clearRect(0,0,1280,720)
 pic=new Image()
 if(video.hidden&&source(s)){
  pic.onload=draw
  pic.onerror=()=>toast('Image unavailable. Choose another reference.')
  pic.src=source(s)
 }else if(!video.hidden)video.src=s.media
 $('#badge').textContent='SHOT '+String(index+1).padStart(2,'0')+'  /  '+(s.media?'GENERATED':'PREVIEW')
 draw()
}
function stop(){
 playing=false;cancelAnimationFrame(raf);video.pause();voice.pause()
 $('#play').innerHTML=icon('Play')
}
function start(){
 if(elapsed>=current().seconds)select(0)
 playing=true;previous=performance.now()
 $('#play').innerHTML=icon('Pause')
 for(const el of [voice,video])if(el.getAttribute('src')){
  el.currentTime=elapsed
  el.play().catch(()=>{if(playing)toast('Media playback unavailable')})
 }
 raf=requestAnimationFrame(tick)
}
function tick(now){
 elapsed+=(now-previous)/1000;previous=now
 if(elapsed>=current().seconds){
  if(index+1<shots.length){select(index+1);start()}
  else{elapsed=current().seconds;draw();stop()}
 }else{draw();raf=requestAnimationFrame(tick)}
}
$('#play').onclick=()=>playing?stop():start()
$('#seek').oninput=e=>{
 let t=+e.target.value,i=0
 while(t>=shots[i].seconds&&i<shots.length-1)t-=shots[i++].seconds
 select(i);elapsed=t;if(!video.hidden)video.currentTime=t;draw()
}
$('#full').innerHTML=icon('Full')
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('#monitor').requestFullscreen()
function select(i){stop();index=i;elapsed=0;render()}
function change(k,v){current()[k]=v;save();select(index)}
function strip(){
 $('#total').textContent=shots.length+' shots  •  '+fmt(duration())
 $('#seek').max=duration()
 $('#shots').innerHTML=shots.map((s,i)=>'<button class="shot '+(index===i?'active':'')+'"><b>'+String(i+1).padStart(2,'0')+'</b><span>'+(s.audio?'♫ ':'')+s.seconds+'s</span></button>').join('')+'<button id="add" title="Add shot">'+icon('Add')+'</button>'
 document.querySelectorAll('.shot').forEach((b,i)=>{
  const s=shots[i]
  b.style.backgroundImage='linear-gradient(transparent 50%,#000c),url('+JSON.stringify(source(s.type==='video'?{ref:s.ref}:s))+')'
  b.onclick=()=>select(i)
 })
 $('#add').onclick=()=>{
  const s={...current(),prompt:'',line:''}
  for(const k of ['audio','media','type','job'])delete s[k]
  shots.push(s);select(shots.length-1);save();$('#prompt').focus()
 }
 const active=$('.shot.active'),parent=$('#shots')
 if(active.offsetLeft-parent.offsetLeft<parent.scrollLeft||active.offsetLeft-parent.offsetLeft+active.clientWidth>parent.scrollLeft+parent.clientWidth)parent.scrollLeft=active.offsetLeft-parent.offsetLeft
}
function edit(op){
 let i=index
 if(op==='Delete'){shots.splice(i,1);i=Math.min(i,shots.length-1)}
 else if(op==='Duplicate'){const s={...current()};delete s.job;shots.splice(++i,0,s)}
 else {i+=op==='Left'?-1:1;shots.splice(i,0,shots.splice(index,1)[0])}
 select(i);save()
}
const heading=t=>'<h4>'+t+'</h4>'
function options(k,label,values){
 return heading(label)+'<select aria-label="'+label+'" data-key="'+k+'">'+values.map(v=>'<option '+(current()[k]===v?'selected':'')+'>'+v+'</option>').join('')+'</select>'
}
function grid(k,values){
 return '<div class="grid '+k+'">'+values.map((v,i)=>{
  const img=k==='style'?'<img src="'+art(cast[i])+'" style="filter:'+filters[i]+'">':''
  const frame=k==='frame'?'<svg viewBox="0 0 36 26"><rect x="1" y="2" width="34" height="22" rx="3"/><circle cx="18" cy="'+(12-i)+'" r="'+(2+i*2)+'"/><path d="M'+(14-i*3)+' 23Q18 '+(10-i*2)+' '+(22+i*3)+' 23"/></svg>':''
  return '<button data-key="'+k+'" value="'+v+'" class="'+(current()[k]===v?'on':'')+'">'+img+frame+(paths[v]?icon(v):'')+v+'</button>'
 }).join('')+'</div>'
}
function panel(){
 const s=current()
 $('nav').innerHTML=['Style','Camera','Voice'].map(v=>'<button class="'+(v===tab?'active':'')+'">'+icon(v)+v+'</button>').join('')
 document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{tab=b.textContent;panel();$('aside').scrollTop=0})
 const tools=$('#tools')
 if(tab==='Camera'){
  tools.innerHTML=heading('Shot size')+grid('frame',['Wide','Medium','Close-up'])+heading('Camera movement')+grid('move',moves)
   +options('angle','Camera angle',['Eye level','Low angle','High angle','Bird’s eye','Dutch tilt','Over the shoulder','POV'])
   +heading('Focal length　<span id="mm">'+s.lens+' mm</span>')+'<input aria-label="Focal length" type="range" min="14" max="100" value="'+s.lens+'" id="lens"><div class="row space muted"><span>14 mm</span><span>100 mm</span></div>'
   +options('pace','Motion speed',['Natural','Slow motion','Speed ramp','Fast sakuga action','Time lapse'])
  $('#lens').oninput=e=>{s.lens=+e.target.value;$('#mm').textContent=s.lens+' mm';draw();save()}
 }else if(tab==='Style'){
  tools.innerHTML=heading('Anime style')+grid('style',styles)+heading('Style notes')+'<textarea id="custom" rows="3" maxlength="220" placeholder="Ink lines, painted skies, expressive eyes…"></textarea>'+options('light','Lighting',['Moonlight','Golden hour','Soft daylight','Neon glow','Hard rim light','Overcast','Candlelight'])+'<button class="wide" id="apply">Apply look to all shots</button>'
  $('#custom').value=s.custom
  $('#custom').oninput=e=>{s.custom=e.target.value;save()}
  $('#apply').onclick=()=>{shots.forEach(t=>Object.assign(t,{style:s.style,custom:s.custom,light:s.light}));save();toast('Look applied to every shot')}
 }else{
  tools.innerHTML=heading('Dialogue')+'<textarea id="line" rows="4" maxlength="300" placeholder="What does your character say?"></textarea>'+options('language','Language',['Japanese','English','French','Spanish','Korean'])+options('tone','Delivery',['Calm','Excited','Whispering','Angry','Melancholic'])+'<button class="wide" id="speak">'+icon('Voice')+' Listen to dialogue</button><p class="muted">Uses available device voices. Video generation receives the dialogue and delivery as direction.</p><div class="line"></div>'+heading('Voiceover track')+'<input type="file" id="audio" accept="audio/*" style="width:100%">'+(s.audio?'<button class="wide" id="remove">Remove voiceover</button>':'')+'<p class="muted">Uploaded audio plays with this shot in the storyboard. It stays on this device.</p>'+heading('Sound direction')+'<textarea id="sound" maxlength="160" placeholder="Rain, distant bells, rising strings…"></textarea>'
  for(const k of ['line','sound']){$('#'+k).value=s[k];$('#'+k).oninput=e=>{s[k]=e.target.value;save()}}
  $('#speak').onclick=()=>{
   if(!s.line.trim()||!window.speechSynthesis)return toast('Enter dialogue on a device with speech support.')
   speechSynthesis.cancel()
   const u=new SpeechSynthesisUtterance(s.line)
   u.lang=({Japanese:'ja-JP',English:'en-US',French:'fr-FR',Spanish:'es-ES',Korean:'ko-KR'})[s.language]
   u.rate=({Calm:.9,Excited:1.2,Whispering:.75,Angry:1.1,Melancholic:.8})[s.tone]
   u.onerror=()=>toast('Voice unavailable. Check your device languages.')
   speechSynthesis.speak(u)
  }
  $('#audio').onchange=e=>{
   const file=e.target.files[0];if(!file)return
   const reader=new FileReader()
   reader.onload=()=>change('audio',reader.result)
   reader.readAsDataURL(file)
  }
  if(s.audio)$('#remove').onclick=()=>change('audio',null)
 }
 tools.querySelectorAll('[data-key]').forEach(b=>b[b.tagName==='SELECT'?'onchange':'onclick']=()=>change(b.dataset.key,b.value))
}
function render(){
 const s=current()
 panel();strip();load()
 $('#edit').innerHTML=['Left','Right','Duplicate','Delete'].map(op=>'<button class="ghost" style="padding:3px" title="'+op+'">'+icon(op)+'</button>').join('')
 $('#edit').querySelectorAll('button').forEach(b=>{
  b.disabled=(b.title==='Left'&&!index)||(b.title==='Right'&&index===shots.length-1)||(b.title==='Delete'&&shots.length===1)||!!s.job
  b.onclick=()=>edit(b.title)
 })
 $('#ref').style.backgroundImage='url('+JSON.stringify(cast.includes(s.ref)?art(s.ref):s.ref)+')'
 $('#ref').innerHTML=icon('Add')
 $('#prompt').value=s.prompt
 $('#kind').value=s.kind
 $('#seconds').value=s.seconds
 $('#look').textContent=s.style
 $('#model').textContent=s.kind==='video'?'Happy Wan • 720p':'Image • 2K'
 $('#generate').innerHTML=icon('Generate')+(s.job?'Check status':'Generate')
}
$('#seconds').innerHTML=[5,10,15].map(n=>'<option value="'+n+'">'+n+'s</option>').join('')
$('#prompt').oninput=e=>{current().prompt=e.target.value;save()}
$('#kind').onchange=e=>change('kind',e.target.value)
$('#seconds').onchange=e=>change('seconds',+e.target.value)
$('#look').onclick=()=>{tab='Style';panel();$('aside').scrollIntoView({block:'nearest'})}
$('#templates').prepend(Object.assign(document.createElement('span'),{innerHTML:icon('Templates')}))
$('#templates').onclick=()=>{
 stop()
 modal('Scene templates','<p>Append an editable sequence to your storyboard.</p><div class="grid style">'+templates.map(([name,ids])=>'<button><img src="'+art(cast[ids[0]])+'">'+name+'<small>'+ids.length+' shots • '+ids.length*5+'s</small></button>').join('')+'</div>')
 $('#body').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
  const first=shots.length;shots.push(...sequence(templates[i]));dialog.close();select(first);save()
 })
}
$('#ref').onclick=()=>{
 stop()
 modal('Character reference',heading('Yumori Originals')+'<div class="grid">'+cast.map(id=>'<button><img src="'+art(id)+'">'+id+'</button>').join('')+'</div>'+heading('Your own character or artwork')+'<input id="url" type="url" placeholder="https://… public image URL"><button class="wide" id="use">Use reference</button><p>Use an image you have permission to share. The model receives its URL when you generate.</p><button class="wide" id="clear">Create an image from text alone</button>')
 const choose=ref=>{
  const s=current()
  delete s.media;delete s.type
  if(!ref){s.kind='image';s.prompt=''}
  dialog.close();change('ref',ref)
 }
 $('#body').querySelectorAll('.grid button').forEach(b=>b.onclick=()=>choose(b.textContent))
 $('#use').onclick=()=>{
  const url=$('#url')
  if(!/^https:\/\//i.test(url.value)||!url.validity.valid){url.setCustomValidity('Enter a public HTTPS URL');url.reportValidity();url.oninput=()=>url.setCustomValidity('');return}
  choose(url.value)
 }
 $('#clear').onclick=()=>choose('')
}
function direction(s){
 return [s.prompt,s.style+' anime. '+s.custom,s.light+' lighting.',s.frame+' shot, '+s.angle+', '+s.lens+'mm lens.',
 s.kind==='video'?[s.move+' camera movement.',s.pace+'.',s.line?'Dialogue in '+s.language+', '+s.tone+': '+s.line:'',s.sound].join(' '):''].join('\n')
}
function download(name,blob){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('#export').innerHTML=icon('Export')+' Export'
$('#export').onclick=()=>{
 stop()
 modal('Export','<button id="record" class="primary wide">Export sequence • WebM</button><p id="recordStatus">Records in real time with uploaded voiceovers. Keep this tab visible. Closing cancels recording.</p><button class="wide" id="board">Storyboard • JSON</button><button class="wide" id="script">Shot list &amp; prompts • TXT</button>'+(current().media?'<a id="result" target="_blank" rel="noopener">Open generated file</a>':'')+'<p>Storyboard data includes uploaded audio and reference links. Save generated files separately before provider links expire.</p>')
 $('#record').onclick=recordBoard
 $('#board').onclick=()=>download('yumori.json',new Blob([data()],{type:'application/json'}))
 $('#script').onclick=()=>download('yumori.txt',new Blob([shots.map((s,i)=>'Shot '+(i+1)+' • '+s.seconds+'s\n'+direction(s)).join('\n\n')]))
 if(current().media)$('#result').href=current().media
}
async function api(path,opts){
 const r=await fetch('/studio-api/'+path,opts)
 const obj=await r.json()
 if(!r.ok)throw Error(obj.error||'Job unavailable. Check the local studio server.')
 return obj
}
async function check(s){
 const job=s.job
 try{
  const result=await api('jobs/'+job.id)
  if(s.job!==job)return
  if(result.status==='completed'&&/^https:\/\//.test(result.url)){
   s.media=result.url;s.type=job.kind
   if(job.kind==='image')s.ref=result.url
   toast('Generation complete')
  }else if(!['failed','canceled','nsfw','completed'].includes(result.status)){
   setTimeout(()=>{if(s.job===job)check(s)},5000);return
  }else toast('No output • '+result.status)
  delete s.job;save();if(current()===s&&!dialog.open)select(index);else strip()
 }catch{
  modal('Status unavailable','<p>The studio could not retrieve this job. Check your provider history before submitting again. Forgetting a job does not cancel it.</p><button id="forget">Forget local job</button>')
  $('#forget').onclick=()=>{delete s.job;save();dialog.close();render()}
 }
}
$('#generate').onclick=async()=>{
 stop()
 const s=current()
 if(s.job)return check(s)
 if(!s.prompt.trim())return $('#prompt').focus()
 if(!s.ref&&s.kind==='video')return toast('Generate an image or choose a reference first.')
 const prompt=direction(s)
 modal('Review '+s.kind+' prompt','<textarea rows="8" id="review" readonly></textarea><p id="info"></p><button class="wide primary" id="submit"></button>')
 $('#review').value=prompt
 $('#info').textContent=ready?'One paid Higgsfield request. Your prompt and any reference URL will be sent to the provider.':'Planning mode. Run node server/studio.mjs with Higgsfield credentials to generate. You can export your shot list now.'
 $('#submit').textContent=ready?'Confirm generation':'Save prompt as TXT'
 $('#submit').onclick=async e=>{
  if(!ready)return download('prompt.txt',new Blob([prompt]))
  e.target.disabled=true
  const kind=s.kind
  $('#close').disabled=true
  dialog.oncancel=ev=>ev.preventDefault()
  try{
   const {id}=await api('jobs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,prompt,reference:s.ref,seconds:s.seconds})})
   s.job={id,kind};save();dialog.close();render();toast('Submitted • checking progress');check(s)
  }catch(err){dialog.close();toast(err.message)}finally{$('#close').disabled=false;dialog.oncancel=null}
 }
}
render()
api('config').then(c=>ready=c.ready).catch(()=>{})

// Record the storyboard in real time, mixing clip audio and the local narration.
async function recordBoard(){
 const message=$('#recordStatus'),btn=$('#record')
 if(!window.MediaRecorder||!canvas.captureStream||!MediaRecorder.isTypeSupported('video/webm')){
  message.textContent='WebM recording needs a compatible browser such as desktop Chrome.'
  return
 }
 btn.disabled=true
 const audio=new AudioContext(),mix=audio.createMediaStreamDestination()
 const out=document.createElement('canvas')
 out.width=1280;out.height=720
 const brush=out.getContext('2d')
 const startIndex=index, stream=out.captureStream(24)
 stream.addTrack(mix.stream.getAudioTracks()[0])
 const parts=[]
 let recorder,clip,narrator,cancelled=false
 const cancel=()=>{cancelled=true}
 dialog.addEventListener('close',cancel,{once:true})
 try{
  await audio.resume()
  recorder=new MediaRecorder(stream,{mimeType:'video/webm'})
  recorder.ondataavailable=e=>parts.push(e.data)
  const finished=new Promise(resolve=>recorder.onstop=resolve)
  for(const [i,s] of shots.entries()){
   if(cancelled)return
   index=i;elapsed=0
   message.textContent='Preparing shot '+(i+1)+'…'
   clip=s.type==='video'?document.createElement('video'):null
   narrator=s.audio?new Audio(s.audio):null
   video.hidden=!clip
   if(clip){
    clip.crossOrigin='anonymous';clip.src=s.media;clip.playsInline=true
   }else{
    pic=new Image();pic.crossOrigin='anonymous';pic.src=source(s)
    await pic.decode()
   }
   const tracks=[clip,narrator].filter(Boolean)
   for(const track of tracks)audio.createMediaElementSource(track).connect(mix)
   await Promise.all(tracks.map(t=>t.play()))
   if(cancelled)return
   if(i===0)recorder.start()
   else recorder.resume()
   const begin=performance.now()
   while(elapsed<s.seconds&&!cancelled){
    elapsed=(performance.now()-begin)/1000
    if(!clip)draw()
    brush.drawImage(clip||canvas,0,0,1280,720)
    message.textContent='Recording '+fmt(offset()+elapsed)+' / '+fmt(duration())+' • Keep this tab visible.'
    await new Promise(r=>setTimeout(r,35))
   }
   tracks.forEach(t=>t.pause())
   recorder.pause()
  }
  recorder.stop()
  await finished
  if(!cancelled){
   download('yumori.webm',new Blob(parts,{type:'video/webm'}))
   message.textContent='Video exported.'
  }
 }catch{
  message.textContent='Could not record. Check that every shot has a frame and its media host allows cross-origin playback.'
 }finally{
  dialog.removeEventListener('close',cancel)
  clip?.pause();narrator?.pause()
  if(recorder&&recorder.state!=='inactive')recorder.stop()
  stream.getTracks().forEach(t=>t.stop());audio.close()
  select(startIndex);btn.disabled=false
 }
}
