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
<header><div class="wrap nav"><a class="logo" href="/">Vitaminar<span>+</span></a>
<nav><a href="/catalogo/">Catálogo</a><a href="/pronta-entrega/">Pronta entrega</a><a href="/como-encomendar/">Como encomendar</a><a href="/entregas-e-pagamento/">Entregas</a><a href="/perguntas-frequentes/">Dúvidas</a></nav>
<a class="btn whats" href="${wa('Olá Vitaminar+, quero informações sobre um produto.')}">WhatsApp</a></div></header>
<main>${body}</main>
<footer><div class="wrap foot"><div><h3>Vitaminar+</h3><p>Suplementos genuínos selecionados com critério, verificados e enviados a partir de Portugal, com entrega em Luanda.</p><p class="muted">Os suplementos alimentares não substituem uma alimentação variada e equilibrada nem o acompanhamento de um profissional de saúde.</p></div>
<div><h3>Comprar</h3><p><a href="/catalogo/">Catálogo</a><br><a href="/pronta-entrega/">Pronta entrega em Luanda</a><br><a href="/como-encomendar/">Como encomendar</a></p></div>
<div><h3>Contacto</h3><p><a href="${site.whatsapp}">WhatsApp</a><br><a href="${site.instagram}">Instagram @vitaminarmais</a></p></div></div></footer>
<a class="btn whats float-whats" href="${wa('Olá Vitaminar+, quero informações sobre um produto.')}">Falar no WhatsApp</a>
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
  <div class="price">${money(p.price)}</div><a class="btn whats" href="${productWa(p)}">Encomendar no WhatsApp</a></article>`;
}
function searchBox(id, placeholder = 'Pesquisar: magnésio, ómega, probiótico…') {
  return `<div class="searchbox" data-searchbox><label class="sr-only" for="${id}">Pesquisar produtos</label><span class="search-icon" aria-hidden="true">⌕</span><input id="${id}" class="search" data-search type="search" placeholder="${placeholder}" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="${id}-list" aria-autocomplete="list"><button class="search-clear" data-clear type="button" aria-label="Limpar pesquisa" hidden>×</button><div class="suggestions" id="${id}-list" role="listbox" aria-label="Sugestões de produtos" hidden></div></div>`;
}
const featured = products.filter(p => p.featured);
const ready = products.filter(p => p.availability === 'pronta-entrega');
writePage('/', layout({
  title: 'Vitaminar+ | Vitaminas e suplementos em Luanda, Angola',
  description: 'Comprar vitaminas e suplementos genuínos em Luanda: magnésio, ómega-3, probióticos e saúde feminina, selecionados com critério e verificados a partir de Portugal.',
  schema: [orgSchema, { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Vitaminar+', url: base, inLanguage: 'pt-AO' }],
  body: `<section class="hero"><div class="wrap hero-grid"><div><div class="eyebrow">Vitaminas e suplementos em Angola</div>
  <h1>Suplementos genuínos, selecionados com critério, para Luanda.</h1>
  <p class="lead">Produtos verificados e enviados a partir de Portugal, com informação clara de apresentação, preço e prazo. Encomende pelo WhatsApp e receba em Luanda.</p>
  ${searchBox('pesquisa-inicio')}<p class="search-hint">Escreva 3 letras e escolha: “mag”, “ome”, “prob”, “colag”…</p>
  <div class="actions"><a class="btn" href="/catalogo/">Ver catálogo</a><a class="btn light" href="/pronta-entrega/">Pronta entrega em Luanda</a></div></div>
  <div class="hero-card"><img class="hero-img" src="/images/hero-vitaminar.jpg" alt="Produtos reais do catálogo Vitaminar+: magnésio, ómega-3, probiótico, onagra e multivitamínico"><div class="hero-badge">${products.length} produtos no catálogo</div><h3>Escolha informada</h3><p class="muted">Forma, quantidade por dose e apresentação explicadas sem promessas exageradas.</p></div></div>
  <div class="wrap trustbar" aria-label="Sinais de confiança">
  <div><strong>✓ Verificados</strong><span>Selecionados com critério e enviados a partir de Portugal</span></div>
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
  <section class="alt"><div class="wrap"><div class="eyebrow">Clientes</div><h2>O que dizem as clientes</h2><p class="lead">Mensagens reais de clientes, sem nomes nem dados pessoais.</p><div class="grid3">
  ${['Preciso repetir a encomenda.', 'Sim, já recebi.', 'Bem recebido. Obrigado.'].map(q => `<div class="card testimonial"><div class="quote-mark" aria-hidden="true">“</div><p class="quote">${q}</p><p class="muted">Cliente Vitaminar+ · testemunho real, anonimizado e partilhado com autorização.</p></div>`).join('')}
  </div></div></section>`
}));
function catalogPage(route, title, description, list, intro) {
  writePage(route, layout({ title, description, route,
    schema: { '@context': 'https://schema.org', '@type': 'ItemList', name: title, itemListElement: list.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${base}/produto/${p.slug}/`, name: p.name })) },
    body: `<section><div class="wrap"><div class="eyebrow">Vitaminar+ · Luanda</div><h1>${esc(title.split('|')[0].trim())}</h1><p class="lead">${esc(intro)}</p>
    ${searchBox('pesquisa-catalogo')}
    <div class="filters" role="group" aria-label="Filtrar por categoria"><button class="chip active" data-filter="todos">Todos <span>${list.length}</span></button>${categories.map(c => { const n = list.filter(p => (p.categories || [p.category]).includes(c.slug)).length; return n ? `<button class="chip" data-filter="${c.slug}">${esc(c.name)} <span>${n}</span></button>` : ''; }).join('')}</div>
    <p class="result-count" data-result-count aria-live="polite"></p>
    <div class="grid" data-grid>${list.map(card).join('') || '<p>Ainda não há produtos publicados nesta categoria. Peça disponibilidade no WhatsApp.</p>'}</div>
    <div class="empty" data-empty hidden><h3>Sem resultados</h3><p class="muted">Experimente outra palavra ou peça o produto no WhatsApp — confirmamos se conseguimos encomendar.</p><a class="btn whats" href="${wa('Olá Vitaminar+, procuro um produto que não encontrei no site.')}">Pedir no WhatsApp</a></div></div></section>` }));
}
catalogPage('catalogo', 'Catálogo de vitaminas e suplementos em Luanda | Vitaminar+', 'Catálogo de vitaminas e suplementos genuínos com preços em Kz e entrega em Luanda, Angola. Encomende pelo WhatsApp.', products, 'Preços em kwanzas, apresentação clara e encomenda direta pelo WhatsApp. A taxa de entrega em Luanda é calculada conforme a localização.');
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
    <div class="actions"><a class="btn whats" href="${productWa(p)}">Encomendar no WhatsApp</a><a class="btn light" href="/catalogo/">Voltar ao catálogo</a></div>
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
    <p class="notice">Os produtos são selecionados com critério, verificados e enviados a partir de Portugal. Nem todos têm origem em Portugal; a seleção é feita conforme qualidade e preço.</p>`],
  ['perguntas-frequentes', 'Perguntas frequentes | Vitaminar+', 'Respostas sobre entregas em Luanda, prazos, pagamento, produtos genuínos e como encomendar suplementos na Vitaminar+.', `<h1>Perguntas frequentes</h1><div class="faq">
    ${[['Entregam fora de Luanda?', 'Não. Neste momento entregamos apenas em Luanda, com taxa adicional conforme a localização.'],
    ['Qual é o prazo de entrega?', `Para produtos por encomenda, o prazo habitual é de ${site.deliveryTime}, salvo indicação diferente na confirmação da encomenda.`],
    ['Como é o pagamento?', '50% para confirmar a encomenda e 50% na receção, ou 100% no ato da encomenda se preferir.'],
    ['Os produtos são todos de Portugal?', 'Não. São selecionados com critério de qualidade e preço em vários países, verificados e enviados a partir de Portugal.'],
    ['Posso pedir um produto que não está no catálogo?', 'Sim. Envie o nome ou uma fotografia no WhatsApp e confirmamos se conseguimos encomendar, preço e prazo.'],
    ['Os suplementos substituem tratamento médico?', 'Não. Suplementos alimentares não substituem uma alimentação equilibrada nem acompanhamento profissional. Em caso de sintomas, gravidez, amamentação ou medicação, procure orientação profissional.']]
    .map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>`]
];
for (const [route, title, description, body] of simplePages) {
  writePage(route, layout({ title, description, route, schema: orgSchema, body: `<section><div class="wrap">${body}<div class="actions"><a class="btn whats" href="${wa('Olá Vitaminar+, quero fazer uma encomenda.')}">Falar no WhatsApp</a></div></div></section>` }));
}
const searchIndex = products.map(p => { const cats = p.categories?.length ? p.categories : [p.category]; return {
  n: p.name, b: p.brand || '', c: cats.map(catName).join(' · '), p: money(p.price), i: p.image, s: p.slug,
  k: normalize(`${p.name} ${p.brand || ''} ${cats.map(catName).join(' ')} ${p.presentation || ''} ${p.shortDescription || ''}`).slice(0, 320)
}; });
fs.writeFileSync(path.join(dist, 'search-index.json'), JSON.stringify(searchIndex));
fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: ${base}/sitemap.xml\n`);
fs.writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${base}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(dist, '_headers'), `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n`);
console.log(`Site gerado: ${urls.length} páginas em ${dist}`);
