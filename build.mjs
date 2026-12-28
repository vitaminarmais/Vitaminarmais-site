import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(root, 'dist');
const readJson = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const site = readJson('src/data/site.json');
const categories = readJson('src/data/categories.json').categories;
const products = readJson('src/data/products.json').products.filter(p => p.active !== false);
const base = (process.env.SITE_URL || site.url).replace(/\/$/, '');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = n => n ? `${Number(n).toLocaleString('pt-PT')} Kz` : 'Confirmar preço';
const catName = slug => categories.find(c => c.slug === slug)?.name || slug;
const wa = text => `${site.whatsapp}?text=${encodeURIComponent(text)}`;
const productWa = p => wa(`Olá Vitaminar+, tenho interesse em ${p.name} (${money(p.price)}). Pode confirmar disponibilidade, prazo e taxa de entrega para Luanda?`);
const normalize = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });
fs.cpSync(path.join(root, 'public'), dist, { recursive: true });
fs.cpSync(path.join(root, 'admin'), path.join(dist, 'admin'), { recursive: true });

const urls = [];
function writePage(route, html) {
  const dir = route === '/' ? dist : path.join(dist, route);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html);
  urls.push(route === '/' ? '/' : `/${route}/`);
}
function layout({ title, description, route = '/', image = '/images/hero-vitaminar.jpg', schema = '', body }) {
  const canonical = base + (route === '/' ? '/' : `/${route}/`);
  return `<!doctype html>
<html lang="pt">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="website"><meta property="og:locale" content="pt_AO">
<meta property="og:site_name" content="Vitaminar+"><meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${canonical}">
<meta property="og:image" content="${base}${image}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/css/site.css">
<script type="application/ld+json">${JSON.stringify(schema)}</script>
</head>
<body>
<div class="top">${esc(site.announcement)}</div>
<header><div class="wrap nav"><a class="logo" href="/" aria-label="Vitaminar+ — página inicial"><img src="/images/logo-simbolo-256.png" alt="" width="256" height="256" fetchpriority="high"><span class="logo-text">Vitaminar<span>+</span></span></a>
<nav><a href="/catalogo/">Catálogo</a><a href="/pronta-entrega/">Pronta entrega</a><a href="/como-encomendar/">Como encomendar</a><a href="/entregas-e-pagamento/">Entregas</a><a href="/perguntas-frequentes/">Dúvidas</a></nav>
<div class="nav-actions"><button class="btn light cart-btn" type="button" data-cart-open>🛒 Carrinho <span data-cart-count>0</span></button><a class="btn whats" href="${wa('Olá Vitaminar+, quero informações sobre um produto.')}">WhatsApp</a></div></div></header>
<main>${body}</main>
<footer><div class="wrap foot"><div><h3>Vitaminar+</h3><p>Vitaminas e suplementos selecionados para si, devidamente verificados e disponíveis para encomenda com entrega em Luanda.</p><p class="muted">Os suplementos alimentares não substituem uma alimentação variada e equilibrada nem o acompanhamento de um profissional de saúde.</p></div>
<div><h3>Comprar</h3><p><a href="/catalogo/">Catálogo</a><br><a href="/pronta-entrega/">Pronta entrega em Luanda</a><br><a href="/como-encomendar/">Como encomendar</a></p></div>
<div><h3>Contacto</h3><p><a href="${site.whatsapp}">WhatsApp</a><br><a href="${site.instagram}">Instagram @vitaminarmais</a></p></div></div></footer>
<div class="cart-overlay" data-cart-overlay hidden></div><aside class="cart-drawer" data-cart-drawer hidden aria-label="Carrinho"><div class="cart-head"><h2>O seu carrinho</h2><button type="button" data-cart-close aria-label="Fechar">×</button></div><div data-cart-items></div><div class="cart-summary" data-cart-summary></div><p class="muted">Taxa de entrega em Luanda confirmada no WhatsApp conforme a localização. Pagamento: 50% para confirmar e 50% na receção, ou 100% se preferir.</p><a class="btn whats cart-checkout" data-cart-checkout href="${site.whatsapp}" target="_blank" rel="noopener">Enviar encomenda no WhatsApp</a><button class="btn light" type="button" data-cart-clear>Limpar carrinho</button></aside><a class="btn whats float-whats" href="${wa('Olá Vitaminar+, quero informações sobre um produto.')}">Falar no WhatsApp</a>
<script src="/js/site.js" defer></script></body></html>`;
}
const orgSchema = {
  '@context': 'https://schema.org', '@type': 'Organization', name: 'Vitaminar+', url: base,
  sameAs: [site.instagram], areaServed: { '@type': 'City', name: 'Luanda' },
  contactPoint: { '@type': 'ContactPoint', contactType: 'sales', url: site.whatsapp, availableLanguage: 'Portuguese' }
};
function card(p) {
  const cats = p.categories?.length ? p.categories : [p.category];
  return `<article class="card" data-product data-categories="${cats.join(' ')}" data-search-text="${esc(normalize(`${p.name} ${p.brand} ${cats.map(catName).join(' ')} ${p.presentation || ''}`))}">
  <a href="/produto/${p.slug}/"><img src="${p.image}" alt="${esc(p.alt || p.name)}" loading="lazy"></a>
  <span class="badge ${p.availability === 'pronta-entrega' ? 'ready' : ''}">${p.availability === 'pronta-entrega' ? `Pronta entrega em Luanda${p.stock ? ` · ${p.stock} unidade` : ''}` : 'Por encomenda'}</span>
  <h3><a href="/produto/${p.slug}/">${esc(p.name)}</a></h3><p class="muted">${esc(p.shortDescription)}</p>
  <div class="price">${money(p.price)}</div><button class="btn" type="button" data-add-cart data-slug="${p.slug}" data-name="${esc(p.name)}" data-price="${p.price||0}" data-image="${p.image}">Adicionar ao carrinho</button><a class="btn whats" href="${productWa(p)}">Encomendar no WhatsApp</a></article>`;
}
function searchBox(id, placeholder = 'Pesquisar: magnésio, ómega, probiótico…') {
  return `<div class="searchbox" data-searchbox><label class="sr-only" for="${id}">Pesquisar produtos</label><span class="search-icon" aria-hidden="true">⌕</span><input id="${id}" class="search" data-search type="search" placeholder="${placeholder}" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="${id}-list" aria-autocomplete="list"><button class="search-clear" data-clear type="button" aria-label="Limpar pesquisa" hidden>×</button><div class="suggestions" id="${id}-list" role="listbox" aria-label="Sugestões de produtos" hidden></div></div>`;
}
const featured = products.filter(p => p.featured);
const ready = products.filter(p => p.availability === 'pronta-entrega');
writePage('/', layout({
  title: 'Vitaminar+ | Vitaminas e suplementos em Luanda, Angola',
  description: 'Comprar vitaminas e suplementos genuínos em Luanda: magnésio, ómega-3, probióticos e saúde feminina, selecionados com critério, devidamente verificados e disponíveis para encomenda.',
  schema: [orgSchema, { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Vitaminar+', url: base, inLanguage: 'pt-AO' }],
  body: `<section class="hero"><div class="wrap hero-grid"><div><div class="eyebrow">Vitaminas e suplementos em Angola</div>
  <h1>Suplementos genuínos, selecionados com critério, para Luanda.</h1>
  <p class="lead">Vitaminas e suplementos selecionados para si. Veja o preço, adicione ao carrinho e encomende para receber em Luanda.</p>
  ${searchBox('pesquisa-inicio')}<p class="search-hint">Escreva 3 letras e escolha: “mag”, “ome”, “prob”, “colag”…</p>
  <div class="actions"><a class="btn" href="/catalogo/">Ver catálogo</a><a class="btn light" href="/pronta-entrega/">Pronta entrega em Luanda</a></div></div>
  <div class="hero-card"><img class="hero-img" src="/images/hero-vitaminar.jpg" alt="Produtos reais do catálogo Vitaminar+: magnésio, ómega-3, probiótico, onagra e multivitamínico"><div class="hero-badge">${products.length} produtos no catálogo</div><h3>Veja antes de encomendar</h3><p class="muted">Foto, preço e quantidade de cada produto, para escolher com calma.</p></div></div>
  <div class="wrap trustbar" aria-label="Sinais de confiança">
  <div><strong>✓ Verificados</strong><span>Selecionados com critério e devidamente verificados</span></div>
  <div><strong>✓ Entrega em Luanda</strong><span>Taxa conforme a localização, confirmada antes da encomenda</span></div>
  <div><strong>✓ Pagamento 50% / 50%</strong><span>50% para confirmar e 50% na receção, ou 100% se preferir</span></div>
  <div><strong>✓ Apoio no WhatsApp</strong><span>Confirme disponibilidade, prazo e apresentação antes de pagar</span></div></div></section>
  <section><div class="wrap"><div class="eyebrow">Categorias</div><h2>Encontre por objetivo</h2><p class="lead">Categorias mais claras para chegar depressa ao que procura — ou pesquise por 3 letras no topo da página.</p><div class="grid">
  ${categories.map(c => ({...c,n:products.filter(p=>(p.categories||[p.category]).includes(c.slug)).length})).filter(c=>c.n>1).sort((a,b)=>b.n-a.n).slice(0,16).map(c => `<a class="card cat" href="/categoria/${c.slug}/"><span class="badge">${c.n} produtos</span><h3>${esc(c.name)}</h3><p class="muted">${esc(c.description)}</p><strong>Ver produtos →</strong></a>`).join('')}
  </div></div></section>
  <section class="alt"><div class="wrap"><div class="eyebrow">Destaques</div><h2>Produtos em destaque</h2><div class="grid">${featured.map(card).join('')}</div></div></section>
  <section><div class="wrap"><div class="eyebrow">Como funciona</div><h2>Encomendar é simples</h2><div class="grid steps">
  <div class="card step"><h3>Escolha o produto</h3><p class="muted">Veja o catálogo ou peça ajuda no WhatsApp.</p></div>
  <div class="card step"><h3>Confirme os detalhes</h3><p class="muted">Confirmamos disponibilidade, preço, prazo e taxa de entrega.</p></div>
  <div class="card step"><h3>Confirme a encomenda</h3><p class="muted">50% para confirmar e 50% na receção, ou 100% no ato se preferir.</p></div>
  <div class="card step"><h3>Receba em Luanda</h3><p class="muted">Prazo habitual de ${site.deliveryTime}, salvo indicação diferente na confirmação.</p></div></div></div></section>
  <section><div class="wrap"><div class="eyebrow">Guias para Luanda</div><h2>Guias simples para escolher bem</h2><div class="grid"><a class="card cat" href="/onde-comprar-vitaminas-luanda/"><h3>Onde comprar vitaminas em Luanda</h3><p class="muted">Catálogo, prazos, pagamento e entrega.</p><strong>Ler guia →</strong></a><a class="card cat" href="/magnesio-em-luanda/"><h3>Magnésio em Luanda</h3><p class="muted">Formas e quantidade por dose.</p><strong>Ler guia →</strong></a><a class="card cat" href="/omega-3-em-angola/"><h3>Ómega-3 em Angola</h3><p class="muted">Compare EPA e DHA por dose.</p><strong>Ler guia →</strong></a><a class="card cat" href="/probiotico-feminino-luanda/"><h3>Probiótico feminino</h3><p class="muted">UFC, estirpes e dose diária.</p><strong>Ler guia →</strong></a><a class="card cat" href="/vitamina-d3-k2-luanda/"><h3>Vitamina D3 + K2</h3><p>Dose em IU e K2 MK-7.</p><strong>Ler guia →</strong></a><a class="card cat" href="/colagenio-em-luanda/"><h3>Colagénio</h3><p class="muted">Origem, dose e duração.</p><strong>Ler guia →</strong></a></div></div></section><section class="alt"><div class="wrap"><div class="eyebrow">Clientes</div><h2>O que dizem as clientes</h2><p class="lead">Clientes que já encomendaram connosco.</p><div class="grid3">
  ${['Preciso repetir a encomenda.', 'Sim, já recebi.', 'Bem recebido. Obrigado.'].map(q => `<div class="card testimonial"><div class="quote-mark" aria-hidden="true">“</div><p class="quote">${q}</p><p class="muted">Cliente Vitaminar+ · testemunho real, anonimizado e partilhado com autorização.</p></div>`).join('')}
  </div></div></section>`
}));
const categoryGuides = { 'magnesio':'/magnesio-em-luanda/', 'vitamina-d':'/vitamina-d3-k2-luanda/', 'omega-3':'/omega-3-em-angola/', 'saude-feminina':'/probiotico-feminino-luanda/', 'probioticos':'/probiotico-feminino-luanda/', 'beleza':'/colagenio-em-luanda/' };
function catalogPage(route, title, description, list, intro) {
  writePage(route, layout({ title, description, route,
    schema: { '@context': 'https://schema.org', '@type': 'ItemList', name: title, itemListElement: list.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${base}/produto/${p.slug}/`, name: p.name })) },
    body: `<section><div class="wrap"><div class="eyebrow">Vitaminar+ · Luanda</div><h1>${esc(title.split('|')[0].trim())}</h1><p class="lead">${esc(intro)}</p>${categoryGuides[route.split('/')[1]] ? `<p>Não sabe qual escolher? <a href="${categoryGuides[route.split('/')[1]]}">Veja o guia simples.</a></p>` : ''}
    ${searchBox('pesquisa-catalogo')}
    <div class="filters" role="group" aria-label="Filtrar por categoria"><button class="chip active" data-filter="todos">Todos <span>${list.length}</span></button>${categories.map(c => { const n = list.filter(p => (p.categories || [p.category]).includes(c.slug)).length; return n ? `<button class="chip" data-filter="${c.slug}">${esc(c.name)} <span>${n}</span></button>` : ''; }).join('')}</div>
    <p class="result-count" data-result-count aria-live="polite"></p>
    <div class="grid" data-grid>${list.map(card).join('') || '<p>Ainda não há produtos publicados nesta categoria. Peça disponibilidade no WhatsApp.</p>'}</div>
    <div class="empty" data-empty hidden><h3>Sem resultados</h3><p class="muted">Experimente outra palavra ou peça o produto no WhatsApp — confirmamos se conseguimos encomendar.</p><a class="btn whats" href="${wa('Olá Vitaminar+, procuro um produto que não encontrei no site.')}">Pedir no WhatsApp</a></div></div></section>` }));
}
catalogPage('catalogo', 'Catálogo de vitaminas e suplementos em Luanda | Vitaminar+', 'Catálogo de vitaminas e suplementos genuínos com preços em Kz e entrega em Luanda, Angola. Encomende pelo WhatsApp.', products, 'Escolha os seus suplementos, veja o preço em kwanzas e encomende pelo WhatsApp. Confirmamos disponibilidade, prazo e taxa de entrega em Luanda antes do pagamento.');
catalogPage('pronta-entrega', 'Pronta entrega em Luanda | Vitaminar+', 'Produtos em pronta entrega em Luanda, com stock limitado. Confirme disponibilidade e taxa de entrega pelo WhatsApp.', ready, 'Produtos já disponíveis para entrega em Luanda, em quantidades limitadas. Confirme disponibilidade antes de pagar.');
for (const c of categories) {
  const list = products.filter(p => (p.categories || [p.category]).includes(c.slug));
  catalogPage(`categoria/${c.slug}`, c.seoTitle, c.seoDescription, list, c.description);
}
for (const p of products) {
  const schema = { '@context': 'https://schema.org', '@type': 'Product', name: p.name, image: base + p.image, description: p.description, brand: { '@type': 'Brand', name: p.brand },
    offers: { '@type': 'Offer', url: `${base}/produto/${p.slug}/`, priceCurrency: 'AOA', ...(p.price ? { price: p.price } : {}), availability: p.availability === 'pronta-entrega' ? 'https://schema.org/InStock' : 'https://schema.org/PreOrder', areaServed: 'Luanda' } };
  writePage(`produto/${p.slug}`, layout({ title: `${p.name} em Luanda | Vitaminar+`, description: `${p.name}: ${p.shortDescription} Preço ${money(p.price)}, entrega em Luanda. Encomende pelo WhatsApp.`, route: `produto/${p.slug}`, image: p.image, schema,
    body: `<section><div class="wrap product-page"><img src="${p.image}" alt="${esc(p.alt || p.name)}"><div>
    <span class="badge ${p.availability === 'pronta-entrega' ? 'ready' : ''}">${p.availability === 'pronta-entrega' ? 'Pronta entrega em Luanda' : 'Por encomenda'}</span>
    <h1>${esc(p.name)}</h1><p class="lead">${esc(p.shortDescription)}</p><div class="price">${money(p.price)}</div>
    <p><strong>Apresentação:</strong> ${esc(p.presentation || 'Confirmar no WhatsApp')}<br><strong>Categoria:</strong> ${(p.categories || [p.category]).map(catName).join(', ')}<br>
    <strong>Entrega:</strong> apenas em Luanda, com taxa conforme a localização.<br><strong>Prazo:</strong> ${p.availability === 'pronta-entrega' ? 'confirmar no WhatsApp' : `habitualmente ${site.deliveryTime}`}.</p>
    <p>${esc(p.description)}</p><div class="notice">Pagamento: 50% para confirmar a encomenda e 50% na receção, ou 100% no ato da encomenda se preferir.</div>
    <div class="actions"><button class="btn" type="button" data-add-cart data-slug="${p.slug}" data-name="${esc(p.name)}" data-price="${p.price||0}" data-image="${p.image}">Adicionar ao carrinho</button><a class="btn whats" href="${productWa(p)}">Encomendar no WhatsApp</a><a class="btn light" href="/catalogo/">Voltar ao catálogo</a></div>
    </div></div></section>` }));
}
const simplePages = [
  ['como-encomendar', 'Como encomendar vitaminas em Luanda | Vitaminar+', 'Como encomendar na Vitaminar+: escolha, confirme disponibilidade e prazo, pague 50% para confirmar e receba em Luanda.', `<h1>Como encomendar</h1><div class="grid steps">
    <div class="card step"><h3>Escolha</h3><p class="muted">Veja o catálogo ou envie o nome do produto no WhatsApp.</p></div>
    <div class="card step"><h3>Confirme</h3><p class="muted">Confirmamos disponibilidade, preço final, prazo e taxa de entrega.</p></div>
    <div class="card step"><h3>Pague</h3><p class="muted">50% para confirmar a encomenda e 50% na receção, ou 100% no ato se preferir.</p></div>
    <div class="card step"><h3>Receba</h3><p class="muted">Entrega em Luanda. Prazo habitual de ${site.deliveryTime} para produtos por encomenda.</p></div></div>`],
  ['entregas-e-pagamento', 'Entregas em Luanda e pagamento | Vitaminar+', 'Entrega apenas em Luanda com taxa conforme localização. Prazo habitual de 12 a 15 dias úteis e pagamento 50%/50% ou 100% no ato.', `<h1>Entregas e pagamento</h1>
    <div class="grid3"><div class="card"><h3>Onde entregamos</h3><p>Apenas em <strong>Luanda</strong>. A taxa de entrega é adicional e calculada conforme a localização.</p></div>
    <div class="card"><h3>Prazo habitual</h3><p>Produtos por encomenda: <strong>${site.deliveryTime}</strong>, salvo indicação diferente na confirmação. Produtos em pronta entrega têm prazo confirmado no WhatsApp.</p></div>
    <div class="card"><h3>Pagamento</h3><p>Para confirmar a encomenda, pedimos 50% do valor. Os restantes 50% são pagos na receção. Se preferir, também pode liquidar o total no ato da encomenda.</p></div></div>
    <p class="notice">Os produtos são selecionados com critério, devidamente verificados e enviados para entrega em Luanda.</p>`],
  ['perguntas-frequentes', 'Perguntas frequentes | Vitaminar+', 'Respostas sobre entregas em Luanda, prazos, pagamento, produtos genuínos e como encomendar suplementos na Vitaminar+.', `<h1>Perguntas frequentes</h1><div class="faq">
    ${[['Entregam fora de Luanda?', 'Não. Neste momento entregamos apenas em Luanda, com taxa adicional conforme a localização.'],
    ['Qual é o prazo de entrega?', `Para produtos por encomenda, o prazo habitual é de ${site.deliveryTime}, salvo indicação diferente na confirmação da encomenda.`],
    ['Como é o pagamento?', '50% para confirmar a encomenda e 50% na receção, ou 100% no ato da encomenda se preferir.'],
    ['Os produtos são genuínos?', 'Sim. São selecionados com critério de qualidade e preço, devidamente verificados e enviados para entrega em Luanda.'],
    ['Posso pedir um produto que não está no catálogo?', 'Sim. Envie o nome ou uma fotografia no WhatsApp e confirmamos se conseguimos encomendar, preço e prazo.'],
    ['Os suplementos substituem tratamento médico?', 'Não. Suplementos alimentares não substituem uma alimentação equilibrada nem acompanhamento profissional. Em caso de sintomas, gravidez, amamentação ou medicação, procure orientação profissional.']]
    .map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>`]
];
for (const [route, title, description, body] of simplePages) {
  writePage(route, layout({ title, description, route, schema: orgSchema, body: `<section><div class="wrap">${body}<div class="actions"><a class="btn whats" href="${wa('Olá Vitaminar+, quero fazer uma encomenda.')}">Falar no WhatsApp</a></div></div></section>` }));
}

const seoPages = [ ['vitamina-d3-k2-luanda', 'Vitamina D3 + K2 em Luanda: como escolher | Vitaminar+', 'Comprar vitamina D3 e D3+K2 em Luanda: dose em IU, K2 MK-7, apresentação e duração do frasco, com produtos e preços em Kz na Vitaminar+.', `<h1>Vitamina D3 + K2 em Luanda: como escolher</h1><p class="lead">Antes de comprar vitamina D, compare a dose por dia, se traz K2 e quanto tempo dura a embalagem. É isso que muda o preço real — não só o número no frasco.</p><div class="grid3"><div class="card"><h3>Dose em IU por dia</h3><p>Veja quantos IU de D3 tem cada cápsula ou gota e quantas toma por dia. Doses muito altas, como 10.000 ou 50.000 IU, não são para uso diário sem orientação profissional.</p></div><div class="card"><h3>D3 sozinha ou com K2</h3><p>Muitas fórmulas juntam K2 MK-7. Confirme no rótulo a quantidade de K2 por dose, não apenas a presença no nome.</p></div><div class="card"><h3>Apresentação e duração</h3><p>Cápsulas, gotas, spray ou gomas: divida o total pela dose diária para saber quanto tempo dura e comparar o custo por mês.</p></div></div><p class="notice">Veja a <a href="/categoria/vitamina-d/">categoria Vitamina D</a> com preços em Kz e confirme disponibilidade e dose no WhatsApp antes de encomendar. Suplementos não substituem acompanhamento profissional. Se toma anticoagulantes, está grávida ou amamenta, ou tem doença renal, procure orientação antes de usar vitamina D ou K2.</p><p>Produtos selecionados com critério, devidamente verificados e disponíveis para encomenda com entrega em Luanda. Entrega apenas em Luanda, com taxa conforme a localização. Prazo habitual de 12 a 15 dias úteis. Pagamento: 50% para confirmar a encomenda e 50% na receção, ou 100% no ato da encomenda se preferir.</p>`],
  ['colagenio-em-luanda','Colagénio em Luanda: como escolher | Vitaminar+','Comprar colagénio em Luanda: marinho ou bovino, pó ou cápsulas, gramas por dose e duração da embalagem, com produtos e preços em Kz na Vitaminar+.',`<h1>Colagénio em Luanda: como escolher</h1><p class="lead">Antes de comprar colagénio, compare a origem, a quantidade por dose e quantos dias dura a embalagem. É isso que muda o preço real — não só o número de gramas no frasco.</p><div class="grid3"><div class="card"><h3>Origem: marinho, bovino ou multi</h3><p>O marinho vem de peixe; o bovino, de vaca; os “multi” juntam vários tipos. Confirme a origem no rótulo, sobretudo se evita peixe ou carne.</p></div><div class="card"><h3>Gramas por dose</h3><p>Veja quantos gramas de colagénio tem cada dose diária. Em cápsulas, a dose costuma ser muito menor do que em pó; compare gramas por dia, não só cápsulas por frasco.</p></div><div class="card"><h3>Pó, cápsulas ou gomas</h3><p>O pó dissolve-se em água ou sumo e costuma durar mais por dose; cápsulas e gomas são práticas, mas confirme a dose real. Divida o total pela dose diária para saber quantos dias dura e comparar o custo por mês.</p></div><div class="card"><h3>Com vitamina C ou magnésio</h3><p>Algumas fórmulas já trazem vitamina C ou magnésio. Veja se já toma esses suplementos à parte para não duplicar sem necessidade.</p></div><div class="card"><h3>Ver produtos</h3><p>Veja a <a href="/categoria/beleza/">categoria Beleza</a> com preços em Kz e confirme disponibilidade, origem e dose no WhatsApp antes de encomendar.</p></div></div><p class="notice">Suplementos não substituem alimentação equilibrada nem acompanhamento profissional. Se está grávida, amamenta, toma medicação ou tem alergia a peixe, procure orientação antes de usar.</p><p>Produtos selecionados com critério, devidamente verificados e enviados para entrega em Luanda. Entrega apenas em Luanda, com taxa conforme a localização. Prazo habitual de 12 a 15 dias úteis. Pagamento: 50% para confirmar a encomenda e 50% na receção, ou 100% no ato da encomenda se preferir.</p>`],
  ['onde-comprar-vitaminas-luanda','Onde comprar vitaminas e suplementos em Luanda | Vitaminar+','Onde comprar vitaminas e suplementos genuínos em Luanda, Angola: catálogo com preços em Kz, encomenda pelo WhatsApp e entrega em Luanda.',`<h1>Onde comprar vitaminas e suplementos em Luanda</h1><p class="lead">Na Vitaminar+ encontra vitaminas e suplementos selecionados com critério, devidamente verificados e disponíveis para encomenda com entrega em Luanda.</p><div class="grid3"><div class="card"><h3>Catálogo com preços em Kz</h3><p>Veja <a href="/catalogo/">625 produtos</a> por categoria: <a href="/categoria/magnesio/">magnésio</a>, <a href="/categoria/omega-3/">ómega-3</a>, <a href="/categoria/saude-feminina/">saúde feminina</a>, <a href="/categoria/vitamina-d/">vitamina D</a> e muito mais.</p></div><div class="card"><h3>Como encomendar</h3><p>Escolha no site ou peça no WhatsApp. Confirmamos disponibilidade, preço, prazo e taxa de entrega antes do pagamento. Veja <a href="/como-encomendar/">como encomendar</a>.</p></div><div class="card"><h3>Entrega em Luanda</h3><p>Entrega apenas em Luanda, com taxa conforme a localização. Prazo habitual de 12 a 15 dias úteis para produtos por encomenda e <a href="/pronta-entrega/">pronta entrega</a> quando há stock.</p></div></div><p class="notice">Pagamento: 50% para confirmar a encomenda e 50% na receção, ou 100% no ato da encomenda se preferir.</p><p>Guias simples para escolher: <a href="/magnesio-em-luanda/">magnésio</a>, <a href="/vitamina-d3-k2-luanda/">vitamina D3 + K2</a>, <a href="/omega-3-em-angola/">ómega-3</a>, <a href="/probiotico-feminino-luanda/">probiótico feminino</a> e <a href="/colagenio-em-luanda/">colagénio</a>.</p>`],
  ['magnesio-em-luanda','Magnésio em Luanda: como escolher | Vitaminar+','Comprar magnésio em Luanda: formas, quantidade por dose e produtos disponíveis na Vitaminar+, com preços em Kz e entrega em Luanda.',`<h1>Magnésio em Luanda: como escolher</h1><p class="lead">Antes de comprar magnésio, compare a forma, a quantidade de magnésio elementar por dose e quantas cápsulas precisa por dia.</p><div class="grid3"><div class="card"><h3>Forma do magnésio</h3><p>Bisglicinato, citrato, óxido e outras formas têm usos e tolerância diferentes. A forma certa depende do objetivo e da sensibilidade digestiva.</p></div><div class="card"><h3>Quantidade por dose</h3><p>Não compare só o número grande da embalagem. Veja magnésio elementar por dose diária e duração real do frasco.</p></div><div class="card"><h3>Ver produtos</h3><p>Veja a <a href="/categoria/magnesio/">categoria Magnésio</a> com preços em Kz e confirme disponibilidade no WhatsApp.</p></div></div><p class="notice">Suplementos não substituem acompanhamento profissional. Se toma medicação ou tem doença renal, procure orientação antes de usar.</p><p>Produtos selecionados com critério, devidamente verificados e enviados para entrega em Luanda. Entrega apenas em Luanda, com taxa conforme a localização. Prazo habitual de 12 a 15 dias úteis. Pagamento: 50% para confirmar a encomenda e 50% na receção, ou 100% no ato da encomenda se preferir.</p>`],
  ['omega-3-em-angola','Ómega-3 em Angola: EPA e DHA | Vitaminar+','Comprar ómega-3 em Luanda, Angola: compare EPA e DHA por dose, veja produtos e preços em Kz na Vitaminar+.',`<h1>Ómega-3 em Angola: veja EPA e DHA</h1><p class="lead">Nem todo o ómega-3 é igual. O que interessa é quanto EPA e DHA tem por dose diária, não apenas os miligramas de óleo de peixe.</p><div class="grid3"><div class="card"><h3>EPA + DHA</h3><p>Some EPA e DHA por dose. É essa quantidade que permite comparar produtos de forma justa.</p></div><div class="card"><h3>Duração do frasco</h3><p>Divida o número de cápsulas pela dose diária para saber quantos meses dura e o custo real por mês.</p></div><div class="card"><h3>Ver produtos</h3><p>Veja a <a href="/categoria/omega-3/">categoria Ómega-3</a> e confirme disponibilidade para Luanda no WhatsApp.</p></div></div><p>Produtos selecionados com critério, devidamente verificados e enviados para entrega em Luanda. Entrega apenas em Luanda, com taxa conforme a localização. Prazo habitual de 12 a 15 dias úteis. Pagamento: 50% para confirmar a encomenda e 50% na receção, ou 100% no ato da encomenda se preferir.</p>`],
  ['probiotico-feminino-luanda','Probiótico feminino em Luanda | Vitaminar+','Probiótico feminino e cuidado íntimo em Luanda: UFC, estirpes Lactobacillus, dose diária e produtos na Vitaminar+.',`<h1>Probiótico feminino em Luanda</h1><p class="lead">Ao escolher um probiótico feminino, veja UFC por dose, estirpes de Lactobacillus, número de cápsulas por dia e duração da embalagem.</p><div class="grid3"><div class="card"><h3>UFC e estirpes</h3><p>UFC indica quantidade de microrganismos vivos. As estirpes identificadas no rótulo ajudam a perceber para que foi formulado.</p></div><div class="card"><h3>Dose diária</h3><p>Confirme se são 1 ou 2 cápsulas por dia e quantas doses traz o frasco.</p></div><div class="card"><h3>Ver produtos</h3><p>Veja <a href="/categoria/saude-feminina/">Saúde feminina</a> e peça confirmação discreta no WhatsApp.</p></div></div><p class="notice">Sintomas persistentes ou recorrentes devem ser avaliados por um profissional de saúde.</p><p>Produtos selecionados com critério, devidamente verificados e enviados para entrega em Luanda. Entrega apenas em Luanda, com taxa conforme a localização. Prazo habitual de 12 a 15 dias úteis. Pagamento: 50% para confirmar a encomenda e 50% na receção, ou 100% no ato da encomenda se preferir.</p>`],
  ['como-ler-rotulo-probiotico','Como ler o rótulo de um probiótico | Vitaminar+','Como ler o rótulo de um probiótico: UFC, estirpes, dose diária, validade e conservação, explicado de forma simples.',`<h1>Como ler o rótulo de um probiótico</h1><div class="grid3"><div class="card"><h3>1. UFC por dose</h3><p>Procure o valor por dose diária, não só por cápsula.</p></div><div class="card"><h3>2. Estirpes</h3><p>Veja géneros e espécies, por exemplo Lactobacillus, e se há identificação clara no rótulo.</p></div><div class="card"><h3>3. Dose e duração</h3><p>Cápsulas por dia e total de doses dizem quanto tempo dura a embalagem.</p></div><div class="card"><h3>4. Validade</h3><p>Confirme validade e condições de conservação antes de comprar.</p></div><div class="card"><h3>5. Avisos</h3><p>Leia contraindicações, gravidez, amamentação e medicação.</p></div><div class="card"><h3>6. Comparar</h3><p>Compare custo por dose, não só preço do frasco. Veja o <a href="/catalogo/">catálogo</a>.</p></div></div><p>Produtos selecionados com critério, devidamente verificados e enviados para entrega em Luanda. Entrega apenas em Luanda, com taxa conforme a localização. Prazo habitual de 12 a 15 dias úteis. Pagamento: 50% para confirmar a encomenda e 50% na receção, ou 100% no ato da encomenda se preferir.</p>`]
];
for (const [route,title,description,body] of seoPages) writePage(route, layout({title,description,route,schema:orgSchema,body:`<section><div class="wrap">${body}<div class="actions"><a class="btn whats" href="${wa('Olá Vitaminar+, quero ajuda a escolher um suplemento.')}">Falar no WhatsApp</a><a class="btn light" href="/catalogo/">Ver catálogo</a></div></div></section>`}));

const searchIndex = products.map(p => { const cats = p.categories?.length ? p.categories : [p.category]; return {
  n: p.name, b: p.brand || '', c: cats.map(catName).join(' · '), p: money(p.price), i: p.image, s: p.slug,
  k: normalize(`${p.name} ${p.brand || ''} ${cats.map(catName).join(' ')} ${p.presentation || ''} ${p.shortDescription || ''}`).slice(0, 320)
}; });
fs.writeFileSync(path.join(dist, 'search-index.json'), JSON.stringify(searchIndex));
fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: ${base}/sitemap.xml\n`);
fs.writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${base}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(dist, '_headers'), `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n`);
console.log(`Site gerado: ${urls.length} páginas em ${dist}`);
