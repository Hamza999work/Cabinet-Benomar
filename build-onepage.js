const fs = require('fs');
const path = require('path');
const root = __dirname;
const readJson = name => JSON.parse(fs.readFileSync(path.join(root, 'data', name), 'utf8').replace(/^\uFEFF/, ''));
const config = readJson('site-config.json');
const copy = readJson('onepage.json');
const { lawyers } = readJson('lawyers.json');
const { members } = readJson('team.json');
const areaDescriptions = readJson('practice-area-descriptions.json');
require('./generate-favicon.cjs');
const origin = (config.domain || '').replace(/\/+$/, '');
const basePath = `/${String(config.basePath || '').replace(/^\/+|\/+$/g, '')}`.replace(/^\/$/, '');
const sitePath = value => `${basePath}/${String(value).replace(/^\/+/, '')}`;
const hasDomain = /^https:\/\/[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/i.test(origin);
const publicationAuthorized = config.professionalPublicationAuthorized === true;
const sections = ['accueil', 'cabinet', 'avocats', 'equipe', 'domaines', 'contact'];
const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const text = value => esc(value).replace(/\n/g, '<br>');
const tag = (name, value, attrs = '') => `<${name}${attrs}>${value}</${name}>`;

function renderCallbackForm(t, config, lang) {
  const slots = config.contact.callbackSlots.map(slot => `<option value="${esc(slot[lang])}">${esc(slot[lang])}</option>`).join('');
  return `<form class="callback-form" data-callback-form data-whatsapp-phone="${esc(config.contact.whatsappHref.replace(/\D/g,''))}" data-error-text="${esc(t.callbackError)}" data-message-type="${esc(t.callbackTitle)}" data-message-name="${esc(t.fullName)}" data-message-phone="${esc(t.phone)}" data-message-day="${esc(t.callbackDay)}" data-message-slot="${esc(t.callbackSlot)}" data-message-label="${esc(t.callbackMessageLabel)}" novalidate><h3>${esc(t.callbackTitle)}</h3><p>${esc(t.callbackIntro)}</p><label>${esc(t.fullName)}<input name="name" autocomplete="name" required maxlength="120" aria-describedby="callback-error"></label><label>${esc(t.phone)}<input name="phone" type="tel" inputmode="tel" autocomplete="tel" required aria-describedby="callback-error"></label><label>${esc(t.callbackDay)}<input name="day" type="date" data-callback-day required aria-describedby="callback-error"></label><label>${esc(t.callbackSlot)}<select name="slot" required aria-describedby="callback-error"><option value="">${esc(t.chooseSlot)}</option>${slots}</select></label><label>${esc(t.callbackMessageLabel)}<textarea name="message" rows="3" maxlength="1000" placeholder="${esc(t.callbackMessagePlaceholder)}" aria-describedby="callback-sensitive-note"></textarea></label><p class="callback-sensitive-note" id="callback-sensitive-note">${esc(t.callbackPrivacyNote)}</p><label class="callback-consent"><input type="checkbox" name="consent" required aria-describedby="callback-error"><span>${esc(t.callbackConsent)}</span></label><p class="form-error" id="callback-error" data-form-error role="alert" aria-live="polite"></p><button type="submit">${esc(t.sendRequest)}</button><p class="form-note">${esc(t.appointmentNote)}</p></form>`;
}

function render(lang) {
  const t = copy[lang];
  const navItems = [t.cabinet, t.lawyers, t.team, t.areas, t.contact];
  const navSections = sections.slice(1, 6);
  const nav = navItems.map((label, i) => `<a href="#${navSections[i]}">${esc(label)}</a>`).join('');
  const languageLabels = {fr:'FR',ar:'AR',en:'EN'};
  const languageControl = `<div class="language-switcher"><button class="language-toggle" type="button" data-lang-toggle aria-haspopup="listbox" aria-expanded="false" aria-label="${esc(t.switchLang)}"><span data-current-lang>${languageLabels[lang]}</span><span class="language-chevron" aria-hidden="true">⌄</span></button><div class="language-options" role="listbox" aria-label="${esc(t.switchLang)}" hidden>${['fr','ar','en'].map(code=>`<button type="button" role="option" data-language="${code}" aria-selected="${code===lang}">${languageLabels[code]}<span>${esc(copy[code].languageName)}</span></button>`).join('')}</div></div>`;
  const image = (src, alt, width, height, extra = '') => `<img src="${esc(sitePath(src))}" alt="${esc(alt)}" width="${width}" height="${height}" ${extra}>`;
  const list = items => `<ul>${items.map(item => `<li>${text(item)}</li>`).join('')}</ul>`;
  const lawyerBlocks = lawyers.map((lawyer, i) => {
    const align = i ? 'lawyer reverse' : 'lawyer';
    const displayName = lang === 'ar' && lawyer.id === 'yousra-benomar' ? 'يسرا بنعمر' : lawyer.name;
    const details = `<div class="lawyer-copy"><p class="eyebrow">${esc(lawyer.title[lang])}</p><h3>${esc(lawyer.name)}</h3><div class="detail-columns"><div><h4>${esc(t.education)}</h4>${list(lawyer.education[lang])}</div><div><h4>${esc(t.career)}</h4>${list(lawyer.career[lang])}</div></div>${lawyer.areas[lang].length ? `<div class="lawyer-areas"><h4>${esc(t.areas)}</h4>${list(lawyer.areas[lang])}</div>` : ''}</div>`;
    const portraitSet = i ? `${sitePath('/assets/yousra-benomar-720.webp')} 720w, ${sitePath('/assets/yousra-benomar.webp')} 996w` : `${sitePath('/assets/samir-benomar-720.webp')} 720w, ${sitePath('/assets/samir-benomar.webp')} 1312w`;
    const portrait = `<figure class="portrait">${image(lawyer.portrait, t[lawyer.altKey], i ? 996 : 1312, i ? 1254 : 1199, `srcset="${portraitSet}" sizes="(max-width: 680px) 86vw, (max-width: 1000px) 35vw, 34vw" loading="lazy" decoding="async"`)}<figcaption>${esc(lang==='fr'?`Maître ${lawyer.name}`:lang==='en'?`Lawyer ${lawyer.name}`:`${lawyer.id==='yousra-benomar'?'الأستاذة':'الأستاذ'} ${displayName}`)}</figcaption></figure>`;
    const professionalName = lang === 'fr' ? `Maître ${lawyer.name}` : lang === 'en' ? `Lawyer ${lawyer.name}` : `${lawyer.id==='yousra-benomar'?'الأستاذة':'الأستاذ'} ${displayName}`;
    const titledDetails = details.replace(`<h3>${esc(lawyer.name)}</h3>`, `<h3>${esc(professionalName)}</h3>`);
    return `<article class="${align}" id="${esc(lawyer.id)}">${portrait}${titledDetails}</article>`;
  }).join('');
  const teamRows = members.map((member, i) => `<li class="team-row"><span class="team-index">0${i + 1}</span><h3>${esc(member.name)}</h3><div class="team-role"><p>${esc(member.role[lang])}</p><span>${esc(t.since)} ${esc(String(member.since))}</span></div></li>`).join('');
  let areaIndex = 0;
  const areaGroups = lawyers.map(lawyer => {
    const title = lang === 'fr' ? `Maître ${lawyer.name}` : lang === 'en' ? `Lawyer ${lawyer.name}` : lawyer.id === 'yousra-benomar' ? 'الأستاذة يسرا بنعمر' : 'الأستاذ سمير بنعمر';
    const rows = lawyer.areas[lang].map(area => {
      const description = areaDescriptions.find(entry => entry.title[lang] === area);
      if (!description) throw new Error(`Missing ${lang} description for ${area}`);
      const id = ++areaIndex;
      return `<li class="area-item"><button class="area-trigger" type="button" aria-expanded="false" aria-controls="area-description-${id}"><span class="area-index">${String(id).padStart(2,'0')}</span><span class="area-name">${esc(area)}</span><span class="area-arrow" aria-hidden="true">→</span></button><div class="area-description" id="area-description-${id}" hidden><p>${esc(description[lang])}</p></div></li>`;
    }).join('');
    return `<div class="practice-group"><h3>${esc(title)}</h3><ol class="areas-list">${rows}</ol></div>`;
  }).join('');
  const officeSet = `${sitePath('/assets/cabinet-bureau-640.webp')} 640w, ${sitePath('/assets/cabinet-bureau.webp')} 1198w`;
  const officeHero = image(config.assets.office, t.officeAlt, 1198, 1600, `class="hero-photo" srcset="${officeSet}" sizes="100vw" fetchpriority="high" decoding="async"`);
  const cabinetOffice = image(config.assets.office, t.officeAlt, 1198, 1600, `class="office-photo" srcset="${officeSet}" sizes="(max-width: 680px) 86vw, 65vw" loading="lazy" decoding="async"`);
  const meeting = config.assets.meeting
    ? image(config.assets.meeting, t.meetingAlt, 1600, 1198, `class="meeting-photo" srcset="${sitePath('/assets/cabinet-reunion-640.webp')} 640w, ${sitePath('/assets/cabinet-reunion.webp')} 1600w" sizes="(max-width: 680px) 34vw, 35vw" loading="lazy" decoding="async"`)
    : `<div class="missing-photo" role="img" aria-label="${esc(t.meetingMissing)}"><span>${esc(t.meetingMissing)}</span></div>`;
  const logoHeader = image(config.assets.logo, t.logoAlt, 1600, 1600, 'class="logo-image"');
  const logoFooter = image(config.assets.logo, t.logoAlt, 1600, 1600, 'class="logo-image" loading="lazy" decoding="async"');
  const metadataUrl = hasDomain ? `${origin}${basePath}/${lang}/` : '';
  const languages = hasDomain ? Object.keys(copy).map(l => `<link rel="alternate" hreflang="${l}" href="${origin}${basePath}/${l}/">`).join('') + `<link rel="alternate" hreflang="x-default" href="${origin}${basePath}/fr/">` : '';
  const canonical = hasDomain ? `<link rel="canonical" href="${metadataUrl}">` : '';
  const socialUrl = hasDomain ? `<meta property="og:url" content="${metadataUrl}">` : '';
  const professionalName = lawyer => lang === 'fr' ? `Maître ${lawyer.name}` : lang === 'en' ? `Lawyer ${lawyer.name}` : `${lawyer.id==='yousra-benomar'?'الأستاذة يسرا بنعمر':'الأستاذ سمير بنعمر'}`;
  const schema = {
    '@context': 'https://schema.org', '@type': 'LegalService',
    name: config.name, telephone: config.contact.phoneDisplay,
    address: { '@type': 'PostalAddress', streetAddress: config.contact.address, addressLocality: 'Oujda', addressCountry: 'MA' },
    email: config.contact.emailConfirmed ? config.contact.email : undefined,
    openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: config.contact.businessHours.days.map(day=>`https://schema.org/${day}`), opens: config.contact.businessHours.opens, closes: config.contact.businessHours.closes }],
    areaServed: { '@type': 'City', name: 'Oujda' },
    image: hasDomain ? `${origin}${sitePath(config.assets.office)}` : undefined,
    employee: lawyers.map(lawyer => ({ '@type': 'Person', name: professionalName(lawyer), jobTitle: lawyer.title[lang] }))
  };
  if (hasDomain) schema.url = metadataUrl;
  const structuredData = JSON.stringify(schema).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="${t.lang}" dir="${t.dir}" data-base-path="${esc(basePath)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#591C2B">
  <style>.site-preloader{position:fixed;inset:0;z-index:9999;display:grid;place-content:center;justify-items:center;gap:18px;background:#F6F0E8;opacity:1;visibility:visible;transition:opacity .32s ease,visibility .32s ease}.site-preloader.is-hidden{opacity:0;visibility:hidden;pointer-events:none}.site-preloader-logo{display:block;width:230px;height:86px;object-fit:cover}.site-preloader-indicator{width:76px;height:1px;overflow:hidden;background:rgba(89,28,43,.18)}.site-preloader-indicator::after{content:"";display:block;width:42%;height:100%;background:#591C2B;animation:site-preloader-progress 1.1s ease-in-out infinite}@keyframes site-preloader-progress{0%{transform:translateX(-110%)}100%{transform:translateX(250%)}}@media(prefers-reduced-motion:reduce){.site-preloader{transition:none}.site-preloader-indicator::after{animation:none;transform:translateX(70%)}}</style>
  <meta name="robots" content="${publicationAuthorized ? 'index,follow' : 'noindex,nofollow'}">
  <title>${esc(t.homeTitle)}</title>
  <meta name="description" content="${esc(t.description)}">
  ${canonical}${languages}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${esc(config.name)}">
  <meta property="og:locale" content="${lang === 'ar' ? 'ar_MA' : lang === 'en' ? 'en_GB' : 'fr_MA'}">
  <meta property="og:title" content="${esc(t.homeTitle)}">
  <meta property="og:description" content="${esc(t.description)}">
  <meta name="twitter:title" content="${esc(t.homeTitle)}">
  <meta name="twitter:description" content="${esc(t.description)}">
  ${socialUrl}
  <meta name="twitter:card" content="summary_large_image">
  ${hasDomain ? `<meta property="og:image" content="${origin}${sitePath(config.assets.office)}"><meta property="og:image:alt" content="${esc(t.officeAlt)}"><meta name="twitter:image" content="${origin}${sitePath(config.assets.office)}">` : ''}
  <link rel="icon" href="${sitePath('/favicon.svg')}?v=3" type="image/svg+xml">
  <link rel="icon" href="${sitePath('/favicon.ico')}?v=3" sizes="any">
  <link rel="icon" href="${sitePath('/assets/favicon-16.png')}?v=3" type="image/png" sizes="16x16">
  <link rel="icon" href="${sitePath('/assets/favicon-32.png')}?v=2" type="image/png" sizes="32x32">
  <link rel="apple-touch-icon" href="${sitePath('/assets/apple-touch-icon.png')}?v=2" sizes="180x180">
  <link rel="preload" as="image" href="${esc(sitePath(config.assets.office))}" imagesrcset="${esc(officeSet)}" imagesizes="100vw" fetchpriority="high">
  <link rel="stylesheet" href="${sitePath('/assets/site.css')}">
  <script type="application/ld+json">${structuredData}</script>
</head>
<body aria-busy="true">
  <div class="site-preloader" data-site-preloader role="status" aria-live="polite" aria-label="${esc(t.loadingLabel)}"><img class="site-preloader-logo" src="${sitePath(config.assets.logo)}" alt="${esc(t.brand)}" width="230" height="86" fetchpriority="high"><span class="site-preloader-indicator" aria-hidden="true"></span></div>
  <script>(()=>{const screen=document.querySelector('[data-site-preloader]');if(!screen)return;let finished=false;const finish=()=>{if(finished)return;finished=true;screen.classList.add('is-hidden');document.body.setAttribute('aria-busy','false');window.setTimeout(()=>screen.remove(),380)};const images=Promise.all([...document.querySelectorAll('.hero-photo,.site-preloader-logo')].map(image=>image.decode().catch(()=>{})));const fonts=document.fonts?.ready||Promise.resolve();const loaded=document.readyState==='complete'?Promise.resolve():new Promise(resolve=>window.addEventListener('load',resolve,{once:true}));Promise.race([Promise.all([images,fonts,loaded]),new Promise(resolve=>window.setTimeout(resolve,4500))]).then(finish);window.setTimeout(finish,5000)})()</script>
  <header class="site-header" data-site-header>
    <a class="logo-frame" href="#accueil" aria-label="${esc(t.brand)}">${logoHeader}</a>
    <button class="menu-toggle" type="button" aria-label="${esc(t.menu)}" data-open-label="${esc(t.menu)}" data-close-label="${esc(t.closeMenu)}" aria-controls="primary-navigation" aria-expanded="false"><span></span><span></span></button>
    <nav class="nav" id="primary-navigation" aria-label="${esc(t.home)}">${nav}${languageControl}</nav>
  </header>
  <main>
    <section class="hero" id="accueil" aria-labelledby="hero-title">
      ${officeHero}
      <div class="hero-shade"></div>
      <div class="hero-content"><p class="hero-kicker">${esc(t.eyebrow)}</p><h1 id="hero-title">${text(t.heroTitle)}</h1><p class="hero-name">${esc(t.heroIntro)}</p><a class="hero-scroll" href="#cabinet"><span>${esc(t.cabinet)}</span><i aria-hidden="true">↓</i></a></div>
    </section>
    <section class="section cabinet-section" id="cabinet" aria-labelledby="cabinet-title">
      <div class="section-top"><span class="section-number">01</span><p class="eyebrow">${esc(t.brand)}</p></div>
      <div class="editorial-grid"><div class="editorial-heading"><h2 id="cabinet-title">${esc(t.cabinetTitle)}</h2><span class="brass-rule"></span></div><div class="editorial-copy">${t.cabinetParagraphs.map((paragraph,i)=>`<p class="${i===0?'lead':'cabinet-body'}">${esc(paragraph)}</p>`).join('')}<p class="location-line">${esc(t.place)}</p></div></div>
      <div class="office-composition"><figure class="office-main">${cabinetOffice}<figcaption>${esc(t.officeLabel)}</figcaption></figure><figure class="office-secondary">${meeting}<figcaption>${esc(t.meetingLabel)}</figcaption></figure></div>
    </section>
    <section class="section lawyers-section" id="avocats" aria-labelledby="lawyers-title">
      <div class="section-top"><span class="section-number">02</span><p class="eyebrow">${esc(t.lawyersIntro)}</p></div><h2 id="lawyers-title">${esc(t.lawyers)}</h2>${lawyerBlocks}
    </section>
    <section class="section team-section" id="equipe" aria-labelledby="team-title">
      <div class="section-top"><span class="section-number">03</span><p class="eyebrow">${esc(t.teamIntro)}</p></div><div class="team-heading"><h2 id="team-title">${esc(t.team)}</h2><p>${esc(t.teamIntro)}</p></div><ol class="team-list">${teamRows}</ol>
    </section>
    <section class="section areas-section" id="domaines" aria-labelledby="areas-title">
      <div class="section-top"><span class="section-number">04</span><p class="eyebrow">${esc(t.areas)}</p></div><h2 id="areas-title">${esc(t.areasTitle)}</h2><p class="areas-note">${esc(t.areasNote)}</p>${areaGroups}
    </section>
    <section class="section contact-section" id="contact" aria-labelledby="contact-title">
      <div class="section-top"><span class="section-number">05</span><p class="eyebrow">${esc(t.place)}</p></div><div class="contact-grid"><div><h2 id="contact-title">${esc(t.contactTitle)}</h2><p class="contact-note">${esc(t.footerNote)}</p></div><div class="contact-details"><div><h3>${esc(t.address)}</h3><address>${esc(lang === 'ar' ? t.addressValue : config.contact.address)}</address><a class="map-link" href="${esc(config.contact.googleMapsUrl)}" target="_blank" rel="noopener noreferrer">${esc(t.openMap)}</a></div><div><h3>${esc(t.phone)}</h3><a class="phone-link" href="${esc(config.contact.phoneHref)}" aria-label="${esc(t.phoneAria)}" dir="ltr">${esc(config.contact.phoneDisplay)}</a></div>${config.contact.emailConfirmed && config.contact.email ? `<div><h3>${esc(t.email)}</h3><a class="email-link" href="mailto:${esc(config.contact.email)}">${esc(config.contact.email)}</a></div>` : ''}<div><h3>${esc(t.hoursTitle)}</h3><p class="hours-value">${esc(t.hoursValue)}</p></div></div></div><div class="map-frame"><iframe src="${esc(config.contact.googleMapsEmbedUrl)}" title="${esc(t.mapTitle)}" width="600" height="450" style="border:0;" allowfullscreen="" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>${config.contact.callbackFormEnabled ? renderCallbackForm(t, config, lang) : ''}
    </section>
  </main>
  <footer class="site-footer"><div class="footer-main"><div class="footer-identity"><a class="footer-logo" href="#accueil" aria-label="${esc(t.brand)}">${logoFooter}</a><p>${esc(t.brand)}</p><span>${esc(config.location.city)}, ${esc(config.location.country)}</span></div><div class="footer-column"><h2>${esc(t.navigation)}</h2><nav aria-label="${esc(t.navigation)}">${nav}</nav></div><div class="footer-column"><h2>${esc(t.contact)}</h2><address>${esc(lang === 'ar' ? t.addressValue : config.contact.address)}</address><a href="${esc(config.contact.phoneHref)}" dir="ltr">${esc(config.contact.phoneDisplay)}</a>${config.contact.emailConfirmed && config.contact.email ? `<a href="mailto:${esc(config.contact.email)}">${esc(config.contact.email)}</a>` : ''}</div></div><p class="copyright">© <span data-current-year></span> ${esc(t.copyright)}. ${esc(t.rightsReserved)}</p></footer>
  <script src="${sitePath('/assets/site.js')}" defer></script>
</body>
</html>`;
}

for (const lang of Object.keys(copy)) {
  fs.mkdirSync(path.join(root, lang), { recursive: true });
  fs.writeFileSync(path.join(root, lang, 'index.html'), render(lang));
  for (const slug of ['cabinet', 'samir-benomar', 'youssra-benomar', 'equipe', 'domaines', 'locaux', 'contact']) {
    const legacy = path.resolve(root, lang, slug);
    const relative = path.relative(root, legacy);
    if (!relative.startsWith('..') && fs.existsSync(legacy)) fs.rmSync(legacy, { recursive: true, force: true });
  }
}

const homePath = `${basePath}/fr/`;
fs.writeFileSync(path.join(root, 'index.html'), `<!doctype html><html lang="fr" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Cabinet BENOMAR – Avocats</title><link rel="icon" href="${sitePath('/favicon.svg')}" type="image/svg+xml"><link rel="icon" href="${sitePath('/favicon.ico')}" sizes="any"><meta name="robots" content="noindex,nofollow"><meta http-equiv="refresh" content="0;url=${homePath}"></head><body><p>Cabinet BENOMAR · <a href="${homePath}">Français</a> · <a href="${basePath}/ar/">العربية</a> · <a href="${basePath}/en/">English</a></p></body></html>`);
const notFoundTemplate = fs.readFileSync(path.join(root, '404.template.html'), 'utf8');
fs.writeFileSync(path.join(root, '404.html'), notFoundTemplate.replaceAll('__BASE_PATH__', basePath));

const sitemapEntries = hasDomain && publicationAuthorized ? Object.keys(copy).map(lang => `<url><loc>${origin}${basePath}/${lang}/</loc></url>`).join('') : '';
fs.writeFileSync(path.join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sitemapEntries}</urlset>`);
fs.writeFileSync(path.join(root, 'robots.txt'), `User-agent: *\n${publicationAuthorized ? 'Allow: /' : 'Disallow: /'}\n${hasDomain && publicationAuthorized ? `Sitemap: ${origin}/sitemap.xml\n` : ''}`);
console.log(`Generated ${Object.keys(copy).length} one-page language versions.`);
