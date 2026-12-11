// The 6 Roboto-only samples with separated specimen text vs test commentary
const ROBOTO_SAMPLES = [
  {
    name: "Basic Latin",
    explanation: `
      <p><strong>Initial Font Baseline:</strong> In this first sample, only basic Latin characters are needed. In an IFT deployment, the browser receives a small initial base font containing core Latin glyphs and table maps.</p>
      <p>If the browser does not support <code>tech(incremental)</code>, the text below stays in the <strong>Comic Sans fallback</strong> font. When IFT is supported, it initially renders in the fallback and then upgrades to Roboto's thin (100) and regular (400) proportional sans-serif once the needed patches are fetched and applied.</p>
    `,
    titleHtml: '<span style="font-weight: 100;">In this first sample only basic latin support is loaded.</span>',
    titleTag: "weight: 100",
    paragraphHtml: `
      <span style="font-weight: 400;">
        A peep at some distant orb has power to raise and purify our thoughts like a strain of sacred music, or a noble picture, or a passage from the grander poets. It always does one good.
      </span>
    `,
    paragraphTag: "weight: 400"
  },
  {
    name: "Vietnamese Diacritics",
    explanation: `
      <p><strong>Cross-Subset Kerning &amp; Composed Characters:</strong> Vietnamese relies heavily on stacked diacritics (like <mark class="highlight-target">ộ</mark> and <mark class="highlight-target">ậ</mark>). With traditional <code>unicode-range</code> slicing, interacting codepoints often split across arbitrary subsets, causing broken diacritics and missing kerning between Latin and Vietnamese characters.</p>
      <p>IFT solves this by extending the existing font binary with a patch, maintaining full OpenType functional equivalence without broken kerning.</p>
    `,
    titleHtml: '<span style="font-weight: 100;">Bầu trời trong xanh thăm thẳm, không một gợn mây.</span>',
    titleTag: "weight: 100 · Vietnamese",
    paragraphHtml: `
      <span style="font-weight: 400;">
        Phải áp dụng chế độ giáo dục miễn phí, ít nhất là ở bậc tiểu học và giáo dục cơ sở.<br/><br/>
        Chúng tôi đã đạt tới độ cao rất lớn trong khí quyển vì bầu trời tối đen và các vì sao không còn lấp lánh. Ảo giác về đường chân trời khiến đám mây ảm đạm bên dưới lõm xuống và chiếc xe như trôi bồng bềnh giữa quả cầu khổng lồ tăm tối.
      </span>
    `,
    paragraphTag: "weight: 400 · Vietnamese"
  },
  {
    name: "Cyrillic + Greek",
    explanation: `
      <p><strong>Multi-Script Single-Patch Augmentation:</strong> Here the text encounters both Greek and Cyrillic alphabets. With IFT, the encoder can group related scripts or frequency bands so the client fetches the needed glyph patches in a single parallel round-trip rather than downloading dozens of discrete subset slices.</p>
    `,
    titleHtml: '<span style="font-weight: 100;">Алая вспышка осветила силуэт зазубренного крыла.</span>',
    titleTag: "weight: 100 · Cyrillic",
    paragraphHtml: `
      <span style="font-weight: 400;">
        <strong>[Greek]</strong> Είναι προικισμένοι με λογική και συνείδηση, και οφείλουν να συμπεριφέρονται μεταξύ τους με πνεύμα αδελφοσύνης. Όλοι οι άνθρωποι γεννιούνται ελεύθεροι και ίσοι στην αξιοπρέπεια και τα δικαιώματα.<br/><br/>
        <strong>[Cyrillic]</strong> Высокая гравитация выматывала его, но мышцы изо всех сил пытались приспособиться. Обессиленный, он уже не валился в постель сразу после занятий. Кошмары, не покидавшие его, стали только хуже.
      </span>
    `,
    paragraphTag: "weight: 400 · Greek & Cyrillic"
  },
  {
    name: "Cyrillic Kerning & Punctuation",
    explanation: `
      <p><strong>Cross-Script Punctuation Kerning:</strong> Kerning between punctuation marks and Cyrillic letters is often broken in <code>unicode-range</code> subsetting because punctuation kerning rules are typically defined only in the Latin subset file. IFT patches the actual <code>GPOS</code> kerning table directly, guaranteeing identical typography across scripts.</p>
    `,
    titleHtml: '<span style="font-weight: 100;">Возвращаться назад предстояло в одиночку.</span>',
    titleTag: "weight: 100 · Cyrillic",
    paragraphHtml: `
      <span style="font-weight: 400;">
        Мелкие детали значительно замедлили бы работу, поэтому, вопреки моему первоначальному намерению, я решил создать существо огромного размера: мощное, около двух с половиной метров ростом. Потратив несколько месяцев на сбор материалов, я приступил к делу.
      </span>
    `,
    paragraphTag: "weight: 400 · Cyrillic"
  },
  {
    name: "Small Caps (c2sc, smcp)",
    explanation: `
      <p><strong>OpenType Layout Feature Loading:</strong> True small caps (<code>font-variant: small-caps</code> via <code>c2sc</code> and <code>smcp</code>) are usually omitted from standard web font subsets to save bandwidth, causing browsers to synthesize fake scaled-down capitals. IFT allows optional layout tables and alternate glyphs to be fetched on demand only when small-caps styling is used.</p>
    `,
    titleHtml: '<span style="font-variant: small-caps; font-weight: 100; font-size: 1.15em;">Small Caps &amp; Petite Capitals</span>',
    titleTag: "features: c2sc, smcp · weight: 100",
    paragraphHtml: `
      <span style="font-variant: small-caps; font-weight: 400; font-size: 1.1em;">
        The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs. This text exercises genuine OpenType small caps glyph substitution rather than artificial browser synthesis.
      </span>
    `,
    paragraphTag: "features: c2sc, smcp · weight: 400"
  },
  {
    name: "Variable Design Space Augmentation",
    explanation: `
      <p><strong>On-Demand Axis Extension:</strong> Instead of forcing the client to download variation deltas (<code>gvar</code>, <code>HVAR</code>) for every conceivable width and weight axis extreme upfront, IFT segments the design space so the <strong>condensed width (<code>wdth: 75%</code>)</strong> and <strong>black weight (<code>wght: 900</code>)</strong> data are only transferred when the page styling requests them.</p>
    `,
    titleHtml: '<span style="font-weight: 300; font-stretch: 75%;">Variable <span style="font-weight: 900;">Design Space</span> Augmentation (Condensed)</span>',
    titleTag: "stretch: 75% · weights: 300 & 900",
    paragraphHtml: `
      <span style="font-weight: 400; font-stretch: 75%;">
        Here the width axis (wdth: 75%) has been requested on demand to display this paragraph in Roboto's condensed style, paired with a variable bold (900) title.
      </span>
    `,
    paragraphTag: "stretch: 75% · weight: 400"
  }
];

const VALID_FONT_MODES = new Set(["ift", "unicode-range", "fallback"]);
const SETUP_INDEX = -1;
let currentIndex = SETUP_INDEX;
let currentFontMode = "ift";

function readStateFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const rawSample = params.get("sample");
  let sampleIndex = SETUP_INDEX;
  if (rawSample !== null) {
    const trimmed = rawSample.trim().toLowerCase();
    if (trimmed === "setup") {
      sampleIndex = SETUP_INDEX;
    } else if (/^\d+$/.test(trimmed)) {
      const parsed = parseInt(trimmed, 10);
      if (parsed >= 1 && parsed <= ROBOTO_SAMPLES.length) {
        sampleIndex = parsed - 1;
      }
    }
  }

  const rawMode = (params.get("mode") || "").trim().toLowerCase();
  const mode = VALID_FONT_MODES.has(rawMode) ? rawMode : "ift";

  return { sampleIndex, mode };
}

function syncUrlState({ replace = false } = {}) {
  try {
    const url = new URL(window.location.href);
    url.searchParams.set("sample", currentIndex === SETUP_INDEX ? "setup" : String(currentIndex + 1));
    url.searchParams.set("mode", currentFontMode);
    const nextUrl = url.pathname + url.search + url.hash;
    const currentUrl =
      window.location.pathname + window.location.search + window.location.hash;
    if (nextUrl === currentUrl) return;
    if (replace) {
      window.history.replaceState(null, "", nextUrl);
    } else {
      window.history.pushState(null, "", nextUrl);
    }
  } catch {
    // Ignore history errors in restricted origins (e.g. opaque/sandboxed frames)
  }
}

// Fallback font stack (keep in sync with --font-fallback in styles.css)
const FALLBACK_STACK = '"Comic Sans MS", cursive';

// Font detection via hidden DOM probes.
//
// Canvas measureText() cannot be used here: canvas text does not trigger IFT
// patch requests, so it always measures against the unpatched initial font and
// reports the fallback. Instead we clone the actual specimen markup into two
// hidden inline-block probes (one in the font stack under test, one in the
// fallback stack only) and compare their widths. Because the probes are real
// DOM text, IFT fetches/applies patches for them, and a ResizeObserver re-runs
// detection when the font is invalidated after a patch is applied.
const probes = {};
let probeObserver = null;

function getProbeHost() {
  let host = document.getElementById("font-probe-host");
  if (!host) {
    host = document.createElement("div");
    host.id = "font-probe-host";
    host.setAttribute("aria-hidden", "true");
    host.style.cssText =
      "position:absolute;left:-100000px;top:0;visibility:hidden;pointer-events:none;";
    document.body.appendChild(host);
  }
  return host;
}

function makeProbe(fontFamily) {
  const el = document.createElement("span");
  el.style.cssText = "display:inline-block;white-space:nowrap;";
  el.style.fontFamily = fontFamily;
  getProbeHost().appendChild(el);
  return el;
}

function syncProbes(key, sourceEl, fontStack) {
  if (!probes[key]) {
    probes[key] = { test: makeProbe(fontStack), fallback: makeProbe(FALLBACK_STACK) };
    if (typeof ResizeObserver !== "undefined") {
      if (!probeObserver) {
        let pending = false;
        probeObserver = new ResizeObserver(() => {
          if (pending) return;
          pending = true;
          requestAnimationFrame(() => {
            pending = false;
            checkActiveFont();
          });
        });
      }
      probeObserver.observe(probes[key].test);
    }
  }
  const { test, fallback } = probes[key];
  const fontSize = getComputedStyle(sourceEl).fontSize;
  test.style.fontFamily = fontStack;
  for (const p of [test, fallback]) {
    p.style.fontSize = fontSize;
    if (p.innerHTML !== sourceEl.innerHTML) p.innerHTML = sourceEl.innerHTML;
  }
  return probes[key];
}

function testElementFont(key, sourceEl, fontStack) {
  const { test, fallback } = syncProbes(key, sourceEl, fontStack);
  const wTest = test.getBoundingClientRect().width;
  const wFallback = fallback.getBoundingClientRect().width;
  return Math.abs(wTest - wFallback) < 0.5 ? "Comic Sans (Fallback)" : "Roboto (Sans-serif)";
}

function checkActiveFont() {
  if (currentIndex === SETUP_INDEX) {
    const renderedAs = document.getElementById("rendered-as-val");
    if (renderedAs) renderedAs.textContent = "— (Setup Page)";
    return;
  }

  const fontStack = currentFontMode === "fallback"
    ? FALLBACK_STACK
    : `"Roboto", ${FALLBACK_STACK}`;

  const titleFont = testElementFont("title", document.getElementById("demo-title"), fontStack);
  const paraFont = testElementFont("para", document.getElementById("demo-paragraph"), fontStack);

  const titleTagEl = document.getElementById("title-font-detected");
  const paraTagEl = document.getElementById("para-font-detected");
  if (titleTagEl) titleTagEl.textContent = "Font: " + titleFont;
  if (paraTagEl) paraTagEl.textContent = "Font: " + paraFont;

  const indicator = document.getElementById("font-status-indicator");
  const statusText = document.getElementById("font-status-text");
  const renderedAs = document.getElementById("rendered-as-val");
  const webFontLabel = currentFontMode === "unicode-range"
    ? "Roboto (Unicode Range)"
    : "Roboto (IFT Web Font)";

  if (currentFontMode === "fallback") {
    indicator.className = "active-font-indicator indicator-forced";
    statusText.textContent = "Fallback Only (Comic Sans)";
    renderedAs.textContent = "Comic Sans (Fallback)";
  } else {
    if (titleFont.includes("Fallback") && paraFont.includes("Fallback")) {
      indicator.className = "active-font-indicator indicator-fallback";
      statusText.textContent = "Rendering in: Comic Sans (Fallback)";
      renderedAs.textContent = "Comic Sans (Fallback)";
    } else if (!titleFont.includes("Fallback") && !paraFont.includes("Fallback")) {
      indicator.className = "active-font-indicator indicator-ift";
      statusText.textContent = "Rendering in: " + webFontLabel;
      renderedAs.textContent = webFontLabel;
    } else {
      indicator.className = "active-font-indicator indicator-fallback";
      statusText.textContent = `Mixed: Title=${titleFont}, Body=${paraFont}`;
      renderedAs.textContent = `Title=${titleFont}, Body=${paraFont}`;
    }
  }
}

function updateSample(index, { updateUrl = true } = {}) {
  currentIndex = Math.max(SETUP_INDEX, Math.min(ROBOTO_SAMPLES.length - 1, index));
  const isSetup = currentIndex === SETUP_INDEX;

  // Update Nav buttons
  document.querySelectorAll(".sample-btn").forEach((btn) => {
    btn.classList.toggle("active", parseInt(btn.dataset.index, 10) === currentIndex);
  });

  const prevBtn = document.getElementById("prev-btn");
  const nextBtn = document.getElementById("next-btn");
  prevBtn.disabled = isSetup;
  prevBtn.textContent = isSetup
    ? "◄ Previous"
    : (currentIndex === 0 ? "◄ Setup" : "◄ Previous Sample");
  nextBtn.disabled = currentIndex === ROBOTO_SAMPLES.length - 1;
  nextBtn.textContent = isSetup ? "Start Demo ►" : "Next Sample ►";
  document.getElementById("sample-counter").textContent = isSetup
    ? "Setup"
    : `${currentIndex + 1} of ${ROBOTO_SAMPLES.length}`;

  const setupView = document.getElementById("setup-view");
  const sampleView = document.getElementById("sample-view");
  if (setupView) setupView.hidden = !isSetup;
  if (sampleView) sampleView.hidden = isSetup;

  if (!isSetup) {
    const sample = ROBOTO_SAMPLES[currentIndex];

    // Update Explanation card
    document.getElementById("info-header-title").textContent = `About Sample ${currentIndex + 1}: ${sample.name}`;
    document.getElementById("info-explanation").innerHTML = sample.explanation;

    // Update Specimen stage
    document.getElementById("specimen-heading-title").textContent = `Sample ${currentIndex + 1}: ${sample.name}`;
    document.getElementById("title-tag").textContent = sample.titleTag;
    document.getElementById("paragraph-tag").textContent = sample.paragraphTag;

    document.getElementById("demo-title").innerHTML = sample.titleHtml;
    document.getElementById("demo-paragraph").innerHTML = sample.paragraphHtml;
  }

  // Sync endpoint/target labels and load the active mode's stylesheet when in a sample
  updateStylesheetUrl();

  if (updateUrl) syncUrlState();
  checkActiveFont();
}

const GOOGLE_FONTS_QUERY = "family=Roboto:wdth,wght@75..100,100..900";

function updateStylesheetUrl() {
  const query = GOOGLE_FONTS_QUERY;
  const link = document.getElementById("google-fonts-ift");
  const iftStyle = document.getElementById("google-fonts-ift-hardcoded");
  const pillCode = document.getElementById("endpoint-pill-code");
  const targetVal = document.getElementById("target-font-val");
  const targetSub = document.getElementById("target-font-sub");

  if (currentFontMode === "fallback") {
    if (pillCode) pillCode.textContent = "None (Fallback Only)";
    if (targetVal) targetVal.textContent = "Comic Sans (Fallback Only)";
    if (targetSub) targetSub.textContent = "Comic Sans MS (system cursive font)";
    if (iftStyle) iftStyle.media = "not all";
    if (link) link.media = "not all";
    return;
  }

  const isUnicodeRange = currentFontMode === "unicode-range";

  if (pillCode) {
    pillCode.textContent = isUnicodeRange
      ? `fonts.googleapis.com/css2?${query}`
      : "Hardcoded @font-face (fonts.gstatic.com)";
  }
  if (targetVal) {
    targetVal.textContent = isUnicodeRange
      ? "Roboto (unicode-range)"
      : "Roboto (tech(incremental))";
  }
  if (targetSub) {
    targetSub.textContent = isUnicodeRange
      ? "Via Google Fonts Production endpoint"
      : "Via hardcoded @font-face (fonts.gstatic.com)";
  }

  // Defer loading the Google Fonts stylesheet while on the initial Setup page
  // so font transfer counters stay at 0 KB until the user enters a sample.
  if (currentIndex === SETUP_INDEX) return;

  let changed = false;
  if (isUnicodeRange) {
    const nextHref = `https://fonts.googleapis.com/css2?${query}`;
    if (iftStyle && iftStyle.media !== "not all") {
      iftStyle.media = "not all";
      changed = true;
    }
    if (link) {
      if (link.media !== "all") {
        link.media = "all";
        changed = true;
      }
      if (link.getAttribute("href") !== nextHref) {
        link.href = nextHref;
        changed = true;
      }
    }
  } else {
    // TODO: Migrate back to `https://fonts.sandbox.google.com/css2?${query}&is_ift=true`
    // via `link.href` once fonts.sandbox.google.com is available on all devices.
    if (link && link.media !== "not all") {
      link.media = "not all";
      changed = true;
    }
    if (iftStyle && iftStyle.media !== "all") {
      iftStyle.media = "all";
      changed = true;
    }
  }

  if (changed) {
    setTimeout(() => {
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(checkActiveFont);
      } else {
        checkActiveFont();
      }
    }, 300);
  }
}

function setFontMode(mode, { updateUrl = true, skipFontCheck = false, updateStylesheet = true } = {}) {
  const normalizedMode = VALID_FONT_MODES.has(mode) ? mode : "ift";
  currentFontMode = normalizedMode;
  const titleEl = document.getElementById("demo-title");
  const paraEl = document.getElementById("demo-paragraph");

  const modeClass = normalizedMode === "fallback"
    ? "fallback"
    : (normalizedMode === "unicode-range" ? "unicode-range" : "ift");
  titleEl.className = "specimen-title specimen-text font-mode-" + modeClass;
  paraEl.className = "specimen-paragraph specimen-text font-mode-" + modeClass;

  document.querySelectorAll(".toggle-option").forEach((opt) => {
    opt.classList.toggle("active", opt.dataset.mode === normalizedMode);
  });

  if (updateStylesheet) updateStylesheetUrl();
  if (updateUrl) syncUrlState();
  if (!skipFontCheck) checkActiveFont();
}

function applyState({ sampleIndex, mode }) {
  setFontMode(mode, { updateUrl: false, skipFontCheck: true, updateStylesheet: false });
  updateSample(sampleIndex, { updateUrl: false });
}

// Track Network Font Resource sizes (excluding CSS stylesheets), deduplicated by URL
const iftResources = new Map();
const unicodeRangeResources = new Map();

function formatKb(bytes) {
  if (bytes === 0) return "0 KB";
  return (bytes / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 }) + " KB";
}

function isIftPatchUrl(url) {
  return url.includes("/patches/") || /\.ift_[a-z]+(?:[?#]|$)/i.test(url);
}

function updateTransferMetrics() {
  const iftValEl = document.getElementById("ift-transfer-val");
  const iftSubEl = document.getElementById("ift-transfer-sub");
  const urValEl = document.getElementById("ur-transfer-val");
  const urSubEl = document.getElementById("ur-transfer-sub");

  let iftBytes = 0;
  let iftBaseCount = 0;
  let iftPatchCount = 0;
  for (const [url, bytes] of iftResources) {
    iftBytes += bytes;
    if (isIftPatchUrl(url)) {
      iftPatchCount++;
    } else {
      iftBaseCount++;
    }
  }

  let urBytes = 0;
  for (const bytes of unicodeRangeResources.values()) {
    urBytes += bytes;
  }

  if (iftValEl) iftValEl.textContent = formatKb(iftBytes);
  if (iftSubEl) {
    if (iftResources.size === 0) {
      iftSubEl.textContent = "No font resources yet";
    } else {
      const parts = [];
      if (iftBaseCount > 0) parts.push(`${iftBaseCount} base`);
      if (iftPatchCount > 0) parts.push(`${iftPatchCount} ${iftPatchCount === 1 ? "patch" : "patches"}`);
      iftSubEl.textContent = parts.join(" + ");
    }
  }

  if (urValEl) urValEl.textContent = formatKb(urBytes);
  if (urSubEl) {
    const count = unicodeRangeResources.size;
    urSubEl.textContent = count === 0
      ? "No subsets fetched yet"
      : `${count} ${count === 1 ? "subset" : "subsets"}`;
  }
}

if (typeof PerformanceObserver !== "undefined") {
  const observer = new PerformanceObserver((list) => {
    let changed = false;
    list.getEntries().forEach((entry) => {
      const url = entry.name;
      if (!url.includes("fonts.gstatic.com/")) return;

      const bytes = entry.transferSize || entry.encodedBodySize || 0;
      if (bytes <= 0) return;

      const bucket = (url.includes("/s/sandbox/") || isIftPatchUrl(url))
        ? iftResources
        : unicodeRangeResources;

      if (!bucket.has(url)) {
        bucket.set(url, bytes);
        changed = true;
      }
    });
    if (changed) updateTransferMetrics();
  });
  observer.observe({ type: "resource", buffered: true });
}

window.addEventListener("DOMContentLoaded", () => {
  // Detect native browser support for tech(incremental)
  const hasIftSupport = typeof CSS !== "undefined" && CSS.supports && CSS.supports("font-tech(incremental)");
  const supportEl = document.getElementById("browser-support-val");
  if (supportEl) {
    supportEl.textContent = hasIftSupport ? "Supported (Enabled)" : "Not Supported (Draft/Experimental)";
    supportEl.style.color = hasIftSupport ? "var(--color-green)" : "var(--color-amber)";
  }

  // Update live status banner on the Setup page
  const setupBanner = document.getElementById("setup-status-banner");
  const setupStatusTitle = document.getElementById("setup-status-title");
  const setupStatusDetail = document.getElementById("setup-status-detail");
  const chromeMatch = navigator.userAgent.match(/Chrom(?:e|ium)\/(\d+)/);
  const chromeMajor = chromeMatch ? parseInt(chromeMatch[1], 10) : null;
  if (setupBanner && setupStatusTitle && setupStatusDetail) {
    if (hasIftSupport) {
      setupBanner.className = "setup-status setup-status-enabled";
      setupStatusTitle.textContent = "IFT is enabled in this browser";
      const versionPart = chromeMajor ? `Detected Chromium ${chromeMajor} · ` : "";
      setupStatusDetail.textContent = `${versionPart}CSS.supports("font-tech(incremental)") is true. You're ready to start the demo.`;
    } else {
      setupBanner.className = "setup-status setup-status-disabled";
      setupStatusTitle.textContent = "IFT is not enabled in this browser yet";
      if (chromeMajor !== null && chromeMajor >= 159) {
        setupStatusDetail.textContent = `Detected Chromium ${chromeMajor} — follow the steps below to enable the flag and relaunch.`;
      } else if (chromeMajor !== null) {
        setupStatusDetail.textContent = `Detected Chromium ${chromeMajor} (159+ is recommended) — update if needed, then follow the steps below.`;
      } else {
        setupStatusDetail.textContent = "Follow the Chromium 159+ instructions below to enable IFT, or explore Unicode Range Subset / Fallback Only modes.";
      }
    }
  }

  // Copy buttons for chrome:// URLs (since browsers block direct chrome:// links)
  const copyTimers = new WeakMap();
  function markCopied(btn) {
    btn.textContent = "Copied!";
    btn.classList.add("copied");
    const prevTimer = copyTimers.get(btn);
    if (prevTimer) clearTimeout(prevTimer);
    copyTimers.set(
      btn,
      setTimeout(() => {
        btn.textContent = "Copy";
        btn.classList.remove("copied");
        copyTimers.delete(btn);
      }, 1500)
    );
  }

  document.querySelectorAll(".copy-chip").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const text = btn.dataset.copy;
      if (!text) return;
      let copied = false;
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch {
        // Fallback when clipboard API is unavailable
        const input = document.createElement("input");
        input.value = text;
        input.readOnly = true;
        input.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none;";
        document.body.appendChild(input);
        input.select();
        try {
          copied = document.execCommand("copy");
        } catch {
          copied = false;
        } finally {
          document.body.removeChild(input);
        }
      }
      if (copied) markCopied(btn);
    });
  });

  // Start Demo CTA button on Setup page
  const startDemoBtn = document.getElementById("start-demo-btn");
  if (startDemoBtn) {
    startDemoBtn.addEventListener("click", () => updateSample(0));
  }

  // Stepper click handlers
  document.getElementById("prev-btn").addEventListener("click", () => updateSample(currentIndex - 1));
  document.getElementById("next-btn").addEventListener("click", () => updateSample(currentIndex + 1));

  // Sidebar click handlers
  document.querySelectorAll(".sample-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      updateSample(parseInt(btn.dataset.index, 10));
    });
  });

  // Font mode toggle handlers
  document.querySelectorAll(".toggle-option").forEach((opt) => {
    opt.addEventListener("click", () => {
      setFontMode(opt.dataset.mode);
    });
  });

  const link = document.getElementById("google-fonts-ift");
  if (link) {
    link.addEventListener("load", () => {
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(checkActiveFont);
      } else {
        checkActiveFont();
      }
    });
  }

  if (document.fonts && document.fonts.addEventListener) {
    document.fonts.addEventListener("loadingdone", checkActiveFont);
  }

  applyState(readStateFromUrl());

  const initialParams = new URLSearchParams(window.location.search);
  if (initialParams.has("sample") || initialParams.has("mode")) {
    syncUrlState({ replace: true });
  }

  window.addEventListener("popstate", () => {
    applyState(readStateFromUrl());
  });

  // Check font after stylesheets load
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(checkActiveFont);
  }
});
