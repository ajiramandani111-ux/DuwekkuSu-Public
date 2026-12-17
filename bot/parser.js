const months='januari februari maret april mei juni juli agustus september oktober november desember'.split(' ')
const days='minggu senin selasa rabu kamis jumat sabtu'.split(' ')
const groups=[
 ['Makanan & Minuman','makan|bakso|geprek|kopi|teh|nasi|warteg|ayam|jajan|minum|sarapan|roti'],
 ['Transportasi','bensin|transportasi|pertamina|parkir|ojol|grab|gojek|tol|angkot'],
 ['Tempat Tinggal','kos|kost|kontrakan'],['Tagihan & Utilitas','wifi|listrik|pulsa|tagihan|internet'],
 ['Kesehatan','obat|dokter|apotek'],['Pendidikan','ukt|buku|fotokopi|kuliah'],
 ['Hiburan','game|nonton|bioskop|netflix|steam'],['Tabungan & Investasi','nabung|reksa dana|investasi'],
 ['Belanja','belanja|shopee|baju|sepatu']
]
export const rp=n=>'Rp'+n.toLocaleString('id-ID')
const iso=d=>d.toISOString().slice(0,10)
export const today=(ms=Date.now())=>iso(new Date(ms+25200000))
function check(ok,msg){if(!ok)throw new Error(msg)}
function datePart(text,base){
 const d=new Date(base+'T00:00:00Z')
 let count=0
 const regex=new RegExp('\\b(kemarin|kmrn|hari ini|hr ini|(\\d{1,3})\\s*(?:hari|h) lalu|('+days.join('|')+') lalu|(?:bulan|bln) lalu (?:tanggal|tgl) (\\d{1,2})|(?:tanggal|tgl) (\\d{1,2})|(\\d{1,2})[/-](\\d{1,2})(?:[/-](\\d{4}))?|(\\d{1,2}) ('+months.join('|')+')(?: (\\d{4}))?)\\b','g')
 const rest=text.replace(regex,(all,word,ago,day,last,current,a,b,y,c,m,z)=>{
  check(++count===1,'Gunakan satu tanggal per baris.')
  if(/^(kemarin|kmrn)$/.test(word))d.setUTCDate(d.getUTCDate()-1)
  else if(ago)d.setUTCDate(d.getUTCDate()-Number(ago))
  else if(day)d.setUTCDate(d.getUTCDate()-((d.getUTCDay()-days.indexOf(day)+7)%7||7))
  else if(last||current||a||c){
   if(last)d.setUTCMonth(d.getUTCMonth()-1,1)
   const year=Number(y||z||d.getUTCFullYear()),month=m?months.indexOf(m):b?Number(b)-1:d.getUTCMonth()
   const n=Number(last||current||a||c)
   d.setUTCFullYear(year,month,n)
   check(year>=1900&&d.getUTCMonth()===month&&d.getUTCDate()===n&&d.getUTCFullYear()===year,'Tanggal tidak valid.')
  }
  return ' '
 }).trim()
 check(iso(d)<=base,'Tanggal di masa depan. Tulis tahun jika perlu.')
 check(!/\b(kemarin|besok|lusa|lalu|tgl|tanggal|senin|selasa|rabu|kamis|jumat|sabtu|minggu)\b|[/-]\d/.test(rest),'Gunakan DD/MM/YYYY atau kemarin.')
 return {date:iso(d),rest}
}
export function parse(text,base=today()){
 const lines=text.toLowerCase().trim().split(/\r?\n/).map(s=>s.trim().replace(/\s+/g,' ')).filter(Boolean)
 if(lines.length>1){
  const head=datePart(lines[0],base)
  if(!head.rest){base=head.date;lines.shift()}
 }
 check(lines.length>0&&lines.length<=10,'Kirim 1–10 transaksi.')
 return lines.map(line=>{
  const {rest,date}=datePart(line,base)
  const amounts=[...rest.matchAll(/\b(?:rp\.?\s*)?(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,3}))?(?:\s*(juta|jt|ribu|rb|k))?\b/g)]
  const reason='Gunakan satu nominal per baris, misalnya makan 15k.'
  check(amounts.length===1,reason)
  const [raw,num,dec,unit]=amounts[0]
  const scale=unit?.startsWith('j')?1000000:unit?1000:1
  check(!dec||unit,reason)
  const nominal=Number(num.replaceAll('.',''))*scale+(dec?Number(dec.padEnd(3,'0'))*(scale/1000):0)
  check(Number.isSafeInteger(nominal)&&nominal>0&&nominal<=9999999999999,'Nominal tidak valid.')
  const s=rest.replace(raw,' ').replace(/\s+/g,' ').trim()
  check(!/\d|[+-]/.test(s),reason)
  const book=/\bkas\b/.test(s)?'Kas':'Pribadi'
  check(!(/\bkas\b/.test(s)&&/\bpribadi\b/.test(s)),'Pilih satu buku.')
  const income=/\b(masuk|pemasukan|pendapatan|terima|dapat|dapet|kiriman|gajian|bonus)\b/.test(s)
  const expense=/\b(keluar|pengeluaran|beli|bayar|habis)\b/.test(s)
  const cat=groups.find(([,words])=>new RegExp('\\b('+words+')\\b').test(s))?.[0]
  const salary=/\b(gaji|gajian)\b/.test(s)
  check(!(income&&expense)&&(!/\btransfer\b/.test(s)||income||expense)&&(income||expense||salary||cat),'Tulis jenisnya, misalnya “masuk bonus 50k” atau “keluar transfer 50k”.')
  const plus=income||(!expense&&salary)
  const jenis=plus?'pemasukan':'pengeluaran'
  const kategori=plus?(salary?'Gaji':'Bonus/Lainnya'):(cat||'Pengeluaran Lain-lain')
  const nama=s.replace(/\b(kas|pribadi|masuk|keluar|pemasukan|pengeluaran|pendapatan)\b/g,' ').replace(/\s+/g,' ').trim()||jenis+' '+book
  check(nama.length<=70,'Keterangan terlalu panjang.')
  return {book,nama,tanggal:date,jenis,nominal,kategori,sumber:'whatsapp'}
 })
}
