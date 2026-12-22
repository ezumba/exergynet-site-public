import {messages,limits} from './sdk.js'
const $=id=>document.getElementById(id)
const node=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n}
const file=$('doc-input'),hub=$('direction'),panel=$('workspace')
let selected=null,worker=null,epoch=0,timeout=0,busy=false,urls=[]
const current=()=>hub?hub.selectedOptions[0].dataset:panel.dataset
const say=t=>{$('job-status').textContent=t}
const own=(id,bytes,mime,name)=>{
 const url=URL.createObjectURL(new Blob([bytes],{type:mime}))
 urls.push(url)
 const a=$(id)
 a.href=url
 a.download=name
 a.hidden=false
}
function clearOutput(){
 for(const u of urls)URL.revokeObjectURL(u)
 urls=[]
 for(const id of ['result-download','report-download']){$(id).removeAttribute('href');$(id).hidden=true}
 for(const id of ['preview','checks','warnings'])$(id).replaceChildren()
 $('results').hidden=true
 $('job-error').textContent=''
 $('job-status').textContent=''
 $('after-open').hidden=true
 $('run').textContent=current().target==='Report'?'Check file':current().target==='Viewer'?'Open document':'Convert to '+current().target
}
function working(on){
 busy=on
 $('work-progress').hidden=!busy
 $('cancel').hidden=!busy
 $('run').disabled=busy||!selected||(!$('consent').checked&&current().target!=='Report')
 $('choose').disabled=busy
 $('consent').disabled=busy
 $('keep').disabled=busy
 if(hub)hub.disabled=busy
 $('drop').setAttribute('aria-busy',String(busy))
}
function stop(){
 epoch++
 clearTimeout(timeout)
 worker?.terminate()
 worker=null
 working(false)
}
function reset(){
 stop()
 selected=null
 file.value=''
 $('consent').checked=$('keep').checked=false
 $('chosen').hidden=true
 $('remove').hidden=true
 $('file-state').textContent=''
 $('choose').textContent='Choose your document'
 clearOutput()
 const {source,target,detail}=current()
 file.accept={PDF:'.pdf',EXDF:'.exdf',DOCX:'.docx',Markdown:'.md,.markdown'}[source]
 $('needed').textContent=file.accept.replace(',', ' or ')+' · '+(source==='Markdown'?'under 480 KB':'up to 5 MiB')+(source==='PDF'?' · up to 40 pages':'')
 $('consent-row').hidden=target==='Report'
 $('keep-row').hidden=target!=='EXDF'
 $('scope').textContent=target==='Report'?'Clear RC1 packages only. We do not request decryption keys.':source==='EXDF'?'Public, personal RC1 packages without access lists only.':'Public files only. The new EXDF will be marked public and contain a source digest.'
 if(hub&&detail){
  $('direction-note').textContent=detail
  const ext={EXDF:'exdf',PDF:'pdf',DOCX:'docx',Markdown:'md'}[source]
  $('sample').href='/assets/exdf/field-notes.'+ext
  $('sample').textContent='Download a sample .'+ext
 }
 working(false)
}
function fail(code,focus=true){
 stop();clearOutput()
 $('job-error').textContent=messages[code]||messages.INTERNAL
 $('run').textContent='Try again'
 if(focus)$('job-error').focus()
}
function pick(list){
 const f=list?.[0],n=list?.length
 reset()
 if(!f)return
 if(n!==1)return fail('LIMIT')
 const ext=f.name.includes('.')?f.name.split('.').pop().toLowerCase():''
 if(ext==='exdfref')return fail('REFERENCE')
 if(!file.accept.split(',').includes('.'+ext))return fail('TYPE')
 if(!f.size||f.size>limits.bytes||(current().source==='Markdown'&&f.size>=480000))return fail('SIZE')
 selected={file:f,extension:ext}
 $('file-state').textContent=current().source+' selected • '+new Intl.NumberFormat().format(f.size)+' bytes'
 $('chosen').hidden=false;$('remove').hidden=false
 $('choose').textContent='Choose another file'
 say(current().target==='Report'?'Ready to check.':'Confirm permission to continue.')
 working(false)
}
function report(r){
 const box=$('checks')
 for(const [title,value] of [
   ['Profile',r.profile],['Structure',r.structure],['Integrity',r.integrity],
   ['Encryption',r.encryption],['Package signature',r.signatures?.package??'NOT_ESTABLISHED'],
   ['Current signatures',typeof r.signatures==='object'?String(r.signatures.current):'NOT_ESTABLISHED'],
   ['Earlier or different version',typeof r.signatures==='object'?String(r.signatures.priorOrDifferent):'NOT_ESTABLISHED'],
   ['Signer identity','No trusted key registry'],['Source',r.provenance],['Revocation','Not checked']
 ]){
  const row=node('div');row.append(node('dt',title),node('dd',value.replaceAll('_',' ')));box.append(row)
 }
 own('report-download',JSON.stringify(r,null,2)+'\n','application/json','exdf-checks.json')
}
function renderContent(title,blocks){
 const page=$('preview')
 page.append(node('h3',title))
 for(const b of blocks){
  if(b.type==='table'){
   const table=node('table')
   if(b.caption)table.append(node('caption',b.caption))
   const head=node('thead'),row=node('tr'),body=node('tbody')
   for(const v of b.headers){const c=node('th',v);c.scope='col';row.append(c)}
   head.append(row)
   for(const cols of b.rows){const tr=node('tr');for(const v of cols)tr.append(node('td',v));body.append(tr)}
   table.append(head,body);page.append(table)
  }else if(b.type==='list'){
   const list=node(b.ordered?'ol':'ul')
   for(const item of b.items)list.append(node('li',item))
   page.append(list)
  }else if(b.type==='code_block'){page.append(node('pre',b.code))}
  else page.append(node(b.type==='heading'?'h'+Math.min(6,b.level+3):b.type==='blockquote'?'blockquote':b.type==='hr'?'hr':'p',b.text))
 }
}
function finish(r,target){
 stop()
 if(!r.ok)fail(r.code,false)
 $('results').hidden=false
 const title=$('result-title')
 title.textContent=!r.ok?'Unable to complete':target==='Report'?'Package checks passed':target==='Viewer'?'Read-only view':target+' ready'
 if(r.report)report(r.report)
 if(r.ok){
   if(r.content)renderContent(r.title,r.content)
   if(r.bytes){
     const mime={pdf:'application/pdf',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',md:'text/markdown;charset=utf-8',exdf:'application/octet-stream'}
     own('result-download',r.bytes,mime[r.extension],'converted.'+r.extension)
     $('result-download').textContent='Download '+target+' · '+new Intl.NumberFormat().format(r.bytes.length)+' bytes'
   }
   const tips=[...r.warnings||[]]
   if(target==='EXDF')tips.unshift(r.embedded?'The full original is included. Review hidden content before sharing.':'The original file remains on your device. It is excluded from this package.')
   for(const tip of tips)$('warnings').append(node('li',tip))
   $('after-open').hidden=false
   say('Complete. Clear this file when you finish.')
 }
 if(!r.ok)$('job-error').focus()
 else title.focus()
}
async function run(){
 if(busy||!selected||$('run').disabled)return
 clearOutput()
 const generation=++epoch
 const {source,target}=current()
 const {file:f,extension}=selected
 working(true)
 say('Reading file on this device…')
 timeout=setTimeout(()=>{if(generation===epoch)fail('TIMEOUT')},30000)
 try{
  const bytes=new Uint8Array(await f.arrayBuffer())
  if(generation!==epoch)return
  worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'})
  worker.onmessage=({data})=>{
   if(generation!==epoch)return
   if(data.stage)say(data.stage+'…')
   if(data.result)finish(data.result,target)
  }
  worker.onerror=e=>{e.preventDefault();if(generation===epoch)fail('INTERNAL')}
  worker.onmessageerror=()=>{if(generation===epoch)fail('INTERNAL')}
  worker.postMessage({job:'process',payload:{bytes,source,target,extension,permission:$('consent').checked,embedOriginal:$('keep').checked}},[bytes.buffer])
 }catch{if(generation===epoch)fail('INTERNAL')}
}
$('choose').addEventListener('click',()=>file.click())
file.addEventListener('change',()=>pick(Array.from(file.files)))
$('remove').addEventListener('click',()=>{reset();say('File and results cleared.');$('choose').focus()})
$('cancel').addEventListener('click',()=>{stop();clearOutput();say('Cancelled. You can try again or clear the file.');$('run').focus()})
$('run').addEventListener('click',run)
$('consent').addEventListener('change',()=>{clearOutput();working(false);say($('consent').checked?'Ready.':'Confirm permission to continue.')})
$('keep').addEventListener('change',clearOutput)
hub?.addEventListener('change',reset)
const drop=$('drop')
for(const e of ['dragenter','dragover','dragleave','drop'])document.addEventListener(e,event=>{
 if(!event.dataTransfer?.types.includes('Files'))return
 event.preventDefault()
 drop.classList.toggle('over',!busy&&['dragover','dragenter'].includes(e)&&drop.contains(event.target))
 if(e==='drop'&&!busy&&drop.contains(event.target))pick(Array.from(event.dataTransfer.files))
})
addEventListener('pagehide',reset)
reset()
$('choose').disabled=false
$('boot').hidden=true
