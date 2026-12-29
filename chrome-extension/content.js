(() => {
  const API_BASE = 'https://eezylife-training-hub.onrender.com/api';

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
    };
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

  function mountWidget(product) {
    if (document.getElementById('eezy-amz-root')) return;
    const root = document.createElement('div');
    root.id = 'eezy-amz-root';
    document.body.appendChild(root);

    const lqs = computeLqs(product);
    let expanded = false;
    let activeTab = 'audit';
    let state = {
      cogs: Math.round(product.sellingPrice * 0.35) || 250,
      refPct: 12,
      ship: 65,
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
            <button class="eezy-close" id="eezy-min-btn" title="Minimize">✕</button>
          </div>
          <div class="eezy-tabs">
            <button class="eezy-tab ${activeTab === 'audit' ? 'active' : ''}" data-tab="audit">LQS Audit (${lqs.score}/100)</button>
            <button class="eezy-tab ${activeTab === 'profit' ? 'active' : ''}" data-tab="profit">Profit &amp; GST (₹)</button>
          </div>
          <div class="eezy-body">
            ${activeTab === 'audit' ? `
              <div class="eezy-kpi-grid">
                <div><span>LQS Score</span><strong style="color:${scoreBg}">${lqs.score}/100</strong></div>
                <div><span>BSR</span><strong>${product.bsr ? '#' + product.bsr.toLocaleString('en-IN') : '—'}</strong></div>
                <div><span>Images</span><strong>${product.imageCount}</strong></div>
              </div>
              <div class="eezy-bar-track"><div class="eezy-bar-fill" style="width:${lqs.score}%"></div></div>
              ${lqs.checks.map(c => `
                <div class="eezy-check ${c.pass ? 'pass' : 'fail'}">
                  <span>${c.pass ? '✓' : '!'} ${c.label}</span>
                  <strong>${c.detail}</strong>
                </div>
              `).join('')}
            ` : `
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
                Referral: ₹${prof.refFee} · GST incl: ₹${prof.gstAmt}
              </div>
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
