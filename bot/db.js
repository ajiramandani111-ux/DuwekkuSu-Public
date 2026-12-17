import {createClient} from '@supabase/supabase-js'
import {rp} from './parser.js'
function result({data,error}){if(error)throw error;return data}
export async function live(){
 const {DU_SUPABASE_URL:url,DU_SUPABASE_PUBLISHABLE_KEY:key}=process.env
 if(!url||!key?.startsWith('sb_publishable_'))throw Error('Isi URL dan publishable key Supabase pada .env.')
 if(new URL(url).protocol!=='https:')throw Error('URL Supabase harus HTTPS.') 
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:true,detectSessionInUrl:false}})
 const {user}=result(await db.auth.signInWithPassword({email:process.env.DU_EMAIL,password:process.env.DU_PASSWORD}))
 const books=async()=>result(await db.from('buku').select('id,nama').eq('user_id',user.id))
 if(!(await books()).some(b=>b.nama==='Pribadi'))throw Error('book')
 return {user:user.id,books,
 async entries(ids,from,to,kind){
  let cursor
  const all=[]
  for(;;){
   let q=db.from('transaksi').select('id,buku_id,tanggal,dibuat,nama,jenis,kategori,nominal')
    .eq('user_id',user.id).in('buku_id',ids).gte('tanggal',from).lte('tanggal',to).order('id').limit(500)
   if(kind)q=q.eq('jenis',kind)
   if(cursor)q=q.gt('id',cursor)
   const batch=result(await q)
   if(!batch.length)break
   all.push(...batch)
   cursor=batch.at(-1).id

  }
  return all
 },
 async save(rows){
  const r=await db.from('transaksi').insert(rows).select('id')
  if(r.error?.code==='23505')return 'ID sudah tercatat. Tidak menambah transaksi. Periksa riwayat.'
  if(result(r).length!==rows.length)throw Error('save')
  return rows.length+' transaksi tersimpan. Cek riwayat di website.'
 },
 async balance(name){
  const lines=[]
  for(const b of await books()){
   if(name!=='semua'&&b.nama.toLowerCase()!==name)continue
   let total=0n,last
   while(true){
    let q=db.from('transaksi').select('id,jenis,nominal').eq('buku_id',b.id).order('id').limit(500)
    if(last)q=q.gt('id',last)
    const rows=result(await q)
    if(!rows.length)break
    for(const x of rows)total+=BigInt(x.nominal)*(x.jenis==='pemasukan'?1n:-1n)
    last=rows.at(-1).id
   }
   lines.push(b.nama+' '+rp(total))
  }
  return lines.join('\n')||'Buku tidak ditemukan.'
 }}
}
