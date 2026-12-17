import test from 'node:test'
import assert from 'node:assert/strict'
import {parse,today} from './parser.js'
import {engine,demo,uuid} from './engine.js'
import {live} from './db.js'
const base='2026-12-16'
for(const [text,date,n] of [
 ['kemarin makan 15k','2026-12-15',15000],['gaji 1,5jt',base,1500000],['kas masuk 50rb',base,50000],
 ['5 desember bayar kos Rp750.000','2026-12-05',750000],['senin lalu bensin 20 ribu','2026-12-14',20000],
 ['12/12 makan 15k','2026-12-12',15000],['10-12-2026 beli buku 50k','2026-12-10',50000],
 ['bulan lalu tanggal 10 gajian 2jt','2026-11-10',2000000],['parkir 2k 2h lalu','2026-12-14',2000]
])test(text,()=>{const [x]=parse(text,base);assert.equal(x.tanggal,date);assert.equal(x.nominal,n)})
for(const s of ['transfer 100k','31/02 makan 15k','17/12 kopi 5k','bensin 0','makan 15k kopi 3k','kas masuk keluar 10k','makan -15k','makan 1.5jt','kemarin\nmakan 15k\n???'])test('reject '+s,()=>assert.throws(()=>parse(s,base)))
test('WIB and year',()=>{
 assert.equal(today(Date.parse('2025-12-31T17:01Z')),'2026-01-01')
 assert.equal(parse('kmrn kopi 5k','2026-01-01')[0].tanggal,'2025-12-31')
})
test('confirmation, duplicate, stale, cancel, split books',async()=>{
 const e=engine(demo()),text='kemarin\nmakan 15k\nbensin 25k\nparkir 2k\nes teh 5k\nkas masuk 50rb'
 const a=await e('a',text),cmd=a.match(/simpan [a-f0-9]+/)[0]
 assert.match(a,/47.000/)
 assert.equal(await e('a',text),undefined)
 assert.match(await e('b','simpan asal'),/tidak cocok/)
 assert.match(await e('c','saldo'),/Rp0/)
 await e('d',cmd)
 await e('e',cmd)
 assert.equal(await e('f','saldo semua'),'Pribadi Rp-47.000\nKas Rp50.000')
 await e('g','kopi 3k');await e('h','batal')
 assert.match(await e('i','draf'),/Tidak ada/)
 assert.equal(await e('j','makan 2k',0),undefined)
 assert.equal(uuid('a'),uuid('a'));assert.notEqual(uuid('a'),uuid('b'))
})
test('Supabase via local fake fetch, batch submitted once',async t=>{
 let writes=0
 process.env.DU_SUPABASE_URL='https://example.supabase.co';process.env.DU_SUPABASE_PUBLISHABLE_KEY='sb_publishable_test'
 process.env.DU_EMAIL='test@example.org';process.env.DU_PASSWORD='fake'
 t.mock.method(globalThis,'fetch',async(input,init)=>{
  const path=new URL(input.url||input).pathname
  if(path.endsWith('/token'))return Response.json({access_token:'fake',refresh_token:'fake',expires_in:3600,user:{id:'test'}})
  if(path.endsWith('/buku'))return Response.json([{nama:'Pribadi',id:'b1'}])
  if(path.endsWith('/transaksi')&&init.method==='POST'){
   writes++
   const rows=JSON.parse(init.body)
   assert.equal(rows.length,2)
   for(const r of rows){assert.equal(r.buku_id,'b1');assert.equal(r.sumber,'whatsapp');assert.ok(!('book' in r))}
   return Response.json(rows.map(r=>({id:r.id})))
  }
  throw Error('unexpected request')
 })
 const e=engine(await live())
 const a=await e('z','kopi 3k\nbensin 20k')
 assert.equal(writes,0)
 assert.match(await e('y',a.match(/simpan [a-f0-9]+/)[0]),/2 transaksi tersimpan/)
 assert.equal(writes,1)
})
import {groupBot} from './group.js'
const owner='628123456789',pn=owner+'@s.whatsapp.net',lid='987654321@lid',id='120123456789@g.us'
function fixture(bound=true){
 const state={sent:[],writes:0,checks:0,group:bound?id:null}
 const store=demo(),save=store.save
 store.save=rows=>{state.writes++;return save(rows)}
 state.meta={id,size:1,participants:[{id:lid,phoneNumber:pn}]}
 const sock={user:{id:owner+':6@s.whatsapp.net',lid:'987654321:6@lid'},
 async groupMetadata(){state.checks++;return state.meta},
 async sendMessage(jid,{text}){assert.equal(jid,id);state.sent.push(text);return {key:{id:'reply'+state.sent.length}}}}
 const bot=groupBot({owner,mode:'demo',store,initial:state.group,pin:'234567',persist:x=>state.group=x,log:()=>{}})
 bot.online()
 let i=0
 state.send=(text,key={},time=Math.floor(Date.now()/1000))=>bot.receive(sock,{key:{id:String(++i),fromMe:true,participant:lid,remoteJid:id,...key},messageTimestamp:time,message:{conversation:text}})
 return Object.assign(state,{bot,sock})
}
test('first binding requires PIN and single member',async()=>{
 const f=fixture(false)
 await f.send('saldo');await f.send('hubungkan 111111')
 assert.equal(f.checks,0)
 f.meta.size=2;await f.send('hubungkan 234567');assert.equal(f.group,null)
 f.meta.size=1;await f.send('hubungkan 234567',{participant:pn});assert.equal(f.group,id)
 await f.send('menu');assert.match(f.sent.at(-1),/Menu grup/)
})
test('other chats, wrong sender, old messages and echoes ignored',async()=>{
 const f=fixture()
 for(const key of [{fromMe:false},{remoteJid:pn},{remoteJid:'345@g.us'},{participant:'333@lid'},{participant:undefined}])await f.send('saldo',key)
 await f.send('[DuwekkuSu DEMO]\nsimpan')
 await f.send('menu',{},1)
 assert.equal(f.checks,0);assert.equal(f.sent.length,0)
})
test('plain save, no duplicate or echo, correct balance',async()=>{
 const f=fixture()
 await f.send('kemarin\nmakan 15k\nparkir 2k')
 assert.match(f.sent[0],/17.000/)
 await f.send(f.sent[0]);await f.send('simpan',{id:'reply1'});assert.equal(f.writes,0)
 await f.send('simpan',{id:'x'});await f.send('simpan',{id:'x'})
 assert.equal(f.writes,1);await f.send('saldo');assert.match(f.sent.at(-1),/-17.000/)
})
test('other member blocks save until restart',async()=>{
 const f=fixture();await f.send('makan 15k')
 f.meta.participants.push({id:'333@lid'});await f.send('simpan')
 f.meta.participants.pop();await f.send('simpan')
 assert.equal(f.writes,0);assert.equal(f.sent.length,1)
})
test('participant event suspends bot',async()=>{
 const f=fixture();f.bot.membership({id,action:'add'});await f.send('saldo');assert.equal(f.sent.length,0)
})
test('metadata unavailable or changed before reply',async()=>{
 const f=fixture()
 f.sock.groupMetadata=async()=>{throw Error('offline')};await f.send('saldo')
 let first=true
 f.sock.groupMetadata=async()=>{if(first){first=false;return f.meta}return {...f.meta,size:2}}
 await f.send('saldo');assert.equal(f.sent.length,0)
})
test('offline and cancel',async()=>{
 const f=fixture();f.bot.offline();await f.send('saldo');assert.equal(f.sent.length,0)
 f.bot.online();await f.send('kas masuk 50rb');await f.send('batal');await f.send('simpan')
 assert.equal(f.writes,0)
})
import {menus,period,report} from './reports.js'
test('calendar cutoffs',()=>{
 assert.deepEqual(period('bulan lalu','2026-01-31'),['2025-12-01','2025-12-31'])
 assert.deepEqual(period('bulan lalu','2024-03-31'),['2024-02-01','2024-02-29'])
 assert.deepEqual(period('minggu ini','2026-12-16'),['2026-12-14','2026-12-16'])
 assert.deepEqual(period('kemarin','2026-01-01'),['2025-12-31','2025-12-31'])
})
test('all six submenus',async()=>{
 const e=engine(demo())
 for(let i=1;i<=6;i++)assert.equal(await e(String(i),String(i)),menus[i])
 assert.equal(await e('main','menu'),menus[0])
})
const fixtureReports=()=>({books:demo().books,entries:async()=>[
 ['Pribadi',base,'kopi',15000,'pengeluaran','Makanan'],
 ['Kas',base,'spidol',20000,'pengeluaran','Belanja'],
 ['Pribadi','2026-12-01','geprek',10000,'pengeluaran','Makanan & Minuman'],
 ['Pribadi','2026-11-30','lama',50000,'pengeluaran','Belanja'],
 ['Pribadi',base,'bonus',70000,'pemasukan','Bonus/Lainnya'],
 ['Pribadi','2026-12-17','besok',70000,'pemasukan','Bonus/Lainnya']
].map(([buku_id,tanggal,nama,nominal,jenis,kategori])=>({buku_id,tanggal,nama,nominal,jenis,kategori}))})
test('daily or monthly, separate books, totals and lists',async()=>{
 const r=q=>report(q,fixtureReports(),base)
 assert.match(await r('pengeluaran hari ini'),/15\.000.*1 transaksi.*\n\n1. kopi/s)
 assert.doesNotMatch(await r('total pengeluaran bulan ini'),/kopi|spidol|geprek/)
 assert.match(await r('list pengeluaran bulan ini'),/25\.000.*kopi.*geprek/s)
 assert.match(await r('pengeluaran bulan ini kas'),/20\.000.*spidol/s)
 assert.match(await r('bulan ini semua'),/70\.000.*45\.000.*25\.000/s)
 assert.match(await r('kategori bulan ini'),/Makanan & Minuman · Rp25\.000/)
 assert.match(await r('kemarin'),/Belum ada/)
 assert.equal(await r('pendapatan hari ini'),await r('list pemasukan hari ini'))
 assert.match(await r('total pendapatan bulan ini'),/70\.000/)
 assert.match(await r('riwayat bulan lalu'),/lama/)
 assert.match(await r('list hari ini'),/bonus/)
})
test('pagination retains overall total and correct continuation',async()=>{
 const f=fixtureReports(), row=(await f.entries())[0]
 f.entries=async()=>Array.from({length:17},(_,i)=>({...row,nama:'item'+(i+1)}))
 for(const n of [1,2,3]){
  const s=await report('list pengeluaran bulan ini hal '+n,f,base)
  assert.match(s,/Rp255\.000/)
  assert.equal((s.match(/item/g)||[]).length,n===3?1:8)
  if(n<3)assert.ok(s.includes('hal '+(n+1)))
 }
})
test('draft excluded from report, not lost, demo updates after save',async()=>{
 const e=engine(demo())
 await e('1','makan 15k')
 assert.match(await e('2','hari ini'),/Belum ada/)
 assert.match(await e('3','draf'),/15\.000/)
 await e('4','simpan')
 assert.match(await e('5','pengeluaran hari ini'),/makan/)
})
test('live read uses owner, book, type, date and cursor with mock Supabase',async t=>{
 let reads=0
 process.env.DU_SUPABASE_URL='https://example.supabase.co';process.env.DU_SUPABASE_PUBLISHABLE_KEY='sb_publishable_test'
 process.env.DU_EMAIL='test@example.org';process.env.DU_PASSWORD='fake'
 t.mock.method(globalThis,'fetch',async(input,init)=>{
  const u=new URL(input.url||input)
  if(u.pathname.endsWith('/token'))return Response.json({access_token:'fake',refresh_token:'fake',expires_in:3600,user:{id:'test'}})
  if(u.pathname.endsWith('/buku'))return Response.json([{nama:'Pribadi',id:'b1'}])
  assert.equal(init.method,'GET')
  assert.equal(u.searchParams.get('user_id'),'eq.test')
  assert.equal(u.searchParams.get('buku_id'),'in.(b1)')
  assert.deepEqual(u.searchParams.getAll('tanggal'),['gte.2026-12-01','lte.2026-12-16'])
  assert.equal(u.searchParams.get('jenis'),'eq.pengeluaran')
  reads++
  if(reads===2){assert.equal(u.searchParams.get('id'),'gt.x');return Response.json([])}
  return Response.json([{id:'x',buku_id:'b1',nama:'kopi',nominal:5000,tanggal:base,jenis:'pengeluaran'}])
 })
 const text=await report('pengeluaran bulan ini',await live(),base)
 assert.match(text,/Rp5\.000/);assert.equal(reads,2)
})
test('fallback participant field, only owner',async()=>{
 const f=fixture()
 const m={participant:pn,key:{fromMe:true,remoteJid:id,id:'other'},messageTimestamp:Math.floor(Date.now()/1000),message:{conversation:'menu'}}
 await f.bot.receive(f.sock,m);assert.match(f.sent[0],/Menu grup/)
})
test('missing LID resolved by local phone mapping',async()=>{
 const f=fixture();delete f.sock.user.lid
 f.sock.signalRepository={lidMapping:{getPNForLID:async()=>pn}}
 await f.send('menu');assert.match(f.sent[0],/Menu grup/)
})
test('wrong group diagnostic sends nothing',async()=>{
 const f=fixture();await f.send('menu',{remoteJid:'321@g.us'});assert.equal(f.sent.length,0)
})
