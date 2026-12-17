const cut=s=>s.replace(/[.?!।\s]+$/u,'')
export function writeEdition(d,i,source,day){
 const {h,topic:t,place:p,alt:a,question:q,lead:l,detail:b,context:c,people:m,close:e}=d
 const report=[l,b,c,m,e],facts=report.filter(Boolean)
 const by='വിവരങ്ങൾക്ക് കടപ്പാട് · '+source
 const title=[
 h,p+' · '+a,t+' സംബന്ധിച്ച് അറിയേണ്ടത്',a+' | പ്രധാന കണക്കുകളും വിവരങ്ങളും',q,t+' · ഇതുവരെയുള്ള വിവരം',
 a,t+' ലളിതമായി',p+' · '+h,t+' · മനുഷ്യരുടെ വശം',t+' · റിപ്പോർട്ടിൽ പറയുന്നത്',t+' · ഘട്ടംഘട്ടമായി',p+' · പശ്ചാത്തലം ഇങ്ങനെ',t+' · '+day,q+' — '+t,a+' | '+p,t+' എന്ന വാർത്തയ്ക്കു പിന്നിൽ',t+' ഒറ്റനോട്ടത്തിൽ',source+' റിപ്പോർട്ട് ചെയ്യുന്നത് · '+h,t+' · വായനക്കാർ അറിയേണ്ട കാര്യങ്ങൾ'
 ][i]
 const tagged=(name,s)=>s?name+'\n'+s:''
 const seq=(...args)=>args.filter(Boolean).join('\n\n')
 const nums=facts.filter(s=>/\d/.test(s)),other=facts.filter(s=>!nums.includes(s))
 const list=(arr)=>arr.filter(Boolean).map((s,j)=>(j+1)+'. '+s).join('\n\n')
 const content=[
 seq(l,b,c,m,e),
 seq(m,l,tagged('പ്രദേശത്തെ വിവരം',b),c,e),
 seq(l,tagged('പ്രധാന വിവരം',b),tagged('ആരൊക്കെ ഉൾപ്പെടുന്നു?',m),c,tagged('കൂടുതൽ അറിയാൻ',e)),
 seq(...nums,tagged(nums.length?'പശ്ചാത്തലം':'പ്രധാന വിവരം',other[0]),...other.slice(1)),
 seq(tagged('എന്താണ് വാർത്ത?',l),tagged('വിശദാംശങ്ങൾ എന്തൊക്കെ?',b),tagged('പശ്ചാത്തലം എന്താണ്?',c),m,tagged('മറ്റെന്താണ് അറിയാനുള്ളത്?',e)),
 seq(l,tagged('ഇതുവരെയുള്ള ചിത്രം',c),b,tagged('ശ്രദ്ധിക്കേണ്ടത്',e),m),
 seq(l,'• '+[b,m,c,e].filter(Boolean).join('\n\n• ')),
 seq(tagged('ആദ്യം പശ്ചാത്തലം',c),tagged('വാർത്തയിലേക്ക്',l),b,tagged('ഓർത്തുവെക്കാം',m),e),
 seq(tagged(p,l),b,m,tagged('വിശദമായി',c),e),
 seq(m,c,l,b,tagged('വാർത്തയുടെ മറുവശം',e)),
 seq(by,tagged('റിപ്പോർട്ടിലെ മുഖ്യവിവരം',l),b,tagged('പശ്ചാത്തലം',c),m,e),
 list([c,l,b,m,e]),
 seq(c,tagged('വാർത്ത',l),b,tagged('ബന്ധപ്പെട്ടവർ',m),e),
 seq(tagged('റിപ്പോർട്ട് തീയതി · '+day,l),b,tagged('കൂടുതൽ വിവരങ്ങൾ',e),c,m),
 seq(tagged('ആരൊക്കെ ഉൾപ്പെടുന്നു?',m),tagged('എന്താണ് സംഭവിച്ചത്?',l),b,tagged('എന്താണ് പശ്ചാത്തലം?',c),e),
 seq(l,m,tagged('സന്ദർഭം',c),b,e),
 seq(c,m,b,l,e),
 seq(tagged('വിഷയം',l),tagged('വിശദാംശം',b),tagged('പശ്ചാത്തലം',c),tagged('പങ്കാളികൾ',m),tagged('ശ്രദ്ധിക്കുക',e)),
 seq(by,l,tagged('വിശദാംശങ്ങൾ',b),m,tagged('പശ്ചാത്തലം',c),e),
 seq(m,tagged('എന്താണ് അറിയേണ്ടത്?',l),c,b,tagged('കൂടുതൽ വിവരം',e))
 ][i]
 return {h:title,b:content}
}
export function forDesk(s,i){
 const {h,b}=writeEdition(s.copy,i,s.source,s.date)
 return {...s,h,b}
}
