import {createHash, randomBytes} from 'node:crypto'
import {parse,rp,today} from './parser.js'
const hash=s=>createHash('sha256').update(s).digest('hex')
export function uuid(s){
 const h=hash(s)
 return [h.slice(0,8),h.slice(8,12),'8'+h.slice(13,16),'a'+h.slice(17,20),h.slice(20,32)].join('-')
}
import {menus,report} from './reports.js'
function preview(d){
 const items=d.items.map((x,i)=>(i+1)+'. '+x.tanggal+' • '+x.book+' • '+x.nama+'\n'+x.jenis+' '+rp(x.nominal)+' • '+x.kategori)
 const total=kind=>d.items.reduce((n,x)=>n+(x.jenis===kind?x.nominal:0),0)
 return [...items,'Masuk '+rp(total('pemasukan'))+' | Keluar '+rp(total('pengeluaran')),'Balas *simpan* dalam 10 menit atau *batal*. Kode opsional: simpan '+d.code].join('\n')
}
export function engine(store){
 const seen=new Map()
 let draft
 return async function respond(id,raw,time=Date.now()){
  const now=Date.now()
  if(!Number.isFinite(time)||Math.abs(now-time)>600000)return
  for(const [s,t] of seen)if(now-t>600000)seen.delete(s)
  if(seen.has(id))return
  seen.set(id,now)
  if(draft?.until<=now)draft=null
  const text=raw.trim().toLowerCase()
  if(['menu','help','halo','ping'].includes(text))return menus[0]
  const answer=await report(text,store,today(time))
  if(answer!==undefined)return answer
  if(/^saldo( semua| pribadi| kas)?$/.test(text))return store.balance(text.split(' ')[1]||'pribadi')
  if(text==='batal'){draft=null;return 'Tidak ada draf aktif. Tidak ada perubahan baru.'}
  if(text==='draf')return draft?preview(draft):'Tidak ada draf aktif.'
  if(/^simpan\b/.test(text)){
   if(!draft||time<draft.time||(text!=='simpan'&&text!=='simpan '+draft.code))return 'Kode tidak cocok atau draf kedaluwarsa. Ketik draf.'
   const result=await store.save(draft.items.map(({book,...row})=>row))
   draft=null
   return result
  }
  if(draft)return 'Masih ada draf. Ketik draf untuk melihat atau batal untuk mengganti.'
  if(text.length>1500)return 'Pesan terlalu panjang.'
  let items
  try{items=parse(text,today(time))}catch(e){return e.message+' Ketik menu untuk contoh.'}
  const books=await store.books()
  for(const [i,row] of items.entries()){
   const b=books.find(b=>b.nama===row.book)
   if(!b)return 'Buka website dan pastikan buku '+row.book+' tersedia.'
   row.buku_id=b.id
   row.id=uuid(store.user+'|'+id+'|'+i)
  }
  draft={items,time,code:randomBytes(3).toString('hex'),until:now+600000}
  return preview(draft)
 }
}
export function demo(){
 const data=new Map()
 return {user:'demo',books:async()=>['Pribadi','Kas'].map(nama=>({id:nama,nama})),
 async entries(){return [...data.values()].reverse()},
 async save(rows){for(const x of rows)data.set(x.id,{...x,dibuat:new Date().toISOString()});return 'Simulasi selesai. Data hanya di memori.'},
 async balance(name){return ['Pribadi','Kas'].filter(n=>name==='semua'||name===n.toLowerCase()).map(n=>n+' '+rp([...data.values()].reduce((a,x)=>a+(x.buku_id===n?x.nominal*(x.jenis==='pemasukan'?1:-1):0),0))).join('\n')}}
}
