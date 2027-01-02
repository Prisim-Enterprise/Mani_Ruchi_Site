import { createHash } from 'node:crypto';
import { writeFileSync, existsSync, readFileSync, rmSync, cpSync, mkdirSync } from 'node:fs';
import { business as b, categories, dishes, courses, featured, desserts, chefs, faqs } from './content.mjs';
import { credits } from './photo-credits.mjs';
import { policies } from './policies.mjs';
import { published, checked, sources, example } from './guide.mjs';

// Vercel publishes public/, which is recreated by every build. The editable files in site/ are never deleted.
const publicDir = new URL('./public/', import.meta.url);
rmSync(publicDir, { recursive: true, force: true });

// Catch mistakes in the menu in every build.
const problems = [];
if (new Set(dishes.map(d => d.id)).size !== dishes.length) problems.push('every dish needs a different id');
for (const d of dishes) {
  if (!categories.some(c => c.id === d.category)) problems.push(`${d.id}: unknown category "${d.category}"`);
  if (!['veg', 'nonveg'].includes(d.diet)) problems.push(`${d.id}: diet must be "veg" or "nonveg"`);
  if (d.price !== null && !(Number.isFinite(d.price) && d.price > 0)) problems.push(`${d.id}: price must be a number above 0, or null`);
  if (d.chef && !chefs.some(c => c.name === d.chef)) problems.push(`${d.id}: chef "${d.chef}" is not in the chefs list`);
}
for (const id of featured) if (!dishes.some(d => d.id === id)) problems.push(`featured dish "${id}" is not on the menu`);
for (const id of desserts) if (!dishes.some(d => d.id === id && d.kannada)) problems.push(`dessert "${id}" must be on the menu, with a kannada name`);
for (const c of courses) if (!dishes.some(d => d.id === c.dish)) problems.push(`course dish "${c.dish}" is not on the menu`);

// The address used for search engines and shared links.
const siteAddress = b.siteUrl || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '');
let origin = '';
if (siteAddress) {
  const url = URL.canParse(siteAddress) ? new URL(siteAddress) : null;
  if (url?.protocol === 'https:' && url.pathname === '/' && !url.search && !url.hash) origin = url.origin;
  else problems.push('siteUrl must look like https://example.com');
}
if (problems.length) {
  console.error(`Site not built. Fix these in content.mjs:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}

// Stop a live site from being built without its legal details or a real menu.
const filled = v => typeof v === 'string' && v.trim() !== '';
const isFssai = v => /^\d{14}$/.test(v);
const g = b.grievance;
const missing = Object.entries({
  siteUrl: origin, legalName: filled(b.legalName), address: filled(b.address), 'fssai (14 digits)': isFssai(b.fssai),
  'grievance.name': filled(g.name), 'grievance.designation': filled(g.designation), 'grievance.phone or grievance.email': filled(g.phone) || filled(g.email),
  'policiesApproved: true': b.policiesApproved === true, policyDate: filled(b.policyDate),
  'claimsApproved: true': b.claimsApproved === true, 'complianceApproved: true': b.complianceApproved === true,
  'fssai (14 digits) for every chef': chefs.every(c => isFssai(c.fssai)),
  'at least one dish': dishes.length > 0,
  'ingredients and allergens for every dish': dishes.every(d => filled(d.ingredients) && filled(d.allergens)),
}).filter(([, value]) => !value).map(([name]) => name);
if (!b.preview && missing.length) {
  console.error(`Live site not built. Complete these in content.mjs first:\n- ${missing.join('\n- ')}`);
  process.exit(1);
}

const out = new URL('./site/', import.meta.url);
for (const file of [...categories, ...dishes, ...chefs].map(x => x.image).concat(courses.map(c => `cutouts/${c.cutout}.webp`))) {
  if (!existsSync(new URL(`assets/img/${file}`, out))) throw new Error(`Missing image: site/assets/img/${file}`);
}

const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// Smaller copies for phones. Their names include a hash of the original, so a replaced photo never shows an old copy.
const webpWidth = buf => ({
  'VP8X': () => buf.readUIntLE(24, 3) + 1, 'VP8 ': () => buf.readUInt16LE(26) & 0x3fff, 'VP8L': () => (buf.readUInt16LE(21) & 0x3fff) + 1,
})[buf.toString('latin1', 12, 16)]?.();
const srcsets = new Map();
const srcset = file => {
  if (!srcsets.has(file)) {
    const buf = readFileSync(new URL(`assets/img/${file}`, out));
    const hash = createHash('sha256').update(buf).digest('hex').slice(0, 10);
    const small = [480, 800].filter(w => existsSync(new URL(`assets/img/small/${hash}-${w}.webp`, out)));
    const full = small.length ? webpWidth(buf) : 0;
    srcsets.set(file, full ? [...small.map(w => `assets/img/small/${hash}-${w}.webp ${w}w`), `assets/img/${esc(file)} ${full}w`].join(', ') : '');
  }
  return srcsets.get(file);
};
const imgSizes = (file, cls) => {
  if (cls === 'plate') return '(max-width: 45em) 84vw, 46rem';
  if (cls === 'pic') return '(max-width: 45em) 50vw, (max-width: 67.5em) 33vw, 24vw';
  if (cls === 'card') return '(max-width: 45em) 72vw, 26rem';
  if (cls === 'inline' || cls === 'thumb') return '8rem';
  if (cls === 'drift') return '(max-width: 45em) 34vw, 18rem';
  if (cls === 'full') return '100vw';
  return '(max-width: 45em) 100vw, 50vw';
};
const responsive = (file, cls) => srcset(file) ? ` srcset="${srcset(file)}" sizes="${imgSizes(file, cls)}"` : '';
const img = (file, alt = '', cls = '', [w, h] = file.startsWith('photos/') ? [1080, 900] : [800, 800], lazy = true) => `<img src="assets/img/${esc(file)}"${responsive(file, cls)} alt="${esc(alt)}" width="${w}" height="${h}"${cls ? ` class="${cls}"` : ''}${lazy ? ' loading="lazy"' : ''}>`;
const cutout = (name, lazy = true) => img(`cutouts/${name}.webp`, '', 'plate', [800, 800], lazy);
const photo = (name, cls, alt = '') => img(`photos/${name}.webp`, alt, cls);
const scene = (name, alt) => photo(name, 'scene', alt);
const dishById = id => dishes.find(d => d.id === id);
const two = n => String(n).padStart(2, '0');
const eyebrow = text => `<p class="eyebrow">${text}</p>`;
const pot = '<svg class="pot" viewBox="0 0 48 48" aria-hidden="true"><path d="M8 22h32c0 4-1 5-3 7 2 8-4 13-13 13S9 37 11 29c-2-2-3-3-3-7z"/><path d="M11 19c2-5 7-7 13-7s11 2 13 7z"/><path d="M19 9c-2-3 2-4 0-7M27 9c-2-3 2-4 0-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
// Links in this file use page file names. page() turns them into clean addresses, for example menu.html#veg becomes /menu#veg.
const address = file => `/${file.replace(/(^index)?\.html$/, '')}`;
const nav = [['index.html', 'Home'], ['menu.html', 'Menu'], ['chefs.html', 'Our chefs'], ['join.html', 'Become a chef'], ['about.html', 'About']];
const moreLinks = [['questions.html', 'Questions'], ['home-chef-guide.html', 'Home chef guide']];
const legalLinks = [...policies.map(p => [p.file, p.name]), ['credits.html', 'Photo credits']];
const year = new Date().getFullYear();
const years = year > b.copyrightYear ? `${b.copyrightYear}–${year}` : b.copyrightYear;
const instagramUrl = `https://www.instagram.com/${esc(b.instagram)}/`;
const brand = `<a class="brand" href="index.html" aria-label="${esc(b.name)} home"><img src="assets/img/logo-small.webp" alt="" width="192" height="192"><b><span lang="kn">${esc(b.kannada)}</span><small>${esc(b.name)}</small></b></a>`;
const footLogo = `<a class="brand" href="index.html"><img src="assets/img/logo.webp" alt="${esc(b.name)} home" width="600" height="600" loading="lazy"></a>`;

const steps = list => `<ol class="steps">${list.map(([h, t]) => `<li><h3>${h}</h3><p>${t}</p></li>`).join('')}</ol>`;
const answer = (f, file) => `<p>${esc(f.a)}${f.link && f.link[0] !== file ? ` <a href="${f.link[0]}">${esc(f.link[1])}</a>.` : ''}</p>`;
const faqList = (list, file) => `<div class="faqs">${list.map(f => `<details><summary><h3>${esc(f.q)}</h3></summary>${answer(f, file)}</details>`).join('')}</div>`;
const closing = `<section class="closing"><div class="closeplate" data-spin>${cutout('nonveg-meal')}</div><div class="wrap">${eyebrow('All of Bangalore')}<h2 data-split>Come <em>hungry.</em></h2><div class="actions"><a class="btn" href="menu.html">See the menu</a><a class="btn outline" href="tel:+${esc(b.phoneIntl)}">Call ${esc(b.phone)}</a><a class="btn outline" href="${instagramUrl}">Message us on Instagram</a></div></div></section>`;
const pagehead = (h1, p, plate = '') => `<section class="pagehead${plate ? ' plated' : ''}">${plate ? `<div class="headplate" data-spin>${cutout(plate, false)}</div>` : ''}<div class="wrap"><h1 data-split>${h1}</h1><p>${p}</p></div></section>`;

const firstPlate = `cutouts/${courses[0].cutout}.webp`;
const heroPreload = `<link rel="preload" as="image" href="assets/img/${firstPlate}"${responsive(firstPlate, 'plate').replace(' srcset=', ' imagesrcset=').replace(' sizes=', ' imagesizes=')} fetchpriority="high">`;
const indexed = [];
const motionButton = cls => `<button type="button" class="${cls}" data-motion hidden>Pause animations</button>`;
// Structured data for search engines. Describe only what visitors can see on the site.
// Mani Ruchi is an Organization, not a Restaurant: the food is cooked in the chefs' own homes, and no address is published.
const organization = {
  '@type': 'Organization', '@id': `${origin}/#organization`, name: b.name, alternateName: b.kannada,
  description: 'A platform that connects home chefs in Bangalore with people who love homemade food.',
  telephone: `+${b.phoneIntl}`, ...(b.email && { email: b.email }), ...(b.legalName && { legalName: b.legalName }),
  sameAs: [`https://www.instagram.com/${b.instagram}/`],
  areaServed: { '@type': 'City', name: 'Bangalore', alternateName: 'Bengaluru' },
  url: `${origin}/`, logo: `${origin}/assets/img/logo.webp`,
};
const website = { '@type': 'WebSite', '@id': `${origin}/#website`, url: `${origin}/`, name: b.name, alternateName: b.kannada, inLanguage: 'en-IN', publisher: { '@id': `${origin}/#organization` } };
// The address of one question on the Questions page, for example /questions#which-areas-do-you-serve.
const questionId = f => f.q.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const structuredData = (file, url, title, desc, { type = 'WebPage', crumb, about, questions } = {}) => ({
  '@context': 'https://schema.org',
  '@graph': [organization, website,
    { '@type': type, '@id': `${url}#webpage`, url, name: title, description: desc, inLanguage: 'en-IN', isPartOf: { '@id': `${origin}/#website` }, about: { '@id': `${origin}/#organization` }, ...(about && { mainEntity: { '@id': about['@id'] } }),
      ...(questions && { mainEntity: questions.map(f => ({ '@type': 'Question', '@id': `${url}#${questionId(f)}`, name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }) },
    ...(about ? [about] : []),
    ...(file === 'index.html' ? [] : [{ '@type': 'BreadcrumbList', itemListElement: [['Home', `${origin}/`], [crumb || title.split(' | ')[0], url]].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) }]),
  ],
});
// The page's own address, and the title, text and picture shown when someone shares a link to it.
const shareTags = (title, desc, url, type = 'website') => `${url ? `<link rel="canonical" href="${esc(url)}">\n<meta property="og:url" content="${esc(url)}">` : ''}
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${esc(b.name)}">
<meta property="og:locale" content="en_IN">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
${origin ? `<meta property="og:image" content="${origin}/assets/img/share.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Mani Ruchi logo beside a pan of biryani">
<meta name="twitter:card" content="summary_large_image">` : ''}`;
// Loads a font early. Large headings change height if their font arrives late, which makes the page jump.
const fontPreload = name => `<link rel="preload" as="font" type="font/woff2" href="assets/fonts/${name}.woff2" crossorigin>`;
const mainFonts = ['anek-latin-latin-5e87c4e5', 'fraunces-latin-45899fe7'].map(fontPreload).join('\n');
const italicFont = fontPreload('fraunces-italic-latin-0a5dbb9d');
function page(file, title, desc, main, end = '', schema = {}) {
  const notFound = file === '404.html';
  const url = origin && !notFound ? `${origin}${address(file)}` : '';
  if (url) indexed.push(url);
  const html = `<!doctype html>
<html lang="en-IN"${file === 'index.html' ? ' class="home"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${b.preview || notFound ? '<meta name="robots" content="noindex">' : '<meta name="robots" content="max-image-preview:large">'}
${shareTags(title, desc, url, schema.about?.['@type'] === 'Article' ? 'article' : 'website')}
${file === 'index.html' ? heroPreload : ''}
<meta name="theme-color" content="#0b0908">
<link rel="icon" href="assets/img/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png">
${mainFonts}${/<h1[^>]*>.*<em>/.test(main) ? `\n${italicFont}` : ''}
${origin ? '<link rel="alternate" type="text/plain" href="/llms.txt" title="Summary of this site for AI tools">\n' : ''}<link rel="stylesheet" href="assets/style.css">
<script src="assets/boot.js"></script>
${url ? `<script type="application/ld+json">${JSON.stringify(structuredData(file, url, title, desc, schema)).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${file === 'index.html' ? `<div class="loader" aria-hidden="true">${pot}<p><span data-count>0</span><sup>%</sup></p><i></i></div>` : ''}
<header class="head"><div class="wrap">${brand}
<button class="navbtn" type="button" aria-expanded="false" aria-controls="nav" aria-label="Site navigation"></button>
<nav id="nav" aria-label="Main">${nav.map(([h, t]) => `<a href="${h}"${h === file ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
</div></header>
<main id="main">
${main}
${end}
</main>
<footer class="foot"><div class="wrap">
<div>${footLogo}<p>Homemade food. Made with love.</p></div>
<div><h2>Explore</h2>${[...nav, ...moreLinks].map(([h, t]) => `<a href="${h}">${t}</a>`).join('')}</div>
<div><h2>We serve</h2><p>${esc(b.areas.join(', '))}</p></div>
<div><h2>Get in touch</h2><a href="tel:+${esc(b.phoneIntl)}">${esc(b.phone)}</a><a href="https://www.instagram.com/${esc(b.instagram)}/">@${esc(b.instagram)}</a>${b.email ? `<a href="mailto:${esc(b.email)}">${esc(b.email)}</a>` : ''}</div>
<div class="legal"><nav aria-label="Policies and credits">${legalLinks.map(([h, t]) => `<a href="${h}"${h === file ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
<p>Allergies? Always tell us, and check the ingredients with us before you agree to buy food. Food photos are for illustration only.</p>
${b.legalName || b.address ? `<p>${[b.legalName, b.address].filter(Boolean).map(esc).join(', ')}</p>` : ''}
${b.fssai || b.gstin ? `<p>${[b.fssai && `FSSAI Lic. No. ${esc(b.fssai)}`, b.gstin && `GSTIN ${esc(b.gstin)}`].filter(Boolean).join('. ')}</p>` : ''}
${b.preview && missing.length ? '<p>Preview: the details and checks needed for launch are not complete.</p>' : ''}
${motionButton('motionlink')}
<p class="copyright">© ${years} ${esc(b.legalName || b.name)}. All rights reserved. Photos with their own licences are listed in Photo credits.</p></div>
</div></footer>
<script src="assets/app.js" defer></script>
<script src="assets/motion.js" defer></script>
</body>
</html>
`;
  // Links never show file names. They start from the top of the site, because the 404 page can appear at any address.
  writeFileSync(new URL(file, out), html
    .replace(/href="([\w-]+\.html)(#[^"]*)?"/g, (_, name, hash = '') => `href="${address(name)}${hash}"`)
    .replace(/(href|src)="(?=assets\/)/g, '$1="/')
    .replace(/(srcset="|, )assets\//g, '$1/assets/'));
}

// The address of the chef registration portal, which is made near the end of this file.
const portalAddress = '/join/register';

const chefSteps = [
  ['Join', 'Register as a home chef.'],
  ['List your menu', 'Add your dishes and set your timings.'],
  ['Cook', 'Cook fresh in your own kitchen.'],
  ['Earn', 'We deliver, and you earn with every order.'],
];

const orderSteps = [
  ['Choose', 'Look at the menu and pick the dishes you want.'],
  ['Talk to us', 'Call us or message us on Instagram. Tell us about any allergies.'],
  ['Agree', 'We confirm the chef, the total price and the delivery time before you say yes.'],
  ['Eat', 'A home chef cooks your food fresh, and we deliver it.'],
];

const course = (c, i) => {
  const d = dishById(c.dish);
  return `<article class="course${i ? '' : ' on'}" data-accent="${esc(c.accent)}" data-burst="${esc(c.burst)}"${c.steam ? ' data-steam' : ''}>
<div class="platebox"><div class="tilt3d">${cutout(c.cutout, i > 1)}</div></div>
<p class="word" aria-hidden="true">${[...c.word].map(l => `<span><b>${esc(l)}</b></span>`).join('')}</p>
<div class="info"><p class="num"><span class="ln"><span>${two(i + 1)}</span></span><small>/ ${two(courses.length)}</small></p>
<h2><span class="ln"><span>${esc(c.name[0])}</span></span> <span class="ln"><em>${esc(c.name[1])}</em></span></h2>
<p class="blurb">${esc(d.text)}</p><a class="more" href="menu.html#dish-${esc(d.id)}">On the menu</a></div></article>`;
};
const marquee = (names, cls) => { const row = names.map((n, i) => `<span${i % 2 ? ' class="line"' : ''}>${esc(n)}</span><i>✦</i>`).join(''); return `<div class="marquee ${cls}"><div>${row}</div><div>${row}</div></div>`; };
const menuNames = dishes.map(d => d.name);

page('index.html', 'Homemade food in Bangalore by home chefs | Mani Ruchi',
  'Homemade South Indian meals, snacks, pickles and sweets, cooked by home chefs in their own kitchens in Bangalore. See the menu.', `
<section class="stage" aria-label="Dishes from our menu"><div class="pin">
<div class="glow"></div><canvas class="back" aria-hidden="true"></canvas>
<h1>Homemade food from home chefs in Bangalore</h1>
<a class="btn joinbtn" href="${portalAddress}">Join as a chef</a>
${courses.map(course).join('\n')}
<canvas class="front" aria-hidden="true"></canvas>
<div class="badge" aria-hidden="true"><svg viewBox="0 0 120 120"><defs><path id="ring" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0"/></defs><text><textPath href="#ring" textLength="284">Homemade ✦ Made with love ✦</textPath></text></svg>${pot}</div>
<div class="courses" role="group" aria-label="Choose a dish">${courses.map((c, i) => `<button type="button" data-course="${i}"><span>${two(i + 1)}</span> ${esc(dishById(c.dish).name)}</button>`).join('')}</div>
<p class="cue"><span>Scroll to serve the next dish</span><i></i></p>
</div></section>

<dialog class="joinpop" aria-labelledby="joinpop-title">
<button class="joinpop-x" type="button" data-close aria-label="Close"><span aria-hidden="true">×</span></button>
${pot}
<p class="eyebrow">For home chefs</p>
<h2 id="joinpop-title">Love cooking? <em>Join as a chef.</em></h2>
<p>Cook in your own kitchen, choose your own dishes and timings, and earn from every order. We take care of delivery.</p>
<div class="joinpop-actions"><a class="btn" href="${portalAddress}">Join as a chef</a><button class="btn outline" type="button" data-close>Maybe later</button></div>
</dialog>

<section class="ribbons" aria-hidden="true">${marquee(menuNames.filter((_, i) => i % 2 === 0), 'one')}${marquee(menuNames.filter((_, i) => i % 2), 'two')}</section>

<section class="statement"><div class="wrap">${eyebrow('Who cooks it')}
<p data-lit>Every dish here starts in someone’s home. Not in a restaurant, and not in a cloud kitchen. A home chef ${photo('spices', 'inline')} cooks it in their own kitchen, in <em>small batches</em> or for <em>bulk orders,</em> ${photo('egg-curry', 'inline')} always fresh and with <em>no reheating.</em> ${photo('obbattu', 'inline')} That is Mani Ruchi, for all of <em>Bangalore.</em></p>
<a class="btn" href="chefs.html">About our chefs</a></div></section>

<section class="sideways" aria-label="Menu categories"><div class="pin"><div class="track">
<div class="lead-in">${eyebrow('Six kinds of homemade')}<h2 data-split>What are you <em>hungry</em> for?</h2><p>Everyday meals and evening snacks, plus pickles, sweets and desserts.</p></div>
${categories.map((c, i) => `<a class="kind" href="menu.html#${c.id}"><div class="frame">${img(c.image, '', 'card')}</div><h3><i>${two(i + 1)}</i> ${esc(c.name)}</h3><p>${esc(c.text)}</p></a>`).join('')}
</div></div></section>

<section class="reveal"><div class="pin"><div class="picture">${photo('chicken-biryani', 'full')}</div><div class="cover" aria-hidden="true"><span>RUCHI</span></div>
<p class="caption"><span lang="kn">ರುಚಿ</span> Ruchi means <em>taste.</em></p></div></section>

<section class="desserts"><div class="wrap">
<div class="sticky">${eyebrow('Sweets and desserts')}<h2 data-split>Save room for <em>dessert.</em></h2><div class="window">${desserts.map((id, i) => img(dishById(id).image, '', `pic${i ? '' : ' on'}`)).join('')}</div></div>
<div class="sweetlist">${desserts.map(dishById).map((d, i) => `<a href="menu.html#dish-${esc(d.id)}"${i ? '' : ' class="on"'}><small>${two(i + 1)}</small><h3><span class="sr">${esc(d.name)}</span><span data-kn="${esc(d.kannada)}" aria-hidden="true">${esc(d.name)}</span></h3><p>${esc(d.text)}</p></a>`).join('')}</div></div></section>

<section class="table"><div class="wrap"><div class="tabletitle"><div>${eyebrow('The menu')}<h2 data-split>Made for the <em>whole</em> table.</h2></div><p>Eight favourites to start with. There are more on the full menu.</p></div>
<div class="rows">${featured.map(dishById).map((d, i) => `<a class="row" href="menu.html#dish-${esc(d.id)}"><small>${two(i + 1)}</small>${img(d.image, '', 'thumb')}<h3>${esc(d.name)}</h3><p>${esc(d.text)}</p><span class="tag">${esc(categories.find(c => c.id === d.category).name)}</span></a>`).join('')}</div>
<a class="btn" href="menu.html">See the full menu</a></div></section>

<section class="fire"><canvas aria-hidden="true"></canvas><div class="wrap"><div>${eyebrow('Home kitchens only')}<h2 data-split>The home stove does the <em>talking.</em></h2><p>No restaurant is involved. Verified home chefs cook fresh food in their own kitchens, in small batches.</p></div>
<p class="big"><span class="sr">100% homemade</span><span aria-hidden="true"><b data-to="100">100</b><sup>%</sup><small>Homemade</small></span></p></div></section>

<section class="words"><div class="pin"><div class="haze">${photo('spices', 'full')}</div>
<p class="says"><span>Ghee.</span><em>Masala.</em><span>Patience.</span></p>
<div class="drifter d1">${photo('mysore-pak', 'drift')}</div><div class="drifter d2">${photo('garlic-pickle', 'drift')}</div><div class="drifter d3">${photo('rava-kesari', 'drift')}</div></div></section>

<section class="band earn"><div class="wrap"><div class="tabletitle"><div>${eyebrow('Become a chef')}<h2 data-split>Love cooking? <em>Earn</em> from your own kitchen.</h2></div><div><p>Homemakers, passionate cooks, retired people and anyone who loves cooking can apply.</p><a class="btn" href="join.html">Become a home chef</a></div></div>${steps(chefSteps)}</div></section>

<section class="band"><div class="wrap split top"><div><h2 data-split>Common <em>questions</em></h2><a class="btn outline after" href="questions.html">See all questions</a></div>${faqList(faqs.filter(f => f.home))}</div></section>`, closing);

const dishInfo = d => {
  const chef = d.chef && chefs.find(c => c.name === d.chef);
  const more = [['Ingredients', d.ingredients], ['Nutrition', d.nutrition]].filter(([, v]) => filled(v));
  return (chef ? `<p>Made by ${esc(chef.name)}${chef.fssai ? `. FSSAI: ${esc(chef.fssai)}` : ''}</p>\n` : '')
    + (filled(d.allergens) ? `<p><strong>Allergens:</strong> ${esc(d.allergens)}</p>\n` : '')
    + (more.length ? `<details class="dishinfo"><summary>${more.map(([h]) => h).join(' and ')}</summary>${more.map(([h, v]) => `<p><strong>${h}:</strong> ${esc(v)}</p>`).join('')}</details>\n` : '');
};

const dishCard = d => `<article class="dish" id="dish-${esc(d.id)}">
${img(d.image, d.name, 'pic')}
<div class="dishtext"><h3><span class="diet ${d.diet}-mark" role="img" aria-label="${d.diet === 'veg' ? 'Vegetarian' : 'Non-vegetarian'}"></span>${esc(d.name)}</h3><p>${esc(d.text)}</p>
${dishInfo(d)}${d.price == null ? '' : `<p class="price">₹${Number(d.price)}</p>`}</div></article>`;

const menuData = {
  '@type': 'Menu', '@id': `${origin}/menu#menu`, name: `${b.name} menu`, url: `${origin}/menu`, inLanguage: 'en-IN',
  hasMenuSection: categories.map(c => ({
    '@type': 'MenuSection', name: c.name, description: c.text, url: `${origin}/menu#${c.id}`,
    hasMenuItem: dishes.filter(d => d.category === c.id).map(d => ({
      '@type': 'MenuItem', name: d.name, ...(d.kannada && { alternateName: d.kannada }), description: d.text, url: `${origin}/menu#dish-${d.id}`,
      ...(d.diet === 'veg' && { suitableForDiet: 'https://schema.org/VegetarianDiet' }),
      ...(d.price != null && { offers: { '@type': 'Offer', price: d.price, priceCurrency: 'INR' } }),
    })),
  })),
};

page('menu.html', 'Homemade meals, snacks, pickles and sweets menu | Mani Ruchi',
  'See homemade biryani, masala dosa, idli, pickles, Mysore pak, obbattu and more on our menu, cooked by home chefs in Bangalore.', `
${pagehead('Our homemade <em>menu</em>', 'See our meals, snacks, salads, pickles, sweets and desserts.', 'veg-meal')}
<div class="chips"><div class="wrap" role="group" aria-label="Filter the menu"><button type="button" data-filter="all" aria-pressed="true">All</button>${categories.map(c => `<button type="button" data-filter="${c.id}" aria-pressed="false">${esc(c.name)}</button>`).join('')}</div></div>
<section class="band menuband" aria-label="Menu"><div class="wrap">${categories.map(c => `<section class="group" data-group="${c.id}" aria-labelledby="h-${c.id}"><h2 id="h-${c.id}">${esc(c.name)}</h2><ul class="dishes">${dishes.filter(d => d.category === c.id).map(d => `<li>${dishCard(d)}</li>`).join('')}</ul></section>`).join('')}</div></section>`, '', { type: 'CollectionPage', crumb: 'Menu', about: menuData });

page('chefs.html', 'Home chefs in Bangalore | Mani Ruchi',
  'Verified home chefs cook fresh food for Mani Ruchi in their own kitchens in Bangalore. See how they cook and what they make.', `
${pagehead('Real cooks, real <em>home</em> kitchens', 'Our home chefs cook fresh food in small batches.', 'paddu')}
<section class="band"><div class="wrap">${chefs.length
    ? `<div class="chefs">${chefs.map(c => `<article class="chef">${img(c.image, c.name)}<h2>${esc(c.name)}</h2><p><strong>${esc(c.speciality)}</strong>, ${esc(c.area)}</p><p>${esc(c.story)}</p>${c.fssai ? `<p>FSSAI: ${esc(c.fssai)}</p>` : ''}</article>`).join('')}</div>`
    : `<div class="split">${scene('spices', 'Spoons of ground and whole spices on a dark surface')}<div><h2>Chef profiles are coming soon</h2><p class="lead">Soon you can meet the people behind the food here, with their areas, specialities and stories.</p><p>Do people always ask you to cook your best dish again? You could be one of our chefs.</p><a class="btn after" href="join.html">Become a home chef</a></div></div>`}</div></section>
<section class="band"><div class="wrap"><h2 data-split>How our chefs <em>cook</em></h2><ul class="promises"><li><h3>In real homes</h3><p>Verified home chefs cook in their own clean kitchens.</p></li><li><h3>For any size of order</h3><p>From one family’s meal to a bulk order, every dish is cooked fresh.</p></li><li><h3>Without reheating</h3><p>Your food is cooked fresh, not warmed up again.</p></li></ul></div></section>
<section class="band"><div class="wrap split top"><div><h2>What our chefs make</h2><p class="lead">The menu has ${dishes.length} homemade dishes, from idli and sambar to Mysore pak.</p><ul class="ticks">${categories.map(c => `<li><a href="menu.html#${c.id}">${esc(c.name)}</a>: ${esc(c.text)}</li>`).join('')}</ul></div>
<div><h2>Before you order</h2><p class="lead">Every order is arranged with you directly, by phone or on Instagram.</p><p>Before you agree, we tell you which home chef will cook your food, the total price, the delivery charge and the delivery time. Your order is confirmed only after you say yes.</p><p>Home kitchens may handle nuts, milk, wheat and other allergens. Tell us about any allergy every time you order.</p><p>Anyone who makes food to sell must register with FSSAI or hold a licence. Our <a href="home-chef-guide.html">home chef guide</a> explains the rules.</p></div></div></section>`, closing, { crumb: 'Our chefs' });

page('join.html', 'Become a home chef in Bangalore | Mani Ruchi',
  'Cook from your own kitchen in Bangalore and earn with every order. See how it works and who can apply, then join Mani Ruchi online.', `
${pagehead('Cook at home. <em>Earn</em> from every order.', 'Choose your own dishes and timings. You do the cooking, and we take care of delivery.', 'masala-dosa')}
<section class="band"><div class="wrap split top"><div><h2>How it works</h2>${steps(chefSteps)}
<h2 class="gap">Who can apply?</h2><ul class="ticks"><li>Homemakers</li><li>Passionate cooks</li><li>Retired people</li><li>Anyone who loves cooking</li></ul>
<p>Ask the team about kitchen checks, food-safety registration, earnings and payments before you start.</p>
<p class="after">New to selling food? Our <a href="home-chef-guide.html">home chef guide</a> explains FSSAI registration, kitchen hygiene and pricing.</p></div>
<div class="slip"><h2>Apply online</h2>
<p>Sign in with your mobile number, fill in your kitchen details, upload your documents and pay the one-time registration fee. Our team then reviews your application. You can come back at any time to see its status.</p>
<a class="btn" href="${portalAddress}">Start your application</a>
<p>Need help first? Call us or message us on Instagram.</p>
<a class="btn outline" href="tel:+${esc(b.phoneIntl)}">Call ${esc(b.phone)}</a><a class="btn outline" href="${instagramUrl}">Message us on Instagram</a>
<p class="hint">Our <a href="privacy.html">Privacy policy</a> explains how we use your details.</p></div></div></section>
<section class="band"><div class="wrap split top"><h2>Questions from <em>home chefs</em></h2>${faqList(faqs.filter(f => f.group === 'chefs'), 'join.html')}</div></section>`, '', { crumb: 'Become a chef' });

page('about.html', 'About Mani Ruchi | Home chef platform in Bangalore',
  'Mani Ruchi connects home chefs with people who love homemade food in Bangalore. See how it works, or call or message our team.', `
${pagehead('Homemade food, <em>shared</em> with more homes', 'Mani Ruchi connects talented home chefs with people who love homemade food.', 'chicken-curry')}
<section class="band"><div class="wrap split"><div><h2>Good for those who cook and those who eat</h2><p class="lead">Customers get hygienic, fresh and tasty food. Home chefs earn from what they love doing.</p><p>Every order supports a local home chef. Together, we build a community of love.</p></div>${scene('banana-leaf-meal', 'Rice, papad and side dishes on a banana leaf')}</div></section>
<section class="band"><div class="wrap split top"><div><h2>What Mani Ruchi is</h2><p class="lead">Mani Ruchi is a platform for homemade food in Bangalore (Bengaluru). It is not a restaurant or a cloud kitchen.</p><p>Each home chef cooks in their own kitchen and chooses their own dishes and timings. We arrange the orders and take care of delivery, so the chef can concentrate on cooking.</p><p>Our chefs can be homemakers, passionate cooks, retired people or anyone who loves cooking. If that sounds like you, see how to <a href="join.html">become a home chef</a>.</p></div>
<div><h2>What you can eat</h2><p class="lead">The menu has ${dishes.length} dishes, and ${dishes.filter(d => d.diet === 'veg').length} of them are vegetarian.</p><p>You can find idli and sambar, masala dosa and chicken biryani, along with snacks, salads, pickles, and sweets such as Mysore pak and obbattu. Our chefs cook for one family or for a bulk order.</p><a class="btn outline after" href="menu.html">See the menu</a></div></div></section>
<section class="band"><div class="wrap"><h2 data-split>How an order <em>works</em></h2>${steps(orderSteps)}</div></section>
<section class="band" id="contact"><div class="wrap"><h2 data-split>Talk to <em>us</em></h2><div class="contacts"><a href="tel:+${esc(b.phoneIntl)}"><span>Call</span><strong>${esc(b.phone)}</strong></a><a href="https://www.instagram.com/${esc(b.instagram)}/"><span>Instagram</span><strong>@${esc(b.instagram)}</strong></a></div></div></section>
<section class="band"><div class="wrap split top"><h2>Common questions</h2><div><p class="lead">How to order, what is on the menu, allergies, and how to join as a home chef.</p><a class="btn outline" href="questions.html">See all questions</a></div></div></section>`, '', { type: 'AboutPage', crumb: 'About' });

page('questions.html', 'Questions about ordering and joining | Mani Ruchi',
  'How to order homemade food in Bangalore from Mani Ruchi, what it costs, allergies, bulk orders, and how to join as a home chef.', `
${pagehead('Your <em>questions,</em> answered', 'How to order homemade food in Bangalore, and how to cook with us.', 'paddu')}
<section class="band"><nav class="wrap" aria-label="Questions on this page"><ul class="ticks jump">${faqs.map(f => `<li><a href="#${questionId(f)}">${esc(f.q)}</a></li>`).join('')}</ul></nav></section>
${[['food', 'Ordering food'], ['chefs', 'Cooking with us']].map(([group, heading]) => `<section class="band answers"><div class="wrap"><h2>${heading}</h2><div class="policy">${faqs.filter(f => f.group === group).map(f => `<section id="${questionId(f)}"><h3>${esc(f.q)}</h3>${answer(f)}</section>`).join('')}</div></div></section>`).join('\n')}`, closing, { type: 'FAQPage', crumb: 'Questions', questions: faqs });

const rupees = n => `₹${Math.round(n).toLocaleString('en-IN')}`;
const batchCost = example.costs.reduce((sum, [, cost]) => sum + cost, 0);
const portionCost = batchCost / example.portions;
const cite = key => `<a class="cite" href="${sources[key][1]}">FSSAI: ${esc(sources[key][0])}</a>`;
const guideTitle = 'How to start selling home-cooked food in Bangalore';
const guideDesc = 'FSSAI registration for home chefs in Bangalore: who needs it, the ₹100 fee, how to apply, kitchen hygiene, and how to price your food.';
page('home-chef-guide.html', 'Home chef guide: FSSAI and pricing in Bangalore | Mani Ruchi', guideDesc, `
${pagehead('How to start selling <em>home-cooked</em> food in Bangalore', 'FSSAI registration, kitchen hygiene and pricing, in simple steps.', 'veg-meal')}
<section class="band"><div class="wrap guide">
<p class="byline">By the <a href="about.html">Mani Ruchi team</a>. Rules checked against FSSAI documents on <time datetime="${checked.iso}">${checked.text}</time>.</p>
<p class="lead">To sell home-cooked food in Bangalore, most home cooks need FSSAI registration. It costs ₹100 a year, covers yearly sales of up to ₹1.5 crore, and has no renewal date. If you cater for events, you need a State licence instead, even if your sales are small.</p>

<section><h2>Do I need FSSAI registration or a licence?</h2>
<p>It depends on your yearly sales (turnover) and the kind of food business you run. These limits have applied since 1 April 2026. Many older guides still give the old registration limit of ₹12 lakh.</p>
<div class="tablebox" role="region" aria-label="FSSAI registration and licence limits" tabindex="0"><table><thead><tr><th scope="col">Your business</th><th scope="col">Yearly sales</th><th scope="col">What you need</th></tr></thead><tbody>
<tr><th scope="row">Cooking and selling food from home</th><td>Up to ₹1.5 crore</td><td>Registration, ₹100 a year</td></tr>
<tr><th scope="row">Cooking and selling food from home</th><td>Above ₹1.5 crore, up to ₹50 crore</td><td>State licence</td></tr>
<tr><th scope="row">Catering</th><td>Up to ₹50 crore</td><td>State licence</td></tr>
<tr><th scope="row">Any food business</th><td>Above ₹50 crore</td><td>Central licence</td></tr></tbody></table></div>
<p>${cite('order')}<br>${cite('kinds')}</p></section>

<section><h2>Does a bulk order make me a caterer?</h2>
<p>It might. FSSAI describes a caterer as a food business that prepares, stores, serves or transports food for a group at the venue of a ceremony, celebration, ritual or institution. Caterers cannot use the basic registration. If you plan to cook for weddings, pujas or office events, ask your local food safety office which one you need before you accept the order.</p>
<p>${cite('kinds')}<br>${cite('regs')}</p></section>

<section><h2>How do I apply for FSSAI registration?</h2>
<ol class="numbered"><li>Open <a href="${sources.portal[1]}">FoSCoS</a>, the FSSAI application website.</li>
<li>Choose your State and your kind of business. Check the “Documents required” list for that kind of business.</li>
<li>Fill in Form A, the registration form. Include the signed declaration that you follow the basic hygiene rules.</li>
<li>Pay the fee. It is ₹100 for each year, and you can pay for several years at once.</li>
<li>Wait for the decision. The rules give the authority 7 days to register you, reject the application with written reasons, or order an inspection. After an inspection, the decision is due within 30 days.</li>
<li>Display your registration certificate and photo identity card where you cook.</li></ol>
<p>${cite('regs')}<br>${cite('faq')}</p></section>

<section><h2>Do I have to renew my registration?</h2>
<p>No. A registration issued on or after 1 April 2026 stays valid unless it is suspended, cancelled or surrendered. You must still pay the yearly fee. If you miss it, your registration is treated as suspended, and you cannot sell food until you have paid the fee and the penalty.</p>
<p>${cite('faq')}<br>${cite('regs')}</p></section>

<section><h2>What hygiene rules must my home kitchen follow?</h2>
<p>Part I of Schedule 4 lists the basic rules for registered food businesses. These are the main ones for a home kitchen:</p>
<ul class="ticks"><li>Keep the kitchen clean, well lit and well ventilated, with enough space to work.</li>
<li>Keep insects out. Fit nets or screens on windows and doors where needed.</li>
<li>Use drinking-quality water for cooking and washing.</li>
<li>Wash and dry all equipment at the end of each day.</li>
<li>Wear a clean apron, gloves and a head cover.</li>
<li>Wash your hands with soap before you start and every time you use the toilet.</li>
<li>Do not cook for others when you have an infectious illness. Keep cuts covered.</li></ul>
<p>${cite('regs')}</p></section>

<section><h2>How do I price home-cooked food?</h2>
<p>Add up everything one batch costs, including your own time. Divide by the number of portions, then add your profit. This example uses made-up numbers to show the method. They are not Mani Ruchi rates.</p>
<div class="tablebox" role="region" aria-label="Example of pricing one batch" tabindex="0"><table><thead><tr><th scope="col">Example: ${example.portions} portions</th><th scope="col">Amount</th></tr></thead><tbody>
${example.costs.map(([name, cost]) => `<tr><th scope="row">${esc(name)}</th><td>${rupees(cost)}</td></tr>`).join('\n')}
<tr><th scope="row">Total for the batch</th><td>${rupees(batchCost)}</td></tr>
<tr><th scope="row">Cost of one portion</th><td>${rupees(portionCost)}</td></tr>
<tr><th scope="row">Price with ${example.profit}% added for profit</th><td>${rupees(portionCost * (1 + example.profit / 100))}</td></tr></tbody></table></div>
<p>Delivery and platform charges are not included. Ask about them before you set a price.</p></section>

<section><h2>What should I cook first?</h2>
<p>Start with a few dishes you already make well and can repeat with the same taste and portion size. For each one, write down every ingredient and note common allergens such as milk, nuts, wheat, soy, sesame and egg. Customers will ask, and you should be able to answer without guessing.</p></section>

<section><h2>How do I start with Mani Ruchi?</h2>
<p>Call <a href="tel:+${esc(b.phoneIntl)}">${esc(b.phone)}</a> or message <a href="${instagramUrl}">@${esc(b.instagram)}</a> on Instagram. Tell us your name, your area and the dishes you cook best. You choose your dishes and timings, and we take care of delivery.</p>
<a class="btn after" href="join.html">Become a home chef</a></section>

<p class="hint">This is general information, not legal advice. Rules and fees can change, so check FoSCoS or ask your local food safety office before you apply.</p>
</div></section>`, '', { crumb: 'Home chef guide', about: {
  '@type': 'Article', '@id': `${origin}/home-chef-guide#article`, headline: guideTitle, description: guideDesc, inLanguage: 'en-IN',
  datePublished: published, dateModified: checked.iso, image: `${origin}/assets/img/share.jpg`, mainEntityOfPage: { '@id': `${origin}/home-chef-guide#webpage` },
  author: { '@id': `${origin}/#organization` }, publisher: { '@id': `${origin}/#organization` },
  citation: Object.values(sources).map(([name, url]) => ({ '@type': 'CreativeWork', name, url })),
} });

page('credits.html', 'Photo credits | Mani Ruchi', 'Sources, photographers and licences for the photos on the Mani Ruchi website.', `
${pagehead('Photo <em>credits</em>', 'Thank you to these photographers. Their photos illustrate types of food and are not photos of Mani Ruchi food.')}
<section class="band"><div class="wrap"><p class="lead">We cropped, resized and adjusted the colours of these photos, and removed some backgrounds. The photographers do not endorse Mani Ruchi.</p>
<ul class="credits">${credits.map(p => `<li><h2>${esc(p.shows)}</h2>${!p.source ? '<p>This photo was supplied to Mani Ruchi. We do not know who took it or its licence.</p><p>Is it yours? <a href="about.html#contact">Contact us</a> so we can credit you or remove it.</p>' : `<p>${p.by ? `Photo by ${esc(p.by)}. ` : ''}Source: <a href="${esc(p.source)}">${esc(p.title)}</a></p><p>Licence: ${p.licenceUrl ? `<a href="${esc(p.licenceUrl)}">${esc(p.licence)}</a>` : esc(p.licence)}</p>`}</li>`).join('')}</ul></div></section>`);

const contactBlock = `<section><h2>Contact us</h2>
${b.legalName || b.address ? `<p>${[b.legalName, b.address].filter(Boolean).map(esc).join(', ')}</p>` : ''}
<p>Phone: <a href="tel:+${esc(b.phoneIntl)}">${esc(b.phone)}</a>${b.email ? `. Email: <a href="mailto:${esc(b.email)}">${esc(b.email)}</a>` : ''}</p>
${g.name ? `<h3>Grievance officer</h3><p>${[g.name, g.designation].filter(Boolean).map(esc).join(', ')}</p><p>${[g.phone, g.email].filter(Boolean).map(esc).join(', ')}</p>`
    : b.preview ? '<p><strong>Preview:</strong> the grievance officer’s name, role and contact details must be added here before launch.</p>' : ''}</section>`;

for (const p of policies) {
  page(p.file, `${p.name} | Mani Ruchi`, p.intro, `
${pagehead(esc(p.name), esc(p.intro))}
${b.policiesApproved ? '' : '<div class="notice"><p class="wrap">Draft for review. This policy is not in force yet.</p></div>'}
<section class="band"><div class="wrap policy">${b.policiesApproved && b.policyDate ? `<p>Last updated: ${esc(b.policyDate)}</p>` : ''}
${p.sections.map(([h, text]) => `<section><h2>${esc(h)}</h2>${text.map(t => `<p>${esc(t)}</p>`).join('')}</section>`).join('')}
${contactBlock}</div></section>`);
}

page('404.html', 'Page not found | Mani Ruchi', 'This page could not be found.', `
${pagehead('We could not <em>find</em> that page', 'The link may be old or typed incorrectly.', 'samosa')}
<section class="band"><div class="wrap actions"><a class="btn" href="menu.html">See the menu</a><a class="btn outline" href="index.html">Go to the home page</a></div></section>`);

// The chef registration portal. portal/ holds a copy of the page from the Verification_Portal repository, which keeps its
// styles and code inside the page and loads Google Fonts. vercel.json allows neither, so each build moves the styles and
// code into files and uses the fonts hosted here. Search engines are asked not to list it: the page to find is /join.
{
  const from = new URL('./portal/', import.meta.url);
  const source = readFileSync(new URL('chef-registration.html', from), 'utf8');
  const portalDesc = 'Apply online to cook with Mani Ruchi in Bangalore. Fill in your kitchen details, upload your documents and pay the registration fee online.';
  const only = tag => {
    const found = [...source.matchAll(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'g'))];
    if (found.length !== 1) throw new Error(`portal/chef-registration.html must have exactly one <${tag}> block without attributes, but it has ${found.length}`);
    return found[0];
  };
  const [styleBlock, css] = only('style'), [scriptBlock, js] = only('script');
  const fonts = readFileSync(new URL('assets/style.css', out), 'utf8').match(/^@font-face .*$/gm).join('\n').replaceAll('url("fonts/', 'url("../fonts/');
  const html = source
    .replace(/^<link rel="preconnect" href="https:\/\/fonts\.[^>]*>\r?\n/gm, '')
    .replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>/, () => '<link rel="stylesheet" href="/assets/portal/portal.css">')
    .replace(/^<style>[\s\S]*?<\/style>\r?\n/m, '')
    .replace(scriptBlock, () => '<script src="/assets/portal/portal.js"></script>')
    .replace('<meta name="viewport"', '<meta name="robots" content="noindex">\n<meta name="viewport"')
    .replace(/<title>([^<]*)<\/title>/, (tag, title) => `${tag}\n<meta name="description" content="${esc(portalDesc)}">\n${shareTags(title, portalDesc, origin && `${origin}${portalAddress}`)}\n${`${mainFonts}\n${italicFont}`.replaceAll('href="assets/', 'href="/assets/')}`)
    .replaceAll('portal-assets/', '/assets/portal/');
  const left = ['<style', 'fonts.googleapis.com', 'fonts.gstatic.com', 'portal-assets/'].filter(t => html.includes(t));
  if (left.length || /<script(?! src="\/assets\/portal\/portal\.js"><\/script>)/.test(html) || !html.includes('/assets/portal/portal.css') || !html.includes('name="robots"'))
    throw new Error(`The chef registration portal could not be prepared for this site (${left.join(', ') || 'styles, code or the search engine note are not as expected'}). See "Chef registration portal" in README.md.`);
  if (!js.includes('https://api.maniruchi.com/api')) throw new Error('The chef registration portal does not use https://api.maniruchi.com/api. Copy the latest page from the Verification_Portal repository.');
  const assets = new URL('assets/portal/', out);
  rmSync(assets, { recursive: true, force: true });
  cpSync(new URL('assets/', from), assets, { recursive: true });
  writeFileSync(new URL('portal.css', assets), `/* Made by build.mjs from portal/chef-registration.html. Do not edit. */\n${fonts}\n${css.trim()}\n`);
  writeFileSync(new URL('portal.js', assets), `/* Made by build.mjs from portal/chef-registration.html. Do not edit. */\n${js.trim()}\n`);
  mkdirSync(new URL(`.${portalAddress}/../`, out), { recursive: true });
  writeFileSync(new URL(`.${portalAddress}.html`, out), html);
}

// A plain summary of the site for AI tools (see llmstxt.org). It repeats only what the pages already say.
if (origin) {
  const link = (file, name, text) => `- [${name}](${origin}${address(file)}): ${text}`;
  writeFileSync(new URL('llms.txt', out), `# ${b.name} (${b.kannada})

> ${faqs[0].a}

- Area served: ${b.areas.join(', ')}
- Phone: +${b.phoneIntl}
- Instagram: https://www.instagram.com/${b.instagram}/
- Orders: by phone or Instagram. The website shows the menu but does not take orders or payments for food.

## Pages

${[
    link('menu.html', 'Menu', `All ${dishes.length} dishes, by category`),
    link('chefs.html', 'Our chefs', 'How the home chefs cook'),
    link('join.html', 'Become a home chef', 'Who can apply and how to join'),
    link('home-chef-guide.html', 'Home chef guide', `FSSAI registration, kitchen hygiene and pricing. Rules checked on ${checked.text}`),
    link('questions.html', 'Questions', 'Ordering, allergies, bulk orders and joining'),
    link('about.html', 'About', 'What Mani Ruchi is, how an order works, and contact details'),
  ].join('\n')}

## Menu

A dish may not always be available. Check the ingredients with Mani Ruchi before ordering.

${categories.map(c => `### ${c.name}\n\n${dishes.filter(d => d.category === c.id).map(d => `- ${d.name} (${d.diet === 'veg' ? 'vegetarian' : 'non-vegetarian'}${d.price != null ? `, ₹${d.price}` : ''}): ${d.text}`).join('\n')}`).join('\n\n')}

## Questions and answers

${faqs.map(f => `### ${f.q}\n\n${f.a}`).join('\n\n')}
`);
} else rmSync(new URL('llms.txt', out), { force: true });

// Search engines must be able to open preview pages to see that they should not be listed.
const sitemap = !b.preview && origin;
writeFileSync(new URL('robots.txt', out), `User-agent: *\nAllow: /\n${sitemap ? `Sitemap: ${origin}/sitemap.xml\n` : ''}`);
if (sitemap) {
  writeFileSync(new URL('sitemap.xml', out), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexed.map(u => `<url><loc>${esc(u)}</loc></url>`).join('\n')}\n</urlset>\n`);
} else rmSync(new URL('sitemap.xml', out), { force: true });

cpSync(out, publicDir, { recursive: true });

console.log(`Built ${indexed.length + 1} pages in site/`);
if (missing.length) console.log(`Before launch, complete in content.mjs: ${missing.join(', ')}`);
