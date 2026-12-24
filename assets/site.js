(() => {
  const $ = selector => document.querySelector(selector);
  const root = document.documentElement;
  const theme = $('#theme');
  const day = () => root.dataset.theme !== 'dark';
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
  const blog = $('#blog');
  const contact = $('#contact');
  let active;
  function updateScroll() {
    const height = root.scrollHeight - innerHeight;
    if (progress) progress.style.transform = 'scaleX(' + Math.min(1,Math.max(0,scrollY/Math.max(height,1))) + ')';
    if (!hero) return;
    // Let the name fade before it reaches the menu bar.
    identity.style.opacity = Math.max(0, Math.min(1, 1.15 - scrollY/(innerHeight*.24)));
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
  const headings = Array.from(document.querySelectorAll('.post h2[id]'));
  if (chapters && headings.length) {
    const button = chapters.querySelector('button');
    const list = chapters.querySelector('nav');
    const roomy = matchMedia('(min-width:1100px)');
    const items = [['Introduction','#top'], ...headings.map(h => [h.textContent,'#'+h.id])].map(([text,hash]) => {
      const a = document.createElement('a');
      a.textContent = text;
      a.href = hash;
      list.append(a);
      return a;
    });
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
    items.forEach((a,i) => a.addEventListener('click', () => { picked = i; mark(); }));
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
    mark();
    chapters.hidden = false;
  }

  const selector = $('.time-selector');
  if (selector) {
    const modes = [
      ['01:53','01:05','−48 min','The clock appears to go backward.'],
      ['01:53 −04:00','01:05 −05:00','12 min','The two local times use different UTC offsets.'],
      ['05:53 UTC','06:05 UTC','12 min','On a shared clock, the finish comes after the start.']
    ];
    const buttons = Array.from(selector.querySelectorAll('button'));
    buttons.forEach((button,index) => button.addEventListener('click', () => {
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b===button)));
      document.querySelectorAll('[data-reading]').forEach((node,i) => {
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
        copy.querySelector('span').textContent = 'Link copied';
      } catch {
        copy.querySelector('span').textContent = 'Copy unavailable';
      }
      clearTimeout(timer);
      timer = setTimeout(() => copy.querySelector('span').textContent = 'Copy link',2400);
    });
  }
})();
