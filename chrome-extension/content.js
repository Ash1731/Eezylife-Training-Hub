(() => {
  const API_BASE = 'https://eezylife-training-hub.onrender.com/api';
  const STOP_WORDS = new Set([
    'with', 'from', 'that', 'this', 'your', 'for', 'and', 'the', 'pack', 'set',
    'size', 'inch', 'cm', 'mm', 'pcs', 'piece', 'pieces', 'best', 'high', 'quality',
    'ideal', 'home', 'kitchen', 'india', 'amazon', 'new', 'latest', 'model', 'only',
  ]);

  function extractAsin() {
    const m = window.location.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i);
    if (m) return m[1].toUpperCase();
    const input = document.querySelector('#ASIN, input[name="ASIN"]');
    if (input?.value && /^[A-Z0-9]{10}$/i.test(input.value)) return input.value.toUpperCase();
    return '';
  }

  function parseNumber(text = '') {
    const clean = String(text || '').replace(/[^0-9.]/g, '');
    const n = Number(clean);
    return Number.isFinite(n) ? n : 0;
  }

  function extractKeywords(title = '', bullets = []) {
    const words = `${title} ${bullets.join(' ')}`
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length >= 4 && !STOP_WORDS.has(w) && !/^\d+$/.test(w));

    const freq = new Map();
    for (const w of words) freq.set(w, (freq.get(w) || 0) + 1);
    return Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 18)
      .map(x => x[0]);
  }

  function buildSearchTerms250(keywords = []) {
    let out = '';
    for (const kw of keywords) {
      const next = out ? `${out} ${kw}` : kw;
      if (new Blob([next]).size > 249) break;
      out = next;
    }
    return out;
  }

  function makeDraggable(root, handleEl) {
    if (!handleEl) return;
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let origRight = 18;
    let origBottom = 18;

    handleEl.onmousedown = e => {
      if (e.target.closest('button')) return;
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      const rect = root.getBoundingClientRect();
      origRight = window.innerWidth - rect.right;
      origBottom = window.innerHeight - rect.bottom;
      e.preventDefault();
    };

    window.addEventListener('mousemove', e => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      root.style.right = `${Math.max(8, origRight - dx)}px`;
      root.style.bottom = `${Math.max(8, origBottom - dy)}px`;
    });

    window.addEventListener('mouseup', () => {
      dragging = false;
    });
  }

  function scrapeAmazonProduct() {
    const asin = extractAsin();
    if (!asin) return null;

    const title = (document.querySelector('#productTitle')?.textContent || '').trim();
    const brandRaw = (document.querySelector('#bylineInfo')?.textContent || '').trim();
    const brandName = brandRaw
      .replace(/^Visit the\s+/i, '')
      .replace(/\s+Store$/i, '')
      .replace(/^Brand:\s*/i, '')
      .trim() || 'Client Brand';

    const priceText =
      document.querySelector('.priceToPay .a-price-whole')?.textContent ||
      document.querySelector('#corePriceDisplay_desktop_feature_div .a-price-whole')?.textContent ||
      document.querySelector('.a-price .a-price-whole')?.textContent ||
      '0';
    const sellingPrice = Math.round(parseNumber(priceText));

    const mrpText = document.querySelector('.basisPrice .a-offscreen, .a-text-price .a-offscreen')?.textContent || '0';
    const mrp = Math.round(parseNumber(mrpText));
    const discountPct = mrp > sellingPrice && mrp > 0 ? Math.round(((mrp - sellingPrice) / mrp) * 100) : 0;

    const ratingText = document.querySelector('#acrPopover')?.getAttribute('title') || '';
    const ratingMatch = ratingText.match(/([\d.]+)\s*out of\s*5/i);
    const rating = ratingMatch ? Number(ratingMatch[1]) : 0;

    const reviewText = document.querySelector('#acrCustomerReviewText')?.textContent || '';
    const reviewCount = Math.round(parseNumber(reviewText));

    const bullets = Array.from(document.querySelectorAll('#feature-bullets ul li span.a-list-item'))
      .map(el => el.textContent.trim())
      .filter(t => t && !/Make sure this fits/i.test(t))
      .slice(0, 5);

    const imageCount = document.querySelectorAll('#altImages li.item img, #altImages li.imageThumbnail img').length || 1;
    const hasAPlus = !!document.querySelector('#aplus, #aplus3p_feature_div, #aplusBrandStory_feature_div');
    const description = (document.querySelector('#productDescription')?.textContent || '').trim();

    const fullDetailsText =
      (document.querySelector('#detailBulletsWrapper_feature_div')?.textContent || '') +
      ' ' +
      (document.querySelector('#productDetails_detailBullets_sections1')?.textContent || '');
    const bsrMatch = fullDetailsText.match(/#([\d,]+)\s+in\s+/i);
    const bsr = bsrMatch ? Math.round(parseNumber(bsrMatch[1])) : 0;

    const merchantText = (
      document.querySelector('#sellerProfileTriggerId')?.textContent ||
      document.querySelector('#merchant-info')?.textContent ||
      'Amazon / Brand'
    ).replace(/\s+/g, ' ').trim();

    const stockText = (document.querySelector('#availability')?.textContent || 'In stock').replace(/\s+/g, ' ').trim();
    const otherOffersText = (document.querySelector('#olpLinkWidget_feature_div, .olp-text-box')?.textContent || '').trim();
    const sellersMatch = otherOffersText.match(/(\d+)\s+offer/i);
    const sellerCount = sellersMatch ? Number(sellersMatch[1]) : 1;

    const isFba = /Fulfilled by Amazon|Amazon Delivered/i.test(
      document.querySelector('#tabular-buybox, #merchant-info')?.textContent || ''
    );
    const isPrime = !!document.querySelector('#priceBadging_feature_div .a-icon-prime, #mir-layout-DELIVERY_BLOCK .a-icon-prime');

    const deliveryRaw = (
      document.querySelector('#mir-layout-DELIVERY_BLOCK-slot-PRIMARY_DELIVERY_MESSAGE_LARGE')?.textContent ||
      document.querySelector('#deliveryBlockMessage')?.textContent ||
      ''
    ).replace(/\s+/g, ' ').trim();

    const locationLabel = (
      document.querySelector('#contextualIngressPtLabel_deliveryShortLine')?.textContent ||
      'India'
    ).replace(/\s+/g, ' ').trim();

    // Parse exact delivery day difference from Amazon's live delivery promise
    let deliveryDays = isFba || isPrime ? 2 : 4;
    let deliveryShortDate = '';
    if (/today|same day/i.test(deliveryRaw)) {
      deliveryDays = 0;
      deliveryShortDate = 'Today';
    } else if (/tomorrow/i.test(deliveryRaw)) {
      deliveryDays = 1;
      deliveryShortDate = 'Tomorrow';
    } else {
      const mDate = deliveryRaw.match(/(\d{1,2})\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)/i);
      if (mDate) {
        const dayNum = Number(mDate[1]);
        const monNames = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
        const monIdx = monNames.indexOf(mDate[2].slice(0, 3).toLowerCase());
        if (monIdx >= 0 && dayNum >= 1 && dayNum <= 31) {
          const now = new Date();
          const startNow = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          let target = new Date(now.getFullYear(), monIdx, dayNum);
          if (target.getTime() < startNow.getTime() - 7 * 86400000) {
            target = new Date(now.getFullYear() + 1, monIdx, dayNum);
          }
          const diff = Math.round((target.getTime() - startNow.getTime()) / 86400000);
          if (diff >= 0 && diff <= 45) deliveryDays = diff;
          deliveryShortDate = `${dayNum} ${mDate[2].slice(0, 3)}`;
        }
      }
    }

    // Extract accurate Sold By from Amazon Buy Box tabular / merchant info
    const soldByEl =
      document.querySelector('#sellerProfileTriggerId') ||
      document.querySelector('.tabular-buybox-text[tabular-attribute-name="Sold by"] a') ||
      document.querySelector('.tabular-buybox-text[tabular-attribute-name="Sold by"] span');
    const soldBy = (soldByEl?.textContent || merchantText || 'Brand / Amazon').replace(/\s+/g, ' ').trim();

    return {
      asin,
      title,
      brandName,
      sellingPrice,
      mrp,
      discountPct,
      rating,
      reviewCount,
      bullets,
      imageCount,
      hasAPlus,
      description,
      bsr,
      merchantText: soldBy,
      soldBy,
      stockText,
      sellerCount,
      fulfillment: isFba ? 'FBA' : 'Easy Ship',
      isPrime,
      deliveryRaw: deliveryRaw || (isFba ? 'Prime 1–2 Day Delivery' : 'Standard 3–5 Day Delivery'),
      deliveryDays,
      deliveryShortDate,
      locationLabel,
      keywords: extractKeywords(title, bullets),
    };
  }

  function scrapeSearchResults() {
    const cards = Array.from(document.querySelectorAll('div[data-component-type="s-search-result"][data-asin]'));
    if (!cards.length) return null;

    const rows = [];
    for (const card of cards) {
      const asin = (card.getAttribute('data-asin') || '').trim();
      if (!asin) continue;
      const title = (card.querySelector('h2')?.textContent || '').trim();
      const price = Math.round(parseNumber(card.querySelector('.a-price .a-price-whole')?.textContent || '0'));
      const rText = card.querySelector('.a-icon-alt')?.textContent || '';
      const rMatch = rText.match(/([\d.]+)\s+out/i);
      const rating = rMatch ? Number(rMatch[1]) : 0;
      const revCount = Math.round(parseNumber(card.querySelector('span[aria-label*="ratings"], a[href*="#customerReviews"] span')?.textContent || '0'));
      const isPrime = !!card.querySelector('.a-icon-prime');
      const isSponsored = /Sponsored/i.test(card.querySelector('.puis-sponsored-label-text')?.textContent || '');
      rows.push({
        rank: rows.length + 1,
        asin,
        title,
        price,
        rating,
        revCount,
        isPrime,
        isSponsored,
        url: `https://www.amazon.in/dp/${asin}`,
      });
    }
    if (!rows.length) return null;

    const priced = rows.filter(r => r.price > 0);
    const rated = rows.filter(r => r.rating > 0);
    const avgPrice = priced.length ? Math.round(priced.reduce((s, r) => s + r.price, 0) / priced.length) : 0;
    const avgRating = rated.length ? +(rated.reduce((s, r) => s + r.rating, 0) / rated.length).toFixed(1) : 0;
    const primePct = Math.round((rows.filter(r => r.isPrime).length / rows.length) * 100);
    const query = new URLSearchParams(window.location.search).get('k') || 'Search Results';

    return { query, rows, avgPrice, avgRating, primePct };
  }

  function estimateVelocity(bsr, price) {
    if (!bsr) return { units: '—', rev: '—' };
    const units =
      bsr <= 100 ? 1800 :
      bsr <= 500 ? 750 :
      bsr <= 2000 ? 320 :
      bsr <= 10000 ? 110 :
      bsr <= 30000 ? 40 : 15;
    const rev = price > 0 ? `₹${(units * price).toLocaleString('en-IN')}` : '—';
    return { units: `${units}/mo`, rev };
  }

  function computeLqs(p) {
    const titleLen = (p.title || '').length;
    const longBullets = (p.bullets || []).filter(b => b.length >= 80).length;
    const checks = [
      { label: 'Title 100–200 chars', pass: titleLen >= 100 && titleLen <= 210, pts: 15, detail: `${titleLen}ch` },
      { label: '5 bullet points', pass: (p.bullets || []).length >= 5, pts: 15, detail: `${(p.bullets || []).length}/5` },
      { label: 'Detailed bullets (80+)', pass: longBullets >= 4, pts: 10, detail: `${longBullets}/5` },
      { label: '7+ product images', pass: p.imageCount >= 7, pts: 15, detail: `${p.imageCount}` },
      { label: 'A+ / Brand Story', pass: !!p.hasAPlus, pts: 15, detail: p.hasAPlus ? 'Active' : 'Missing' },
      { label: 'Description 250+ chars', pass: (p.description || '').length >= 250, pts: 10, detail: `${(p.description || '').length}ch` },
      { label: 'Rating 4.0★+', pass: p.rating >= 4.0, pts: 10, detail: `${p.rating}★` },
      { label: '25+ reviews', pass: p.reviewCount >= 25, pts: 10, detail: `${p.reviewCount}` },
    ];
    const score = Math.min(100, checks.reduce((s, c) => s + (c.pass ? c.pts : Math.round(c.pts * 0.25)), 0));
    return { score, checks };
  }

  function calcProfit({ price, cogs, refPct, ship, gstPct }) {
    const refFee = +(price * (refPct / 100)).toFixed(2);
    const gstAmt = gstPct > 0 ? +(price - price / (1 + gstPct / 100)).toFixed(2) : 0;
    const net = +(price - (cogs + refFee + ship + gstAmt)).toFixed(2);
    const margin = price > 0 ? +((net / price) * 100).toFixed(1) : 0;
    const acos = margin > 0 ? margin : 0;
    return { refFee, gstAmt, net, margin, acos };
  }

  function renderIndiaDeliveryMap(p) {
    const isFast = p.fulfillment === 'FBA' || p.isPrime;
    const hubs = [
      { name: 'Delhi NCR', eta: isFast ? '1–2d' : '2–4d', zone: 'North' },
      { name: 'Mumbai', eta: isFast ? '1–2d' : '2–4d', zone: 'West' },
      { name: 'Bengaluru', eta: isFast ? '1–2d' : '3–4d', zone: 'South' },
      { name: 'Hyderabad', eta: isFast ? '1–2d' : '3–4d', zone: 'Central' },
      { name: 'Kolkata', eta: isFast ? '2–3d' : '3–5d', zone: 'East' },
    ];
    return `
      <div class="eezy-deliv-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <strong style="font-size:12px;color:#0b1c2c;">Sold By &amp; Fulfillment</strong>
          <span class="eezy-speed-pill ${isFast ? 'fast' : 'std'}">${p.fulfillment}</span>
        </div>
        <div class="eezy-buybox-row"><span>Product Sold By</span><strong>${p.soldBy}</strong></div>
        <div class="eezy-buybox-row"><span>Ships To</span><strong>${p.locationLabel}</strong></div>
        <div class="eezy-buybox-row"><span>Stock Status</span><strong>${p.stockText.slice(0, 32)}</strong></div>
      </div>

      <div class="eezy-map-box">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <strong style="font-size:11.5px;color:#0b1c2c;">Amazon.in Regional FC Estimates</strong>
          <span style="font-size:10.5px;color:#475569;">${isFast ? 'Prime Network' : 'Standard Network'}</span>
        </div>
        <div class="eezy-hub-grid">
          ${hubs.map(h => `
            <div class="eezy-hub-chip">
              <span class="eezy-hub-dot ${isFast ? 'fast' : 'std'}"></span>
              <div>
                <strong>${h.name}</strong>
                <span>${h.zone} · ${h.eta}</span>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function mountProductWidget(product) {
    if (document.getElementById('eezy-amz-root')) return;
    const root = document.createElement('div');
    root.id = 'eezy-amz-root';
    document.body.appendChild(root);

    const lqs = computeLqs(product);
    const vel = estimateVelocity(product.bsr, product.sellingPrice);
    const searchTerms = buildSearchTerms250(product.keywords);
    const byteLen = new Blob([searchTerms]).size;

    let expanded = false;
    let activeTab = 'audit';
    let state = {
      brandTag: product.brandName,
      cogs: Math.round(product.sellingPrice * 0.35) || 250,
      refPct: 12,
      ship: product.fulfillment === 'FBA' ? 65 : 75,
      gstPct: 18,
    };

    function render() {
      const prof = calcProfit({
        price: product.sellingPrice,
        cogs: state.cogs,
        refPct: state.refPct,
        ship: state.ship,
        gstPct: state.gstPct,
      });

      const scoreBg = lqs.score >= 80 ? '#059669' : lqs.score >= 55 ? '#d97706' : '#dc2626';
      const speedCls = product.deliveryDays <= 1 ? 'fast' : product.deliveryDays <= 3 ? 'std' : 'slow';
      const speedText = product.deliveryDays === 0 ? 'Same Day' : product.deliveryDays === 1 ? 'Tomorrow (1d)' : `${product.deliveryDays} Days`;

      if (!expanded) {
        root.innerHTML = `
          <button id="eezy-amz-pill" type="button">
            <span>Eezylife Audit · ${product.asin}</span>
            <span class="eezy-score-dot" style="background:${scoreBg};">${lqs.score}/100</span>
          </button>
        `;
        document.getElementById('eezy-amz-pill').onclick = () => {
          expanded = true;
          render();
        };
        return;
      }

      root.innerHTML = `
        <div id="eezy-amz-panel">
          <div class="eezy-head" id="eezy-drag-handle">
            <div>
              <strong>${state.brandTag} · ${product.asin}</strong>
              <small>${product.fulfillment} · ₹${product.sellingPrice.toLocaleString('en-IN')}${product.discountPct ? ` (-${product.discountPct}%)` : ''} · ★${product.rating} (${product.reviewCount})</small>
            </div>
            <div class="eezy-head-actions">
              <button class="eezy-close" id="eezy-min-btn" title="Minimize">—</button>
            </div>
          </div>

          <div class="eezy-tabs">
            <button class="eezy-tab ${activeTab === 'audit' ? 'active' : ''}" data-tab="audit">Audit (${lqs.score})</button>
            <button class="eezy-tab ${activeTab === 'delivery' ? 'active' : ''}" data-tab="delivery">Delivery Map</button>
            <button class="eezy-tab ${activeTab === 'profit' ? 'active' : ''}" data-tab="profit">Profit (₹)</button>
            <button class="eezy-tab ${activeTab === 'keywords' ? 'active' : ''}" data-tab="keywords">Keywords</button>
          </div>

          <div class="eezy-body">
            ${activeTab === 'audit' ? `
              <div class="eezy-kpi-grid">
                <div><span>LQS Score</span><strong style="color:${scoreBg}">${lqs.score}/100</strong></div>
                <div><span>Est. Sales</span><strong>${vel.units}</strong></div>
                <div><span>Est. Rev</span><strong>${vel.rev}</strong></div>
              </div>
              <div class="eezy-buybox-card">
                <div class="eezy-buybox-row"><span>Buy Box Seller</span><strong>${product.merchantText.slice(0, 26)}</strong></div>
                <div class="eezy-buybox-row"><span>Stock Status</span><strong>${product.stockText.slice(0, 28)}</strong></div>
                <div class="eezy-buybox-row"><span>Competing Sellers</span><strong>${product.sellerCount}</strong></div>
              </div>
              <div class="eezy-bar-track"><div class="eezy-bar-fill" style="width:${lqs.score}%"></div></div>
              ${lqs.checks.map(c => `
                <div class="eezy-check ${c.pass ? 'pass' : 'fail'}">
                  <span>${c.pass ? '✓' : '!'} ${c.label}</span>
                  <strong>${c.detail}</strong>
                </div>
              `).join('')}
            ` : activeTab === 'delivery' ? `
              <div class="eezy-deliv-card">
                <div class="eezy-deliv-promise">
                  <span>Live Delivery Promise</span>
                  <span class="eezy-speed-pill ${speedCls}">${speedText}</span>
                </div>
                <div style="font-size:11.5px;color:#334155;line-height:1.4;">${product.deliveryRaw}</div>
                <div class="eezy-timeline">
                  <div class="eezy-tl-step">
                    <span class="eezy-tl-dot done"></span>
                    <strong>Order</strong>
                    <span>Today</span>
                  </div>
                  <div class="eezy-tl-step">
                    <span class="eezy-tl-dot done"></span>
                    <strong>Dispatch</strong>
                    <span>${product.isPrime ? 'Same Day' : '24 hrs'}</span>
                  </div>
                  <div class="eezy-tl-step">
                    <span class="eezy-tl-dot"></span>
                    <strong>In Transit</strong>
                    <span>${product.fulfillment}</span>
                  </div>
                  <div class="eezy-tl-step">
                    <span class="eezy-tl-dot"></span>
                    <strong>Delivered</strong>
                    <span>${product.deliveryShortDate ? `${product.deliveryShortDate} (${product.deliveryDays}d)` : `+${product.deliveryDays}d`}</span>
                  </div>
                </div>
              </div>
              ${renderIndiaDeliveryMap(product)}
            ` : activeTab === 'profit' ? `
              <div class="eezy-kpi-grid">
                <div><span>Net Profit</span><strong style="color:${prof.net >= 0 ? '#047857' : '#b91c1c'}">₹${prof.net}</strong></div>
                <div><span>Margin</span><strong>${prof.margin}%</strong></div>
                <div><span>Break-even ACoS</span><strong>${prof.acos}%</strong></div>
              </div>
              <div class="eezy-field-row">
                <div class="eezy-field">
                  <label>COGS (₹)</label>
                  <input id="eezy-cogs" type="number" value="${state.cogs}" />
                </div>
                <div class="eezy-field">
                  <label>Referral %</label>
                  <input id="eezy-ref" type="number" step="0.5" value="${state.refPct}" />
                </div>
              </div>
              <div class="eezy-field-row">
                <div class="eezy-field">
                  <label>FBA/Ship Fee (₹)</label>
                  <input id="eezy-ship" type="number" value="${state.ship}" />
                </div>
                <div class="eezy-field">
                  <label>GST %</label>
                  <input id="eezy-gst" type="number" value="${state.gstPct}" />
                </div>
              </div>
              <div style="font-size:11.5px;color:#475569;">
                Referral: ₹${prof.refFee} · GST incl: ₹${prof.gstAmt} · BSR: ${product.bsr ? '#' + product.bsr.toLocaleString('en-IN') : '—'}
              </div>
            ` : `
              <div class="eezy-bytes-box">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <strong>Seller Central Search Terms</strong>
                  <span style="font-weight:700;color:${byteLen <= 250 ? '#047857' : '#b91c1c'};">${byteLen} / 250 bytes</span>
                </div>
                <div style="color:#334155;word-break:break-word;">${searchTerms || 'No keywords extracted'}</div>
              </div>
              <div class="eezy-kw-wrap">
                ${product.keywords.map(k => `<span class="eezy-kw-pill">${k}</span>`).join('')}
              </div>
              <button id="eezy-copy-kw" type="button" class="eezy-sync-btn" style="background:#0b1c2c;">
                Copy 250-Byte Search Terms
              </button>
            `}
          </div>

          <div class="eezy-foot">
            <div class="eezy-field">
              <label>Client Brand Tag (editable before saving)</label>
              <input id="eezy-brand-tag" value="${state.brandTag}" placeholder="e.g. Shivaji, Sujata, Pollycool" />
            </div>
            <div class="eezy-foot-btns">
              <button id="eezy-sync-btn" class="eezy-sync-btn" type="button">Save ASIN to Hub</button>
              <button id="eezy-share-btn" class="eezy-sec-btn" type="button" title="Copy client summary for WhatsApp">Copy Report</button>
            </div>
            <div id="eezy-sync-msg" class="eezy-sync-msg"></div>
          </div>
        </div>
      `;

      makeDraggable(root, document.getElementById('eezy-drag-handle'));

      document.getElementById('eezy-min-btn').onclick = () => {
        expanded = false;
        render();
      };
      root.querySelectorAll('.eezy-tab').forEach(btn => {
        btn.onclick = () => {
          activeTab = btn.dataset.tab;
          render();
        };
      });

      const brandEl = document.getElementById('eezy-brand-tag');
      if (brandEl) {
        brandEl.oninput = () => {
          state.brandTag = brandEl.value;
        };
      }

      const copyKwBtn = document.getElementById('eezy-copy-kw');
      if (copyKwBtn) {
        copyKwBtn.onclick = () => {
          navigator.clipboard?.writeText(searchTerms);
          copyKwBtn.textContent = '✓ Copied 250-Byte Terms!';
          setTimeout(() => { copyKwBtn.textContent = 'Copy 250-Byte Search Terms'; }, 1800);
        };
      }

      document.getElementById('eezy-share-btn').onclick = () => {
        const fixes = lqs.checks.filter(c => !c.pass).slice(0, 3).map(c => `- ${c.label} (${c.detail})`).join('\n');
        const report = [
          `*Amazon.in Audit · ${state.brandTag || product.brandName}*`,
          `ASIN: ${product.asin} | Price: ₹${product.sellingPrice} | ${product.fulfillment}`,
          `LQS Score: *${lqs.score}/100* | Est. Margin: *${prof.margin}%*`,
          `Delivery: ${product.deliveryRaw}`,
          fixes ? `\n*Top Fixes Needed:*\n${fixes}` : '\nAll SEO checks passed!',
        ].join('\n');
        navigator.clipboard?.writeText(report);
        const msgEl = document.getElementById('eezy-sync-msg');
        msgEl.style.color = '#047857';
        msgEl.textContent = '✓ Client audit report copied for WhatsApp / Slack!';
      };

      if (activeTab === 'profit') {
        const bind = (id, key) => {
          const el = document.getElementById(id);
          if (el) {
            el.oninput = () => {
              state[key] = Number(el.value) || 0;
              render();
              document.getElementById(id)?.focus();
            };
          }
        };
        bind('eezy-cogs', 'cogs');
        bind('eezy-ref', 'refPct');
        bind('eezy-ship', 'ship');
        bind('eezy-gst', 'gstPct');
      }

      document.getElementById('eezy-sync-btn').onclick = async () => {
        const msgEl = document.getElementById('eezy-sync-msg');
        const syncBtn = document.getElementById('eezy-sync-btn');
        const { eezyToken } = await chrome.storage.local.get(['eezyToken']);
        if (!eezyToken) {
          msgEl.style.color = '#b91c1c';
          msgEl.textContent = 'Click the Eezylife extension icon to sign in first.';
          return;
        }
        syncBtn.disabled = true;
        syncBtn.textContent = 'Saving…';
        try {
          const res = await fetch(`${API_BASE}/amazon`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${eezyToken}`,
            },
            body: JSON.stringify({
              ...product,
              brandName: (state.brandTag || product.brandName || 'Client Brand').trim(),
              cogs: state.cogs,
              referralPct: state.refPct,
              shippingFee: state.ship,
              gstPct: state.gstPct,
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.message || 'Save failed');
          msgEl.style.color = '#047857';
          msgEl.textContent = `✓ Saved ${product.asin} to Eezylife Hub!`;
        } catch (err) {
          msgEl.style.color = '#b91c1c';
          msgEl.textContent = err.message || 'Could not save ASIN.';
        } finally {
          syncBtn.disabled = false;
          syncBtn.textContent = 'Save ASIN to Eezylife Seller Hub';
        }
      };
    }

    render();
  }

  function mountSearchXray(xray) {
    if (document.getElementById('eezy-amz-root')) return;
    const root = document.createElement('div');
    root.id = 'eezy-amz-root';
    document.body.appendChild(root);

    let expanded = false;

    function exportXrayCsv() {
      const esc = v => {
        const s = String(v ?? '');
        return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      };
      const headers = ['Rank', 'ASIN', 'Title', 'Price (INR)', 'Rating', 'Reviews', 'Prime', 'Sponsored'];
      const lines = [
        headers.map(esc).join(','),
        ...xray.rows.map(r => [r.rank, r.asin, r.title, r.price, r.rating, r.revCount, r.isPrime ? 'Yes' : 'No', r.isSponsored ? 'Yes' : 'No'].map(esc).join(',')),
      ];
      const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `amazon-in-xray-${xray.query.replace(/\s+/g, '-')}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }

    function render() {
      if (!expanded) {
        root.innerHTML = `
          <button id="eezy-amz-pill" type="button">
            <span>Eezylife X-Ray · "${xray.query.slice(0, 18)}"</span>
            <span class="eezy-score-dot" style="background:#1f6fa8;">${xray.rows.length} ASINs</span>
          </button>
        `;
        document.getElementById('eezy-amz-pill').onclick = () => {
          expanded = true;
          render();
        };
        return;
      }

      root.innerHTML = `
        <div id="eezy-amz-panel">
          <div class="eezy-head" id="eezy-drag-handle">
            <div>
              <strong>Search X-Ray · "${xray.query}"</strong>
              <small>${xray.rows.length} products scanned on page 1</small>
            </div>
            <button class="eezy-close" id="eezy-min-btn" title="Minimize">—</button>
          </div>

          <div class="eezy-body">
            <div class="eezy-kpi-grid">
              <div><span>Avg Price</span><strong>₹${xray.avgPrice.toLocaleString('en-IN')}</strong></div>
              <div><span>Avg Rating</span><strong>★ ${xray.avgRating}</strong></div>
              <div><span>Prime Share</span><strong>${xray.primePct}%</strong></div>
            </div>

            <div class="eezy-xray-list">
              ${xray.rows.slice(0, 18).map(r => `
                <a class="eezy-xray-row" href="${r.url}" target="_blank">
                  <span class="eezy-xray-rank">#${r.rank}</span>
                  <div style="min-width:0;">
                    <div class="eezy-xray-title">${r.title}</div>
                    <div class="eezy-xray-meta">
                      ${r.asin} · ₹${r.price || '—'} · ★${r.rating || '—'} (${r.revCount}) · ${r.isPrime ? 'Prime' : 'Standard'}${r.isSponsored ? ' · Ad' : ''}
                    </div>
                  </div>
                  <span style="font-size:11px;font-weight:700;color:#1f6fa8;">↗</span>
                </a>
              `).join('')}
            </div>
          </div>

          <div class="eezy-foot">
            <button id="eezy-xray-csv" class="eezy-sync-btn" type="button">Export Search X-Ray CSV (${xray.rows.length} ASINs)</button>
          </div>
        </div>
      `;

      makeDraggable(root, document.getElementById('eezy-drag-handle'));
      document.getElementById('eezy-min-btn').onclick = () => {
        expanded = false;
        render();
      };
      document.getElementById('eezy-xray-csv').onclick = exportXrayCsv;
    }

    render();
  }

  function injectListingBadges() {
    const cards = Array.from(document.querySelectorAll('div[data-asin]')).filter(c => {
      const asin = (c.getAttribute('data-asin') || '').trim();
      return /^[A-Z0-9]{10}$/i.test(asin) && !c.querySelector('.eezy-serp-bar');
    });

    for (const card of cards) {
      const asin = card.getAttribute('data-asin').trim().toUpperCase();
      const price = Math.round(parseNumber(card.querySelector('.a-price .a-price-whole')?.textContent || '0'));
      const rText = card.querySelector('.a-icon-alt')?.textContent || '';
      const rMatch = rText.match(/([\d.]+)\s+out/i);
      const rating = rMatch ? rMatch[1] : '—';
      const isPrime = !!card.querySelector('.a-icon-prime');
      const isSponsored = /Sponsored/i.test(card.textContent.slice(0, 120));
      const estMargin = price > 0 ? '~18–26%' : '—';

      const bar = document.createElement('div');
      bar.className = 'eezy-serp-bar';
      bar.innerHTML = `
        <div class="eezy-serp-chips">
          <span class="eezy-serp-chip" data-copy="${asin}" title="Click to copy ASIN">ASIN: ${asin}</span>
          <span class="eezy-serp-chip ${isPrime ? 'is-prime' : ''}">${isPrime ? 'Prime / FBA' : 'Standard'}</span>
          <span class="eezy-serp-chip">★ ${rating}</span>
          <span class="eezy-serp-chip">Est. Margin ${estMargin}</span>
          ${isSponsored ? '<span class="eezy-serp-chip is-ad">Sponsored</span>' : ''}
        </div>
        <a class="eezy-serp-btn" href="https://www.amazon.in/dp/${asin}" target="_blank">Open Audit ↗</a>
      `;

      bar.querySelector('[data-copy]')?.addEventListener('click', e => {
        e.preventDefault();
        e.stopPropagation();
        navigator.clipboard?.writeText(asin);
        const el = e.currentTarget;
        const orig = el.textContent;
        el.textContent = '✓ Copied!';
        setTimeout(() => { el.textContent = orig; }, 1200);
      });

      const target =
        card.querySelector('.puis-padding-right, .sg-col-inner, .a-section.a-spacing-small') ||
        card;
      target.appendChild(bar);
    }
  }

  chrome.storage.local.get(['eezyEnabled'], ({ eezyEnabled }) => {
    if (eezyEnabled === false) return;
    const product = scrapeAmazonProduct();
    if (product) {
      mountProductWidget(product);
      return;
    }
    injectListingBadges();
    const xray = scrapeSearchResults();
    if (xray) mountSearchXray(xray);

    // Watch dynamic Amazon Business / infinite scroll listings
    const obs = new MutationObserver(() => injectListingBadges());
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();
