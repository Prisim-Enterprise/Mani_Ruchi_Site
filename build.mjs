import { createHash } from 'node:crypto';
import { writeFileSync, existsSync, readFileSync, rmSync, cpSync } from 'node:fs';
import { business as b, categories, dishes, courses, featured, desserts, chefs, faqs } from './content.mjs';
import { credits } from './photo-credits.mjs';
import { policies } from './policies.mjs';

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
const legalLinks = [...policies.map(p => [p.file, p.name]), ['credits.html', 'Photo credits']];
const year = new Date().getFullYear();
const years = year > b.copyrightYear ? `${b.copyrightYear}–${year}` : b.copyrightYear;
const instagramUrl = `https://www.instagram.com/${esc(b.instagram)}/`;
const brand = `<a class="brand" href="index.html" aria-label="${esc(b.name)} home"><img src="assets/img/logo-small.webp" alt="" width="192" height="192"><b><span lang="kn">${esc(b.kannada)}</span><small>${esc(b.name)}</small></b></a>`;
const footLogo = `<a class="brand" href="index.html"><img src="assets/img/logo.webp" alt="${esc(b.name)} home" width="600" height="600" loading="lazy"></a>`;

const steps = list => `<ol class="steps">${list.map(([h, t]) => `<li><h3>${h}</h3><p>${t}</p></li>`).join('')}</ol>`;
const faqList = `<div class="faqs">${faqs.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>`;
const closing = `<section class="closing"><div class="closeplate" data-spin>${cutout('nonveg-meal')}</div><div class="wrap">${eyebrow('All of Bangalore')}<h2 data-split>Come <em>hungry.</em></h2><div class="actions"><a class="btn" href="menu.html">See the menu</a><a class="btn outline" href="tel:+${esc(b.phoneIntl)}">Call ${esc(b.phone)}</a><a class="btn outline" href="${instagramUrl}">Message us on Instagram</a></div></div></section>`;
const pagehead = (h1, p, plate = '') => `<section class="pagehead${plate ? ' plated' : ''}">${plate ? `<div class="headplate" data-spin>${cutout(plate, false)}</div>` : ''}<div class="wrap"><h1 data-split>${h1}</h1><p>${p}</p></div></section>`;

const firstPlate = `cutouts/${courses[0].cutout}.webp`;
const heroPreload = `<link rel="preload" as="image" href="assets/img/${firstPlate}"${responsive(firstPlate, 'plate').replace(' srcset=', ' imagesrcset=').replace(' sizes=', ' imagesizes=')} fetchpriority="high">`;
const indexed = [];
const motionButton = cls => `<button type="button" class="${cls}" data-motion hidden>Pause animations</button>`;
function page(file, title, desc, main, end = '') {
  const notFound = file === '404.html';
  const url = origin && !notFound ? `${origin}${address(file)}` : '';
  if (url) indexed.push(url);
  const ld = {
    '@context': 'https://schema.org', '@type': 'Organization', name: b.name, alternateName: b.kannada,
    telephone: `+${b.phoneIntl}`, sameAs: [`https://www.instagram.com/${b.instagram}/`],
    ...(origin && { url: `${origin}/`, logo: `${origin}/assets/img/logo.webp` }),
  };
  const html = `<!doctype html>
<html lang="en-IN"${file === 'index.html' ? ' class="home"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${b.preview || notFound ? '<meta name="robots" content="noindex">' : ''}
${url ? `<link rel="canonical" href="${esc(url)}">\n<meta property="og:url" content="${esc(url)}">` : ''}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(b.name)}">
<meta property="og:locale" content="en_IN">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
${origin ? `<meta property="og:image" content="${origin}/assets/img/share.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Mani Ruchi logo beside a pan of biryani">
<meta name="twitter:card" content="summary_large_image">` : ''}
${file === 'index.html' ? heroPreload : ''}
<meta name="theme-color" content="#0b0908">
<link rel="icon" href="assets/img/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anek+Latin:wght@400;500;600&family=DM+Mono&family=Fraunces:ital,opsz,wght,SOFT@0,9..144,300..900,0..100;1,9..144,300..900,0..100&family=Noto+Serif+Kannada:wght@400;700&display=swap">
<link rel="stylesheet" href="assets/style.css">
<script src="assets/boot.js"></script>
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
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
<div><h2>Explore</h2>${nav.map(([h, t]) => `<a href="${h}">${t}</a>`).join('')}</div>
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

const chefSteps = [
  ['Join', 'Register as a home chef.'],
  ['List your menu', 'Add your dishes and set your timings.'],
  ['Cook', 'Cook fresh in your own kitchen.'],
  ['Earn', 'We deliver, and you earn with every order.'],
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

page('index.html', 'Mani Ruchi | Homemade food in Bangalore',
  'Homemade meals, snacks, pickles, sweets and desserts from home chefs in Bangalore. See the Mani Ruchi menu.', `
<section class="stage" aria-label="Dishes from our menu"><div class="pin">
<div class="glow"></div><canvas class="back" aria-hidden="true"></canvas>
<h1>Homemade food from home chefs in Bangalore</h1>
${courses.map(course).join('\n')}
<canvas class="front" aria-hidden="true"></canvas>
<div class="badge" aria-hidden="true"><svg viewBox="0 0 120 120"><defs><path id="ring" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0"/></defs><text><textPath href="#ring" textLength="284">Homemade ✦ Made with love ✦</textPath></text></svg>${pot}</div>
<div class="courses" role="group" aria-label="Choose a dish">${courses.map((c, i) => `<button type="button" data-course="${i}"><span>${two(i + 1)}</span> ${esc(dishById(c.dish).name)}</button>`).join('')}</div>
<p class="cue"><span>Scroll to serve the next dish</span><i></i></p>
</div></section>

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

<section class="band"><div class="wrap split top"><h2 data-split>Common <em>questions</em></h2>${faqList}</div></section>`, closing);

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

page('menu.html', 'Menu | Mani Ruchi',
  'Browse veg and non-veg meals, snacks, salads, pickles, sweets and desserts from Mani Ruchi.', `
${pagehead('Our <em>menu</em>', 'See our meals, snacks, salads, pickles, sweets and desserts.', 'veg-meal')}
<div class="chips"><div class="wrap" role="group" aria-label="Filter the menu"><button type="button" data-filter="all" aria-pressed="true">All</button>${categories.map(c => `<button type="button" data-filter="${c.id}" aria-pressed="false">${esc(c.name)}</button>`).join('')}</div></div>
<section class="band menuband" aria-label="Menu"><div class="wrap">${categories.map(c => `<section class="group" data-group="${c.id}" aria-labelledby="h-${c.id}"><h2 id="h-${c.id}">${esc(c.name)}</h2><div class="dishes">${dishes.filter(d => d.category === c.id).map(dishCard).join('')}</div></section>`).join('')}</div></section>`);

page('chefs.html', 'Our home chefs | Mani Ruchi',
  'Mani Ruchi connects food lovers with verified home chefs who cook in their own kitchens in Bangalore.', `
${pagehead('Real cooks, real <em>home</em> kitchens', 'Our home chefs cook fresh food in small batches.', 'paddu')}
<section class="band"><div class="wrap">${chefs.length
    ? `<div class="chefs">${chefs.map(c => `<article class="chef">${img(c.image, c.name)}<h2>${esc(c.name)}</h2><p><strong>${esc(c.speciality)}</strong>, ${esc(c.area)}</p><p>${esc(c.story)}</p>${c.fssai ? `<p>FSSAI: ${esc(c.fssai)}</p>` : ''}</article>`).join('')}</div>`
    : `<div class="split">${scene('spices', 'Spoons of ground and whole spices on a dark surface')}<div><h2>Chef profiles are coming soon</h2><p class="lead">Soon you can meet the people behind the food here, with their areas, specialities and stories.</p><p>Do people always ask you to cook your best dish again? You could be one of our chefs.</p><a class="btn after" href="join.html">Become a home chef</a></div></div>`}</div></section>
<section class="band"><div class="wrap"><h2 data-split>How our chefs <em>cook</em></h2><ul class="promises"><li><h3>In real homes</h3><p>Verified home chefs cook in their own clean kitchens.</p></li><li><h3>For any size of order</h3><p>From one family’s meal to a bulk order, every dish is cooked fresh.</p></li><li><h3>Without reheating</h3><p>Your food is cooked fresh, not warmed up again.</p></li></ul></div></section>`, closing);

page('join.html', 'Become a home chef | Mani Ruchi',
  'Cook from your own kitchen in Bangalore and earn with every order. Contact Mani Ruchi to become a home chef.', `
${pagehead('Cook at home. <em>Earn</em> from every order.', 'Choose your own dishes and timings. You do the cooking, and we take care of delivery.', 'masala-dosa')}
<section class="band"><div class="wrap split top"><div><h2>How it works</h2>${steps(chefSteps)}
<h2 class="gap">Who can apply?</h2><ul class="ticks"><li>Homemakers</li><li>Passionate cooks</li><li>Retired people</li><li>Anyone who loves cooking</li></ul>
<p>Ask the team about kitchen checks, food-safety registration, earnings and payments before you start.</p></div>
<div class="slip"><h2>Contact us to join</h2>
<p>Call us or message us on Instagram. Tell us your name, your area and the dishes you cook best.</p>
<a class="btn" href="tel:+${esc(b.phoneIntl)}">Call ${esc(b.phone)}</a><a class="btn outline" href="${instagramUrl}">Message us on Instagram</a>
<p class="hint">Our <a href="privacy.html">Privacy policy</a> explains how we use your details.</p></div></div></section>`);

page('about.html', 'About and contact | Mani Ruchi',
  'Learn about Mani Ruchi, the home chef platform serving all of Bangalore, and contact the team.', `
${pagehead('Homemade food, <em>shared</em> with more homes', 'Mani Ruchi connects talented home chefs with people who love homemade food.', 'chicken-curry')}
<section class="band"><div class="wrap split"><div><h2>Good for those who cook and those who eat</h2><p class="lead">Customers get hygienic, fresh and tasty food. Home chefs earn from what they love doing.</p><p>Every order supports a local home chef. Together, we build a community of love.</p></div>${scene('banana-leaf-meal', 'Rice, papad and side dishes on a banana leaf')}</div></section>
<section class="band" id="contact"><div class="wrap"><h2 data-split>Talk to <em>us</em></h2><div class="contacts"><a href="tel:+${esc(b.phoneIntl)}"><span>Call</span><strong>${esc(b.phone)}</strong></a><a href="https://www.instagram.com/${esc(b.instagram)}/"><span>Instagram</span><strong>@${esc(b.instagram)}</strong></a></div></div></section>
<section class="band"><div class="wrap split top"><h2>Common questions</h2>${faqList}</div></section>`);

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

// Search engines must be able to open preview pages to see that they should not be listed.
const sitemap = !b.preview && origin;
writeFileSync(new URL('robots.txt', out), `User-agent: *\nAllow: /\n${sitemap ? `Sitemap: ${origin}/sitemap.xml\n` : ''}`);
if (sitemap) {
  writeFileSync(new URL('sitemap.xml', out), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexed.map(u => `<url><loc>${esc(u)}</loc></url>`).join('\n')}\n</urlset>\n`);
} else rmSync(new URL('sitemap.xml', out), { force: true });

cpSync(out, publicDir, { recursive: true });

console.log(`Built ${7 + policies.length} pages in site/`);
if (missing.length) console.log(`Before launch, complete in content.mjs: ${missing.join(', ')}`);
