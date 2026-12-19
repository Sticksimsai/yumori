import { fileURLToPath } from 'node:url'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { credentials, submit, status, SCENE_MODEL } from './higgsfield.mjs'

const cast = ['arashi','kitsune','kujira','oni','tetsu','tsuki']
const port = Number(process.env.STUDIO_PORT || 4175)
const host = '127.0.0.1:' + port
let ready = false
try { credentials(); ready = true } catch {}
const jobs = new Set()
let submitting = false

export function requestFor({prompt,reference,kind,seconds}, site) {
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 2600 ||
      !['image','video'].includes(kind) || ![5,10,15].includes(seconds)) throw Error('Invalid shot')
  const url = cast.includes(reference) ? site + '/cast/' + reference + '.jpg' : reference
  if (!(kind === 'image' && url === '') && (typeof url !== 'string' || url.length > 2048 || !/^https:\/\//i.test(url) || !URL.canParse(url))) throw Error('Use an HTTPS reference')
  const common = {prompt, aspect_ratio:'16:9', ...(url ? {image_urls:[url]} : {})}
  return kind === 'video'
    ? [SCENE_MODEL, {...common, mode:'omni_reference', resolution:'720p', duration:seconds, generate_audio:true}]
    : [process.env.HF_IMAGE_MODEL || 'marketing-studio/image', {...common, resolution:'2k', quality:'high', enhance_prompt:false, moderation:'auto'}]
}

export function studioServer() {
  return createServer(async (req,res) => {
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Frame-Options','DENY')
    const send = (code, data) => res.writeHead(code, {'Content-Type':'application/json'}).end(JSON.stringify(data))
    if (req.headers.host !== host) return send(403,{})
    const path = req.url === '/' ? '/studio/index.html' : req.url
    try {
      if (req.method === 'GET') {
        if (path === '/studio-api/config') return send(200,{ready})
        if (path.startsWith('/studio-api/jobs/') && jobs.has(path.slice(17))) {
          const result = await status(path.slice(17))
          return send(200,{status:result.status,url:result.url})
        }
        if (path === '/studio/index.html' || path === '/studio/studio.js' || cast.some(id=>path === '/cast/'+id+'.jpg')) {
          const file = await readFile(new URL('../public'+path,import.meta.url))
          return res.writeHead(200,{'Content-Type':path.endsWith('jpg')?'image/jpeg':path.endsWith('js')?'text/javascript':'text/html; charset=utf-8'}).end(file)
        }
      }
      if (path !== '/studio-api/jobs' || req.method !== 'POST') return send(404,{})
      if (!ready || req.headers.origin !== 'http://'+host || req.headers['content-type'] !== 'application/json') return send(403,{})
      let raw = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        raw += chunk
        if (raw.length > 10000) return send(413,{})
      }
      let request
      try {
        request = requestFor(JSON.parse(raw),(process.env.PUBLIC_SITE_URL || 'https://yumori.onrender.com').replace(/\/$/,''))
      } catch { return send(400,{error:'Check the prompt and HTTPS reference.'}) }
      if (submitting) return send(409,{error:'Another submission is in progress.'})
      submitting = true
      try {
        const id = await submit(...request,randomUUID())
        jobs.add(id)
        send(202,{id})
      } finally { submitting = false }
    } catch { send(502,{error:'Request failed. Check provider status before retrying.'}) }
  })
}
if (process.argv[1] === fileURLToPath(import.meta.url)) studioServer().listen(port,'127.0.0.1',()=>console.log('Yumori Studio at http://'+host))
