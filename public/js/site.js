const search=document.querySelector('[data-search]');
const chips=[...document.querySelectorAll('[data-filter]')];
const cards=[...document.querySelectorAll('[data-product]')];
let filter='todos';
function apply(){
  const q=(search?.value||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  cards.forEach(card=>{
    const text=card.dataset.searchText||'';
    const cats=(card.dataset.categories||'').split(' ');
    card.style.display=((filter==='todos'||cats.includes(filter))&&text.includes(q))?'':'none';
  });
}
search?.addEventListener('input',apply);
chips.forEach(chip=>chip.addEventListener('click',()=>{
  chips.forEach(c=>c.classList.remove('active'));chip.classList.add('active');filter=chip.dataset.filter;apply();
}));
