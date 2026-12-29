(() => {
  const API_BASE = 'https://eezylife-training-hub.onrender.com/api';
  const STOP_WORDS = new Set([
    'with', 'from', 'that', 'this', 'your', 'have', 'will', 'more', 'very',
    'also', 'into', 'than', 'then', 'them', 'they', 'when', 'where', 'what',
    'which', 'their', 'about', 'after', 'before', 'make', 'made', 'gives',
    'india', 'amazon', 'only', 'pack', 'piece', 'pieces', 'brand', 'year',
    'years', 'free', 'best', 'good', 'high', 'great', 'easy', 'super',
  ]);

  function parseNumber(text = '') {
    const clean = String(text || '').replace(/[^0-9.]/g, '');
    const n = Number(clean);
    return Number.isFinite(n) ? n : 0;
  }

  function esc(str = '') {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function extractAsin() {
    const m = window.location.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i);
    if (m) return m[1].toUpperCase();
    const input = document.querySelector('#ASIN, input[name="ASIN"]');
    if (input?.value && /^[A-Z0-9]{10}$/i.test(input.value)) return input.value.toUpperCase();
    return '';
  }

  function parseDeliveryDate(rawText = '') {
    const text = String(rawText || '').replace(/\s+/g, ' ').trim();
    if (!text) return { days: null, shortDate: '', label: 'Not listed' };
    if (/today|same day/i.test(text)) return { days: 0, shortDate: 'Today', label: 'Same Day' };
    if (/tomorrow/i.test(text)) return { days: 1, shortDate: 'Tomorrow', label: '1 day' };

    const m = text.match(/(\d{1,2})\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)/i);
    if (m) {
      const day = Number(m[1]);
      const monNames = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
      const monIdx = monNames.indexOf(m[2].slice(0, 3).toLowerCase());
      if (monIdx >= 0 && day >= 1 && day <= 31) {
        const now = new Date();
        const startNow = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        let target = new Date(now.getFullYear(), monIdx, day);
        if (target.getTime() < startNow.getTime() - 7 * 86400000) {
          target = new Date(now.getFullYear() + 1, monIdx, day);
        }
        const diff = Math.round((target.getTime() - startNow.getTime()) / 86400000);
        const shortDate = `${day} ${m[2].slice(0, 3)}`;
        return {
          days: diff >= 0 ? diff : null,
          shortDate,
          label: diff >= 0 ? `${shortDate} (${diff} day${diff === 1 ? '' : 's'})` : shortDate,
        };
      }
    }
    return { days: null, shortDate: '', label: 'Standard' };
  }

  function extractBsrEntries() {
    const src =
      (document.querySelector('#detailBulletsWrapper_feature_div')?.textContent || '') +
      '\n' +
      (document.querySelector('#productDetails_detailBullets_sections1')?.textContent || '') +
      '\n' +
      (document.querySelector('#productDetails_db_sections')?.textContent || '');
    const entries = [];
    const rx = /#([\d,]+)\s+in\s+([A-Za-z0-9 &,'()-]+?)(?:\s*\(|$|\n)/g;
    let match;
    while ((match = rx.exec(src)) !== null && entries.length < 3) {
      const rank = Math.round(parseNumber(match[1]));
      const cat = match[2].trim();
      if (rank > 0 && cat && !entries.some(e => e.rank === rank)) {
        entries.push({ rank, category: cat });
      }
    }
    return entries;
  }

  function extractKeywordRows(title = '', bullets = [], description = '') {
    const cleanTokens = s =>
      String(s || '')
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter(w => w.length >= 3 && !STOP_WORDS.has(w) && !/^\d+$/.test(w));

    const tWords = cleanTokens(title);
    const bWords = cleanTokens(bullets.join(' '));
    const dWords = cleanTokens(description);

    const tSet = new Set(tWords);
    const bSet = new Set(bWords);
    const dSet = new Set(dWords);

    const map = new Map();
    function add(term, ngram, inT, inB, inD) {
      if (!term || term.length < 3) return;
      const cur = map.get(term) || { term, ngram, count: 0, inT: false, inB: false, inD: false };
      cur.count += 1;
      cur.inT = cur.inT || inT;
      cur.inB = cur.inB || inB;
      cur.inD = cur.inD || inD;
      map.set(term, cur);
    }

    // 1-grams
    for (const w of tWords) add(w, 1, true, bSet.has(w), dSet.has(w));
    for (const w of bWords) add(w, 1, tSet.has(w), true, dSet.has(w));
    for (const w of dWords) add(w, 1, tSet.has(w), bSet.has(w), true);

    // 2-grams from title & bullets
    const addBigrams = (arr, inT, inB) => {
      for (let i = 0; i < arr.length - 1; i++) {
        if (arr[i] === arr[i + 1]) continue;
        const bi = `${arr[i]} ${arr[i + 1]}`;
        add(bi, 2, inT || title.toLowerCase().includes(bi), inB || bullets.join(' ').toLowerCase().includes(bi), description.toLowerCase().includes(bi));
      }
    };
    addBigrams(tWords, true, false);
    addBigrams(bWords, false, true);

    return Array.from(map.values())
      .map(row => {
        const weight = (row.inT ? 5 : 0) + (row.inB ? 3 : 0) + (row.inD ? 1 : 0) + Math.min(row.count, 5);
        const relevancy = weight >= 8 ? 'Very High' : weight >= 5 ? 'High' : 'Medium';
        return { ...row, weight, relevancy };
      })
      .sort((a, b) => b.weight - a.weight || b.count - a.count)
      .slice(0, 60);
  }

  function buildSearchTerms250(rows = []) {
    const seen = new Set();
    let out = '';
    for (const r of rows) {
      if (r.ngram !== 1) continue;
      if (seen.has(r.term)) continue;
      seen.add(r.term);
      const next = out ? `${out} ${r.term}` : r.term;
      if (new Blob([next]).size > 249) break;
      out = next;
    }
    return out;
  }

  function scrapeReviews() {
    const nodes = Array.from(document.querySelectorAll('[data-hook="review"]')).slice(0, 12);
    const items = nodes.map(el => {
      const rStr = el.querySelector('[data-hook="review-star-rating"], [data-hook="cmps-review-star-rating"]')?.textContent || '';
      const rMatch = rStr.match(/([\d.]+)/);
      const stars = rMatch ? Number(rMatch[1]) : 0;
      const title = (el.querySelector('[data-hook="review-title"] span:last-child, [data-hook="review-title"]')?.textContent || '').trim();
      const body = (el.querySelector('[data-hook="review-body"] span, [data-hook="review-body"]')?.textContent || '').trim().slice(0, 260);
      return { stars, title, body };
    }).filter(r => r.body);

    const positive = items.filter(r => r.stars >= 4).length;
    const critical = items.filter(r => r.stars > 0 && r.stars <= 3).length;
    return { items, positive, critical };
  }

  function scrapeProduct() {
    const asin = extractAsin();
    if (!asin) return null;

    const title = (document.querySelector('#productTitle')?.textContent || '').trim();
    const brandRaw = (document.querySelector('#bylineInfo')?.textContent || '').trim();
    const brandName = brandRaw
      .replace(/^Visit the\s+/i, '')
      .replace(/\s+Store$/i, '')
      .replace(/^Brand:\s*/i, '')
      .trim() || 'Unknown Brand';

    const priceWhole =
      document.querySelector('.priceToPay .a-price-whole')?.textContent ||
      document.querySelector('#corePriceDisplay_desktop_feature_div .a-price-whole')?.textContent ||
      document.querySelector('.a-price .a-price-whole')?.textContent ||
      '';
    const priceFrac =
      document.querySelector('.priceToPay .a-price-fraction')?.textContent ||
      document.querySelector('#corePriceDisplay_desktop_feature_div .a-price-fraction')?.textContent ||
      '';
    const sellingPrice = priceWhole ? parseNumber(`${priceWhole}.${priceFrac || '0'}`) : 0;

    const mrpText = document.querySelector('.basisPrice .a-offscreen, .a-text-price .a-offscreen')?.textContent || '0';
    const mrp = parseNumber(mrpText);
    const discountPct = mrp > sellingPrice && mrp > 0 ? Math.round(((mrp - sellingPrice) / mrp) * 100) : 0;

    const ratingTitle = document.querySelector('#acrPopover')?.getAttribute('title') || '';
    const rMatch = ratingTitle.match(/([\d.]+)\s*out of\s*5/i);
    const rating = rMatch ? Number(rMatch[1]) : 0;

    const reviewText = document.querySelector('#acrCustomerReviewText')?.textContent || '';
    const reviewCount = Math.round(parseNumber(reviewText));

    const boughtBadgeEl = document.querySelector('#social-proofing-faceout-title-tk_bought span, [id*="social-proofing"] span');
    const boughtText = (boughtBadgeEl?.textContent || '').replace(/\s+/g, ' ').trim();

    const bullets = Array.from(document.querySelectorAll('#feature-bullets ul li span.a-list-item'))
      .map(el => el.textContent.trim())
      .filter(t => t && !/Make sure this fits/i.test(t))
      .slice(0, 8);

    const imageCount = document.querySelectorAll('#altImages li.imageThumbnail, #altImages li.item:not(.videoThumbnail)').length || 0;
    const hasVideo = !!document.querySelector('#altImages li.videoThumbnail, #altImages .videoCount, [data-action="main-image-video"]');
    const hasAPlus = !!document.querySelector('#aplus, #aplus3p_feature_div, #aplusBrandStory_feature_div');
    const description = (document.querySelector('#productDescription')?.textContent || '').trim();

    const bsrEntries = extractBsrEntries();
    const variations = document.querySelectorAll('#twister li[data-defaultasin], #variation_color_name li, #variation_style_name li').length;

    const soldByEl =
      document.querySelector('#sellerProfileTriggerId') ||
      document.querySelector('.tabular-buybox-text[tabular-attribute-name="Sold by"] a') ||
      document.querySelector('.tabular-buybox-text[tabular-attribute-name="Sold by"] span');
    const soldBy = (soldByEl?.textContent || 'Not shown').replace(/\s+/g, ' ').trim();

    const otherOffersText = (document.querySelector('#olpLinkWidget_feature_div, .olp-text-box, #mbc')?.textContent || '').trim();
    const offersMatch = otherOffersText.match(/(\d+)\s+offer|\((\d+)\)\s+from/i);
    const sellerCount = offersMatch ? Number(offersMatch[1] || offersMatch[2]) : 1;

    const buyboxText = document.querySelector('#tabular-buybox, #merchant-info, #fulfillerInfoFeature_feature_div')?.textContent || '';
    const isFba = /Fulfilled by Amazon|Amazon\s*Fulfilled|Amazon Delivered/i.test(buyboxText) || !!document.querySelector('.a-icon-prime');
    const stockText = (document.querySelector('#availability')?.textContent || 'Not shown').replace(/\s+/g, ' ').trim();

    const deliveryRaw = (
      document.querySelector('#mir-layout-DELIVERY_BLOCK-slot-PRIMARY_DELIVERY_MESSAGE_LARGE')?.textContent ||
      document.querySelector('#deliveryBlockMessage')?.textContent ||
      ''
    ).replace(/\s+/g, ' ').trim();
    const delivery = parseDeliveryDate(deliveryRaw);

    const locationLabel = (
      document.querySelector('#contextualIngressPtLabel_deliveryShortLine')?.textContent ||
      'Not set'
    ).replace(/^Deliver to\s*/i, '').replace(/\s+/g, ' ').trim();
    const pinMatch = locationLabel.match(/\b(\d{6})\b/);
    const pincode = pinMatch ? pinMatch[1] : '';

    const keywordRows = extractKeywordRows(title, bullets, description);
    const reviews = scrapeReviews();

    return {
      asin,
      title,
      brandName,
      sellingPrice,
      mrp,
      discountPct,
      rating,
      reviewCount,
      boughtText,
      bullets,
      imageCount,
      hasVideo,
      hasAPlus,
      description,
      bsrEntries,
      bsr: bsrEntries[0]?.rank || 0,
      variations,
      soldBy,
      sellerCount,
      fulfillment: isFba ? 'FBA' : 'Easy Ship',
      stockText,
      deliveryRaw: deliveryRaw || 'Not shown on page',
      delivery,
      locationLabel,
      pincode,
      keywordRows,
      keywords: keywordRows.slice(0, 20).map(k => k.term),
      reviews,
      scannedAt: new Date().toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
    };
  }

  function computeLqi(p) {
    const titleLen = p.title.length;
    const descLen = p.description.length || (p.hasAPlus ? 300 : 0);
    const checks = [
      { label: 'Title', ok: titleLen >= 100 && titleLen <= 220, status: titleLen >= 100 ? 'Great' : titleLen >= 50 ? 'Average' : 'Poor', detail: `${titleLen} chars`, pts: 1.5 },
      { label: 'Images', ok: p.imageCount >= 6, status: p.imageCount >= 6 ? 'Great' : p.imageCount >= 4 ? 'Average' : 'Poor', detail: `${p.imageCount} images`, pts: 1.5 },
      { label: 'Description / A+', ok: descLen >= 250 || p.hasAPlus, status: p.hasAPlus ? 'Great' : descLen >= 250 ? 'Great' : 'Poor', detail: p.hasAPlus ? 'A+ Active' : `${descLen} chars`, pts: 1.5 },
      { label: 'Bullet Points', ok: p.bullets.length >= 5, status: p.bullets.length >= 5 ? 'Great' : p.bullets.length >= 3 ? 'Average' : 'Poor', detail: `${p.bullets.length} bullets`, pts: 1.5 },
      { label: 'Ratings', ok: p.rating >= 4.0, status: p.rating >= 4.0 ? 'Great' : p.rating >= 3.5 ? 'Average' : 'Poor', detail: `${p.rating || 0} ★`, pts: 1.0 },
      { label: 'Reviews', ok: p.reviewCount >= 200, status: p.reviewCount >= 200 ? 'Great' : p.reviewCount >= 25 ? 'Average' : 'Poor', detail: `${p.reviewCount} reviews`, pts: 1.0 },
      { label: 'Videos', ok: p.hasVideo, status: p.hasVideo ? 'Great' : 'Missing', detail: p.hasVideo ? 'Present' : 'No video', pts: 1.0 },
      { label: 'A+ Content', ok: p.hasAPlus, status: p.hasAPlus ? 'Great' : 'Missing', detail: p.hasAPlus ? 'Enabled' : 'Not detected', pts: 1.0 },
    ];
    const score = +(checks.reduce((s, c) => {
      if (c.status === 'Great') return s + c.pts;
      if (c.status === 'Average') return s + c.pts * 0.6;
      return s + c.pts * 0.2;
    }, 0)).toFixed(1);
    const tier = score >= 8 ? { label: 'High', cls: 'high', color: '#16a34a' } : score >= 5.5 ? { label: 'Medium', cls: 'med', color: '#d97706' } : { label: 'Low', cls: 'low', color: '#dc2626' };
    return { score, tier, checks };
  }

  function calcProfit({ price, cogs, refPct, ship, gstPct, misc }) {
    const refFee = +(price * (refPct / 100)).toFixed(2);
    const gstAmt = gstPct > 0 ? +(price - price / (1 + gstPct / 100)).toFixed(2) : 0;
    const net = +(price - (cogs + refFee + ship + misc + gstAmt)).toFixed(2);
    const margin = price > 0 ? +((net / price) * 100).toFixed(1) : 0;
    const roi = cogs > 0 ? +((net / cogs) * 100).toFixed(1) : 0;
    const acos = margin > 0 ? margin : 0;
    return { refFee, gstAmt, net, margin, roi, acos };
  }

  function downloadCsv(filename, headers, rows) {
    const cell = v => {
      const s = String(v ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csv = [headers.map(cell).join(','), ...rows.map(r => r.map(cell).join(','))].join('\r\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function saveToEezylifeHub(product, extra, statusCb) {
    const { eezyToken } = await chrome.storage.local.get(['eezyToken']);
    if (!eezyToken) {
      statusCb('Click the Eezylife icon in Chrome toolbar to sign in first.', true);
      return;
    }
    statusCb('Saving to Eezylife Atlas DB…', false);
    try {
      const res = await fetch(`${API_BASE}/amazon`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${eezyToken}`,
        },
        body: JSON.stringify({
          brandName: (extra.brandTag || product.brandName || 'Client Brand').trim(),
          asin: product.asin,
          title: product.title,
          fulfillment: product.fulfillment,
          sellingPrice: Math.round(product.sellingPrice || 0),
          cogs: Number(extra.cogs) || 0,
          referralPct: Number(extra.refPct) || 12,
          shippingFee: Number(extra.ship) || 65,
          gstPct: Number(extra.gstPct) || 18,
          miscFee: Number(extra.misc) || 20,
          bsr: product.bsr || 0,
          rating: product.rating || 0,
          reviewCount: product.reviewCount || 0,
          imageCount: product.imageCount || 0,
          hasAPlus: !!product.hasAPlus,
          bullets: product.bullets.slice(0, 5),
          description: product.description,
          keywords: product.keywords.slice(0, 30),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Save failed');
      statusCb(`✓ Saved ${product.asin} to Eezylife Seller Hub!`, false);
    } catch (err) {
      statusCb(err.message || 'Could not save ASIN.', true);
    }
  }

  let modalOpen = false;
  let activeModalTab = 'lqi';
  let currentProduct = null;
  let currentLqi = null;
  let customKeywords = [];
  let kwSearch = '';
  let profitState = { cogs: 350, refPct: 12, ship: 65, gstPct: 18, misc: 20, brandTag: '' };

  function closeModal() {
    modalOpen = false;
    document.getElementById('eezy-modal-backdrop')?.remove();
  }

  function openModal(tab = 'lqi') {
    if (!currentProduct) return;
    activeModalTab = tab;
    modalOpen = true;
    renderModal();
  }

  function renderModal() {
    document.getElementById('eezy-modal-backdrop')?.remove();
    if (!modalOpen || !currentProduct) return;

    const p = currentProduct;
    const lqi = currentLqi;
    const allKw = [
      ...customKeywords.map(term => ({ term, ngram: term.trim().split(/\s+/).length, count: 1, inT: false, inB: false, inD: false, weight: 6, relevancy: 'Custom' })),
      ...p.keywordRows,
    ];
    const filteredKw = kwSearch.trim()
      ? allKw.filter(k => k.term.toLowerCase().includes(kwSearch.trim().toLowerCase()))
      : allKw;
    const searchTerms = buildSearchTerms250(p.keywordRows);
    const bytes = new Blob([searchTerms]).size;
    const prof = calcProfit({ price: p.sellingPrice, ...profitState });

    const bg = document.createElement('div');
    bg.id = 'eezy-modal-backdrop';
    bg.innerHTML = `
      <div id="eezy-modal" role="dialog" aria-modal="true">
        <div class="eezy-m-head">
          <div class="eezy-m-head-left">
            <span class="eezy-mark">E</span>
            <div>
              <h2>${activeModalTab === 'delivery' ? 'Delivery Timelines' : activeModalTab === 'keywords' ? 'Product Keyword Tracker' : activeModalTab === 'profit' ? 'FBA / Easy Ship Profit Calculator (₹)' : activeModalTab === 'reviews' ? 'Review Insights' : 'LQI Score Breakdown'}</h2>
              <div style="font-size:11.5px;color:#64748b;">${esc(p.brandName)} · ASIN: <strong>${p.asin}</strong> · Live DOM scan (${p.scannedAt})</div>
            </div>
          </div>
          <button type="button" class="eezy-m-close" id="eezy-m-close-btn">✕</button>
        </div>

        <div class="eezy-m-tabs">
          <button class="eezy-m-tab ${activeModalTab === 'lqi' ? 'active' : ''}" data-mtab="lqi">LQI Score (${lqi.score}/10)</button>
          <button class="eezy-m-tab ${activeModalTab === 'delivery' ? 'active' : ''}" data-mtab="delivery">Delivery Timelines</button>
          <button class="eezy-m-tab ${activeModalTab === 'keywords' ? 'active' : ''}" data-mtab="keywords">Keywords (${allKw.length})</button>
          <button class="eezy-m-tab ${activeModalTab === 'profit' ? 'active' : ''}" data-mtab="profit">Profit Calc (₹)</button>
          <button class="eezy-m-tab ${activeModalTab === 'reviews' ? 'active' : ''}" data-mtab="reviews">Reviews (${p.reviews.items.length})</button>
        </div>

        <div class="eezy-m-body">
          ${activeModalTab === 'lqi' ? `
            <div class="eezy-lqi-layout">
              <div style="display:grid;gap:12px;">
                <div class="eezy-lqi-hero">
                  <div class="eezy-ring" style="background:conic-gradient(${lqi.tier.color} ${lqi.score * 36}deg, #e2e8f0 0deg);">
                    <div class="eezy-ring-inner">${lqi.score}</div>
                  </div>
                  <div>
                    <div style="display:flex;align-items:center;gap:8px;">
                      <strong style="font-size:16px;">LQI Score Breakdown</strong>
                      <span class="eezy-lqi-pill ${lqi.tier.cls}">${lqi.tier.label}</span>
                    </div>
                    <div style="font-size:12px;color:#475569;margin-top:3px;">
                      Live listing health calculated from real Amazon.in content, images, video, A+ &amp; reviews.
                    </div>
                  </div>
                </div>
                <div class="eezy-lqi-list">
                  ${lqi.checks.map(c => `
                    <div class="eezy-lqi-row">
                      <span><strong>${c.label}</strong> <span style="color:#64748b;font-size:11.5px;">· ${esc(c.detail)}</span></span>
                      <span class="eezy-lqi-pill ${c.status === 'Great' ? 'high' : c.status === 'Average' ? 'med' : 'low'}">${c.status}</span>
                    </div>
                  `).join('')}
                </div>
              </div>

              <div style="display:grid;gap:12px;align-content:start;">
                <div style="border:1px solid #dbe4ee;border-radius:12px;padding:14px;background:#f8fafc;display:grid;gap:8px;">
                  <strong style="font-size:13.5px;">Product Snapshot (Live)</strong>
                  <div class="eezy-sc-row"><span>Brand</span><strong>${esc(p.brandName)}</strong></div>
                  <div class="eezy-sc-row"><span>Sold By</span><strong>${esc(p.soldBy)}</strong></div>
                  <div class="eezy-sc-row"><span>Price</span><strong>₹${p.sellingPrice.toLocaleString('en-IN')}${p.discountPct ? ` (-${p.discountPct}%)` : ''}</strong></div>
                  <div class="eezy-sc-row"><span>Fulfillment</span><strong>${p.fulfillment}</strong></div>
                  <div class="eezy-sc-row"><span>Variations</span><strong>${p.variations || 1}</strong></div>
                  <div class="eezy-sc-row"><span>Bought / Mo</span><strong>${esc(p.boughtText || 'Not listed')}</strong></div>
                  <div class="eezy-sc-row"><span>BSR Rank</span><strong>${p.bsr ? `#${p.bsr.toLocaleString('en-IN')}` : 'Not listed'}</strong></div>
                </div>
                <div class="eezy-fld">
                  <label>Client Brand Tag (before syncing to Hub)</label>
                  <input id="eezy-m-brand" value="${esc(profitState.brandTag || p.brandName)}" />
                </div>
                <button type="button" class="eezy-sbtn primary" id="eezy-m-track-btn" style="justify-content:center;padding:10px;">+ Track Product in Eezylife Hub</button>
              </div>
            </div>
          ` : activeModalTab === 'delivery' ? `
            <div class="eezy-deliv-kpis">
              <div class="eezy-dkpi"><small>Live ETA</small><strong style="color:#047857;">${esc(p.delivery.label)}</strong></div>
              <div class="eezy-dkpi"><small>Current Pincode</small><strong>${esc(p.locationLabel)}</strong></div>
              <div class="eezy-dkpi"><small>Sold By (Buy Box)</small><strong>${esc(p.soldBy)}</strong></div>
              <div class="eezy-dkpi"><small>Availability</small><strong>${esc(p.stockText.slice(0, 22))}</strong></div>
            </div>

            <div style="border:1px solid #dbe4ee;border-radius:11px;padding:14px;background:#f8fafc;display:grid;gap:8px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <strong>Exact Live Promise from Amazon.in</strong>
                <button type="button" class="eezy-sbtn" id="eezy-dl-delivery">↓ Download Delivery Report</button>
              </div>
              <div style="font-size:13px;color:#1e293b;">${esc(p.deliveryRaw)}</div>
              <div style="font-size:11.5px;color:#64748b;">
                Note: For 100% accuracy with zero fake numbers, only your active Amazon delivery pincode (<strong>${esc(p.locationLabel)}</strong>) is shown as live scanned. Change your pincode in Amazon's top-left "Deliver to" box and refresh to check another city!
              </div>
            </div>

            <div class="eezy-city-grid">
              <div class="eezy-city-card is-live">
                <div style="display:flex;justify-content:space-between;">
                  <strong>${esc(p.locationLabel)}</strong>
                  <span class="eezy-lqi-pill high">LIVE</span>
                </div>
                <div>ETA: <strong>${esc(p.delivery.label)}</strong></div>
                <div>Price: <strong>₹${p.sellingPrice.toLocaleString('en-IN')}</strong></div>
                <div>Seller: <strong>${esc(p.soldBy)}</strong></div>
                <div style="font-size:10.5px;color:#64748b;">Checked: ${p.scannedAt}</div>
              </div>
              ${[
                { city: 'Delhi NCR', pin: '110001' },
                { city: 'Mumbai', pin: '400001' },
                { city: 'Bengaluru', pin: '560001' },
                { city: 'Hyderabad', pin: '500001' },
                { city: 'Chennai', pin: '600001' },
                { city: 'Kolkata', pin: '700001' },
                { city: 'Gandhinagar', pin: '382010' },
              ].filter(c => c.pin !== p.pincode).map(c => `
                <div class="eezy-city-card">
                  <div style="display:flex;justify-content:space-between;">
                    <strong>${c.city}</strong>
                    <span class="eezy-lqi-pill med" style="background:#f1f5f9;color:#475569;">${c.pin}</span>
                  </div>
                  <div style="color:#64748b;font-size:11.5px;">Not scanned yet</div>
                  <div style="font-size:10.5px;color:#94a3b8;">Set pincode ${c.pin} in Amazon to check live</div>
                </div>
              `).join('')}
            </div>
          ` : activeModalTab === 'keywords' ? `
            <div class="eezy-kw-toolbar">
              <input id="eezy-kw-search" type="search" value="${esc(kwSearch)}" placeholder="Filter real listing keywords…" style="padding:7px 11px;border:1px solid #cbd5e1;border-radius:7px;font-size:12.5px;min-width:220px;" />
              <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center;">
                <span style="font-size:11.5px;font-weight:700;color:${bytes <= 250 ? '#047857' : '#b91c1c'};">${bytes}/250 bytes</span>
                <input id="eezy-kw-add-inp" placeholder="Add keyword…" style="padding:6px 9px;border:1px solid #cbd5e1;border-radius:7px;font-size:12px;width:140px;" />
                <button type="button" class="eezy-sbtn" id="eezy-kw-add-btn">+ Add</button>
                <button type="button" class="eezy-sbtn" id="eezy-kw-copy">Copy 250B Terms</button>
                <button type="button" class="eezy-sbtn primary" id="eezy-kw-export">↓ Export CSV</button>
              </div>
            </div>
            <div class="eezy-kw-table-wrap">
              <table class="eezy-kw-table">
                <thead>
                  <tr>
                    <th>Keyword</th>
                    <th>N-Gram</th>
                    <th>Relevancy</th>
                    <th>Occurrences</th>
                    <th>Available In</th>
                    <th>Weight</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredKw.map(k => `
                    <tr>
                      <td><strong>${esc(k.term)}</strong></td>
                      <td>${k.ngram}-gram</td>
                      <td><span class="eezy-rel-pill ${k.relevancy === 'Medium' ? 'med' : ''}">${k.relevancy}</span></td>
                      <td>${k.count}×</td>
                      <td>
                        ${k.inT ? '<span class="eezy-avail-pill" title="Title">T</span>' : ''}
                        ${k.inB ? '<span class="eezy-avail-pill b" title="Bullets">B</span>' : ''}
                        ${k.inD ? '<span class="eezy-avail-pill d" title="Description">D</span>' : ''}
                        ${!k.inT && !k.inB && !k.inD ? '<span style="color:#94a3b8;">Custom</span>' : ''}
                      </td>
                      <td><strong>${k.weight}</strong></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
            <div style="font-size:11px;color:#64748b;">
              Legend: <strong>T</strong> = Title · <strong>B</strong> = Bullet Points · <strong>D</strong> = Description. Real keywords extracted directly from this listing (no fake search volume estimates).
            </div>
          ` : activeModalTab === 'profit' ? `
            <div class="eezy-prof-grid">
              <div style="display:grid;gap:10px;">
                <div class="eezy-form-row">
                  <div class="eezy-fld"><label>Selling Price (₹)</label><input id="ep-price" type="number" value="${Math.round(p.sellingPrice)}" /></div>
                  <div class="eezy-fld"><label>Product COGS (₹)</label><input id="ep-cogs" type="number" value="${profitState.cogs}" /></div>
                </div>
                <div class="eezy-form-row">
                  <div class="eezy-fld"><label>Referral Fee (%)</label><input id="ep-ref" type="number" step="0.5" value="${profitState.refPct}" /></div>
                  <div class="eezy-fld"><label>FBA / Easy Ship Fee (₹)</label><input id="ep-ship" type="number" value="${profitState.ship}" /></div>
                </div>
                <div class="eezy-form-row">
                  <div class="eezy-fld"><label>GST % (incl. in MRP)</label><input id="ep-gst" type="number" value="${profitState.gstPct}" /></div>
                  <div class="eezy-fld"><label>Closing / Pack Fee (₹)</label><input id="ep-misc" type="number" value="${profitState.misc}" /></div>
                </div>
              </div>
              <div style="border:1px solid #dbe4ee;border-radius:12px;padding:16px;background:#f8fafc;display:grid;gap:10px;align-content:start;">
                <div style="display:flex;justify-content:space-between;align-items:baseline;">
                  <span style="font-size:11px;font-weight:700;text-transform:uppercase;color:#64748b;">Net Profit / Unit</span>
                  <strong style="font-size:28px;color:${prof.net >= 0 ? '#047857' : '#b91c1c'};">₹${prof.net}</strong>
                </div>
                <div class="eezy-deliv-kpis" style="grid-template-columns:repeat(3,1fr);">
                  <div class="eezy-dkpi"><small>Margin</small><strong>${prof.margin}%</strong></div>
                  <div class="eezy-dkpi"><small>ROI</small><strong>${prof.roi}%</strong></div>
                  <div class="eezy-dkpi"><small>Break-even ACoS</small><strong>${prof.acos}%</strong></div>
                </div>
                <div style="font-size:12px;color:#475569;display:grid;gap:4px;">
                  <div class="eezy-sc-row"><span>Referral Fee</span><strong>₹${prof.refFee}</strong></div>
                  <div class="eezy-sc-row"><span>GST Component</span><strong>₹${prof.gstAmt}</strong></div>
                  <div class="eezy-sc-row"><span>Shipping + Pack</span><strong>₹${profitState.ship + profitState.misc}</strong></div>
                </div>
              </div>
            </div>
          ` : `
            <div class="eezy-deliv-kpis" style="grid-template-columns:repeat(3,1fr);">
              <div class="eezy-dkpi"><small>Overall Rating</small><strong>★ ${p.rating} (${p.reviewCount})</strong></div>
              <div class="eezy-dkpi"><small>Visible Positive (4–5★)</small><strong style="color:#047857;">${p.reviews.positive}</strong></div>
              <div class="eezy-dkpi"><small>Visible Critical (1–3★)</small><strong style="color:#b91c1c;">${p.reviews.critical}</strong></div>
            </div>
            ${p.reviews.items.length === 0 ? `
              <div style="padding:18px;text-align:center;color:#64748b;border:1px dashed #cbd5e1;border-radius:10px;">
                Scroll down to the Customer Reviews section on Amazon.in so reviews load, then reopen this tab.
              </div>
            ` : `
              <div style="display:grid;gap:8px;">
                ${p.reviews.items.map(r => `
                  <div style="border:1px solid #e2e8f0;border-radius:9px;padding:10px 12px;background:#f8fafc;">
                    <div style="font-size:12px;font-weight:700;color:#0f172a;margin-bottom:3px;">
                      <span style="color:#d97706;">★ ${r.stars}</span> · ${esc(r.title)}
                    </div>
                    <div style="font-size:12px;color:#475569;line-height:1.45;">${esc(r.body)}</div>
                  </div>
                `).join('')}
              </div>
            `}
          `}
        </div>

        <div class="eezy-m-foot">
          <div id="eezy-m-status" style="font-size:12px;font-weight:600;color:#475569;">Real-time data read directly from Amazon.in page DOM.</div>
          <div style="display:flex;gap:8px;">
            <a class="eezy-sbtn" href="https://eezylife-training-hub.vercel.app" target="_blank">Open Eezylife Dashboard ↗</a>
            <button type="button" class="eezy-sbtn primary" id="eezy-m-save-foot">Save ASIN to Hub</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(bg);

    bg.onmousedown = e => {
      if (e.target === bg) closeModal();
    };
    document.getElementById('eezy-m-close-btn').onclick = closeModal;
    bg.querySelectorAll('.eezy-m-tab').forEach(btn => {
      btn.onclick = () => {
        activeModalTab = btn.dataset.mtab;
        renderModal();
      };
    });

    const setStatus = (txt, isErr) => {
      const el = document.getElementById('eezy-m-status');
      if (el) {
        el.textContent = txt;
        el.style.color = isErr ? '#b91c1c' : '#047857';
      }
    };

    const brandInp = document.getElementById('eezy-m-brand');
    if (brandInp) brandInp.oninput = () => { profitState.brandTag = brandInp.value; };

    const trackBtn = document.getElementById('eezy-m-track-btn');
    if (trackBtn) trackBtn.onclick = () => saveToEezylifeHub(p, profitState, setStatus);
    document.getElementById('eezy-m-save-foot').onclick = () => saveToEezylifeHub(p, profitState, setStatus);

    const dlDeliv = document.getElementById('eezy-dl-delivery');
    if (dlDeliv) {
      dlDeliv.onclick = () => {
        downloadCsv(`delivery-${p.asin}.csv`, ['ASIN', 'Brand', 'Pincode/Location', 'ETA', 'Delivery Text', 'Sold By', 'Fulfillment', 'Price (INR)', 'Stock', 'Checked At'], [
          [p.asin, p.brandName, p.locationLabel, p.delivery.label, p.deliveryRaw, p.soldBy, p.fulfillment, p.sellingPrice, p.stockText, p.scannedAt],
        ]);
      };
    }

    const kwSearchEl = document.getElementById('eezy-kw-search');
    if (kwSearchEl) {
      kwSearchEl.oninput = () => {
        kwSearch = kwSearchEl.value;
        const pos = kwSearchEl.selectionStart;
        renderModal();
        const next = document.getElementById('eezy-kw-search');
        next?.focus();
        next?.setSelectionRange(pos, pos);
      };
    }

    const kwAddBtn = document.getElementById('eezy-kw-add-btn');
    if (kwAddBtn) {
      kwAddBtn.onclick = () => {
        const val = document.getElementById('eezy-kw-add-inp')?.value.trim();
        if (val && !customKeywords.includes(val)) customKeywords.unshift(val);
        renderModal();
      };
    }

    const kwCopy = document.getElementById('eezy-kw-copy');
    if (kwCopy) {
      kwCopy.onclick = () => {
        navigator.clipboard?.writeText(searchTerms);
        setStatus(`✓ Copied ${bytes}-byte Seller Central search terms!`, false);
      };
    }

    const kwExport = document.getElementById('eezy-kw-export');
    if (kwExport) {
      kwExport.onclick = () => {
        downloadCsv(`keywords-${p.asin}.csv`, ['Keyword', 'N-Gram', 'Relevancy', 'Occurrences', 'In Title', 'In Bullets', 'In Description', 'Weight'], allKw.map(k => [
          k.term, k.ngram, k.relevancy, k.count, k.inT ? 'Yes' : 'No', k.inB ? 'Yes' : 'No', k.inD ? 'Yes' : 'No', k.weight,
        ]));
      };
    }

    if (activeModalTab === 'profit') {
      const bindP = (id, key, isPrice = false) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.oninput = () => {
          if (isPrice) p.sellingPrice = Number(el.value) || 0;
          else profitState[key] = Number(el.value) || 0;
          renderModal();
          document.getElementById(id)?.focus();
        };
      };
      bindP('ep-price', '', true);
      bindP('ep-cogs', 'cogs');
      bindP('ep-ref', 'refPct');
      bindP('ep-ship', 'ship');
      bindP('ep-gst', 'gstPct');
      bindP('ep-misc', 'misc');
    }
  }

  function injectProductTopStrip(p, lqi) {
    if (document.getElementById('eezy-top-strip')) return;
    const anchor = document.querySelector('#ppd, #dp-container, #centerCol');
    if (!anchor || !anchor.parentNode) return;

    const strip = document.createElement('div');
    strip.id = 'eezy-top-strip';
    const topKw = p.keywordRows[0]?.term || '—';
    const bsrMain = p.bsrEntries[0];
    const bsrSub = p.bsrEntries[1];
    let detailsOpen = false;

    function draw() {
      strip.innerHTML = `
        <div class="eezy-strip-head">
          <div class="eezy-strip-brand">
            <span class="eezy-mark">E</span>
            <span>Eezylife Intelligence</span>
            <button type="button" class="eezy-asin-tag" id="eezy-s-copy-asin" title="Click to copy ASIN">ASIN: ${p.asin}</button>
            <span class="eezy-live-tag">● Live DOM</span>
          </div>
          <div class="eezy-strip-actions">
            <button type="button" class="eezy-sbtn" id="eezy-s-deliv">🚚 Delivery Timelines</button>
            <button type="button" class="eezy-sbtn" id="eezy-s-kw">⌕ Keywords</button>
            <button type="button" class="eezy-sbtn" id="eezy-s-prof">₹ Profit Calc</button>
            <button type="button" class="eezy-sbtn primary" id="eezy-s-save">+ Track Product</button>
          </div>
        </div>
        <div class="eezy-strip-grid">
          <div class="eezy-kpi-cell">
            <span class="eezy-kpi-lbl">BSR Rank</span>
            <strong class="eezy-kpi-val">${bsrMain ? `#${bsrMain.rank.toLocaleString('en-IN')}` : '—'}</strong>
            <span class="eezy-kpi-sub">${bsrSub ? `#${bsrSub.rank} ${esc(bsrSub.category)}` : esc(bsrMain?.category || 'Not listed')}</span>
          </div>
          <div class="eezy-kpi-cell">
            <span class="eezy-kpi-lbl">Bought / Month</span>
            <strong class="eezy-kpi-val">${p.boughtText ? esc(p.boughtText.replace(/bought.*/i, '').trim()) : '—'}</strong>
            <span class="eezy-kpi-sub">${esc(p.boughtText || 'No Amazon badge')}</span>
          </div>
          <div class="eezy-kpi-cell">
            <span class="eezy-kpi-lbl">Current Rating</span>
            <strong class="eezy-kpi-val">★ ${p.rating || '—'}</strong>
            <span class="eezy-kpi-sub">${p.reviewCount.toLocaleString('en-IN')} ratings</span>
          </div>
          <div class="eezy-kpi-cell is-click" id="eezy-cell-lqi">
            <span class="eezy-kpi-lbl">Listing Health</span>
            <strong class="eezy-kpi-val">${lqi.score}</strong>
            <span class="eezy-lqi-pill ${lqi.tier.cls}">${lqi.tier.label}</span>
          </div>
          <div class="eezy-kpi-cell is-click" id="eezy-cell-kw">
            <span class="eezy-kpi-lbl">Top Keyword</span>
            <strong class="eezy-kpi-val" style="font-size:15px;">${esc(topKw)}</strong>
            <span class="eezy-kpi-link">See All Keywords</span>
          </div>
          <div class="eezy-kpi-cell">
            <span class="eezy-kpi-lbl">Sellers / Sold By</span>
            <strong class="eezy-kpi-val">${p.sellerCount}</strong>
            <span class="eezy-kpi-sub" title="${esc(p.soldBy)}">${esc(p.soldBy)}</span>
          </div>
        </div>
        <div class="eezy-strip-foot">
          <span>
            <strong>Sold By:</strong> ${esc(p.soldBy)} · <strong>${p.fulfillment}</strong> · <strong>ETA:</strong> ${esc(p.delivery.label)} (${esc(p.locationLabel)}) · <strong>Images:</strong> ${p.imageCount} · <strong>Video:</strong> ${p.hasVideo ? '✓' : '✗'} · <strong>A+:</strong> ${p.hasAPlus ? '✓' : '✗'}
          </span>
          <button type="button" class="eezy-kpi-link" id="eezy-s-toggle-details" style="border:0;background:none;">${detailsOpen ? 'Hide Details ▲' : 'More Details ▼'}</button>
        </div>
        ${detailsOpen ? `
          <div class="eezy-details-drawer">
            <div><span class="eezy-kpi-lbl">Price / MRP</span><div><strong>₹${p.sellingPrice.toLocaleString('en-IN')}</strong>${p.mrp ? ` <s style="color:#94a3b8;">₹${p.mrp.toLocaleString('en-IN')}</s> (-${p.discountPct}%)` : ''}</div></div>
            <div><span class="eezy-kpi-lbl">Brand</span><div><strong>${esc(p.brandName)}</strong></div></div>
            <div><span class="eezy-kpi-lbl">Variations</span><div><strong>${p.variations || 1}</strong></div></div>
            <div><span class="eezy-kpi-lbl">Stock Status</span><div><strong>${esc(p.stockText.slice(0, 32))}</strong></div></div>
          </div>
        ` : ''}
      `;

      strip.querySelector('#eezy-s-copy-asin').onclick = () => {
        navigator.clipboard?.writeText(p.asin);
        const btn = strip.querySelector('#eezy-s-copy-asin');
        btn.textContent = '✓ Copied!';
        setTimeout(() => { btn.textContent = `ASIN: ${p.asin}`; }, 1200);
      };
      strip.querySelector('#eezy-s-deliv').onclick = () => openModal('delivery');
      strip.querySelector('#eezy-s-kw').onclick = () => openModal('keywords');
      strip.querySelector('#eezy-s-prof').onclick = () => openModal('profit');
      strip.querySelector('#eezy-cell-lqi').onclick = () => openModal('lqi');
      strip.querySelector('#eezy-cell-kw').onclick = () => openModal('keywords');
      strip.querySelector('#eezy-s-save').onclick = () => openModal('lqi');
      strip.querySelector('#eezy-s-toggle-details').onclick = () => {
        detailsOpen = !detailsOpen;
        draw();
      };
    }

    draw();
    anchor.parentNode.insertBefore(strip, anchor);
  }

  function injectSearchCards() {
    const cards = Array.from(document.querySelectorAll('div[data-asin]')).filter(c => {
      const asin = (c.getAttribute('data-asin') || '').trim();
      return /^[A-Z0-9]{10}$/i.test(asin) && !c.querySelector('.eezy-serp-card');
    });

    for (const card of cards) {
      const asin = card.getAttribute('data-asin').trim().toUpperCase();
      const priceStr = card.querySelector('.a-price .a-price-whole')?.textContent || '';
      const price = Math.round(parseNumber(priceStr));
      const rText = card.querySelector('.a-icon-alt')?.textContent || '';
      const rMatch = rText.match(/([\d.]+)\s+out/i);
      const rating = rMatch ? rMatch[1] : '—';
      const isPrime = !!card.querySelector('.a-icon-prime');
      const isSponsored = /Sponsored/i.test(card.textContent.slice(0, 120));
      const boughtText = (card.textContent.match(/\b(\d+[K+]?\+?\s*bought in past month)/i) || [])[1] || '';
      const delivText = (card.textContent.match(/((?:FREE )?delivery\s+(?:Tomorrow|[A-Z][a-z]+,\s*\d+\s+[A-Z][a-z]+))/i) || [])[1] || '';

      const box = document.createElement('div');
      box.className = 'eezy-serp-card';
      box.innerHTML = `
        <div class="eezy-sc-top">
          <span class="eezy-fba-tag ${isPrime ? '' : 'is-fbm'}">${isPrime ? 'FBA / Prime' : 'Standard'}</span>
          <div class="eezy-sc-row"><span>ASIN</span><span><strong>${asin}</strong> <span class="eezy-sc-copy" data-copy="${asin}">Copy</span></span></div>
          <div class="eezy-sc-row"><span>Price</span><strong>${price ? `₹${price.toLocaleString('en-IN')}` : '—'}${isSponsored ? ' · Sponsored' : ''}</strong></div>
          <div class="eezy-sc-row"><span>Rating</span><strong>★ ${rating}</strong></div>
          ${boughtText ? `<div class="eezy-sc-row"><span>Activity</span><strong>${esc(boughtText)}</strong></div>` : ''}
          ${delivText ? `<div class="eezy-sc-row"><span>Delivery</span><strong>${esc(delivText)}</strong></div>` : ''}
        </div>
        <div class="eezy-sc-foot">
          <div><strong>Live</strong><span>DOM Data</span></div>
          <div><strong class="${isPrime ? 'ok' : 'no'}">${isPrime ? '✓' : '—'}</strong><span>Prime</span></div>
          <div><a href="https://www.amazon.in/dp/${asin}" target="_blank" style="color:#2563eb;font-weight:800;text-decoration:none;">Audit ↗</a></div>
        </div>
      `;

      box.querySelector('[data-copy]')?.addEventListener('click', e => {
        e.preventDefault();
        e.stopPropagation();
        navigator.clipboard?.writeText(asin);
        const el = e.currentTarget;
        el.textContent = '✓ Copied';
        setTimeout(() => { el.textContent = 'Copy'; }, 1200);
      });

      const target = card.querySelector('.puis-padding-right, .sg-col-inner, .a-section.a-spacing-small') || card;
      target.appendChild(box);
    }
  }

  function mountFab() {
    if (document.getElementById('eezy-fab')) return;
    const fab = document.createElement('button');
    fab.id = 'eezy-fab';
    fab.type = 'button';
    fab.innerHTML = `<span class="eezy-mark" style="width:18px;height:18px;font-size:10px;">E</span><span>${currentProduct ? `Eezylife LQI ${currentLqi.score}/10` : 'Eezylife Seller Suite'}</span>`;
    fab.onclick = () => {
      if (currentProduct) openModal('lqi');
      else injectSearchCards();
    };
    document.body.appendChild(fab);
  }

  let suiteMounted = false;
  let searchObserver = null;

  function showLockFab() {
    if (document.getElementById('eezy-fab')) return;
    const lockFab = document.createElement('button');
    lockFab.id = 'eezy-fab';
    lockFab.type = 'button';
    const hasInlineLogin = typeof window.__EEZY_OPEN_LOGIN__ === 'function';
    lockFab.innerHTML = hasInlineLogin
      ? '<span class="eezy-mark" style="width:18px;height:18px;font-size:10px;">E</span><span>Eezylife Extension · Sign in</span>'
      : '<span class="eezy-mark" style="width:18px;height:18px;font-size:10px;">E</span><span>Eezylife Extension · Sign in via icon</span>';
    lockFab.onclick = () => {
      if (typeof window.__EEZY_OPEN_LOGIN__ === 'function') {
        window.__EEZY_OPEN_LOGIN__();
        return;
      }
      lockFab.innerHTML = '<span class="eezy-mark" style="width:18px;height:18px;font-size:10px;">E</span><span>Click the Eezylife icon (top-right) to login</span>';
    };
    document.body.appendChild(lockFab);
  }

  function clearOverlay() {
    suiteMounted = false;
    if (searchObserver) {
      searchObserver.disconnect();
      searchObserver = null;
    }
    document.getElementById('eezy-fab')?.remove();
    document.getElementById('eezy-top-strip')?.remove();
    document.getElementById('eezy-modal-backdrop')?.remove();
    document.querySelectorAll('.eezy-serp-card').forEach(el => el.remove());
  }

  function bootSuite() {
    if (suiteMounted) return;
    suiteMounted = true;
    document.getElementById('eezy-fab')?.remove();
    currentProduct = scrapeProduct();
    if (currentProduct) {
      currentLqi = computeLqi(currentProduct);
      profitState = {
        cogs: Math.round(currentProduct.sellingPrice * 0.35) || 250,
        refPct: 12,
        ship: currentProduct.fulfillment === 'FBA' ? 65 : 75,
        gstPct: 18,
        misc: 20,
        brandTag: currentProduct.brandName,
      };
      injectProductTopStrip(currentProduct, currentLqi);
      mountFab();
      return;
    }

    injectSearchCards();
    mountFab();
    searchObserver = new MutationObserver(() => injectSearchCards());
    searchObserver.observe(document.body, { childList: true, subtree: true });
  }

  function applyAuthState() {
    chrome.storage.local.get(['eezyEnabled', 'eezyToken'], ({ eezyEnabled, eezyToken }) => {
      if (eezyEnabled === false) {
        clearOverlay();
        return;
      }
      if (!eezyToken) {
        clearOverlay();
        showLockFab();
        return;
      }
      bootSuite();
    });
  }

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg?.type === 'EEZY_OPEN_TOOL') {
      chrome.storage.local.get(['eezyToken'], ({ eezyToken }) => {
        if (!eezyToken) {
          sendResponse({ ok: false, reason: 'auth_required' });
          return;
        }
        if (!suiteMounted) bootSuite();
        if (!currentProduct) {
          currentProduct = scrapeProduct();
          if (currentProduct) currentLqi = computeLqi(currentProduct);
        }
        if (currentProduct) {
          const map = {
            intelligence: 'lqi',
            lqi: 'lqi',
            keywords: 'keywords',
            profit: 'profit',
            reviews: 'reviews',
            delivery: 'delivery',
            scanner: 'delivery',
          };
          openModal(map[msg.tool] || 'lqi');
        } else {
          injectSearchCards();
        }
        sendResponse({ ok: true });
      });
      return true;
    }
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && (changes.eezyToken || changes.eezyEnabled)) {
      applyAuthState();
    }
  });

  applyAuthState();
})();
