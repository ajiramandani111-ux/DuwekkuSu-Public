const $=s=>document.querySelector(s),dlg=$('dialog'),fmt=n=>new Intl.NumberFormat('id-ID').format(n),rp=n=>(n<0?'−':'')+'Rp'+fmt(Math.abs(n)),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const paths={compare:'M3 20h18M5 16V9h4v7M14 16V4h4v12',home:'M3 11 12 3l9 8v10h-7v-7h-4v7H3z',health:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',education:'M2 8l10-5 10 5-10 5zM6 10v7q6 5 12 0v-7',grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',swap:'M3 7h17l-4-4M21 17H4l4 4',bar:'M4 20v-7m7 7V4m7 16V9',wallet:'M19 8V4L5 6q-2 0-2 3v9q0 2 2 2h16V8H3m18 4h-6v4h6',down:'M6 9l6 6 6-6',plus:'M12 5v14M5 12h14',date:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4',eye:'M2 12Q12-3 22 12Q12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',off:'M3 3l18 18M3 10l-1 2q7 10 15 6m4-4 1-2Q16 3 8 6',in:'M19 5 5 19M5 8v11h11',out:'M5 19 19 5M8 5h11v11',food:'M4 3v6q3 4 6 0V3M7 3v18M19 21V3q-5 2-5 11h5',car:'M3 17V11l3-6h12l3 6v6H3m0-6h18M6 14h1m10 0h1M5 18v2m14-2v2',bag:'M4 8h16l1 13H3zM9 10V6a3 3 0 0 1 6 0v4',work:'M3 7h18v13H3zM9 7V4h6v3M3 12q9 4 18 0m-9 0v3',movie:'M3 5h18v14H3zM7 5v14m10 0V5M3 10h4m10 0h4M3 14h4m10 0h4',bill:'M5 21V3l3 2 4-2 4 2 3-2v18l-4-2-3 2-3-2zM9 10h6m-6 4h4',more:'M5 12h.1m6.9 0h.1m6.9 0h.1',close:'M6 6l12 12M6 18 18 6',edit:'M4 20l1-5L17 3l4 4L9 19zM14 6l4 4'}
const ic=(k,w=19)=>'<svg width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(k==='more'?3.5:1.8)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>',badge=(k,c,b)=>'<span class="icon" style="color:'+c+';background:'+(b||c+'19')+'">'+ic(k,21)+'</span>'
// Urutan kategori mengikuti lembar Kategori pada file Excel.
const categoryList = [
  ['Makanan & Minuman', 'out', 'food', '#fb923c'],
  ['Transportasi', 'out', 'car', '#528ef4'],
  ['Tempat Tinggal', 'out', 'home', '#b48644'],
  ['Tagihan & Utilitas', 'out', 'bill', '#19b9a6'],
  ['Belanja', 'out', 'bag', '#9870eb'],
  ['Kesehatan', 'out', 'health', '#e7516b'],
  ['Hiburan', 'out', 'movie', '#f16b92'],
  ['Pendidikan', 'out', 'education', '#44aec9'],
  ['Tabungan & Investasi', 'out', 'wallet', '#86b744'],
  ['Gaji', 'in', 'work', '#009b77'],
  ['Bonus/Lainnya', 'in', 'wallet', '#009b77'],
  ['Pengeluaran Lain-lain', 'out', 'more', '#7b8ba3']
]
const cats=categoryList.map(item=>item[0])
const icons=categoryList.map(item=>item[2])
const colors=categoryList.map(item=>item[3])
const normalizeLabel=value=>String(value??'').normalize('NFKC').trim().toLowerCase()
  .replace(/&amp;|\bdan\b/g,'&').replace(/[^a-z0-9]/g,'')
const oldLabels=new Map([
  ['makanan','Makanan & Minuman'],['tagihan','Tagihan & Utilitas'],
  ['freelance','Bonus/Lainnya'],['hadiah','Bonus/Lainnya']
])
function categoryIndex(raw,type){
  const key=normalizeLabel(raw)
  const label=normalizeLabel(oldLabels.get(key)??raw)
  const index=categoryList.findIndex(([name,kind])=>kind===type && normalizeLabel(name)===label)
  if(index>=0)return index
  return cats.indexOf(type==='in'?'Bonus/Lainnya':'Pengeluaran Lain-lain')
}
function categoryOptions(type,selected){
  return categoryList.map(([name,kind],i)=>{
    if(type!=='all' && kind!==type)return ''
    return '<option value="'+i+'"'+(String(i)===String(selected)?' selected':'')+'>'+esc(name)+'</option>'
  }).join('')
}
function changeTypeFilter(type){
  filter=type
  if(type!=='all' && categoryList[cat]?.[1]!==type)cat='all'
  const select=$('.filter select:last-child')
  select.innerHTML='<option value="all">Semua kategori</option>'+categoryOptions(type,cat)
  select.value=cat
  rows()
}
function parseTransaction(t){
  const kind=normalizeLabel(t.jenis)
  const income=['pemasukan','pendapatan','income','in'].includes(kind)
  return {id:t.id,name:t.nama,date:t.tanggal,c:categoryIndex(t.kategori,income?'in':'out'),
    value:Math.abs(Number(t.nominal))*(income?1:-1)}
}

const now=new Date(),pad=n=>('0'+n).slice(-2),today=now.getFullYear()+'-'+pad(now.getMonth()+1)+'-'+pad(now.getDate()),month=today.slice(0,7),dateLabel=(d,opt)=>new Date(d+'T12:00').toLocaleDateString('id-ID',opt)
let period=month,page=0,mask=false,query='',filter='all',cat='all',timer
let db={books:[],active:0}
const book=()=>db.books[db.active],sum=a=>a.reduce((s,x)=>s+x.value,0),monthly=()=>book().entries.filter(x=>x.date.startsWith(period)).sort((a,b)=>b.date.localeCompare(a.date)),money=n=>mask?'••••••':rp(n)
function art(){
let trees=''
for(let i=0;i<42;i++){let x=200+i*5,h=9+Math.sin(i*21)**2*22+i*.52,y=180-(x-200)*.002*(x-200);trees+='<path fill="#004d4b" transform="translate('+x+' '+y+') scale('+h/40+')" d="M0-40l-6 16h3l-6 12h4L-11 2h22L5-12h4L3-24h3Z"/>'}
return '<svg class="art" viewBox="0 0 400 176" preserveAspectRatio="none"><defs><linearGradient id="sky"><stop stop-color="#00655e"/><stop offset="1" stop-color="#37b4a2"/></linearGradient><linearGradient id="fog"><stop stop-color="#00675f"/><stop offset=".4" stop-color="#00675f" stop-opacity=".93"/><stop offset=".85" stop-color="#00675f" stop-opacity="0"/></linearGradient></defs><rect width="400" height="176" fill="url(#sky)"/><circle cx="333" cy="66" r="30" fill="#ffe7a7"/><path fill="#78d1b8" d="M120 125L235 74 255 82 289 64 329 85 376 54 400 61V176H120"/><path fill="#3bb19c" d="M100 140L238 86 271 94 310 78 331 88 400 66V176H100"/><path fill="#188d80" d="M100 156L210 104 242 99 305 119 375 86 400 80V176H100"/><path fill="#8bdac2" d="M150 120H367L300 173H150"/><path stroke="#fff3c1" stroke-width="2" d="M315 123h34m-41 4h21m-12 4h24m-35 5h13"/><path fill="#006a61" d="M400 90Q361 97 312 139L229 176H400M80 176V90L290 139 180 176"/><path fill="#004d4b" d="M200 176Q300 176 400 96V176"/>'+trees+'<path stroke="#005c55" stroke-width="1.6" fill="none" d="M262 44q6 0 7 4 3-6 9-6m4-12q4 0 6 3 2-5 7-5"/><rect width="400" height="176" fill="url(#fog)"/></svg>'}
function spark(i,n){let c=i?'#10b88a':'#ff806c',d=!n?'M0 42H340':trend(i)
return '<svg class="spark" viewBox="0 0 340 52" preserveAspectRatio="none"><defs><linearGradient id="g'+i+'" x2="0" y2="1"><stop stop-color="'+c+'" stop-opacity=".24"/><stop offset="1" stop-color="'+c+'" stop-opacity=".02"/></linearGradient></defs><path d="'+d+'V55H0Z" fill="url(#g'+i+')"/><path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="2.4"/></svg>'}
function trend(i){let a=Array(31).fill(0);monthly().filter(x=>i?x.value>0:x.value<0).forEach(x=>a[+x.date.slice(-2)-1]+=Math.abs(x.value))
a=a.slice(0,Math.max(2,period===month?now.getDate():new Date(+period.slice(0,4),+period.slice(-2),0).getDate(),a.findLastIndex(Boolean)+1))
let dx=340/(a.length-1),y=a.map(v=>46-40*Math.sqrt(v/Math.max(...a,1)))
return y.reduce((d,v,j)=>j?d+' C'+(j-.5)*dx+' '+y[j-1]+' '+(j-.5)*dx+' '+v+' '+j*dx+' '+v:'M0 '+v,'')}
function go(p){if(p===3&&page!==3){yearMain=Number(period.slice(0,4));if(yearOther===yearMain)yearOther=0}page=p;query='';filter=cat='all';render()}
function render(){
let a=monthly(),inc=sum(a.filter(x=>x.value>0)),out=inc-sum(a)
$('nav').innerHTML=['Ringkasan','Transaksi','Laporan','Perbandingan'].map((x,i)=>'<button class="'+(page===i?'on':'')+'" onclick="go('+i+')">'+ic(['grid','swap','bar','compare'][i])+x+'</button>').join('')
$('#book').innerHTML=ic('wallet')+'<span style="overflow:hidden;white-space:nowrap;text-overflow:ellipsis">'+esc(book().name)+'</span>'+ic('down',16)
$('#dashboard h1').textContent=['Ringkasan keuangan','Riwayat transaksi','Laporan bulanan','Perbandingan bulanan'][page]
$('.tools').className=page===3?'tools compare-hidden':'tools'
$('.cards').className=page===3?'cards compare-hidden':'cards'
if(page===3){renderComparison();return}
$('#period').innerHTML=ic('date',17)+dateLabel(period+'-01',{month:'long',year:'numeric'})+ic('down',16)+'<input aria-label="Bulan laporan" type="month" value="'+period+'" onclick="this.showPicker?.()" onchange="if(this.value){period=this.value;go(page)}">'
$('#add').innerHTML=ic('plus')+'Tambah transaksi'
$('.cards').innerHTML='<article>'+art()+'<div class="flex">'+badge('wallet','white','#ffffff26')+'Total saldo<button style="color:white" class="bare" aria-label="Tampilkan atau sembunyikan nominal" onclick="mask=!mask;render()">'+ic(mask?'off':'eye',18)+'</button></div><b>'+money(sum(book().entries))+'</b><small>Semua periode</small></article>'+[inc,out].map((n,j)=>'<article><div class="flex">'+(j?badge('out','#ef6452')+'Pengeluaran':badge('in','#009b77')+'Pemasukan')+'</div><b>'+money(n)+'</b>'+spark(1-j,n)+'</article>').join('')
$('main').className=page===1?'single':''
$('main').innerHTML='<section><div class="line heading"><h2>'+['Transaksi terbaru','Daftar transaksi','Arus kas'][page]+'</h2><button class="bare link" onclick="'+(page?'downloadCSV()':'go(1)')+'">'+(page?'Ekspor CSV':'Lihat semua')+'</button></div>'+(page===1?'<div class="filter"><input type="search" placeholder="Cari transaksi" aria-label="Cari transaksi" oninput="query=this.value;rows()"><select aria-label="Jenis" onchange="changeTypeFilter(this.value)"><option value="all">Semua jenis</option><option value="in">Pemasukan</option><option value="out">Pengeluaran</option></select><select aria-label="Kategori" onchange="cat=this.value;rows()"><option value="all">Semua kategori</option>'+categoryOptions(filter,cat)+'</select></div>':'')+'<div id="rows"></div></section>'+(page===1?'':donut(a,out))
if(page===1){$('.filter input').value=query;$('.filter select').value=filter;$('.filter select:last-child').value=cat}
rows()}
function donut(a,out){let offset=0,segments='',legend=''
cats.map((x,i)=>[i,-sum(a.filter(y=>y.c===i&&y.value<0))]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).forEach(([i,v])=>{let p=v*100/out;segments+='<circle cx="100" cy="100" r="85" pathLength="100" stroke="'+colors[i]+'" stroke-dasharray="'+Math.max(.05,p-.6)+' 100" stroke-dashoffset="-'+offset+'"/>';offset+=p;legend+='<div class="line legend"><span><i style="background:'+colors[i]+'"></i>'+cats[i]+'</span><b>'+money(v)+'</b><small>'+Math.round(p)+'%</small></div>'})
return '<section><div class="heading line"><h2>Pengeluaran per kategori</h2></div><div class="chart"><svg viewBox="0 0 200 200" fill="none" stroke-width="25">'+(segments||'<circle cx="100" cy="100" r="85" stroke="#edf2f3"/>')+'</svg><div><small>Total pengeluaran</small><b>'+money(out)+'</b></div></div>'+(legend||'<p class="muted">Belum ada pengeluaran bulan ini.</p>')+'</section>'}
function filtered(){return monthly().filter(x=>(cat==='all'||x.c==cat)&&(filter==='all'||(filter==='in')===(x.value>0))&&(x.name+' '+cats[x.c]).toLowerCase().includes(query.trim().toLowerCase()))}
function rows(){
let a=filtered()
if(page===2){let inc=sum(a.filter(x=>x.value>0));$('#rows').innerHTML=[['Pemasukan',inc],['Pengeluaran',inc-sum(a)],['Selisih bulan ini',sum(a)]].map(([x,n])=>'<div class="line" style="padding:17px 0;border-bottom:1px solid var(--divider)">'+x+'<b>'+money(n)+'</b></div>').join('')+'<p class="muted" style="margin-top:20px">'+a.length+' transaksi bulan ini</p>';return}
$('#rows').innerHTML=a.slice(0,page?a.length:6).map(x=>'<button class="row" onclick="edit(\''+x.id+'\')">'+badge(icons[x.c],colors[x.c])+'<div class="grow"><strong>'+esc(x.name)+'</strong><small>'+cats[x.c]+' · '+(x.date===today?'Hari ini':dateLabel(x.date,{day:'numeric',month:'short',year:'numeric'}))+'</small></div><span class="amt '+(x.value>0?'green':'')+'">'+(x.value>0?'+':'−')+money(Math.abs(x.value))+'</span>'+ic('more',18)+'</button>').join('')||'<div class="empty">'+(monthly().length?'Tidak ada transaksi yang cocok.':'Belum ada transaksi bulan ini.<br><button class="bare link" onclick="edit()">Catat transaksi pertama</button>')+'</div>'}
function modal(title,body){dlg.innerHTML='<div class="line"><h2>'+title+'</h2><button class="bare" aria-label="Tutup" onclick="dlg.close()">'+ic('close')+'</button></div>'+body;dlg.showModal()}
function done(msg){dlg.close();go(page);$('#toast').textContent=msg;$('#toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('#toast').hidden=true,2200)}
function books(){modal('Pilih buku kas',db.books.map((b,i)=>'<button class="row" onclick="db.active='+i+';period=month;done(\'Buku kas dipilih\')"><span class="flex">'+badge('wallet','#008675')+esc(b.name)+'</span><small>'+(db.active===i?'Aktif':b.entries.length+' transaksi')+'</small></button>').join('')+'<p class="muted">Setiap buku memiliki saldo dan riwayat sendiri.</p><button class="primary" onclick="newBook()">Buat buku baru</button>')}
function newBook(){modal('Buat buku baru','<form><label>Nama buku<input required maxlength="28" placeholder="Misalnya Kas kelas"></label><button class="primary">Buat buku</button></form>');$('dialog form').onsubmit=e=>{e.preventDefault();let name=$('dialog form input').value.trim();if(!name||db.books.some(b=>b.name.toLowerCase()===name.toLowerCase()))return alert('Gunakan nama yang belum dipakai.');write(client.from('buku').insert({nama:name}),'Buku dibuat',month,true)}}
function options(c){
  const type=$('#type').value
  const selected=categoryList[c]?.[1]===type?c:categoryList.findIndex(item=>item[1]===type)
  $('#category').innerHTML=categoryOptions(type,selected)
  $('#category').value=String(selected)
}
function edit(id){
let x=book().entries.find(y=>y.id===id)
modal(x?'Edit transaksi':'Tambah transaksi','<div class="muted">'+esc(book().name)+'</div><form><label>Jenis<select id="type" onchange="options()"><option value="out">Pengeluaran</option><option value="in">Pemasukan</option></select></label><label>Jumlah (Rp)<input id="amount" inputmode="numeric" required placeholder="0" maxlength="17"></label><label>Keterangan<input id="name" maxlength="70" required placeholder="Misalnya Makan siang"></label><label>Kategori<select id="category"></select></label><label>Tanggal<input id="date" type="date" required min="1900-01-01" max="9999-12-31"></label><button class="primary">Simpan transaksi</button></form>'+(x?'<button id="remove" class="bare red" style="width:100%;margin-top:10px">Hapus transaksi</button>':''))
$('#type').value=x?.value>0?'in':'out';options(x?.c);$('#amount').value=x?fmt(Math.abs(x.value)):'';$('#amount').oninput=e=>{let n=e.target.value.replace(/\D/g,'').slice(0,13);e.target.value=n?fmt(+n):''};$('#name').value=x?.name||'';$('#date').value=x?.date||(period===month?today:period+'-01')
$('dialog form').onsubmit=e=>{e.preventDefault();let value=Number($('#amount').value.replaceAll('.',''))*($('#type').value==='in'?1:-1),name=$('#name').value.trim(),date=$('#date').value
if(!name||!Number.isSafeInteger(value)||!value)return alert('Isi nama dan nominal minimal Rp1.')
const data={name,value,date,c:Number($('#category').value)}
if(!$('#category').value || categoryList[data.c]?.[1]!==$('#type').value)return alert('Pilih kategori yang sesuai dengan jenis transaksi.')
const record={nama:name,tanggal:date,kategori:cats[data.c],jenis:value>0?'pemasukan':'pengeluaran',nominal:Math.abs(value),buku_id:book().id}
const table=client.from('transaksi')
write(x?table.update(record).eq('id',x.id):table.insert(record),'Transaksi disimpan',date.slice(0,7))}
if(x)$('#remove').onclick=()=>{modal('Hapus transaksi?','<p>'+esc(x.name)+' akan dihapus dari '+esc(book().name)+'.</p><div class="line"><button onclick="dlg.close()">Batal</button><button id="yes" class="red">Ya, hapus</button></div>');$('#yes').onclick=()=>{write(client.from('transaksi').delete().eq('id',id),'Transaksi dihapus',period)}}}
function downloadCSV(){let rows=[['Tanggal','Kategori','Keterangan','Jenis','Jumlah (Rp)'],...filtered().map(x=>[x.date,cats[x.c],/^[=+@-]/.test(x.name)?"'"+x.name:x.name,x.value>0?'Pemasukan':'Pengeluaran',Math.abs(x.value)])],blob=new Blob(['\uFEFF'+rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=book().name+'-'+period+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}

let owner,revision=0,busy=false,queued=false
let yearMain=Number(month.slice(0,4)),yearOther=0,metric='expense'
async function readAll(table){
  const rows=[]
  for(;;){
    const {data,error,count}=await client.from(table).select('*',{count:'exact'})
      .eq('user_id',owner).order('dibuat',{ascending:table==='buku'}).order('id')
      .range(rows.length,rows.length+499)
    if(error)throw error
    rows.push(...data)
    if(!data.length||rows.length>=count)return rows
  }
}
async function refresh(selected){
  const ticket=++revision
  const [books,entries]=await Promise.all([readAll('buku'),readAll('transaksi')])
  if(ticket!==revision)return
  const next=books.map(b=>({id:b.id,name:b.nama,entries:[]}))
  const byId=new Map(next.map(b=>[b.id,b]))
  for(const t of entries){
    byId.get(t.buku_id)?.entries.push(parseTransaction(t))
  }
  if(!next.length)throw Error('Buku belum tersedia. Muat ulang halaman.')
  const wanted=selected||book()?.id
  db={books:next,active:Math.max(0,next.findIndex(b=>b.id===wanted))}
  render()
}
function notice(msg){
  clearTimeout(timer)
  $('#toast').textContent=msg
  $('#toast').hidden=false
  timer=setTimeout(()=>$('#toast').hidden=true,5000)
}
async function sync(){
  if(busy){queued=true;return}
  try{await refresh()}catch{notice('Gagal memuat data terbaru. Coba muat ulang.')}
}
async function write(request,message,newPeriod,selectNew=false){
  if(busy)return
  busy=true
  let saved=false
  try{
    const {error,data}=await request.select('id').single()
    if(error)throw error
    saved=true
    dlg.close()
    period=newPeriod
    await refresh(selectNew?data.id:null)
    done(message)
  }catch(e){
    if(saved)alert('Perubahan tersimpan. Muat ulang untuk melihat hasilnya.')
    else alert('Periksa data dan koneksi. Muat ulang sebelum mencoba lagi. '+(e.code||''))
  }finally{
    busy=false
    if(queued){queued=false;sync()}
  }
}
async function start(session){
  owner=session.user.id
  const {error}=await client.from('buku').upsert([{nama:'Pribadi'},{nama:'Kas'}],
    {onConflict:'user_id,nama',ignoreDuplicates:true})
  if(error)throw error
  await refresh(db.books.length?book()?.id:undefined)
  db.active=Math.max(0,db.books.findIndex(b=>b.name==='Pribadi'))
  render()
  $('#login').hidden=true
  $('#dashboard').hidden=false
  $('#password').value=''
  client.channel('duwekkusu').on('postgres_changes',{event:'*',schema:'public',table:'transaksi'},sync)
    .on('postgres_changes',{event:'*',schema:'public',table:'buku'},sync)
    .subscribe(status=>{if(status==='SUBSCRIBED')sync()})
  window.addEventListener('focus',sync)
}
async function logout(){
  const {error}=await client.auth.signOut({scope:'local'})
  if(error)alert('Gagal keluar. Coba lagi.')
  else location.reload()
}
let registering=false
function setRegistration(value){
  registering=value
  $('#auth button').textContent=value?'Daftar':'Masuk'
  $('#toggle-auth').textContent=value?'Kembali ke masuk':'Buat akun'
  $('#password').autocomplete=value?'new-password':'current-password'
  $('#password').minLength=value?8:0
  $('#password').value=''
  $('#error').textContent=''
  $('#auth-status').hidden=true
}
$('#toggle-auth').onclick=()=>setRegistration(!registering)

async function login(event){
  event?.preventDefault()
  $('#auth button').disabled=true
  $('#toggle-auth').disabled=true
  $('#auth-status').hidden=true
  $('#error').textContent=''
  try{
    if(event&&registering){
      const {error}=await client.auth.signUp({
        email:$('#email').value.trim(),
        password:$('#password').value,
        options:{emailRedirectTo:new URL('./index.html',location.href).href}
      })
      if(error)throw error
      setRegistration(false)
      $('#auth-status').textContent='Cek inbox dan spam untuk tautan verifikasi. Jika sudah punya akun, silakan masuk.'
      $('#auth-status').hidden=false
      return
    }
    const {data,error}=event?await client.auth.signInWithPassword({
      email:$('#email').value.trim(),password:$('#password').value
    }):await client.auth.getSession()
    if(error)throw error
    if(data.session)await start(data.session)
  }catch(e){
    if(registering&&event){
      $('#error').textContent='Pendaftaran belum berhasil. Periksa email, gunakan minimal 8 karakter, atau coba lagi nanti.'
      return
    }
    $('#error').textContent=e.code==='invalid_credentials'?'Email atau kata sandi salah.':
      'Periksa koneksi, akun, dan pemasangan setup.sql. '+(e.code||'')
  }finally{$('#auth button').disabled=false;$('#toggle-auth').disabled=false}
}
$('#auth').onsubmit=login
if(typeof client==='undefined')$('#error').textContent='Supabase gagal dimuat. Periksa koneksi dan config.js.'
else{
  client.auth.onAuthStateChange((event,session)=>{
    if(owner&&(!session||owner!==session.user.id))location.reload()
  })
  login()
}

function summarizeMonths(entries){
  const values=new Map()
  for(const item of entries){
    const key=item.date.slice(0,7)
    const row=values.get(key)||{income:0,expense:0,net:0}
    if(item.value>0)row.income+=item.value
    else row.expense-=item.value
    row.net+=item.value
    values.set(key,row)
  }
  return values
}

function comparisonData(entries,year,other){
  const values=summarizeMonths(entries)
  return Array.from({length:12},(_,i)=>{
    const key=year+'-'+pad(i+1)
    const reference=other?other+'-'+pad(i+1):i?year+'-'+pad(i):(year-1)+'-12'
    return {key,reference,label:dateLabel(key+'-01',{month:'long'}),current:values.get(key),previous:values.get(reference)}
  })
}

function openComparisonMonth(key){
  period=key
  go(1)
}

function renderComparison(){
  const entries=book().entries
  const years=[...new Set([now.getFullYear(),now.getFullYear()-1,yearMain,...entries.map(x=>Number(x.date.slice(0,4)))])].sort((a,b)=>b-a)
  if(yearOther===yearMain||!years.includes(yearOther))yearOther=0
  const data=comparisonData(entries,yearMain,yearOther)
  const choices=(value,omit)=>years.filter(y=>y!==omit).map(y=>'<option '+(value===y?'selected':'')+'>'+y+'</option>').join('')
  const labels={expense:'Pengeluaran',income:'Pemasukan',net:'Arus kas bersih'}
  const refName=yearOther||'Bulan sebelumnya'
  const total=field=>data.reduce((v,row)=>v+(row.current?.[field]??0),0)
  const points=data.flatMap(r=>[r.current?.[metric],r.previous?.[metric]]).filter(Number.isFinite)
  const high=Math.max(0,...points),low=Math.min(0,...points),scale=high-low||1,zero=-low*100/scale
  const fmtValue=n=>n==null?'—':money(n)
  function bar(record,kind){
    if(!record)return ''
    const n=record[metric],height=100*Math.abs(n)/scale
    return '<i class="'+kind+'" style="bottom:'+(n<0?zero-height:zero)+'%;height:'+height+'%"></i>'
  }
  const chart=data.map(r=>{
    const title=r.label+' · '+yearMain+' '+fmtValue(r.current?.[metric])+' · '+r.reference+' '+fmtValue(r.previous?.[metric])
    return '<button class="month-col" title="'+title+'" aria-label="'+title+'. Buka transaksi." onclick="openComparisonMonth(\''+r.key+'\')"><span class="bar-pair">'+bar(r.current,'current-bar')+bar(r.previous,'previous-bar')+'</span>'+r.label.slice(0,3)+'</button>'
  }).join('')
  const rows=data.map(r=>{
    const a=r.current?.[metric],b=r.previous?.[metric]
    const diff=a==null||b==null?null:a-b
    let delta=fmtValue(diff)
    if(diff!=null&&!mask){
      if(diff>0)delta='+'+delta
      if(b>0&&metric!=='net')delta+='<small>'+(diff>0?'+':'')+(100*diff/b).toLocaleString('id-ID',{maximumFractionDigits:1})+'%</small>'
    }
    return '<tr><th scope="row"><button class="link bare" onclick="openComparisonMonth(\''+r.key+'\')">'+r.label+'</button></th><td>'+fmtValue(a)+'</td><td>'+fmtValue(b)+'</td><td>'+delta+'</td></tr>'
  }).join('')
  $('main').className='single comparison'
  $('main').innerHTML='<section><div class="compare-controls"><label>Tahun<select onchange="yearMain=Number(this.value);renderComparison()">'+choices(yearMain)+'</select></label>'+
    '<label>Bandingkan dengan<select onchange="yearOther=Number(this.value);renderComparison()"><option value="0">Bulan sebelumnya</option>'+choices(yearOther,yearMain)+'</select></label>'+
    '<label>Data<select onchange="metric=this.value;renderComparison()">'+Object.entries(labels).map(([id,label])=>'<option value="'+id+'" '+(id===metric?'selected':'')+'>'+label+'</option>').join('')+'</select></label>'+
    '<button aria-label="Tampilkan atau sembunyikan nominal" onclick="mask=!mask;renderComparison()">'+ic(mask?'off':'eye')+'</button></div>'+
    '<div class="year-totals">'+['income','expense','net'].map(k=>'<div>'+labels[k]+' '+yearMain+'<strong>'+fmtValue(data.some(r=>r.current)?total(k):null)+'</strong></div>').join('')+'</div>'+
    '<div class="line chart-title"><h2>'+labels[metric]+'</h2><div><i class="current-bar"></i>'+yearMain+' <i class="previous-bar"></i>'+refName+'</div></div>'+
    (points.length?'<div class="month-chart"><div class="axis" style="bottom:calc('+zero+'% + 0px)"></div>'+chart+'</div>':'<p class="empty">Belum ada transaksi untuk periode ini.</p>')+
    '<p class="muted compare-note">Pilih bulan untuk melihat transaksi '+yearMain+'. Tanda — berarti belum ada catatan. Rp0 berarti ada transaksi, tetapi nilai yang dipilih nol.</p></section>'+
    '<section><h2>Rincian per bulan</h2><p class="muted compare-note">Perubahan dihitung dari '+yearMain+' dikurangi '+(yearOther?'bulan yang sama pada '+yearOther:'bulan sebelumnya. Januari dibandingkan dengan Desember '+(yearMain-1))+'.</p>'+
    '<div class="compare-scroll"><table><thead><tr><th>Bulan</th><th>'+yearMain+'</th><th>'+refName+'</th><th>Perubahan</th></tr></thead><tbody>'+rows+'</tbody></table></div></section>'
}
