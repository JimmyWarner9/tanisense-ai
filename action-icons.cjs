// Button icons use currentColor so the same outline works in either theme.
const actions=[
 ['[data-topic=visit]','M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2'],
 ['[data-topic=money]','M3 7h17v13H3zM3 7l14-4v4m3 5h-6v4h6'],
 ['#articles a,.feedIntro a,#forecast a[href^="https://open-meteo"]','M10 5H3v16h16v-7M14 3h7v7M21 3 10 14'],
 ['#suggestions button,#suggestions a:not([href^="#"]),.fieldCard strong','M4 20L16 8M6 18C0 6 14 6 20 3c0 13-4 19-14 15Z'],
 ['.cmd-full','M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6'],
 ['.cmd-battery','M2 6h17v12H2zM22 10v4M6 10v4M10 10v4'],
 ['.cmd-audio','M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q6 7 0 14'],
 ['.cmd-play','M6 4v16l14-8z'],
 ['.cmd-saved','M6 3h12v18l-6-4-6 4z'],
 ['#addFarm,#ledger button','M12 5v14M5 12h14'],
 ['#editFarm,#trace,#placeLink','M4 16 16 4q4-3 5 3L9 19l-6 2zM14 6l5 5'],
 ['#passportOpen','M5 3h14v18H5zM8 17h8M16 10a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 6q-3 4 0 8 3-4 0-8M8 10h8'],
 ['.launch,#judge,.motionStopped #motion','M6 4v16l14-8z'],
 ['body:not(.motionStopped) #motion','M6 4h4v16H6zM14 4h4v16h-4z'],
 ['#paletteButton,#libraryCommands','M3 7h4m4 0h10M3 17h10m4 0h4M7 4h4v6H7zM13 14h4v6h-4z'],
 ['#openMenu','M3 6h18M3 12h18M3 18h18'],
 ['#farmEditor [type=submit],#adviser button,#save,#finishPlot,#profile button,#setCoords button','M4 3h13l4 4v14H3V3zM8 3v6h8V3M8 21v-8h8v8'],
 ['#cancelFarm,#cancelEdit,#closeCamera','M6 6l12 12M18 6 6 18'],
 ['#taniDownload,#exportComparison,#geoExport,#passportDownload,#report,#exportShelf,#exportWeek,#reviewExport,#install,#restore','M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6'],
 ['#pick,#backup','M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6'],
 ['#snap,#capture','M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0'],
 ['main a[href="#scan"],header .action,#findTag,[data-topic=inspect]','M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M2 12h20'],
 ['#flightLink,main a[href="#twin"]','M12 2 2 7v10l10 5 10-5V7zM2 7l10 5 10-5m-10 5v10'],
 ['#fly,#send','M3 10 21 3l-7 18-3-8zM11 13 21 3'],
 ['[data-topic=today],#showRows,#overview,header nav a,main a[href="#outcomes"]','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
 ['#focus,#fitFarm','M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6'],
 ['#vision,#interpret,#explain','M10 3q0 8 8 9-8 1-8 9-1-8-8-9 8-1 8-9M19 2v6m-3-3h6'],
 ['#mapSelection a[href="#compare"]','M12 2v20M8 5H3v14h5m8-14h5v14h-5'],['#overlay','M2 12q10-16 20 0-10 16-20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0'],
 ['#taniSaved,#savedShelf,#bookmarks','M6 3h12v18l-6-4-6 4z'],
 ['[data-library=all],main a[href="#feed"],[data-topic=research],main a[href="ml/README.txt"]','M12 20V6Q8 2 3 4v14q5-2 9 2 4-4 9-2V4q-5-2-9 2'],
 ['#compare .fieldTools a[href="#map"],[data-library=farm],[data-topic=progress]','M4 20L16 8M6 18C0 6 14 6 20 3c0 13-4 19-14 15Z'],
 ['#mapReset,#refresh,#pullPapers,#clearFeed,#homePlace','M4 10a8 8 0 1 1 1 7M4 4v6h6'],
 ['#pageMore','M5 9l7 7 7-7'],
 ['main a[href="#eval"]','M8 3h8m-6 0v7l-6 10h16l-6-10V3M8 14h8'],
 ['main a[href="#bench"]','M3 3v18h18M8 16v-5m5 5V5m5 11V8'],
 ['#centerMap,#gps','M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 2v5m0 10v5M2 12h5m10 0h5'],
 ['#locateTree,#pinPlant,main a[href="#location"],#places button','M12 22S4 15 4 10a8 8 0 1 1 16 0c0 5-8 12-8 12M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0'],
 ['#taniClear,#removePin,#deletePlot,#entries button','M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4 0v7'],
 ['#undoPoint','M9 4 3 10l6 6M3 10h11q7 0 7 10'],
 ['[data-topic=map],#showSatellite,#mapLink,main a[href="#map"]:not(.fieldCard,#compare a)','M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16'],
 ['#placeSearch button','M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6'],
 ['[data-topic=plant],main a[href="#summary"],main a[href="#profile"],[data-topic=weekly]','M5 3h10l4 4v14H5zM8 10h8m-8 4h8m-8 4h5'],
 ['[data-topic=weather],main a[href="#forecast"],#now','M7 12a5 5 0 1 1 9-4M9 20a4 4 0 0 1 0-8 5 5 0 0 1 10 1 3.5 3.5 0 0 1-1 7Z'],
 ['#mic','M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0m-7 7v4m-4 0h8'],
 ['#speak','M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q6 7 0 14'],
 ['#taniChat,#whatsapp','M20 12a9 9 0 0 1-13 8l-5 1 1.5-5A9 9 0 1 1 20 12zM7 8l2-1 1.5 3-1 1q1 2 3 3l1-1 3 1.5-1 2Q9 17 7 8Z'],
 ['#contactOpen','M21 11a9 9 0 1 1-17 4L2 21l6-2M8 10h8m-8 4h5'],
 ['#print','M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6zM17 11h1'],
 ['#account button,#logout','M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0'],
 ['#contactDraft','M3 5h18v14H3zM3 6l9 7 9-7'],
 ['.taniCopy,#contactCopy','M9 9h12v12H9zM5 15H3V3h12v2'],
 ['footer a[href="#top"]','M3 12l9-9 9 9M5 10v11h5v-7h4v7h5V10']
]
const iconCss=actions.map(([selector,d])=>{
 const mask='url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+d+'"/></svg>')+'")'
 return ':is('+selector+')::before{content:"";display:inline-block;flex:none;width:18px;height:18px;vertical-align:-.21em;margin-inline-end:7px;background:currentColor;mask:'+mask+' center/contain no-repeat}'
}).join('\n')
module.exports=iconCss





