// Bundle the local vendor library with the existing offline entry points.
const fs=require('node:fs')
const read=f=>fs.readFileSync(f,'utf8')
const src='.training/node_modules/leaflet/'
const license='/*\n'+read(src+'LICENSE')+'\n*/\n'
fs.writeFileSync('tools.js','/*\n'+read('.training/node_modules/three/LICENSE')+'\n*/\n'+read('.training/node_modules/three/build/three.min.js')+'\n;\n'+license+read(src+'dist/leaflet.js').replace(/\/\/# sourceMappingURL=.*/g,'')+'\n;\n'+read('records.js')+'\n;\n'+read('workspace.js')+'\n;\n'+read('experience.js')+'\n;\n'+read('research-feed.js')+'\n;\n'+read('immersive.js')+'\n;\n'+read('grove.js'))
fs.writeFileSync('style.css',license+read(src+'dist/leaflet.css')+'\n'+read('journal.css')+'\n'+read('workspace.css')+'\n'+read('experience.css')+'\n'+read('research-feed.css')+'\n'+read('immersive.css'))
fs.appendFileSync('tools.js','\n;'+read('field.js'))
fs.appendFileSync('tools.js','\n;'+read('compare.js'))
fs.appendFileSync('tools.js','\n;'+read('ml/tani-bm.js'))
fs.appendFileSync('style.css','\n'+read('field.css'))
fs.appendFileSync('style.css','\n'+require('./action-icons.cjs')+'\n')
fs.appendFileSync('tools.js','\n;const bananaDistricts='+read('ml/banana-my.json')+';\n'+read('malaysia.js'))
