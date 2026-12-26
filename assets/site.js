(() => {
  const $ = selector => document.querySelector(selector);
  const root = document.documentElement;
  const theme = $('#theme');
  const day = () => root.dataset.theme !== 'dark';
  const arabic = () => root.lang === 'ar';
  const say = (en, ar) => arabic() ? ar : en;
  function updateTheme() {
    theme.title = day() ? 'Switch to dark mode' : 'Switch to light mode';
    theme.setAttribute('aria-label', theme.title);
    $('meta[name="theme-color"]').content = getComputedStyle(document.body).getPropertyValue('--bar').trim();
  }
  theme.hidden = false;
  updateTheme();
  theme.addEventListener('click', () => {
    root.dataset.theme = day() ? 'dark' : 'light';
    try { localStorage.setItem('mesh-theme', root.dataset.theme); } catch {}
    updateTheme();
  });

  const links = document.querySelectorAll('.topbar nav a');
  const progress = $('.reading-progress');
  const hero = $('.hero');
  const identity = $('.identity');
  const down = $('.scroll');
  const bar = $('.topbar');
  const blog = $('#blog');
  const contact = $('#contact');
  let active;
  function updateScroll() {
    const height = root.scrollHeight - innerHeight;
    if (progress) progress.style.transform = 'scaleX(' + Math.min(1,Math.max(0,scrollY/Math.max(height,1))) + ')';
    if (!hero) return;
    // Let the name fade before it reaches the menu bar.
    identity.style.opacity = Math.max(0, Math.min(1, 1.15 - scrollY/(innerHeight*.24)));
    down.classList.toggle('away', down.getBoundingClientRect().top < bar.getBoundingClientRect().bottom + 10);
    const top = Math.max(128, innerHeight*.39);
    let section = '#home';
    if (blog.getBoundingClientRect().top <= top) section='#blog';
    if (contact.getBoundingClientRect().top <= top || (height>0 && scrollY>=height-2)) section='#contact';
    if (active === section) return;
    active=section;
    for (const a of links) {
      if (a.hash===active) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
  }
  addEventListener('scroll',updateScroll,{passive:true});
  addEventListener('resize',updateScroll);
  addEventListener('pageshow',updateScroll);
  updateScroll();

  // Built from the post's own headings, so new posts need no extra markup.
  const chapters = $('.chapters');
  const findHeadings = () => Array.from(document.querySelectorAll('.post article:lang(' + root.lang + ') h2[id]'));
  let headings = findHeadings();
  let updateChapters;
  if (chapters && headings.length) {
    const button = chapters.querySelector('button');
    const list = chapters.querySelector('nav');
    const roomy = matchMedia('(min-width:1100px)');
    let items = [];
    const show = open => {
      button.setAttribute('aria-expanded', String(open));
      list.hidden = !open;
    };
    const restore = () => {
      let closed = false;
      try { closed = localStorage.getItem('mesh-chapters') === 'closed'; } catch {}
      show(roomy.matches && !closed);
    };
    // A short last chapter can't reach the top, so trust the click until the reader scrolls.
    let picked = null;
    const mark = () => {
      let index = headings.findLastIndex(h => h.getBoundingClientRect().top < innerHeight*.35);
      if (scrollY > 0 && scrollY >= root.scrollHeight - innerHeight - 2) index = headings.length-1;
      if (picked !== null) index = picked-1;
      items.forEach((a,i) => {
        if (i === index+1) a.setAttribute('aria-current','location');
        else a.removeAttribute('aria-current');
      });
    };
    button.addEventListener('click', () => {
      const open = list.hidden;
      show(open);
      if (roomy.matches) try { localStorage.setItem('mesh-chapters', open ? 'open' : 'closed'); } catch {}
    });
    updateChapters = () => {
      headings = findHeadings();
      picked = null;
      list.replaceChildren();
      items = [[say('Introduction','المقدمة'),'#top'], ...headings.map(h => [h.textContent,'#'+h.id])].map(([text,hash],i) => {
        const a = document.createElement('a');
        a.textContent = text;
        a.href = hash;
        a.addEventListener('click', () => { picked = i; mark(); });
        list.append(a);
        return a;
      });
      mark();
    };
    for (const type of ['wheel','touchmove','keydown','pointerdown']) {
      addEventListener(type, () => { picked = null; }, {passive:true});
    }
    // On small screens the list floats over the text, so get it out of the way.
    list.addEventListener('click', event => { if (!roomy.matches && event.target.closest('a')) show(false); });
    document.addEventListener('click', event => { if (!roomy.matches && !chapters.contains(event.target)) show(false); });
    addEventListener('keydown', event => {
      if (event.key !== 'Escape' || list.hidden || roomy.matches) return;
      show(false);
      button.focus();
    });
    roomy.addEventListener('change', restore);
    addEventListener('scroll', mark, {passive:true});
    addEventListener('resize', mark);
    restore();
    updateChapters();
    chapters.hidden = false;
  }

  const readings = {
    en: [
      ['01:53','01:05','−48 min','The clock appears to go backward.'],
      ['01:53 −04:00','01:05 −05:00','12 min','The two local times use different UTC offsets.'],
      ['05:53 UTC','06:05 UTC','12 min','On a shared clock, the finish comes after the start.']
    ],
    // The invisible marks keep times and signs in left-to-right order.
    ar: [
      ['01:53','01:05','\u2066−48\u2069 دقيقة','تبدو الساعة وكأنها عادت إلى الوراء.'],
      ['\u206601:53 −04:00\u2069','\u206601:05 −05:00\u2069','12 دقيقة','للوقتين المحليين فارقان مختلفان عن UTC.'],
      ['\u206605:53 UTC\u2069','\u206606:05 UTC\u2069','12 دقيقة','على ساعة مشتركة، تأتي النهاية بعد البداية.']
    ]
  };
  for (const demo of document.querySelectorAll('.clock-demo')) {
    const modes = readings[demo.closest('[lang]').lang];
    const selector = demo.querySelector('.time-selector');
    const buttons = Array.from(selector.querySelectorAll('button'));
    buttons.forEach((button,index) => button.addEventListener('click', () => {
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b===button)));
      demo.querySelectorAll('[data-reading]').forEach((node,i) => {
        node.textContent = modes[index][i];
      });
    }));
    selector.hidden = false;
  }
  const copy = $('#copy');
  if (copy && navigator.clipboard) {
    copy.hidden = false;
    let timer;
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(location.href.split('#')[0]);
        copy.querySelector('span').textContent = say('Link copied','تم نسخ الرابط');
      } catch {
        copy.querySelector('span').textContent = say('Copy unavailable','تعذّر النسخ');
      }
      clearTimeout(timer);
      timer = setTimeout(() => copy.querySelector('span').textContent = say('Copy link','نسخ الرابط'),2400);
    });
  }

  // Posts can hold two languages. Both are in the page, and the style sheet shows one.
  const language = $('.language');
  if (language) {
    const title = $('title');
    const titles = { en: title.textContent, ar: title.dataset.ar };
    const labels = Array.from(document.querySelectorAll('[data-ar-label]'), node => [node, node.getAttribute('aria-label'), node.dataset.arLabel]);
    function updateLanguage() {
      document.title = titles[root.lang];
      for (const [node, en, ar] of labels) node.setAttribute('aria-label', say(en, ar));
      for (const button of language.children) if (button.type) button.setAttribute('aria-pressed', String(button.lang === root.lang));
      if (copy) copy.querySelector('span').textContent = say('Copy link','نسخ الرابط');
      updateChapters?.();
      updateScroll();
    }
    language.addEventListener('click', event => {
      const next = event.target.closest('button')?.lang;
      if (!next || next === root.lang) return;
      // Stay at the same place in the post.
      const index = headings.findLastIndex(h => h.getBoundingClientRect().top < innerHeight*.35);
      const offset = headings[index]?.getBoundingClientRect().top;
      root.lang = next;
      root.dir = next === 'ar' ? 'rtl' : 'ltr';
      try { localStorage.setItem('mesh-lang', next); } catch {}
      updateLanguage();
      if (index >= 0 && headings[index]) scrollTo({ top: scrollY + headings[index].getBoundingClientRect().top - offset, behavior: 'instant' });
    });
    updateLanguage();
    language.hidden = false;
    // A link to a chapter works in either language.
    const linked = location.hash && document.getElementById(location.hash.slice(1));
    if (linked && !linked.getClientRects().length) {
      document.getElementById(arabic() ? linked.id + '-ar' : linked.id.replace(/-ar$/, ''))?.scrollIntoView();
    }
  }

  // Keep the language switch right under the chapters as they open and close.
  let pill;
  if (chapters) {
    const settle = () => {
      root.style.setProperty('--under-chapters', chapters.offsetTop + chapters.offsetHeight + 12 + 'px');
      pill?.update();
    };
    new ResizeObserver(settle).observe(chapters);
    addEventListener('resize', settle);
    settle();
  }

  // Liquid glass. Browsers that can't bend the page get more frost instead.
  if (window.liquidGlass) {
    const { create, refracts } = liquidGlass;
    const glass = (selector, options) => {
      const node = $(selector);
      if (!node) return;
      const radius = parseFloat(getComputedStyle(node).borderTopLeftRadius);
      return create(node, { radius, promote: false, ...options, blur: refracts ? options.blur : 18 });
    };
    glass('.topbar', { blur: 6, rim: 1.1 });
    glass('.scroll', { blur: 1, rim: 1.1, radius: 9999 });
    glass('.sheet:not(.post)', { blur: 2, reflect: false });
    pill = glass('.language', { blur: 6, rim: 1.1, reflect: false });
    glass('.chapters', { blur: 6, reflect: false });
  }
})();
