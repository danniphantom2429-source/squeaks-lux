let listMode=false;
const basket=[];
try{
 const saved=JSON.parse(localStorage.getItem('nv-lista')||'[]');
 if(Array.isArray(saved))basket.push(...saved.filter(i=>i&&typeof i.name==='string'&&Number.isInteger(i.qty)&&i.qty>=1&&i.qty<=999));
}catch{}

function pageCount(text,total){
 if(!Number.isInteger(total)||total<1||total>9999)return null;
 if(!text.trim())return total;
 const parts=text.replace(/[–—]/g,'-').split(','),pages=new Set();
 for(const part of parts){
 const match=/^\s*(\d+)(?:\s*-\s*(\d+))?\s*$/.exec(part);if(!match)return null;
 const first=Number(match[1]),last=Number(match[2]??first);
 if(first<1||last>total||first>last)return null;
 for(let p=first;p<=last;p++)pages.add(p);
 }return pages.size;
}
function pendingItems(){return basket.filter(i=>!i.owned)}
function showListMessage(){
 statusText.textContent='';const pending=pendingItems(),prefs=document.querySelector('#listPreferences');
 copy.disabled=!pending.length||!prefs.checkValidity();
 if(!prefs.checkValidity()){message.textContent='Revisa el presupuesto: usa un importe entre $1 y $100,000, con hasta dos decimales.';return}
 if(!pending.length){message.textContent=basket.length?'Ya marcaste todos los artículos como comprados. Desmarca alguno para consultar.':'Agrega artículos para preparar tu consulta.';return}
 const budget=document.querySelector('#budget').value;
 const pickup=document.querySelector('#pickup').value;
 const notes=document.querySelector('#listNotes').value.trim();
 message.textContent='Hola, '+businessName()+'. Quisiera cotizar estos artículos y confirmar existencias:\n'+pending.map(i=>'• '+i.qty+' × '+i.name).join('\n')+
 (budget?'\nMi presupuesto máximo es $'+Number(budget).toFixed(2)+' MXN.':'')+
 '\nSi falta algún artículo: '+document.querySelector('#alternatives').selectedOptions[0].textContent+'.'+
 (pickup?'\nMe gustaría recoger el '+pickup.split('-').reverse().join('/')+'. ¿Sería posible?':'\n¿Cuándo podría recogerlos?')+
 (notes?'\nDetalles: '+notes:'')+'\nPor favor confirmen el total y cualquier faltante antes de preparar el pedido.';
}
function selectService(list){
 listMode=list;document.querySelector('#printPanel').hidden=list;document.querySelector('#listPanel').hidden=!list;
 document.querySelector('#prints').setAttribute('aria-pressed',String(!list));document.querySelector('#supplies').setAttribute('aria-pressed',String(list));
 message.style.whiteSpace='pre-line';render();
}
document.querySelector('#prints').onclick=()=>selectService(false);document.querySelector('#supplies').onclick=()=>selectService(true);
function drawList(){
 const ul=document.querySelector('#lines');ul.replaceChildren();
 basket.forEach((item,index)=>{const li=document.createElement('li'),button=document.createElement('button');const label=document.createElement('label'),check=document.createElement('input'),text=document.createElement('span');check.type='checkbox';check.checked=!!item.owned;check.setAttribute('aria-label','Ya tengo '+item.name);check.onchange=()=>{item.owned=check.checked;drawList()};text.textContent=item.qty+' × '+item.name;label.append(check,text);li.append(label);li.classList.toggle('owned',!!item.owned);button.textContent='Quitar';button.setAttribute('aria-label','Quitar '+item.name);button.onclick=()=>{basket.splice(index,1);if(editing===index){editing=null;document.querySelector('#addItem').reset();document.querySelector('#addItem button').textContent='Agregar a mi lista'}else if(editing>index)editing--;drawList()};li.append(button);const edit=document.createElement('button');edit.textContent='Editar';edit.onclick=()=>{document.querySelector('#item').value=item.name;document.querySelector('#qty').value=item.qty;editing=index;document.querySelector('#addItem button').textContent='Guardar cambio';document.querySelector('#item').focus()};li.append(edit);ul.append(li)});
 document.querySelector('#listSummary').textContent=pendingItems().length+' de '+basket.length+' artículos por consultar. Marca la casilla si ya lo tienes.';
 try{localStorage.setItem('nv-lista',JSON.stringify(basket));document.querySelector('#listStorage').textContent='Lista guardada en este navegador.'}catch{document.querySelector('#listStorage').textContent='No se pudo guardar la lista. Copia el mensaje antes de cerrar.'}
 if(listMode){showListMessage();updateLinks()}

}
document.querySelector('#addItem').onsubmit=e=>{
 e.preventDefault();const input=document.querySelector('#item'),qty=document.querySelector('#qty'),name=input.value.trim();if(!name){input.focus();return}
 if(!e.target.checkValidity())return;
 const line={name,qty:qty.valueAsNumber,owned:editing===null?false:!!basket[editing].owned};
 if(editing===null)basket.push(line);else basket[editing]=line;
 editing=null;document.querySelector('#addItem button').textContent='Agregar a mi lista';input.value='';qty.value='1';drawList();input.focus();
};

let editing=null;
const grade=document.querySelector('#grade');
function loadSchoolLists(){
 const lists=(Array.isArray(businessConfig.listasEscolares)?businessConfig.listasEscolares:[]).filter(list=>
  list&&typeof list.escuela==='string'&&list.grado&&Array.isArray(list.articulos)&&list.articulos.length&&
  list.articulos.every(a=>a&&typeof a.nombre==='string'&&a.nombre.trim()&&Number.isInteger(a.cantidad)&&a.cantidad>=1&&a.cantidad<=999));
 grade.replaceChildren(...lists.map((list,k)=>new Option(list.escuela+' · '+list.grado,k)));
 document.querySelector('#templates').hidden=!lists.length;
 document.querySelector('#applyGrade').onclick=()=>{
  const list=lists[grade.value];if(!list)return;
  for(const a of list.articulos){
   const line=basket.find(i=>i.name===a.nombre);if(line)line.qty=Math.max(line.qty,a.cantidad);else basket.push({name:a.nombre,qty:a.cantidad});
  }drawList();
 };
}
drawList();

function parseSupplyLines(text){
 const rows=text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 if(!rows.length||rows.length>100)throw new Error('Pega entre 1 y 100 artículos.');
 return rows.map((row,index)=>{
  const match=/^(\d+)\s*[x×]\s*(.+)$/i.exec(row);
  const qty=match?Number(match[1]):1,name=(match?match[2]:row).trim();
  if(!Number.isInteger(qty)||qty<1||qty>999||name.length>120)throw new Error('Revisa el renglón '+(index+1)+': máximo 999 piezas y 120 caracteres.');
  return {name,qty,owned:false};
 });
}
document.querySelector('#addBulk').onclick=()=>{
 const input=document.querySelector('#bulkItems'),status=document.querySelector('#bulkStatus');
 try{const lines=parseSupplyLines(input.value);basket.push(...lines);drawList();input.value='';status.textContent=lines.length+' artículos agregados. Revisa cantidades y nombres.'}catch(error){status.textContent=error.message}
};
const preferenceIds=['budget','alternatives','pickup','listNotes'];
try{
 const saved=JSON.parse(localStorage.getItem('nv-lista-preferencias')||'{}');
 for(const id of preferenceIds)if(typeof saved?.[id]==='string')document.getElementById(id).value=saved[id].slice(0,300);
 if(!document.querySelector('#alternatives').value)document.querySelector('#alternatives').value='consultar';
}catch{}
document.querySelector('#listPreferences').onsubmit=e=>e.preventDefault();
document.querySelector('#listPreferences').oninput=()=>{
 try{localStorage.setItem('nv-lista-preferencias',JSON.stringify(Object.fromEntries(preferenceIds.map(id=>[id,document.getElementById(id).value]))))}catch{document.querySelector('#listStorage').textContent='No se pudieron guardar las preferencias. Copia el mensaje antes de cerrar.'}
 if(listMode)render();
};
