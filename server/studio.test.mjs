import test from 'node:test'
import assert from 'node:assert/strict'
import {requestFor,studioServer} from './studio.mjs'
import {SCENE_MODEL} from './higgsfield.mjs'

const example={prompt:'Drone over lanterns',reference:'kitsune',kind:'video',seconds:5}
const site='https://example.org'
test('cast video uses the selected reference, duration and audio',()=>{
 const [model,body]=requestFor(example,site)
 assert.equal(model,SCENE_MODEL)
 assert.deepEqual(body.image_urls,[site+'/cast/kitsune.jpg'])
 assert.equal(body.duration,5)
 assert.equal(body.generate_audio,true)
})
test('text-only image and custom image reference',()=>{
 const [,body]=requestFor({...example,kind:'image',reference:''},site)
 assert.ok(!body.image_urls)
 assert.deepEqual(requestFor({...example,reference:site+'/art.png'},site)[1].image_urls,[site+'/art.png'])
})
test('rejects invalid references, kinds and durations',()=>{
 for(const override of [{reference:''},{reference:'file:///etc'},{seconds:99},{kind:'other'},{prompt:' '}])
  assert.throws(()=>requestFor({...example,...override},site))
})
test('serve only studio files and prevent cross-origin submissions',async t=>{
 const server=studioServer()
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 t.after(()=>server.close())
 const {request}=await import('node:http')
 const call=(path,method='GET')=>new Promise((resolve,reject)=>{
  request({hostname:'127.0.0.1',port:server.address().port,path,method,headers:{Host:'127.0.0.1:'+(process.env.STUDIO_PORT||4175),Origin:'https://example.org','Content-Type':'application/json'}},res=>{
   res.resume();resolve(res.statusCode)
  }).on('error',reject).end()
 })
 for(const path of ['/','/studio/studio.js','/cast/kitsune.jpg','/studio-api/config'])assert.equal(await call(path),200)
 assert.equal(await call('/server/studio.mjs'),404)
 assert.equal(await call('/studio-api/jobs','POST'),403)
})
