(()=>{
  const menu=document.querySelector('.menu-toggle');
  const nav=document.querySelector('.nav');
  const languageToggle=document.querySelector('[data-lang-toggle]');
  const languageOptions=document.querySelector('.language-options');
  const languageButtons=[...document.querySelectorAll('[data-language]')];
  const setOpen=open=>{
    menu?.setAttribute('aria-expanded',String(open));
    if(menu)menu.setAttribute('aria-label',open?menu.dataset.closeLabel:menu.dataset.openLabel);
    nav?.classList.toggle('open',open);
  };
  menu?.addEventListener('click',()=>setOpen(menu.getAttribute('aria-expanded')!=='true'));
  nav?.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>setOpen(false)));
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&menu?.getAttribute('aria-expanded')==='true'){setOpen(false);menu.focus()}});
  const closeLanguages=returnFocus=>{if(!languageToggle||!languageOptions)return;languageOptions.hidden=true;languageToggle.setAttribute('aria-expanded','false');if(returnFocus)languageToggle.focus()};
  const openLanguages=()=>{if(!languageToggle||!languageOptions)return;languageOptions.hidden=false;languageToggle.setAttribute('aria-expanded','true');languageButtons.find(button=>button.getAttribute('aria-selected')==='true')?.focus()};
  languageToggle?.addEventListener('click',()=>languageOptions.hidden?openLanguages():closeLanguages(false));
  languageToggle?.addEventListener('keydown',event=>{if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();openLanguages()}});
  languageOptions?.addEventListener('keydown',event=>{
    const current=languageButtons.indexOf(document.activeElement);let next=current;
    if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeLanguages(true);return}
    if(event.key==='ArrowDown')next=(current+1)%languageButtons.length;
    else if(event.key==='ArrowUp')next=(current-1+languageButtons.length)%languageButtons.length;
    else if(event.key==='Home')next=0;else if(event.key==='End')next=languageButtons.length-1;else return;
    event.preventDefault();languageButtons[next].focus();
  });
  const basePath=(document.documentElement.dataset.basePath||'').replace(/\/$/,'');
  languageButtons.forEach(button=>button.addEventListener('click',()=>{const section=location.hash.slice(1)||'accueil';location.href=`${basePath}/${button.dataset.language}/#${section}`}));
  document.addEventListener('pointerdown',event=>{if(!event.target.closest('.language-switcher'))closeLanguages(false)});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!languageOptions?.hidden)closeLanguages(true)});
  const header=document.querySelector('[data-site-header]');
  const updateHeader=()=>header?.classList.toggle('is-scrolled',window.scrollY>24);
  updateHeader();window.addEventListener('scroll',updateHeader,{passive:true});
  document.querySelectorAll('[data-current-year]').forEach(node=>node.textContent=String(new Date().getFullYear()));
  document.querySelectorAll('[data-callback-form]').forEach(form=>{
    const dayField=form.querySelector('[data-callback-day]');
    if(dayField){const date=new Date();dayField.min=new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,10)}
    form.addEventListener('submit',event=>{
      event.preventDefault();
      const data=new FormData(form),name=String(data.get('name')||'').trim(),phone=String(data.get('phone')||'').trim(),day=String(data.get('day')||'').trim(),slot=String(data.get('slot')||'').trim(),messageText=String(data.get('message')||'').trim(),consent=data.get('consent')==='on';
      const phoneDigits=phone.replace(/\D/g,'');
      const error=form.querySelector('[data-form-error]');
      const today=new Date(),todayValue=new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
      if(!name||name.length>120||! /^[+()\d\s.-]{8,24}$/.test(phone)||phoneDigits.length<9||phoneDigits.length>15||!day||day<todayValue||!slot||!consent){
        error.textContent=form.dataset.errorText;
        if(!name)form.elements.name.focus();else if(phoneDigits.length<9||phoneDigits.length>15)form.elements.phone.focus();else if(!day||day<todayValue)form.elements.day.focus();else if(!slot)form.elements.slot.focus();else if(!consent)form.elements.consent.focus();
        return;
      }
      error.textContent='';
      const message=`${form.dataset.messageType}\n${form.dataset.messageName}: ${name}\n${form.dataset.messagePhone}: ${phone}\n${form.dataset.messageDay}: ${day}\n${form.dataset.messageSlot}: ${slot}${messageText?`\n${form.dataset.messageLabel}: ${messageText}`:''}`;
      window.open(`https://wa.me/${form.dataset.whatsappPhone}?text=${encodeURIComponent(message)}`,'_blank','noopener,noreferrer');
    });
  });
  document.querySelectorAll('.area-trigger').forEach(button=>button.addEventListener('click',()=>{
    const panel=document.getElementById(button.getAttribute('aria-controls')),opening=button.getAttribute('aria-expanded')!=='true';
    button.setAttribute('aria-expanded',String(opening));
    if(opening){panel.hidden=false;requestAnimationFrame(()=>panel.classList.add('is-open'))}
    else{panel.classList.remove('is-open');const finish=()=>{panel.hidden=true;panel.removeEventListener('transitionend',finish)};panel.addEventListener('transitionend',finish);window.setTimeout(finish,400)}
  }));
  if('IntersectionObserver'in window){
    const links=[...document.querySelectorAll('.nav a')];
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(entry.isIntersecting){links.forEach(link=>link.toggleAttribute('aria-current',link.hash===`#${entry.target.id}`))}
    }),{rootMargin:'-25% 0px -60% 0px'});
    document.querySelectorAll('main section[id]').forEach(section=>observer.observe(section));
  }
})();
