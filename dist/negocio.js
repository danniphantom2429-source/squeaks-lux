let businessConfig={whatsapp:'525510164690'};
const businessName=()=>businessConfig.nombre?.trim()||'Papelería NV';
function currentRate(date,days=90){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return false;
 const from=Date.parse(date+'T00:00:00Z');
 if(!Number.isFinite(from)||new Date(from).toISOString().slice(0,10)!==date)return false;
 const today=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Mexico_City'});
 const age=(Date.parse(today+'T00:00:00Z')-from)/86400000;
 return age>=0&&age<=(Number.isInteger(days)&&days>=1?days:90);
}
function updateLinks(){
 const link=document.querySelector('#wa'),estimate=document.querySelector('#estimate');
 document.querySelector('#printTicket').disabled=copy.disabled;
 estimate.textContent='';
 if(!listMode&&!copy.disabled){
 const f=form.elements,rate=businessConfig.mxnPorCaraImpresa?.[f.size.value]?.[f.ink.value];
 if(Number.isFinite(rate)&&rate>=0&&currentRate(businessConfig.actualizado,businessConfig.vigenciaDias)){
 const cost=rate*pageCount(f.range.value,f.pages.valueAsNumber)*f.sets.valueAsNumber;
 estimate.textContent='Estimado '+cost.toLocaleString('es-MX',{style:'currency',currency:'MXN'})+' · Tarifa del '+businessConfig.actualizado+'. El local confirma el total.';
 }else estimate.textContent='Precio por confirmar con la papelería.';
 }
 if(copy.disabled){link.hidden=true;link.removeAttribute('href');return}
 const number=/^[1-9]\d{7,14}$/.test(businessConfig.whatsapp)?businessConfig.whatsapp:'';
 link.hidden=false;link.href='https://wa.me/'+number+'?text='+encodeURIComponent(message.textContent);
 link.textContent=number?'Abrir WhatsApp de '+businessName():'Elegir contacto en WhatsApp';
}
async function loadBusiness(){
 try{const response=await fetch('./precios.json');if(response.ok)businessConfig=await response.json()}catch{}
 const name=businessName();
 document.title=document.title.replace('Papelería NV',()=>name);
 document.querySelector('.brand strong').firstChild.textContent=name;
 const heading=document.querySelector('.business h2'),footer=document.querySelector('footer');
 if(heading)heading.textContent='Visita '+name;
 if(footer)footer.textContent=footer.textContent.replace('Papelería NV',()=>name);
 if(!document.querySelector('#business'))return;
 loadSchoolLists();
 const dl=document.querySelector('#business');
 for(const [label,key] of [['Horario','horario'],['Teléfono','telefono'],['Formas de pago','pagos']]){
 if(!businessConfig[key]?.trim())continue;
 const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=businessConfig[key]||'Por confirmar con el local';dl.append(dt,dd)}
 if(businessConfig.servicios)document.querySelector('#services').textContent=businessConfig.servicios;

 render();
}
window.addEventListener('DOMContentLoaded',loadBusiness);
