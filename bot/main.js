import makeWASocket,{useMultiFileAuthState,DisconnectReason,jidNormalizedUser} from 'baileys'
import qr from 'qrcode-terminal'
import pino from 'pino'
import {groupBot,isGroup} from './group.js'
import {randomInt} from 'node:crypto'
import {demo} from './engine.js'
import {live} from './db.js'
import {mkdirSync,existsSync,readFileSync,writeFileSync} from 'node:fs'
import {homedir} from 'node:os'
import {join} from 'node:path'
process.umask(0o077)
const owner=process.env.OWNER_WA?.trim(),mode=process.env.MODE||'demo'
function stop(reason){console.error(reason);process.exit(1)}
if(!/^62[1-9]\d{7,12}$/.test(owner||'')||!['demo','live'].includes(mode))stop('Isi OWNER_WA di .env dengan 62 di depan. MODE harus demo atau live.')
const backend=mode==='demo'?demo():await live().catch(()=>stop('Login Supabase gagal atau buku Pribadi belum tersedia. Cek akun dan jaringan.'))
const dir=join(homedir(),'.duwekkusu-grup',owner)
mkdirSync(dir,{recursive:true,mode:0o700})
const {state,saveCreds}=await useMultiFileAuthState(dir)
const path=join(dir,'grup.txt')
const initial=existsSync(path)?readFileSync(path,'utf8').trim():null
if(initial!==null&&!isGroup(initial))stop('grup.txt tidak valid. Lihat panduan untuk menautkan ulang.')
const bot=groupBot({owner,mode,store:backend,initial,pin:String(randomInt(100000,1000000)),
 persist:id=>writeFileSync(path,id,{flag:'wx',mode:0o600})})
const logger=pino({level:'silent'})
let delay=1000,chain=Promise.resolve()
function connect(){
 const sock=makeWASocket({auth:state,logger,markOnlineOnConnect:false,syncFullHistory:false,shouldSyncHistoryMessage:()=>false})
 let closed=false
 sock.ev.on('creds.update',()=>saveCreds().catch(()=>stop('Gagal menyimpan sesi lokal.')))
 sock.ev.on('connection.update',u=>{
  if(u.qr){
   console.clear()
   console.log('Pindai dari WhatsApp pribadi sesuai OWNER_WA. Jangan bagikan QR.')
   qr.generate(u.qr,{small:true})
  }
  if(u.connection==='open'){
   console.clear()
   if(jidNormalizedUser(sock.user?.id||'')!==owner+'@s.whatsapp.net')stop('Akun tidak cocok. Lepaskan perangkat tertaut dan reset sesi sesuai panduan.')
   delay=1000
   console.log('Terhubung • '+mode)
   bot.online(sock)
  }
  if(u.connection==='close'&&!closed){
   closed=true
   bot.offline()
   const code=u.lastDisconnect?.error?.output?.statusCode
   if([DisconnectReason.loggedOut,DisconnectReason.connectionReplaced,DisconnectReason.badSession,403].includes(code))stop('Sesi berhenti. Periksa perangkat tertaut dan panduan reset. Kode '+code)
   console.log('Menyambung ulang...',code||'')
   setTimeout(connect,delay)
   delay=Math.min(60000,delay*2)
  }
 })
 sock.ev.on('group-participants.update',event=>{if(!closed)bot.membership(event)})
 sock.ev.on('messages.upsert',({type,messages})=>{
  if(!['notify','append'].includes(type)||closed)return
  for(const m of messages)chain=chain.then(()=>closed?undefined:bot.receive(sock,m))
   .catch(()=>console.error('Pesan atau balasan gagal. Periksa koneksi dan riwayat sebelum mengulang.'))
 })
}
connect()
