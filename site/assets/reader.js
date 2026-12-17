const {root,story,view}=document.body.dataset
const key='saved-'+root
const read=()=>new Set(JSON.parse(localStorage.getItem(key)||'[]'))
const $=s=>document.querySelector(s)
if(story){
 const update=()=>$('#save').textContent=read().has(story)?'സൂക്ഷിച്ചു ✓':'സൂക്ഷിക്കുക'
 update()
 $('#save').onclick=()=>{const ids=read();if(!ids.delete(story))ids.add(story);localStorage.setItem(key,JSON.stringify([...ids]));update()}
 $('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);$('#copy').textContent='പകർത്തി ✓'}catch{prompt('ലിങ്ക്',location.href)}}
 $('#size').onclick=()=>$('#size').textContent=$('.prose').classList.toggle('large')?'അ −':'അ +'
}
if(view==='saved'){
 const ids=read()
 for(const a of document.querySelectorAll('[data-id]'))if(!ids.has(a.dataset.id))a.remove()
 $('#none').hidden=Boolean($('.tile'))
}

if(!view){
 const params=new URLSearchParams(location.search),q=(params.get('q')||'').trim().normalize().toLowerCase(),cat=params.get('cat')
 if(q||cat){
 document.querySelector('input').value=q
 const digest=document.querySelector('#latest')
 if(cat)for(const region of digest.querySelectorAll('[data-region]'))if(region.dataset.region!==cat)region.remove()
 if(q)for(const link of digest.querySelectorAll('a'))if(!link.textContent.normalize().toLowerCase().includes(q))link.remove()
 for(const group of digest.querySelectorAll('[data-region]'))if(!group.querySelector('a'))group.remove()
 if(!digest.querySelector('a'))digest.remove()
 const heading=Array.from(document.querySelectorAll('main>.strap')).pop()
 let count=0
 for(const a of document.querySelectorAll('.tile')){
 const ok=(!cat||cat===a.dataset.category)&&(!q||a.textContent.normalize().toLowerCase().includes(q))
 a.hidden=!ok
 if(ok)a.className='tile t'+count++
 }
 count+=digest.querySelectorAll('a').length
 if(heading)heading.textContent=count?'വാർത്തകൾ · '+count:'വാർത്തകളൊന്നും കണ്ടെത്തിയില്ല'
 for(const a of document.querySelectorAll('nav a')){a.removeAttribute('aria-current');if(cat&&new URL(a.href).searchParams.get('cat')===cat)a.setAttribute('aria-current','page')}
 }
}
