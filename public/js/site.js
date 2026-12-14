// Pesquisa instantânea + filtro por categoria (sem bibliotecas).
(function () {
  var norm = function (s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  };
  var esc = function (s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  var box = document.querySelector('[data-searchbox]');
  var input = box ? box.querySelector('[data-search]') : null;
  var list = box ? box.querySelector('.suggestions') : null;
  var clearBtn = box ? box.querySelector('[data-clear]') : null;
  var chips = Array.prototype.slice.call(document.querySelectorAll('[data-filter]'));
  var cards = Array.prototype.slice.call(document.querySelectorAll('[data-product]'));
  var countEl = document.querySelector('[data-result-count]');
  var emptyEl = document.querySelector('[data-empty]');
  var filter = 'todos';
  var index = null, indexPromise = null, active = -1, current = [];

  function tokens(q) { return norm(q).trim().split(/\s+/).filter(Boolean); }

  function apply() {
    if (!cards.length) return;
    var ts = tokens(input ? input.value : '');
    var shown = 0;
    cards.forEach(function (card) {
      var text = card.dataset.searchText || '';
      var cats = (card.dataset.categories || '').split(' ');
      var ok = (filter === 'todos' || cats.indexOf(filter) !== -1) &&
        ts.every(function (t) { return text.indexOf(t) !== -1; });
      card.style.display = ok ? '' : 'none';
      if (ok) shown++;
    });
    if (countEl) {
      countEl.textContent = shown === cards.length
        ? cards.length + ' produtos'
        : shown + (shown === 1 ? ' produto encontrado' : ' produtos encontrados');
    }
    if (emptyEl) emptyEl.hidden = shown !== 0;
  }

  function syncUrl() {
    if (!cards.length || !window.history || !history.replaceState) return;
    var params = new URLSearchParams(location.search);
    var q = input ? input.value.trim() : '';
    if (q) params.set('q', q); else params.delete('q');
    if (filter !== 'todos') params.set('cat', filter); else params.delete('cat');
    var qs = params.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
  }

  function loadIndex() {
    if (index) return Promise.resolve(index);
    if (!indexPromise) {
      indexPromise = fetch('/search-index.json')
        .then(function (r) { return r.json(); })
        .then(function (data) {
          index = data.map(function (p) {
            p._n = norm(p.n); p._b = norm(p.b); p._c = norm(p.c);
            p._words = p._n.split(/[^a-z0-9]+/).filter(Boolean);
            return p;
          });
          return index;
        })
        .catch(function () { index = []; return index; });
    }
    return indexPromise;
  }

  function score(p, ts, q) {
    var s = 0;
    for (var i = 0; i < ts.length; i++) {
      var t = ts[i];
      if (p.k.indexOf(t) === -1) return -1;
      if (p._n.indexOf(t) === 0) s += 100;
      else if (p._words.some(function (w) { return w.indexOf(t) === 0; })) s += 70;
      else if (p._b.indexOf(t) === 0) s += 60;
      else if (p._n.indexOf(t) !== -1) s += 40;
      else if (p._c.indexOf(t) !== -1) s += 25;
      else s += 10;
    }
    if (p._n.indexOf(q) === 0) s += 50;
    return s;
  }

  function closeList() {
    if (!list) return;
    list.hidden = true; list.innerHTML = ''; active = -1; current = [];
    if (input) { input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); }
  }

  function render() {
    var q = norm(input.value).trim();
    if (clearBtn) clearBtn.hidden = !input.value;
    if (q.length < 2) { closeList(); return; }
    loadIndex().then(function (data) {
      if (norm(input.value).trim() !== q) return; // já escreveu outra coisa
      var ts = tokens(q);
      current = data
        .map(function (p) { return { p: p, s: score(p, ts, q) }; })
        .filter(function (r) { return r.s >= 0; })
        .sort(function (a, b) { return b.s - a.s || a.p.n.length - b.p.n.length; })
        .slice(0, 8)
        .map(function (r) { return r.p; });
      active = -1;
      if (!current.length) {
        list.innerHTML = '<div class="suggestion-none">Sem sugestões para “' + esc(input.value.trim()) +
          '”. Carregue Enter para ver o catálogo ou peça no WhatsApp.</div>';
      } else {
        list.innerHTML = current.map(function (p, i) {
          return '<a class="suggestion" role="option" id="sug-' + i + '" aria-selected="false" href="/produto/' + p.s + '/">' +
            '<img src="' + esc(p.i) + '" alt="" loading="lazy">' +
            '<span class="suggestion-text"><strong>' + esc(p.n) + '</strong>' +
            '<small>' + esc(p.c) + '</small></span>' +
            '<span class="suggestion-price">' + esc(p.p) + '</span></a>';
        }).join('');
      }
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
    });
  }

  function setActive(i) {
    var items = list.querySelectorAll('.suggestion');
    if (!items.length) return;
    active = (i + items.length) % items.length;
    items.forEach(function (el, j) {
      el.classList.toggle('active', j === active);
      el.setAttribute('aria-selected', j === active ? 'true' : 'false');
    });
    input.setAttribute('aria-activedescendant', 'sug-' + active);
    items[active].scrollIntoView({ block: 'nearest' });
  }

  if (input) {
    var params = new URLSearchParams(location.search);
    if (cards.length && params.get('q')) input.value = params.get('q');
    if (cards.length && params.get('cat')) {
      var wanted = params.get('cat');
      chips.forEach(function (chip) {
        var on = chip.dataset.filter === wanted;
        chip.classList.toggle('active', on);
        if (on) filter = wanted;
      });
    }
    input.addEventListener('focus', function () { loadIndex(); if (input.value.trim().length >= 2) render(); });
    input.addEventListener('input', function () { render(); apply(); syncUrl(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); if (list.hidden) render(); else setActive(active + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
      else if (e.key === 'Escape') { closeList(); }
      else if (e.key === 'Enter') {
        var items = list.querySelectorAll('.suggestion');
        if (active >= 0 && items[active]) { e.preventDefault(); location.href = items[active].href; }
        else if (!cards.length && input.value.trim()) {
          e.preventDefault();
          location.href = '/catalogo/?q=' + encodeURIComponent(input.value.trim());
        } else { closeList(); }
      }
    });
    document.addEventListener('click', function (e) {
      if (box && !box.contains(e.target)) closeList();
    });
    if (clearBtn) clearBtn.addEventListener('click', function () {
      input.value = ''; clearBtn.hidden = true; closeList(); apply(); syncUrl(); input.focus();
    });
  }

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      chips.forEach(function (c) { c.classList.remove('active'); });
      chip.classList.add('active');
      filter = chip.dataset.filter;
      apply(); syncUrl();
    });
  });

  apply();
})();

// Carrinho com encomenda pelo WhatsApp.
(function(){
  var KEY='vitaminar-cart-v1';
  var money=function(n){return Number(n||0).toLocaleString('pt-PT')+' Kz';};
  var esc=function(s){return String(s||'').replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
  function load(){try{return JSON.parse(localStorage.getItem(KEY)||'[]');}catch(e){return[];}}
  function save(c){localStorage.setItem(KEY,JSON.stringify(c));render();}
  var drawer=document.querySelector('[data-cart-drawer]'),overlay=document.querySelector('[data-cart-overlay]');
  function open(){if(drawer){drawer.hidden=false;overlay.hidden=false;render();}}
  function close(){if(drawer){drawer.hidden=true;overlay.hidden=true;}}
  function render(){
    var cart=load(),count=cart.reduce(function(a,i){return a+i.qty;},0),total=cart.reduce(function(a,i){return a+i.qty*i.price;},0),unknown=cart.some(function(i){return !i.price;});
    document.querySelectorAll('[data-cart-count]').forEach(function(e){e.textContent=count;});
    var box=document.querySelector('[data-cart-items]'),sum=document.querySelector('[data-cart-summary]'),checkout=document.querySelector('[data-cart-checkout]');
    if(!box)return;
    if(!cart.length){box.innerHTML='<p class="muted">O carrinho está vazio. Adicione produtos do catálogo.</p>';sum.innerHTML='';checkout.href='https://wa.me/351929227383?text='+encodeURIComponent('Olá Vitaminar+, quero fazer uma encomenda.');return;}
    box.innerHTML=cart.map(function(i){return '<div class="cart-item"><img src="'+esc(i.image)+'" alt=""><div><strong>'+esc(i.name)+'</strong><div class="muted">'+(i.price?money(i.price):'Confirmar preço')+'</div><div class="qty"><button type="button" data-dec="'+esc(i.slug)+'">−</button><span>'+i.qty+'</span><button type="button" data-inc="'+esc(i.slug)+'">+</button><button type="button" data-remove="'+esc(i.slug)+'">Remover</button></div></div><strong>'+(i.price?money(i.price*i.qty):'—')+'</strong></div>';}).join('');
    sum.innerHTML='<div><span>Subtotal</span><strong>'+money(total)+(unknown?' + confirmar':'')+'</strong></div><div><span>50% para confirmar</span><strong>'+money(Math.round(total/2))+(unknown?' + confirmar':'')+'</strong></div><div><span>Entrega em Luanda</span><strong>A confirmar</strong></div>';
    var lines=['Olá Vitaminar+, quero encomendar:',''].concat(cart.map(function(i){return '• '+i.qty+' × '+i.name+' — '+(i.price?money(i.price*i.qty):'confirmar preço');}));
    lines.push('','Subtotal: '+money(total)+(unknown?' (mais itens a confirmar)':''),'50% para confirmar: '+money(Math.round(total/2)),'Zona de entrega em Luanda: ','Pode confirmar disponibilidade, taxa de entrega e prazo?');
    checkout.href='https://wa.me/351929227383?text='+encodeURIComponent(lines.join('\n'));
  }
  document.addEventListener('click',function(e){
    var add=e.target.closest('[data-add-cart]');
    if(add){var cart=load(),item=cart.find(function(i){return i.slug===add.dataset.slug;});if(item)item.qty++;else cart.push({slug:add.dataset.slug,name:add.dataset.name,price:Number(add.dataset.price||0),image:add.dataset.image,qty:1});save(cart);open();return;}
    if(e.target.closest('[data-cart-open]'))open();
    if(e.target.closest('[data-cart-close]')||e.target===overlay)close();
    var inc=e.target.closest('[data-inc]'),dec=e.target.closest('[data-dec]'),rem=e.target.closest('[data-remove]');
    if(inc||dec||rem){var cart2=load(),slug=(inc||dec||rem).dataset.inc||(inc||dec||rem).dataset.dec||(inc||dec||rem).dataset.remove;cart2=cart2.map(function(i){if(i.slug===slug)i.qty+=inc?1:dec?-1:0;return i;}).filter(function(i){return i.qty>0&&!(rem&&i.slug===slug);});save(cart2);}
    if(e.target.closest('[data-cart-clear]'))save([]);
  });
  render();
})();
