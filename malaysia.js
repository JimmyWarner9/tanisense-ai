// Farm statistics are looked up directly in the downloaded OpenDOSM rows.
// Treat missing values as unknown and never infer disease rates from output.
function malaysiaStatistics(question){
 const q=question.toLowerCase()
 if(!/pengeluaran|keluasan|luas tanaman|hektar|tan metrik|statistik|hasil pisang|production|planted area|banana output/.test(q))return null
 if(/penyakit|disease|virus|jangkit|moko|panama|fusarium|sigatoka/.test(q))
   return tr('Data DOSM merekodkan keluasan dan pengeluaran pisang. Tiada bilangan kes penyakit dalam data ini.|DOSM records planted area and production. These tables do not contain disease counts.')
 const years=q.match(/\b(?:19|20)\d\d\b/g)||['2024']
 const valid=bananaDistricts.filter(r=>years.includes(r[2]))
 const locations=[...new Set(bananaDistricts.map(r=>r[1]))].sort((a,b)=>b.length-a.length)
 const states=[...new Set(bananaDistricts.map(r=>r[0]))]
 const mentioned=name=>(' '+q.replace(/[^a-z0-9.]+/g,' ').replace(/\.$/,'')+' ').includes(' '+name.toLowerCase()+' ')
 const district=locations.find(mentioned)
 const state=states.find(mentioned)
 const area=district||state
 if(!area)return tr('Nyatakan daerah atau negeri, contohnya Kuala Kangsar, dan tahun antara 2017 hingga 2024.|Specify a district or state such as Kuala Kangsar and a year from 2017 to 2024.')
 const format=n=>n.toLocaleString(en?'en-MY':'ms-MY',{maximumFractionDigits:3})
 return [...new Set(years)].slice(0,8).map(year=>{
   const rows=valid.filter(r=>r[2]===year&&(district?r[1]===district:r[0]===state))
   const heading=area+' · '+year+'\n'
   if(!rows.length)return heading+tr('Tiada data untuk pilihan ini.|No data for this selection.')
   const total=k=>format(rows.reduce((sum,r)=>sum+Number(r[k]),0))
   return heading+tr('Keluasan pisang |Banana area ')+total(3)+' ha · '+tr('Pengeluaran |Production ')+total(4)+tr(' tan metrik| metric tonnes')+
    (district?'':'\n'+tr('Jumlah daerah dilaporkan sahaja · |Sum of reporting districts only · ')+rows.length)
 }).join('\n\n')
}
