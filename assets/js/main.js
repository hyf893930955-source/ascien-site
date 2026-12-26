/* ============================================================
   Ascien — interactions & catalog rendering
   No external dependencies. Works from file:// or any static host.
   ============================================================ */
(function () {
  'use strict';

  const PRODUCTS = window.ASCIEN_PRODUCTS || [];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 3200);
  }

  /* ---------- Header / Mobile nav / Search ---------- */
  function initHeader() {
    const header = document.querySelector('.site-header');
    const onScroll = () => header && header.classList.toggle('is-scrolled', window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const toggle = document.getElementById('menu-toggle');
    const mobileNav = document.getElementById('mobile-nav');
    const closeNav = document.getElementById('mobile-nav-close');
    const closeMobile = () => mobileNav && mobileNav.classList.remove('is-open');
    if (toggle && mobileNav) {
      toggle.addEventListener('click', () => mobileNav.classList.add('is-open'));
      closeNav && closeNav.addEventListener('click', closeMobile);
      mobileNav.addEventListener('click', (e) => { if (e.target === mobileNav) closeMobile(); });
      mobileNav.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeMobile));
    }
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeMobile(); closeSearch(); closeModal(); } });

    const searchBtn = document.getElementById('search-toggle');
    const searchPanel = document.getElementById('search-panel');
    const closeSearch = () => searchPanel && searchPanel.classList.remove('is-open');
    if (searchBtn && searchPanel) {
      searchBtn.addEventListener('click', () => {
        searchPanel.classList.toggle('is-open');
        if (searchPanel.classList.contains('is-open')) {
          const input = searchPanel.querySelector('input');
          input && input.focus();
        }
      });
      const form = searchPanel.querySelector('form');
      form && form.addEventListener('submit', (e) => {
        e.preventDefault();
        const q = form.querySelector('input').value.trim();
        window.location.href = 'products.html' + (q ? '?q=' + encodeURIComponent(q) : '');
      });
    }

  }

  /* ---------- Scroll reveal ---------- */
  function initReveal() {
    const els = document.querySelectorAll('.reveal');
    if (!els.length) return;
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    els.forEach((el) => io.observe(el));
  }

  /* ---------- Product card template ---------- */
  function cardHTML(p, badge) {
    const detail = 'product-' + encodeURIComponent(p.id) + '.html';
    return `
      <article class="product-card" data-product-id="${esc(p.id)}">
        <div class="product-card__media">
          <a href="${detail}" aria-label="View details of ${esc(p.title)}"><img src="${esc(p.img)}" alt="${esc(p.title)}"></a>
          ${badge ? `<span class="product-card__badge">${esc(badge)}</span>` : ''}
          <div class="product-card__actions">
            <a href="${detail}" class="btn btn--primary btn--sm">View Details</a>
          </div>
        </div>
        <div class="product-card__body">
          <span class="product-card__cat">${esc(p.label)}</span>
          <h3 class="product-card__title"><a href="${detail}">${esc(p.title)}</a></h3>
          <div class="product-card__footer">
            <span class="product-card__sku">${esc(p.sku)}</span>
          </div>
        </div>
      </article>`;
  }

  /* ---------- Homepage product slots ---------- */
  const GROUPS = {
    featured: (p) => ['placemats','polyester-placemats','pp-placemats','paper-placemats','jute-placemats','natural-placemats','leather-placemats'].includes(p.cat),
    pvc: (p) => ['pvc-placemats','pp-pet-placemats','pet-placemats'].includes(p.cat),
    decor: (p) => ['coasters','rugs','table-decoration','dinner-ware'].includes(p.cat),
    holders: (p) => ['napkin-rings','candle-cup-holders'].includes(p.cat),
  };
  function initHomeSlots() {
    document.querySelectorAll('[data-product-slot]').forEach((slot) => {
      const group = GROUPS[slot.dataset.productSlot];
      const limit = Number(slot.dataset.limit || 8);
      if (!group) return;
      const items = PRODUCTS.filter(group).slice(0, limit);
      slot.innerHTML = items.map((p, i) => cardHTML(p, i === 0 ? 'Best Seller' : '')).join('');
    });
  }

  /* ---------- Catalog page (filter + search + pagination) ---------- */
  function initCatalog() {
    const grid = document.getElementById('catalog-grid');
    if (!grid) return;
    const params = new URLSearchParams(window.location.search);
    let activeCat = params.get('cat') || 'all';
    let query = (params.get('q') || '').toLowerCase();
    let page = 1;
    const pageSize = 12;
    const chips = document.querySelectorAll('.filter-chip');
    const searchInput = document.getElementById('catalog-search');
    const countEl = document.getElementById('catalog-count');
    const pager = document.getElementById('catalog-pagination');
    if (searchInput && query) searchInput.value = params.get('q');

    function render() {
      let list = PRODUCTS.filter((p) => {
        const matchCat = activeCat === 'all' || p.cat === activeCat || (activeCat === 'placemats-group' && p.cat.includes('placemats'));
        const matchQ = !query || (p.title + ' ' + p.label + ' ' + p.sku).toLowerCase().includes(query);
        return matchCat && matchQ;
      });
      const total = list.length;
      const pages = Math.max(1, Math.ceil(total / pageSize));
      page = Math.min(page, pages);
      const slice = list.slice((page - 1) * pageSize, page * pageSize);
      grid.innerHTML = slice.length
        ? slice.map((p) => cardHTML(p)).join('')
        : `<div class="empty-state" style="grid-column:1/-1;text-align:center;padding:4rem 1rem;color:var(--text-muted)">
             <p style="font-size:1.2rem;font-family:var(--font-display);margin-bottom:.5rem">No matching products</p>
             <p>Try another keyword or browse all categories.</p>
           </div>`;
      if (countEl) countEl.textContent = total + ' products';
      chips.forEach((c) => c.classList.toggle('is-active', c.dataset.cat === activeCat));
      if (pager) {
        let html = '';
        if (pages > 1) {
          html += `<button type="button" data-page="${page - 1}" ${page === 1 ? 'disabled' : ''} aria-label="Previous">&laquo;</button>`;
          for (let i = 1; i <= pages; i++) html += `<button type="button" data-page="${i}" class="${i === page ? 'is-active' : ''}">${i}</button>`;
          html += `<button type="button" data-page="${page + 1}" ${page === pages ? 'disabled' : ''} aria-label="Next">&raquo;</button>`;
        }
        pager.innerHTML = html;
        pager.querySelectorAll('button[data-page]').forEach((b) => b.addEventListener('click', () => {
          page = Number(b.dataset.page);
          render();
          document.getElementById('catalog-top') && document.getElementById('catalog-top').scrollIntoView({ behavior: 'smooth' });
        }));
      }
    }
    chips.forEach((c) => c.addEventListener('click', () => { activeCat = c.dataset.cat; page = 1; render(); }));
    if (searchInput) {
      searchInput.addEventListener('input', () => { query = searchInput.value.trim().toLowerCase(); page = 1; render(); });
    }
    render();
  }

  /* ---------- Quick view modal ---------- */
  let modalEl;
  function closeModal() { modalEl && modalEl.classList.remove('is-open'); }
  function initModal() {
    modalEl = document.getElementById('product-modal');
    if (!modalEl) return;
    const close = modalEl.querySelector('.modal__close');
    close && close.addEventListener('click', closeModal);
    modalEl.addEventListener('click', (e) => { if (e.target === modalEl) closeModal(); });
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-quickview]');
      if (!btn) return;
      const p = PRODUCTS.find((x) => String(x.id) === String(btn.dataset.quickview));
      if (!p || !modalEl) return;
      modalEl.querySelector('.modal__media').innerHTML = `<img src="${esc(p.img)}" alt="${esc(p.title)}">`;
      modalEl.querySelector('.modal__cat').textContent = p.label;
      modalEl.querySelector('.modal__title').textContent = p.title;
      modalEl.querySelector('.modal__meta').textContent = 'Item No. ' + p.sku + ' · ' + p.label + ' · OEM / ODM customization available.';
      const cta = modalEl.querySelector('.modal__cta');
      if (cta) { cta.href = 'product-' + encodeURIComponent(p.id) + '.html'; cta.textContent = 'View Full Details →'; }
      modalEl.classList.add('is-open');
    });
  }

  /* ---------- Floating + misc ---------- */
  function initMisc() {
    const top = document.getElementById('back-to-top');
    if (top) top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    const sub = document.querySelectorAll('form[data-subscribe]');
    sub.forEach((f) => f.addEventListener('submit', (e) => {
      e.preventDefault();
      toast('Subscribed! New products & articles will reach your inbox.');
      f.reset();
    }));
  }

  /* ---------- Product detail page ---------- */
  const CHECK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>';
  function initDetail() {
    const layout = document.getElementById('detail-layout');
    if (!layout) return;
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    let p = PRODUCTS.find((x) => String(x.id) === String(id)) || PRODUCTS[0];
    if (!p) return;
    document.title = p.title + ' | Ascien';
    const md = document.querySelector('meta[name="description"]');
    if (md) md.content = p.title + ' — Model ' + p.sku + '. OEM & ODM customization, free samples, worldwide shipping from Taizhou Ascien Biotech.';

    const crumb = document.getElementById('detail-crumb');
    if (crumb) crumb.innerHTML =
      `<a href="index.html">Home</a><span>/</span><a href="products.html">Products</a><span>/</span>` +
      `<a href="products.html?cat=${encodeURIComponent(p.cat)}">${esc(p.label)}</a><span>/</span><span>${esc(p.title)}</span>`;

    const imgs = (p.gallery && p.gallery.length) ? p.gallery : [p.img];
    const specs = p.specs || {};
    const specKeys = ['Material','Fabric Type','Shape','Size','Color','Design Style','Feature','Usage','MOQ','Packing','Logo','Place of Origin','Model Number','Product name','Function','Design','Style','Season','Occasion'];
    const ordered = specKeys.filter((k) => specs[k]);
    Object.keys(specs).forEach((k) => { if (!ordered.includes(k)) ordered.push(k); });
    const specRows = ordered.map((k) =>
      `<div class="spec-table__row"><div class="spec-table__key">${esc(k)}</div><div class="spec-table__val">${esc(specs[k])}</div></div>`
    ).join('');

    const norm = (v) => [...new Set(String(v || '').split(',').map((s) => s.trim()).filter(Boolean))].join(', ');
    const material = norm(specs['Material'] || specs['Fabric Type'] || '');
    const shape = norm(specs['Shape'] || '');
    const size = norm(specs['Size'] || '');
    const usage = norm(specs['Usage'] || 'Home, Hotel, Restaurant');
    const lead = (material ? `Crafted in ${material.toLowerCase()}` : 'Thoughtfully crafted') +
      (shape ? ` with a ${shape.toLowerCase()} profile` : '') +
      (size ? ` (${size})` : '') +
      `, this ${p.label.toLowerCase().replace(/s$/, '')} is designed for ${usage.toLowerCase()}. ` +
      `Self-clean, anti-skidding, comfortable and durable — with OEM / ODM customization, free samples design, free logo and free packaging solutions.`;

    const promises = ['Free Samples Design','Free Logo Design','Free Packaging Design','Free Videos & Photos','Stock Items Supported','Fast Delivery & Quick Response'];

    layout.innerHTML = `
      <div class="detail-gallery">
        <div class="detail-gallery__main" id="detail-main-img" title="Click to enlarge">
          <img src="${esc(imgs[0])}" alt="${esc(p.title)}">
          <span class="detail-gallery__zoom" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5M11 8v6M8 11h6"/></svg></span>
        </div>
        ${imgs.length > 1 ? `<div class="detail-gallery__thumbs">${imgs.map((src, i) =>
          `<button type="button" class="detail-gallery__thumb${i === 0 ? ' is-active' : ''}" data-img="${esc(src)}" aria-label="View image ${i + 1}"><img src="${esc(src)}" alt=""></button>`
        ).join('')}</div>` : ''}
      </div>
      <div class="detail-info">
        <span class="eyebrow detail-info__cat"><a href="products.html?cat=${encodeURIComponent(p.cat)}" style="color:inherit">${esc(p.label)}</a></span>
        <h1 class="detail-info__title">${esc(p.title)}</h1>
        <div class="detail-meta">
          <div class="detail-meta__item"><span class="detail-meta__label">Model No.</span><span class="detail-meta__value">${esc(p.sku)}</span></div>
          <div class="detail-meta__item"><span class="detail-meta__label">Min. Order</span><span class="detail-meta__value">${esc(p.moq || 'Negotiable')}</span></div>
          <div class="detail-meta__item"><span class="detail-meta__label">Port of Loading</span><span class="detail-meta__value">${esc(p.origin || 'Ningbo / Shanghai')}</span></div>
        </div>
        <p class="detail-info__lead">${esc(lead)}</p>
        <div class="detail-buy">
          <a class="btn btn--outline" href="products.html?cat=${encodeURIComponent(p.cat)}">More in ${esc(p.label)}</a>
          <a class="btn btn--outline" href="products.html">All Products</a>
        </div>
        <div class="detail-promises">${promises.map((t) => `<span>${CHECK_ICON}${esc(t)}</span>`).join('')}</div>
      </div>`;

    // Gallery switching + lightbox
    const mainBox = document.getElementById('detail-main-img');
    const mainImg = mainBox.querySelector('img');
    const lightbox = document.getElementById('detail-lightbox');
    layout.querySelectorAll('.detail-gallery__thumb').forEach((b) => b.addEventListener('click', () => {
      layout.querySelectorAll('.detail-gallery__thumb').forEach((x) => x.classList.remove('is-active'));
      b.classList.add('is-active');
      mainImg.src = b.dataset.img;
    }));
    const openLightbox = () => { if (lightbox) { lightbox.querySelector('img').src = mainImg.src; lightbox.classList.add('is-open'); } };
    mainBox.addEventListener('click', openLightbox);
    if (lightbox) {
      lightbox.addEventListener('click', (e) => {
        if (e.target === lightbox || e.target.closest('.detail-lightbox__close')) lightbox.classList.remove('is-open');
      });
    }

    // Specs & description
    const specsSection = document.getElementById('detail-specs-section');
    if (specsSection) {
      document.getElementById('detail-specs').innerHTML = specRows;
      document.getElementById('detail-desc').innerHTML =
        `<p>${esc(lead)}</p>` +
        `<p>As a professional industry and trade manufacturer established in 2010, Taizhou Ascien Biotech Co., Ltd. supports private label and fully customized production — sizes, colors, materials, patterns and retail packaging tailored to your market. Our products are self-clean, anti-skidding, good-looking, comfortable, durable, economical and practical, and are exported worldwide to Europe, America, Australia, Japan, Russia, South Africa and Mid-Asia.</p>` +
        (p.sku ? `<div class="detail-note">Reference Model: <strong>${esc(p.sku)}</strong>${specs['MOQ'] ? ' · MOQ: ' + esc(specs['MOQ']) : ''}. Contact <a href="mailto:sales@ascien.com" style="text-decoration:underline">sales@ascien.com</a> for product information.</div>` : '');
      specsSection.style.display = '';
    }

    // Related products (same category first, then fill)
    const relatedSection = document.getElementById('detail-related-section');
    const relatedGrid = document.getElementById('detail-related');
    if (relatedSection && relatedGrid) {
      const same = PRODUCTS.filter((x) => x.cat === p.cat && x.id !== p.id);
      const other = PRODUCTS.filter((x) => x.cat !== p.cat && x.id !== p.id);
      const list = same.concat(other).slice(0, 4);
      relatedGrid.innerHTML = list.map((x) => cardHTML(x)).join('');
      relatedSection.style.display = '';
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initHeader();
    initReveal();
    initHomeSlots();
    initCatalog();
    initModal();
    initMisc();
    initDetail();
  });
})();
