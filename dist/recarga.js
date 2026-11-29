const form=document.querySelector('#recarga');
const review=document.querySelector('#review');
form.addEventListener('submit',event=>{
  event.preventDefault();
  const {carrier,phone,amount}=form.elements;
  const digits=phone.value;
  document.querySelector('#number').textContent=digits.slice(0,2)+' '+digits.slice(2,6)+' '+digits.slice(6);
  document.querySelector('#detail').textContent=carrier.value+' · $'+amount.value+' MXN';
  const message='Hola, Papelería NV. Quiero solicitar una recarga de $'+amount.value+' MXN para '+carrier.value+' al '+digits+'. ¿Me confirman disponibilidad y cómo puedo pagar?';
  document.querySelector('#send').href='https://wa.me/525510164690?text='+encodeURIComponent(message);
  form.hidden=true;review.hidden=false;document.querySelector('#send').focus();
});
document.querySelector('#edit').onclick=()=>{
  review.hidden=true;form.hidden=false;form.elements.phone.focus();
};
