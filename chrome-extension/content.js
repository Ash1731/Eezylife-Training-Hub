(() => {
  const API_BASE = 'https://eezylife-training-hub.onrender.com/api';
  const STOP_WORDS = new Set([
    'with', 'from', 'that', 'this', 'your', 'for', 'and', 'the', 'pack', 'set',
    'size', 'inch', 'cm', 'mm', 'pcs', 'piece', 'pieces', 'best', 'high', 'quality',
    'ideal', 'home', 'kitchen', 'india', 'amazon', 'new', 'latest', 'model',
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
      .slice(0, 14)
      .map(x => x[0]);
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

    const deliveryDays = /today|same day/i.test(deliveryRaw)
      ? 0
      : /tomorrow/i.test(deliveryRaw)
        ? 1
        : isFba || isPrime
          ? 2
          : 4;

    return {
      asin,
      title,
      brandName,
      sellingPrice,
      rating,
      reviewCount,
      bullets,
      imageCount,
      hasAPlus,
      description,
      bsr,
      fulfillment: isFba ? 'FBA' : 'Easy Ship',
      isPrime,
      deliveryRaw: deliveryRaw || (isFba ? 'Prime 1–2 Day Delivery' : 'Standard 3–5 Day Delivery'),
      deliveryDays,
      locationLabel,
      keywords: extractKeywords(title, bullets),
    };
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
    const hubColor = isFast ? '#059669' : '#1f6fa8';
    const hubs = [
      { name: 'Delhi NCR', x: 112, y: 58, eta: isFast ? '1d' : '2-3d' },
      { name: 'Mumbai', x: 64, y: 120, eta: isFast ? '1d' : '2-3d' },
      { name: 'Kolkata', x: 184, y: 104, eta: isFast ? '1-2d' : '3-4d' },
      { name: 'Hyderabad', x: 118, y: 142, eta: isFast ? '1d' : '2-3d' },
      { name: 'Bengaluru', x: 108, y: 174, eta: isFast ? '1d' : '2-3d' },
    ];
    return `
      <div class="eezy-map-box">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-size:11.5px;color:#0b1c2c;">India Fulfillment &amp; Delivery Network</strong>
          <span style="font-size:10.5px;color:#475569;">To: <strong>${p.locationLabel}</strong></span>
        </div>
        <svg viewBox="0 0 240 210" width="100%" height="150" aria-label="Amazon India delivery hub map">
          <path d="M110 14 L145 24 L158 55 L195 82 L212 96 L192 122 L162 146 L132 182 L108 202 L84 176 L62 142 L42 110 L56 76 L88 46 Z"
                fill="#ffffff" stroke="#94a3b8" stroke-width="1.6" />
          ${hubs.map(h => `
            <line x1="112" y1="58" x2="${h.x}" y2="${h.y}" stroke="#cbd5e1" stroke-dasharray="2 2" stroke-width="1" />
            <circle cx="${h.x}" cy="${h.y}" r="10" fill="${hubColor}" fill-opacity="0.16" />
            <circle cx="${h.x}" cy="${h.y}" r="4.5" fill="${hubColor}" stroke="#fff" stroke-width="1.2" />
            <text x="${h.x + 7}" y="${h.y + 3}" font-size="8.5" font-weight="700" fill="#0b1c2c">${h.name} (${h.eta})</text>
          `).join('')}
        </svg>
        <div class="eezy-map-legend">
          <span>● ${isFast ? 'Prime / FBA Regional Hubs (1–2d)' : 'Standard Seller Network (2–5d)'}</span>
          <span>${p.fulfillment}</span>
        </div>
      </div>
    `;
  }

  function mountWidget(product) {
    if (document.getElementById('eezy-amz-root')) return;
    const root = document.createElement('div');
    root.id = 'eezy-amz-root';
    document.body.appendChild(root);

    const lqs = computeLqs(product);
    const vel = estimateVelocity(product.bsr, product.sellingPrice);
    let expanded = false;
    let activeTab = 'audit';
    let state = {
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
      const speedText = product.deliveryDays <= 1 ? '1-Day Express' : product.deliveryDays <= 3 ? '2–3 Days' : '4–5 Days';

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
          <div class="eezy-head">
            <div>
              <strong>${product.brandName} · ${product.asin}</strong>
              <small>${product.fulfillment} · ₹${product.sellingPrice.toLocaleString('en-IN')} · ★${product.rating} (${product.reviewCount})</small>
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
                    <span>${product.deliveryDays <= 1 ? 'Tomorrow' : `+${product.deliveryDays}d`}</span>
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
              <div style="font-size:12px;color:#334155;">
                <strong>Extracted Top Keywords (${product.keywords.length})</strong> — from live Title &amp; Bullets:
              </div>
              <div class="eezy-kw-wrap">
                ${product.keywords.map(k => `<span class="eezy-kw-pill">${k}</span>`).join('')}
              </div>
              <button id="eezy-copy-kw" type="button" class="eezy-sync-btn" style="background:#0b1c2c;">
                Copy Keywords for Seller Central
              </button>
            `}
          </div>

          <div class="eezy-foot">
            <button id="eezy-sync-btn" class="eezy-sync-btn" type="button">Save ASIN to Eezylife Seller Hub</button>
            <div id="eezy-sync-msg" class="eezy-sync-msg"></div>
          </div>
        </div>
      `;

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

      const copyKwBtn = document.getElementById('eezy-copy-kw');
      if (copyKwBtn) {
        copyKwBtn.onclick = () => {
          navigator.clipboard?.writeText(product.keywords.join(' '));
          copyKwBtn.textContent = '✓ Copied Search Terms!';
          setTimeout(() => { copyKwBtn.textContent = 'Copy Keywords for Seller Central'; }, 1800);
        };
      }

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

  chrome.storage.local.get(['eezyEnabled'], ({ eezyEnabled }) => {
    if (eezyEnabled === false) return;
    const product = scrapeAmazonProduct();
    if (product) mountWidget(product);
  });
})();
