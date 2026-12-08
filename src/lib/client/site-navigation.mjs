// Shared header navigation; no location, provider or checkout logic is duplicated here.
export function initSiteNavigation({ onZip, doc = document, win = window } = {}) {
  const header = doc.querySelector('.site-header');
  if (!header || header.dataset.navigationReady) return;
  header.dataset.navigationReady = 'true';
  const scrim = doc.getElementById('nav-scrim');
  const drawer = doc.getElementById('mobile-drawer');
  const mobileBtn = doc.getElementById('mobile-menu-btn');
  const drawerCloseBtn = doc.getElementById('drawer-close');
  const media = win.matchMedia('(max-width: 900px)');
  if (scrim) doc.body.appendChild(scrim);
  if (drawer) doc.body.appendChild(drawer);
  const desktopGroups = [...header.querySelectorAll('.nav-group')];
  const drawerGroups = [...(drawer?.querySelectorAll('.drawer-group') ?? [])];
  const setGroup = (group, open, mobile = false) => {
    group.classList.toggle('open', open);
    group.querySelector(mobile ? '.drawer-group-btn' : '.nav-trigger')?.setAttribute('aria-expanded', String(open));
    const panel = group.querySelector(mobile ? '.drawer-links' : '.nav-dropdown');
    if (panel) panel.inert = !open;
  };
  const closeAll = (restore = false) => desktopGroups.forEach(group => {
    const open = group.classList.contains('open');
    setGroup(group, false);
    if (restore && open) group.querySelector('.nav-trigger')?.focus();
  });
  desktopGroups.forEach(group => group.querySelector('.nav-trigger')?.addEventListener('click', event => {
    event.stopPropagation();
    const open = !group.classList.contains('open');
    closeAll();
    setGroup(group, open);
  }));
  doc.addEventListener('click', event => { if (!header.contains(event.target)) closeAll(); });
  header.addEventListener('focusout', event => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) closeAll();
  });
  let savedOverflow = '';
  let overflowLocked = false;
  let returnFocus = null;
  const drawerOpen = () => !!drawer?.classList.contains('open');
  const closeDrawer = (restore = true) => {
    if (!drawerOpen()) return;
    // Move focus out before making the dialog inert.
    if (restore && media.matches) (returnFocus ?? mobileBtn)?.focus({ preventScroll: true });
    else if (drawer?.contains(doc.activeElement)) doc.activeElement?.blur();
    drawer?.classList.remove('open');
    scrim?.classList.remove('visible');
    mobileBtn?.classList.remove('open');
    mobileBtn?.setAttribute('aria-expanded', 'false');
    mobileBtn?.setAttribute('aria-label', 'Open menu');
    drawer?.setAttribute('aria-hidden', 'true');
    if (drawer) drawer.inert = true;
    if (overflowLocked) doc.body.style.overflow = savedOverflow;
    overflowLocked = false;
    returnFocus = null;
  };
  const openDrawer = () => {
    if (!drawer || !media.matches || drawerOpen()) return;
    closeAll();
    returnFocus = mobileBtn;
    drawer.inert = false;
    drawer.setAttribute('aria-hidden', 'false');
    drawer.classList.add('open');
    scrim?.classList.add('visible');
    mobileBtn?.classList.add('open');
    mobileBtn?.setAttribute('aria-expanded', 'true');
    mobileBtn?.setAttribute('aria-label', 'Close menu');
    const keyboardOpen = win.visualViewport && win.visualViewport.height < win.innerHeight - 120;
    if (!keyboardOpen) {
      savedOverflow = doc.body.style.overflow;
      doc.body.style.overflow = 'hidden';
      overflowLocked = true;
    }
    // Let the browser apply inert/visibility changes before focusing the open dialog.
    win.requestAnimationFrame(() => { if (drawerOpen()) drawerCloseBtn?.focus({ preventScroll: true }); });
  };
  mobileBtn?.addEventListener('click', () => drawerOpen() ? closeDrawer() : openDrawer());
  drawerCloseBtn?.addEventListener('click', () => closeDrawer());
  scrim?.addEventListener('click', () => closeDrawer());
  doc.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      if (drawerOpen()) closeDrawer(); else closeAll(true);
    }
    if (event.key !== 'Tab' || !drawerOpen()) return;
    const focusable = [...drawer.querySelectorAll('a[href],button,input,[tabindex]:not([tabindex="-1"])')]
      .filter(el => !el.disabled && !el.closest('[inert]') && el.getClientRects().length > 0);
    const first = focusable[0], last = focusable.at(-1);
    if (!first) { event.preventDefault(); return; }
    if (event.shiftKey && (doc.activeElement === first || !drawer.contains(doc.activeElement))) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && (doc.activeElement === last || !drawer.contains(doc.activeElement))) {
      event.preventDefault(); first.focus();
    }
  });
  drawerGroups.forEach(group => group.querySelector('.drawer-group-btn')?.addEventListener('click', () => {
    const open = !group.classList.contains('open');
    drawerGroups.forEach(g => setGroup(g, false, true));
    setGroup(group, open, true);
  }));
  drawer?.querySelectorAll('a[href]').forEach(a => a.addEventListener('click', () => closeDrawer()));
  media.addEventListener('change', () => { closeDrawer(false); closeAll(); });
  const zipInput = doc.getElementById('drawer-zip-input');
  const zipGo = doc.getElementById('drawer-zip-go');
  const feedback = doc.getElementById('drawer-zip-feedback');
  const doZipSearch = () => {
    const zip = zipInput?.value.trim() ?? '';
    if (/^\d{5}$/.test(zip)) {
      zipInput?.removeAttribute('aria-invalid');
      if (feedback) feedback.textContent = '';
      onZip?.(zip);
    } else if (zipInput) {
      zipInput.setAttribute('aria-invalid', 'true');
      if (feedback) feedback.textContent = 'Enter a five-digit ZIP code.';
      zipInput.focus();
    }
  };
  zipInput?.addEventListener('input', () => { zipInput.removeAttribute('aria-invalid'); if (feedback) feedback.textContent = ''; });
  zipGo?.addEventListener('click', doZipSearch);
  zipInput?.addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); doZipSearch(); } });
  const currentPath = win.location.pathname.replace(/\/$/, '') || '/';
  doc.querySelectorAll('.nav-dropdown a, .drawer-links a, .nav-direct, .drawer-direct').forEach(a => {
    const href = a.getAttribute('href')?.replace(/\/$/, '');
    if (href && (currentPath === href || currentPath.startsWith(href + '/'))) {
      a.closest('.nav-group')?.querySelector('.nav-trigger')?.classList.add('active');
      a.classList.add('active');
      if (currentPath === href) a.setAttribute('aria-current', 'page');
    }
  });
  const syncScroll = () => header.classList.toggle('scrolled', win.scrollY > 10);
  syncScroll();
  win.addEventListener('scroll', syncScroll, { passive: true });
}
