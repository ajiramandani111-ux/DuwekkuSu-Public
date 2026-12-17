import {rp} from './parser.js'

export const menus=[
[
'*Menu grup pribadi*',
'Kirim angka 1–6 untuk melihat cara pakai.',
'',
'*1 · Catat transaksi*',
'makan 15k  •  gaji 2jt',
'',
'*2 · Saldo buku*',
'saldo  •  saldo kas  •  saldo semua',
'',
'*3 · Ringkasan*',
'hari ini  •  bulan ini',
'',
'*4 · Pengeluaran*',
'pengeluaran hari ini',
'total pengeluaran bulan ini',
'',
'*5 · Pemasukan*',
'pendapatan hari ini',
'list pemasukan bulan ini',
'',
'*6 · Kategori & riwayat*',
'kategori bulan ini  •  riwayat hari ini',
'',
'Buku awal: Pribadi. Tambahkan kas di akhir laporan untuk buku Kas.',
'Ketik *menu* untuk kembali.'
],
[
'*1 · Catat transaksi*',
'Ketik keterangan dan nominal. Tambahkan masuk atau keluar bila perlu.',
'',
'*Pengeluaran*',
'makan 15k',
'kemarin bensin 25rb',
'keluar servis 150.000',
'',
'*Pemasukan*',
'gaji 1,5jt',
'kas masuk 50k',
'',
'*Beberapa transaksi dalam satu pesan*',
'kemarin\nmakan 15k\nparkir 2k',
'',
'Maksimal 10 transaksi. Tulis kas di tiap baris untuk buku Kas. Tanggal mengikuti WIB. Bisa juga pakai 2 hari lalu atau DD/MM/YYYY.',
'',
'*draf* — periksa rincian',
'*simpan* — setujui dalam 10 menit',
'*batal* — batalkan, lalu ketik ulang'
],
[
'*2 · Saldo buku*',
'*saldo* — saldo Pribadi',
'*saldo kas* — saldo Kas',
'*saldo semua* — saldo tiap buku',
'',
'Saldo mencakup semua tanggal. Untuk melihat selisih uang masuk dan keluar bulan ini, kirim *bulan ini*.'
],
[
'*3 · Ringkasan*',
'Lihat total masuk, keluar dan selisihnya. Pilih satu periode.',
'',
'hari ini','kemarin','minggu ini','bulan ini','bulan lalu',
'',
'*Contoh buku lain*','ringkasan bulan ini kas','ringkasan hari ini semua',
'',
'Minggu dimulai Senin. Periode berjalan dihitung sampai hari ini (WIB).'
],
...['pengeluaran','pemasukan'].map((kind,i)=>[
i?'*5 · Pemasukan*':'*4 · Pengeluaran*',
'*Total saja*','total '+kind+' hari ini','total '+kind+' bulan ini',
'',
'*Total dan daftar transaksi*',kind+' hari ini','list '+kind+' bulan ini',
'',
'*Buku lain*',kind+' hari ini kas',kind+' bulan ini semua',
'',
'Periode lain: kemarin, minggu ini, bulan lalu. Tanpa periode, laporan menampilkan hari ini.',
...(i?['Kata pendapatan juga bisa dipakai.']:[]),
'Daftar berisi 8 transaksi per halaman. Contoh halaman berikutnya:',
kind+' bulan ini hal 2'
]),
[
'*6 · Kategori & riwayat*',
'*Pengeluaran per kategori*',
'kategori hari ini','kategori bulan ini','kategori bulan ini kas',
'',
'*Semua jenis transaksi*',
'riwayat hari ini','riwayat kemarin','riwayat bulan ini semua',
'',
'Urutan dari tanggal terbaru. Tambahkan hal 2 di akhir untuk halaman kedua. Buka website untuk mengubah atau menghapus transaksi.'
]
].map((lines,i)=>[...lines,...(i?['','Kirim *menu* untuk kembali.']:[])].join('\n'))

export function period(key,base){
 const end=new Date(base+'T00:00:00Z'),start=new Date(end)
 if(key==='kemarin'){start.setUTCDate(start.getUTCDate()-1);end.setTime(+start)}
 if(key==='minggu ini')start.setUTCDate(start.getUTCDate()-(start.getUTCDay()+6)%7)
 if(key==='bulan ini')start.setUTCDate(1)
 if(key==='bulan lalu'){end.setUTCDate(0);start.setUTCMonth(start.getUTCMonth()-1,1)}
 return [start,end].map(d=>d.toISOString().slice(0,10))
}
const dates='hari ini|kemarin|minggu ini|bulan ini|bulan lalu'
const shortcut=new RegExp('^('+dates+')(?: (kas|pribadi|semua))?$')
const request=new RegExp('^(?:(total|list|daftar|rincian) )?(pengeluaran|pemasukan|pendapatan|ringkasan|laporan|riwayat|kategori)(?: ('+dates+'))?(?: (kas|pribadi|semua))?(?: (?:hal|halaman) ([1-9][0-9]{0,5}))?$')
const display=d=>d.split('-').reverse().join('/')
const money=n=>n<0n?'−'+rp(-n):rp(n)
export async function report(input,store,base){
 if(input.includes('\n'))return
 let text=input.replace(/\s+/g,' ').replace(/^total (?:dan |& )(?:list|daftar) /,'list ')
 if(/^(list|daftar|rincian) (hari ini|kemarin|minggu ini|bulan ini|bulan lalu)\b/.test(text))text=text.replace(/^\w+ /,'riwayat ')
 const pick=text.match(/^(?:menu )?([1-6])$/)
 if(pick)return menus[Number(pick[1])]
 const short=text.match(shortcut)
 const m=request.exec(short?'ringkasan '+text:text)
 if(!m){
  if(/^(?:list|total|daftar|rincian|riwayat|kategori|ringkasan|laporan|menu)\b/.test(text))return 'Format belum sesuai. Contoh: pengeluaran bulan ini kas hal 2. Kirim *menu* untuk pilihan lain.'
  return
 }
 let [,action,kind,when='hari ini',scope='pribadi',number='1']=m
 if(kind==='pendapatan')kind='pemasukan'
 const [from,to]=period(when,base)
 const books=(await store.books()).filter(b=>scope==='semua'||b.nama.toLowerCase()===scope)
 if(!books.length)return 'Buku tidak ditemukan. Periksa buku di website.'
 const labels=new Map(books.map(b=>[b.id,b.nama]))
 const type=kind==='kategori'?'pengeluaran':['pemasukan','pengeluaran'].includes(kind)?kind:null
 const rows=(await store.entries([...labels.keys()],from,to,type)).filter(r=>labels.has(r.buku_id)&&r.tanggal>=from&&r.tanggal<=to&&(!type||r.jenis===type))
 rows.sort((a,b)=>b.tanggal.localeCompare(a.tanggal)||String(b.dibuat||'').localeCompare(String(a.dibuat||'')))
 const total=k=>rows.reduce((n,x)=>x.jenis===k?n+BigInt(x.nominal):n,0n)
 const inc=total('pemasukan'),out=total('pengeluaran')
 const name={pemasukan:'Pemasukan',pengeluaran:'Pengeluaran',ringkasan:'Ringkasan',laporan:'Ringkasan',riwayat:'Riwayat',kategori:'Pengeluaran per kategori'}[kind]
 const head=['*'+name+' · '+(scope==='semua'?'Semua buku':books[0].nama)+'*',display(from)+(from===to?'':' – '+display(to))+' WIB','']
 if(type)head.push('*Total '+rp(type==='pemasukan'?inc:out)+'* · '+rows.length+' transaksi')
 else head.push('Masuk   '+rp(inc),'Keluar   '+rp(out),'*Selisih   '+money(inc-out)+'*',rows.length+' transaksi')
 if(!rows.length)return [...head,'Belum ada transaksi pada periode ini.'].join('\n')
 if(action==='total'||['laporan','ringkasan'].includes(kind))return head.join('\n')
 if(kind==='kategori'){
  const groups=new Map()
  for(const x of rows){
   const k=({'Makanan':'Makanan & Minuman','Tagihan':'Tagihan & Utilitas','Lainnya':'Pengeluaran Lain-lain'})[x.kategori]||x.kategori
   groups.set(k,(groups.get(k)||0n)+BigInt(x.nominal))
  }
  return [...head,'',...[...groups].sort((a,b)=>Number(b[1]-a[1])).map(([k,n],i)=>(i+1)+'. '+k+' · '+rp(n))].join('\n')
 }
 const pages=Math.ceil(rows.length/8),page=Number(number),offset=(page-1)*8
 if(page>pages)return [...head,'Hanya ada '+pages+' halaman.'].join('\n')
 const items=rows.slice(offset,offset+8).map((x,i)=>{
  const prefix=from===to?'':display(x.tanggal).slice(0,5)+' · '
  const label=scope==='semua'?' · '+labels.get(x.buku_id):''
  return (i+1+offset)+'. '+prefix+x.nama.replace(/\s+/g,' ')+'\n   '+(type?'':x.jenis==='pemasukan'?'+':'−')+rp(x.nominal)+label
 })
 const next=text.replace(/ (hal|halaman) \d+$/,'')+' hal '+(page+1)
 return [...head,'',...items,...(pages>1?['','Halaman '+page+'/'+pages]:[]),...(page<pages?['Lanjut: *'+next+'*']:[])].join('\n')
}
