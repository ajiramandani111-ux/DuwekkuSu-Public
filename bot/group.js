import {jidNormalizedUser,normalizeMessageContent} from 'baileys'
import {engine} from './engine.js'

export const isGroup=id=>typeof id==='string' && /^\d+(?:-\d+)?@g\.us$/.test(id)
const normal=id=>typeof id==='string' && id ? jidNormalizedUser(id) : ''
function mine(jid,me,owner){
 const pn=owner+'@s.whatsapp.net'
 if(normal(me?.id)!==pn)return false
 const n=normal(jid)
 return n===pn || (n.endsWith('@lid') && n===normal(me.lid))
}
export function solo(g,id,me,owner){
 if(!isGroup(id)||g?.id!==id||g.isCommunity||g.isCommunityAnnounce||g.linkedParent)return false
 if(g.participants?.length!==1 || (g.size!=null&&g.size!==1))return false
 const p=g.participants[0]
 if(!p?.id)return false
 if(p.phoneNumber&&normal(p.phoneNumber)!==owner+'@s.whatsapp.net')return false
 return mine(p.id,me,owner) || (normal(p.id).endsWith('@lid')&&!me.lid&&mine(p.phoneNumber,me,owner))
}
export function groupBot({owner,mode,store,initial,pin,persist,log=console.log}){
 let target=initial, paused=false,readyAt=Infinity,epoch=0
 const respond=engine(store)
 const seen=new Set()
 function pause(){
  if(!paused)log('BOT DIJEDA. Periksa anggota grup. Setelah hanya Anda yang tersisa, mulai ulang bot.')
  paused=true
 }
 function membership(event){
  if(target&&event.id===target&&['add','remove','modify'].includes(event.action))pause()
 }
 function offline(){epoch++;readyAt=Infinity}
 function online(sock){
  epoch++
  readyAt=Math.floor(Date.now()/1000)
  if(paused)return pause()
  if(target&&sock) sock.groupMetadata(target).then(g=>{
   if(!solo(g,target,sock.user,owner))return pause()
   log('[CEK] Grup aktif: '+String(g.subject||'(tanpa nama)').replace(/[\x00-\x1f\x7f]/g,' ').slice(0,80))
  }).catch(()=>log('[CEK] Grup tersimpan tidak dapat diperiksa. Cek koneksi atau tautkan ulang.'))
  log(target?'Ada ID grup tersimpan. Kirim menu dari HP.':'Kirim pesan berikut dari HP ke grup khusus yang hanya berisi Anda:\nhubungkan '+pin)
 }
 async function receive(sock,m){
  const k=m?.key, id=k?.remoteJid, at=Number(m?.messageTimestamp)
  if(!isGroup(id)||!k.id)return
  const body=normalizeMessageContent(m.message)
  const text=(body?.conversation||body?.extendedTextMessage?.text||'').trim()
  if(!text||text.startsWith('[DuwekkuSu')||seen.has(k.id))return
  const probe=/^(menu|ping|hubungkan [0-9]{6})$/i.test(text)
  const trace=reason=>{if(probe)log('[CEK] '+reason)}
  if(paused)return trace('Bot dijeda. Periksa anggota lalu mulai ulang.')
  if(k.fromMe!==true)return trace('WhatsApp tidak menandai pengirim sebagai pemilik.')
  if(!Number.isFinite(at)||at<readyAt||at>Date.now()/1000+30||Date.now()/1000-at>600)return trace('Waktu pesan tidak cocok. Cek jam otomatis dan kirim pesan baru.')
  if(target&&id!==target)return trace('ID grup berbeda. Tautkan ulang jika ingin pindah grup.')
  const sender=k.participant||m.participant
  if(!mine(sock.user?.id,sock.user,owner)||!sender)return trace('Identitas pengirim tidak lengkap.')
  let trusted=mine(sender,sock.user,owner)
  if(!trusted&&!sock.user.lid&&normal(sender).endsWith('@lid')){
   const mapped=await sock.signalRepository?.lidMapping?.getPNForLID(normal(sender)).catch(()=>null)
   trusted=mine(mapped,sock.user,owner)
  }
  if(!trusted)return trace('Identitas pengirim tidak cocok dengan akun bot.')
  if(!target&&text.toLowerCase()!=='hubungkan '+pin)return trace('Gunakan kode terbaru dari terminal.')
  if(target&&/^hubungkan\s/i.test(text))return trace('Grup ini sudah aktif. Cukup kirim menu.')
  trace('Pesan diterima. Memeriksa anggota.')
  const current=epoch
  const valid=async()=>{
   if(paused||current!==epoch)return false
   let meta
   try{meta=await sock.groupMetadata(id)}catch{log('Tidak dapat memeriksa grup. Pesan diabaikan. Coba kirim lagi.');return false}
   if(paused||current!==epoch)return false
   if(!solo(meta,id,sock.user,owner)){
    if(target)pause()
    else log('Tautan ditolak. Gunakan grup biasa dengan satu anggota, yaitu Anda.')
    return false
   }
   return true
  }
  if(!await valid())return
  seen.add(k.id)
  if(seen.size>3000)seen.delete(seen.values().next().value)
  let answer
  if(!target){
   persist(id)
   target=id
   log('Grup ditautkan. Kirim menu.')
   answer='Grup ini sudah terhubung. Kirim menu atau coba makan 15k.'
  }else{
   try{answer=await respond(k.id,text,at*1000)}
   catch{answer='Status operasi belum pasti. Cek riwayat dan draf sebelum mengulang.'}
  }
  if(!answer||!await valid())return
  trace('Mengirim balasan ke grup.')
  const sent=await sock.sendMessage(target,{text:(mode==='demo'?'[DuwekkuSu DEMO]':'[DuwekkuSu]')+'\n'+answer})
  trace('Balasan diserahkan ke WhatsApp.')
  if(sent?.key?.id)seen.add(sent.key.id)
 }
 return {membership,online,offline,receive}
}
