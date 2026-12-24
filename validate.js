const fs=require('fs'),path=require('path');
const root=__dirname,langs=['fr','ar','en'],ids=['accueil','cabinet','avocats','equipe','domaines','contact'];
const errors=[],titles=[],descriptions=[];
const read=file=>fs.readFileSync(path.join(root,file),'utf8').replace(/^\uFEFF/,'');
const config=JSON.parse(read('data/site-config.json')),copy=JSON.parse(read('data/onepage.json'));
const lawyers=JSON.parse(read('data/lawyers.json')).lawyers,members=JSON.parse(read('data/team.json')).members;
const areaDescriptions=JSON.parse(read('data/practice-area-descriptions.json'));
const origin=(config.domain||'').replace(/\/+$/,''),domainConfigured=/^https:\/\/[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/i.test(origin);
const basePath=`/${String(config.basePath||'').replace(/^\/+|\/+$/g,'')}`.replace(/^\/$/,'');
const esc=s=>String(s).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const exactFile=relative=>{let current=root;for(const part of relative.split(/[\\/]/).filter(Boolean)){if(!fs.existsSync(current)||!fs.statSync(current).isDirectory())return false;const exact=fs.readdirSync(current).find(name=>name===part);if(!exact)return false;current=path.join(current,exact)}return fs.existsSync(current)&&fs.statSync(current).isFile()};

for(const lang of langs){
  const file=`${lang}/index.html`;
  if(!fs.existsSync(path.join(root,file))){errors.push(`missing ${file}`);continue}
  const html=read(file),t=copy[lang];
  const title=html.match(/<title>(.*?)<\/title>/i)?.[1],description=html.match(/<meta name="description" content="([^"]*)"/i)?.[1];
  titles.push(title);descriptions.push(description);
  if(!html.includes(`<html lang="${lang}" dir="${lang==='ar'?'rtl':'ltr'}" data-base-path="${basePath}">`))errors.push(`language, direction, or project base path: ${lang}`);
  if((html.match(/<h1\b/gi)||[]).length!==1)errors.push(`one H1 required: ${lang}`);
  for(const id of ids)if(!html.includes(`id="${id}"`))errors.push(`missing section #${id}: ${lang}`);
  if(!title||!description)errors.push(`title or meta description missing: ${lang}`);
  for(const metadata of ['property="og:title"','property="og:description"','name="twitter:title"','name="twitter:description"','name="twitter:card"'])if(!html.includes(metadata))errors.push(`social metadata ${metadata}: ${lang}`);
  if(domainConfigured){if(!html.includes(`<link rel="canonical" href="${origin}${basePath}/${lang}/">`))errors.push(`canonical: ${lang}`);for(const other of langs)if(!html.includes(`hreflang="${other}" href="${origin}${basePath}/${other}/"`))errors.push(`hreflang ${other}: ${lang}`)}else if(/\[DOMAINE-A-CONFIGURER\]|<link rel="canonical"|hreflang=/.test(html))errors.push(`domain metadata placeholder: ${lang}`);
  if(!html.includes('content="noindex,nofollow"'))errors.push(`index gate must stay closed: ${lang}`);
  if(!html.includes('fetchpriority="high"')||!html.includes(`alt="${t.officeAlt}"`))errors.push(`hero priority/alternative: ${lang}`);
  if(!html.includes('name="twitter:title"')||html.includes('name="twitter:image"')&&!domainConfigured)errors.push(`social domain gating: ${lang}`);
  for(const match of html.matchAll(/<img\b([^>]*)>/gi)){if(!/\balt="[^"]+"/.test(match[1]))errors.push(`image alt: ${lang}`);if(!/\bwidth="\d+"/.test(match[1])||!/\bheight="\d+"/.test(match[1]))errors.push(`image dimensions: ${lang}`)}
  for(const match of html.matchAll(/srcset="([^"]+)"/g))for(const candidate of match[1].split(',')){const asset=candidate.trim().split(/\s+/)[0],relative=basePath&&asset.startsWith(`${basePath}/`)?asset.slice(basePath.length+1):asset.replace(/^\//,'');if(!exactFile(relative))errors.push(`responsive image missing or case mismatch ${asset}: ${lang}`)}
  for(const match of html.matchAll(/\b(?:href|src)="(\/[^"#?]+)(?:\?[^"#]*)?"/g)){const url=match[1];if(basePath&&!url.startsWith(`${basePath}/`))errors.push(`local URL missing base path ${url}: ${lang}`);const relative=basePath&&url.startsWith(`${basePath}/`)?url.slice(basePath.length+1):url.replace(/^\//,'');if(relative&&!exactFile(relative))errors.push(`local resource missing or case mismatch ${url}: ${lang}`)}
  for(const match of html.matchAll(/href="#([a-z-]+)"/g))if(!ids.includes(match[1]))errors.push(`broken anchor #${match[1]}: ${lang}`);
  if(html.includes('<select data-lang'))errors.push(`native locale select remains: ${lang}`);
  for(const other of langs)if(!html.includes(`data-language="${other}"`))errors.push(`language option ${other}: ${lang}`);
  if(!html.includes('data-lang-toggle')||!html.includes('aria-haspopup="listbox"')||!html.includes('aria-expanded="false"'))errors.push(`language picker accessibility: ${lang}`);
  if(!html.includes('class="site-header" data-site-header')||!read('assets/site.js').includes('is-scrolled'))errors.push(`scroll header: ${lang}`);
  if(!html.includes('<body aria-busy="true">')||!html.includes(`role="status" aria-live="polite" aria-label="${t.loadingLabel}"`)||!html.includes(`src="${basePath}${config.assets.logo}"`))errors.push(`accessible preloader markup: ${lang}`);
  if(html.indexOf('<style>.site-preloader')>html.indexOf('<link rel="stylesheet"'))errors.push(`preloader critical style must precede external CSS: ${lang}`);
  if(!html.includes('image.decode().catch(()=>{})')||!html.includes('document.fonts?.ready')||!html.includes('4500')||!html.includes('5000'))errors.push(`preloader resource/error timeout handling: ${lang}`);
  if(!html.includes('aria-controls="primary-navigation"'))errors.push(`mobile menu controls: ${lang}`);
  if(/mentions-legales|confidentialite|legal-section|privacy-section/i.test(html))errors.push(`removed legal/privacy sections remain: ${lang}`);
  for(const member of members){if(!html.includes(member.name)||!html.includes(member.role[lang])||!html.includes(`${t.since} ${member.since}`))errors.push(`team content ${member.name}: ${lang}`)}
  for(const lawyer of lawyers){if(!html.includes(lawyer.portrait))errors.push(`portrait ${lawyer.id}: ${lang}`);if(lawyer.id==='samir-benomar'&&!html.includes(lang==='fr'?'Maître Samir Benomar':lang==='en'?'Lawyer Samir Benomar':'الأستاذ Samir Benomar'))errors.push(`professional title Samir: ${lang}`)}
  for(const lawyer of lawyers)for(const title of lawyer.areas[lang])if(!html.includes(title))errors.push(`lawyer profile area ${title}: ${lang}`);
  const yousraArticle=html.match(/<article class="lawyer reverse" id="yousra-benomar">([\s\S]*?)<\/article>/)?.[1]||'';
  const yousraAreaList=yousraArticle.match(/<div class="lawyer-areas">([\s\S]*?)<\/div>/)?.[1]||'';
  const yousraPositions=lawyers[1].areas[lang].map(title=>yousraAreaList.indexOf(title));
  if(yousraPositions.some(position=>position<0)||yousraPositions.some((position,index)=>index>0&&position<=yousraPositions[index-1]))errors.push(`Yousra profile areas/order: ${lang}`);
  if((html.match(/class="area-trigger"/g)||[]).length!==7||!html.includes('aria-expanded="false"'))errors.push(`seven accessible common area accordions: ${lang}`);
  if(/class="office-(?:main|secondary)"[^>]*>[\s\S]*?<figcaption>/i.test(html))errors.push(`office photo captions remain: ${lang}`);
  if(html.includes('Le bureau')||html.includes('La salle de réunion')||html.includes('The office')||html.includes('The meeting room'))errors.push(`office photo subtitle copy remains: ${lang}`);
  if(!html.includes('src="/Cabinet-Benomar/assets/samir-benomar.webp" alt=')||!html.includes('src="/Cabinet-Benomar/assets/yousra-benomar.webp" alt=')||!html.includes('width="1312" height="1199"')||!html.includes('width="996" height="1254"'))errors.push(`lawyer portrait source or intrinsic proportions changed: ${lang}`);
  for(const area of areaDescriptions)if(!html.includes(area.title[lang])||!html.includes(area[lang]))errors.push(`area description missing: ${area.id}: ${lang}`);
  if(html.includes('class="practice-group"')||/Maître Samir Benomar|Maître Yousra Benomar|Lawyer Samir Benomar|Lawyer Yousra Benomar|الأستاذة يسرا بنعمر/.test(html.slice(html.indexOf('id="domaines"'),html.indexOf('id="contact"'))))errors.push(`areas must be presented as a shared list: ${lang}`);
  if(!html.includes(config.contact.address)||!html.includes(config.contact.phoneDisplay)||!html.includes(config.contact.phoneHref))errors.push(`contact details: ${lang}`);
  if(!html.includes(`href="mailto:${config.contact.email}"`)||!html.includes(config.contact.email))errors.push(`confirmed email: ${lang}`);
  if(!html.includes(`data-whatsapp-phone="${config.contact.whatsappHref.replace(/\D/g,'')}"`))errors.push(`WhatsApp form recipient: ${lang}`);
  if(!html.includes(t.hoursValue))errors.push(`opening hours: ${lang}`);
  if(config.contact.googleMapsEmbedUrl!=="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3118.475840622538!2d-1.9182375999999997!3d34.6848086!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xd7865a3f73d13df%3A0x11847d761fdd5b53!2sCabinet%20d%E2%80%99avocats%20Benomar!5e1!3m2!1sfr!2sma!4v1798144203610!5m2!1sfr!2sma"||!html.includes(`src="${config.contact.googleMapsEmbedUrl.replace(/&/g,'&amp;')}"`)||!html.includes(`href="${config.contact.googleMapsUrl.replace(/&/g,'&amp;')}"`)||!html.includes(`title="${t.mapTitle}"`)||!html.includes('width="600" height="450" style="border:0;" allowfullscreen="" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"'))errors.push(`Google Maps link/embed/title: ${lang}`);
  if((html.match(/<iframe\b/g)||[]).length!==1)errors.push(`Google Maps iframe count: ${lang}`);
  if(!html.includes('data-callback-form')||!html.includes(`data-whatsapp-phone="212662079170"`))errors.push(`callback form or recipient: ${lang}`);
  for(const field of ['name="name"','name="phone"','name="day"','name="slot"','name="message"','name="consent"'])if(!html.includes(field))errors.push(`callback field ${field}: ${lang}`);
  for(const text of [t.callbackMessageLabel,t.callbackMessagePlaceholder,t.callbackPrivacyNote])if(!html.includes(text))errors.push(`localized callback message copy: ${lang}`);
  if(/name="(?:reason|details)"|class="whatsapp-link"|href="https:\/\/wa\.me\//.test(html))errors.push(`extra callback fields or direct WhatsApp link remain: ${lang}`);
  if(!html.includes('aria-live="polite"')||!html.includes('role="alert"')||!html.includes(t.appointmentNote))errors.push(`callback accessible state/note: ${lang}`);
  const schema=html.match(/<script type="application\/ld\+json">(.*?)<\/script>/);
  if(!schema)errors.push(`structured data missing: ${lang}`);else try{const json=JSON.parse(schema[1]);if(json['@type']!=='LegalService'||json.telephone!==config.contact.phoneDisplay||json.email!==config.contact.email||json.address.streetAddress!==config.contact.address||!json.openingHoursSpecification)errors.push(`structured data contact mismatch: ${lang}`)}catch{errors.push(`structured data invalid: ${lang}`)}
  if(/attente|à valider|awaiting confirmation|to be reviewed|in انتظار|في انتظار|subject to professional review/i.test(html))errors.push(`internal/pending visitor copy: ${lang}`);
  if(/testimonial|client reviews|success rate|cases won|résultats garantis|témoignages|نتائج مضمونة|آراء العملاء/i.test(html))errors.push(`promotional claims: ${lang}`);
  for(const slug of ['cabinet','samir-benomar','youssra-benomar','equipe','domaines','locaux','contact'])if(fs.existsSync(path.join(root,lang,slug,'index.html')))errors.push(`legacy multipage route: ${lang}/${slug}`);
}

if(new Set(titles).size!==3)errors.push('titles not unique');
if(new Set(descriptions).size!==3)errors.push('descriptions not unique');
const practice=JSON.parse(read('data/practice-areas.json'));
if(practice.length!==33||practice.some(area=>area.published!==false))errors.push('internal practice catalogue exposure');
const yousraExpected={fr:['Contentieux bancaire','Droit des affaires','Droit civil','Droit du travail','Droit de la famille et des successions'],en:['Banking litigation','Business law','Civil law','Employment law','Family and succession law'],ar:['المنازعات البنكية','قانون الأعمال','القانون المدني','قانون الشغل','قانون الأسرة والإرث']};
if(lawyers[0].areas.fr.length!==5||langs.some(lang=>JSON.stringify(lawyers[1].areas[lang])!==JSON.stringify(yousraExpected[lang]))||areaDescriptions.length!==7)errors.push('Samir profile or exact Yousra area list/order mismatch');
if(lawyers[0].portrait!=='/assets/samir-benomar.webp'||lawyers[1].portrait!=='/assets/yousra-benomar.webp'||!read('assets/site.css').includes('.lawyer.reverse .portrait img{width:90%;height:auto;margin-inline:auto;object-fit:contain}'))errors.push('portrait display-only adjustment/source preservation');
if(/"(?:officeLabel|meetingLabel)"\s*:/.test(read('data/onepage.json')))errors.push('removed office photo subtitle copy remains in source');
const sitemap=read('sitemap.xml'),robots=read('robots.txt');
if((sitemap.match(/<url>/g)||[]).length!==0)errors.push('sitemap should stay empty before publication');
if(!robots.includes('Disallow: /'))errors.push('robots crawl gate');
for(const asset of Object.values(config.assets))if(asset&&!fs.existsSync(path.join(root,asset.slice(1))))errors.push(`missing asset ${asset}`);
for(const asset of ['assets/favicon-16.png','assets/favicon-32.png','assets/apple-touch-icon.png','favicon.ico','favicon.svg','404.html','_redirects','serve-local.cjs','generate-favicon.cjs'])if(!fs.existsSync(path.join(root,asset)))errors.push(`missing production file ${asset}`);
for(const [asset,size]of [['assets/favicon-16.png',16],['assets/favicon-32.png',32],['assets/apple-touch-icon.png',180]]){const png=fs.readFileSync(path.join(root,asset));if(png.toString('hex',0,8)!=='89504e470d0a1a0a'||png.readUInt32BE(16)!==size||png.readUInt32BE(20)!==size)errors.push(`favicon size: ${asset}`)}
if(config.contact.emailConfirmed!==true||config.contact.callbackFormEnabled!==true)errors.push('latest contact/form configuration not applied');
if(config.contact.email!=='avocats.benomar@gmail.com')errors.push('confirmed email mismatch');
if(!config.contact.phoneHref.endsWith('212536704872'))errors.push('official telephone href');
if(!config.contact.whatsappHref.endsWith('212662079170'))errors.push('official WhatsApp destination');
if(config.professionalPublicationAuthorized!==false)errors.push('professional publication gate must remain closed');
if(!read('404.html').includes(`const base='${basePath}'`))errors.push('GitHub Pages 404 project base path');
if(!read('index.html').includes(`url=${basePath}/fr/`))errors.push('root language redirect project base path');
if(!read('404.template.html').includes('__BASE_PATH__'))errors.push('GitHub Pages 404 source template missing');
if(!read('_redirects').includes('/* /fr/ 302')||!read('_redirects').includes('/ar/* /ar/ 302'))errors.push('static host language redirects');
console.log(`One-page HTML: ${langs.length}; sections per page: ${ids.length}; base path: ${basePath||'/'}; common areas: ${areaDescriptions.length}; lawyer profile areas: Samir 5, Yousra ${lawyers[1].areas.fr.length}; callback: enabled (no backend); domain: ${domainConfigured?'configured':'not configured'}; publication authorized: false; errors: ${errors.length}`);
if(errors.length){console.error(errors.join('\n'));process.exitCode=1}else console.log('Language content, routes, contact, form, map, SEO gate, structured data, images and accessibility checks passed.');
