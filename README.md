# Site autónomo Vitaminar+

Site estático, rápido e editável pela Nelma, preparado para domínio próprio, Google (SEO em Angola/Luanda) e encomendas pelo WhatsApp.

## O que está incluído

- Página inicial, catálogo com pesquisa e filtros, pronta entrega, categorias, página individual de cada produto, como encomendar, entregas/pagamento e perguntas frequentes.
- Botões de WhatsApp com mensagem pré-preenchida por produto.
- SEO: títulos e descrições por página, URLs limpas, `sitemap.xml`, `robots.txt`, Open Graph e dados estruturados schema.org sem avaliações inventadas.
- Área de administração em `/admin/` (Sveltia CMS) para editar produtos, fotos, preços, stock/pronta entrega, categorias e contactos.
- Sem base de dados nem mensalidade obrigatória de alojamento: pensado para Cloudflare Pages ou Netlify.

## Como a Nelma edita depois de publicado

1. Abrir `https://O-DOMINIO/admin/`.
2. Entrar com a conta GitHub autorizada.
3. Abrir **Produtos → Lista de produtos**.
4. Para adicionar: tocar em adicionar produto, preencher nome, endereço da página sem espaços/acentos, categoria, preço em Kz, carregar fotografia, descrição e disponibilidade.
5. Para pronta entrega: escolher **Pronta entrega em Luanda** e indicar o stock.
6. Guardar/publicar no CMS. O serviço de alojamento reconstrói o site automaticamente a partir do GitHub; normalmente fica visível em poucos minutos.
7. Para esconder um produto sem apagar: desligar **Produto visível no site**.

Categorias e contactos editam-se da mesma forma em **Categorias** e **Definições do site**.

## Publicação — passos únicos

> Ainda não foi comprado domínio nem publicado nada. Estes passos precisam das contas da Nelma.

1. **GitHub:** criar um repositório (pode ser privado) e colocar lá todo este projeto.
2. Em `admin/config.yml`, substituir `vitaminarmais/Vitaminarmais-site` pelo repositório real, por exemplo `nelma/vitaminarmais-site`.
3. **Cloudflare Pages** (recomendado) ou Netlify: ligar o repositório GitHub.
   - Build command: `npm run build`
   - Output directory: `dist`
   - Variável de ambiente opcional: `SITE_URL=https://www.vitaminarmais.com` (trocar pelo domínio final)
4. **Domínio:** comprar/registar o domínio em nome da Nelma e ligá-lo ao Cloudflare Pages/Netlify. Confirmar também o campo `url` em `src/data/site.json` (ou no CMS, em Definições) e `site_url`/`display_url` em `admin/config.yml`.
5. **Login do CMS:** o Sveltia CMS com backend GitHub precisa de autenticação OAuth. Em Netlify, ativar Identity/Git Gateway ou OAuth do GitHub conforme a documentação atual do Sveltia/Decap. Em Cloudflare Pages, usar um worker OAuth compatível (por exemplo `sveltia-cms-auth`) e configurar o Client ID/Secret da GitHub OAuth App nas variáveis do worker — nunca escrever segredos no repositório. Alternativa simples: publicar primeiro em Netlify, onde o fluxo OAuth costuma ser mais direto.
6. Testar `/admin/` com a conta da Nelma, fazer uma alteração pequena e confirmar que o site atualiza.
7. **Google:** criar propriedade no Google Search Console para o domínio, enviar `https://O-DOMINIO/sitemap.xml`, e ligar o site na bio do Instagram.

## Testar localmente

```bash
npm run build
npm run preview
```

Abrir `http://localhost:4173`. O CMS local completo exige backend Git/OAuth configurado; sem isso, `/admin/` mostra o ecrã de entrada mas não guarda alterações.

## Estrutura

- `src/data/products.json` — produtos editáveis no CMS
- `src/data/categories.json` — categorias e textos SEO
- `src/data/site.json` — contactos, domínio e textos gerais
- `public/images/produtos/` — fotografias iniciais
- `public/images/uploads/` — fotografias carregadas pela Nelma no CMS
- `admin/` — Sveltia CMS
- `build.mjs` — gera o site final em `dist/` (sem dependências)

## Regras de conteúdo

- Entrega apenas em Luanda; taxa conforme localização; prazo habitual de 12–15 dias úteis salvo confirmação diferente.
- Pagamento: 50% para confirmar e 50% na receção, ou 100% no ato se a cliente preferir.
- Não afirmar que todos os produtos são de Portugal: são selecionados com critério, verificados e enviados a partir de Portugal.
- Sem promessas médicas. Confirmar sempre apresentação exata e fotografia antes de publicar um produto.
