import {
  FONTS,
  buildFontFaceCss,
  buildSentinelCss,
  getDefaultFont,
  getFontById,
  resolveFontSamples,
} from "./fonts.js";

const VALID_FONT_MODES = new Set(["ift", "unicode-range"]);

let activeFont = null;
let activeSamples = [];
let currentIndex = 0;
let currentFontMode = "ift";

// Track Network Font Resource sizes (excluding CSS stylesheets), deduplicated by URL.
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
  const iftBarEl = document.getElementById("ift-transfer-bar");
  const urValEl = document.getElementById("ur-transfer-val");
  const urSubEl = document.getElementById("ur-transfer-sub");
  const urBarEl = document.getElementById("ur-transfer-bar");
  const deltaPillEl = document.getElementById("transfer-delta-pill");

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
      iftSubEl.textContent =
        currentFontMode === "unicode-range" ? "Switch to IFT to measure" : "No font resources yet";
    } else {
      const parts = [];
      if (iftBaseCount > 0) parts.push(`${iftBaseCount} base`);
      if (iftPatchCount > 0) {
        parts.push(`${iftPatchCount} ${iftPatchCount === 1 ? "patch" : "patches"}`);
      }
      iftSubEl.textContent = parts.join(" + ");
    }
  }

  if (urValEl) urValEl.textContent = formatKb(urBytes);
  if (urSubEl) {
    const count = unicodeRangeResources.size;
    if (count === 0) {
      urSubEl.textContent =
        currentFontMode === "ift" ? "Switch mode to measure" : "No subsets fetched yet";
    } else {
      urSubEl.textContent = `${count} ${count === 1 ? "subset" : "subsets"}`;
    }
  }

  const expectedTransfer = activeFont?.expectedTransfer;
  const expectedMaxBytes = expectedTransfer
    ? Math.max(expectedTransfer.ift?.kb || 0, expectedTransfer.unicodeRange?.kb || 0) * 1000
    : 0;
  const scaleMax =
    iftBytes > 0 && urBytes > 0
      ? Math.max(iftBytes, urBytes)
      : Math.max(iftBytes, urBytes, expectedMaxBytes);

  const toBarPercent = (bytes) => {
    if (bytes <= 0 || scaleMax <= 0) return 0;
    return Math.min(100, Math.max(2, (bytes / scaleMax) * 100));
  };

  if (iftBarEl) iftBarEl.style.width = `${toBarPercent(iftBytes).toFixed(1)}%`;
  if (urBarEl) urBarEl.style.width = `${toBarPercent(urBytes).toFixed(1)}%`;

  if (deltaPillEl) {
    if (iftBytes > 0 && urBytes > 0 && iftBytes < urBytes) {
      const savedBytes = urBytes - iftBytes;
      const pct = Math.round((savedBytes / urBytes) * 100);
      deltaPillEl.textContent =
        pct > 0
          ? `${pct}% less with IFT (${formatKb(savedBytes)} saved)`
          : `${formatKb(savedBytes)} less with IFT`;
      deltaPillEl.hidden = false;
    } else {
      deltaPillEl.hidden = true;
    }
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

      const bucket =
        url.includes("/s/sandbox/") || isIftPatchUrl(url) ? iftResources : unicodeRangeResources;

      if (!bucket.has(url)) {
        bucket.set(url, bytes);
        changed = true;
      }
    });
    if (changed) updateTransferMetrics();
  });
  observer.observe({ type: "resource", buffered: true });
}

function readStateFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const rawSample = (params.get("sample") || "").trim();
  let sampleIndex = 0;
  if (/^\d+$/.test(rawSample)) {
    const parsed = parseInt(rawSample, 10);
    if (parsed >= 1 && parsed <= activeSamples.length) {
      sampleIndex = parsed - 1;
    }
  }

  const rawMode = (params.get("mode") || "").trim().toLowerCase();
  const mode = VALID_FONT_MODES.has(rawMode) ? rawMode : "ift";

  return { sampleIndex, mode };
}

function syncUrlState({ replace = false } = {}) {
  try {
    const url = new URL(window.location.href);
    url.searchParams.set("font", activeFont.id);
    url.searchParams.set("sample", String(currentIndex + 1));
    url.searchParams.set("mode", currentFontMode);
    const nextUrl = url.pathname + url.search + url.hash;
    const currentUrl = window.location.pathname + window.location.search + window.location.hash;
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

// Font detection via hidden DOM probes.
//
// Canvas measureText() cannot be used here: canvas text does not trigger IFT
// patch requests, so it always measures against the unpatched initial font and
// reports the fallback. Instead we clone the actual specimen markup into two
// hidden inline-block probes (one in the font under test + a metric-distinct
// probe baseline, one in that probe baseline alone) and compare their bounding
// boxes. Using a contrasting baseline (monospace by default) keeps detection
// accurate even when the visible web fallback is a system sans-serif that may
// closely match or equal the target font on some platforms (e.g. Android/ChromeOS).
// Because the probes are real DOM text, IFT fetches/applies patches for them,
// and a ResizeObserver re-runs detection when the font is invalidated after a
// patch is applied.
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

function syncProbes(key, sourceEl, fontStack, fallbackStack) {
  if (!probes[key]) {
    probes[key] = { test: makeProbe(fontStack), fallback: makeProbe(fallbackStack) };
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
  fallback.style.fontFamily = fallbackStack;
  for (const p of [test, fallback]) {
    p.style.fontSize = fontSize;
    if (p.innerHTML !== sourceEl.innerHTML) p.innerHTML = sourceEl.innerHTML;
  }
  return probes[key];
}

function hasLoadedNonSentinelFontFace(familyName) {
  if (!document.fonts) return false;
  const normalizedTarget = familyName.trim().toLowerCase();
  for (const face of document.fonts) {
    const faceFamily = (face.family || "").replace(/^["']|["']$/g, "").trim().toLowerCase();
    const isSentinel = (face.unicodeRange || "").trim().toUpperCase() === "U+FFFE";
    if (!isSentinel && faceFamily === normalizedTarget && face.status === "loaded") {
      return true;
    }
  }
  return false;
}

function testElementFont(key, sourceEl, probeBaselineStack) {
  const probeFontStack = `"${activeFont.name}", ${probeBaselineStack}`;
  const fallbackLabel = `${activeFont.fallback.name} (Fallback)`;
  const styleLabel = activeFont.typography?.styleLabel || "Web Font";
  const webFontLabel = `${activeFont.name} (${styleLabel})`;

  const { test, fallback } = syncProbes(key, sourceEl, probeFontStack, probeBaselineStack);
  const rectTest = test.getBoundingClientRect();
  const rectFallback = fallback.getBoundingClientRect();
  const metricsDiffer =
    Math.abs(rectTest.width - rectFallback.width) >= 0.5 ||
    Math.abs(rectTest.height - rectFallback.height) >= 0.5;

  if (metricsDiffer) {
    return { isFallback: false, label: webFontLabel };
  }

  // Optional FontFace check for scripts (like CJK) where glyph boxes are often 1em square
  // across both the target web font and the fallback font.
  if (
    activeFont.detectionStrategy === "font-face-and-probe" &&
    hasLoadedNonSentinelFontFace(activeFont.name)
  ) {
    return { isFallback: false, label: webFontLabel };
  }

  return { isFallback: true, label: fallbackLabel };
}

function checkActiveFont() {
  if (!activeFont) return;

  const fallbackName = activeFont.fallback.name;
  const probeBaselineStack = activeFont.probeFallback || "monospace";

  const titleEl = document.getElementById("demo-title");
  const paraEl = document.getElementById("demo-paragraph");
  const titleResult = testElementFont("title", titleEl, probeBaselineStack);
  const paraResult = testElementFont("para", paraEl, probeBaselineStack);

  const titleTagEl = document.getElementById("title-font-detected");
  const paraTagEl = document.getElementById("para-font-detected");
  if (titleTagEl) titleTagEl.textContent = "Font: " + titleResult.label;
  if (paraTagEl) paraTagEl.textContent = "Font: " + paraResult.label;

  const indicator = document.getElementById("font-status-indicator");
  const statusText = document.getElementById("font-status-text");
  const renderedAs = document.getElementById("rendered-as-val");
  const webFontLabel =
    currentFontMode === "unicode-range"
      ? `${activeFont.name} (Unicode Range)`
      : `${activeFont.name} (IFT Web Font)`;

  if (titleResult.isFallback && paraResult.isFallback) {
    indicator.className = "active-font-indicator indicator-fallback";
    statusText.textContent = `Rendering in: ${fallbackName} (Fallback)`;
    renderedAs.textContent = `${fallbackName} (Fallback)`;
  } else if (!titleResult.isFallback && !paraResult.isFallback) {
    indicator.className = "active-font-indicator indicator-ift";
    statusText.textContent = "Rendering in: " + webFontLabel;
    renderedAs.textContent = webFontLabel;
  } else {
    indicator.className = "active-font-indicator indicator-fallback";
    statusText.textContent = `Mixed: Title=${titleResult.label}, Body=${paraResult.label}`;
    renderedAs.textContent = `Title=${titleResult.label}, Body=${paraResult.label}`;
  }
}

function initFontStyles(font) {
  const rootStyle = document.documentElement.style;
  rootStyle.setProperty("--font-fallback", font.fallback.stack);
  rootStyle.setProperty("--font-under-test", `"${font.name}", var(--font-fallback)`);

  // Sentinel @font-face rules shadow locally installed OS copies of the font under test.
  const sentinelCss = buildSentinelCss(font);
  if (sentinelCss) {
    const sentinelStyle = document.createElement("style");
    sentinelStyle.id = "font-sentinel-style";
    sentinelStyle.textContent = sentinelCss;
    document.head.appendChild(sentinelStyle);
  }

  // Hardcoded @font-face rules for IFT mode (disabled until IFT mode is activated).
  if (font.iftFaces && font.iftFaces.length > 0) {
    const iftStyle = document.createElement("style");
    iftStyle.id = "google-fonts-ift-hardcoded";
    iftStyle.media = "not all";
    iftStyle.textContent = buildFontFaceCss(font.iftFaces);
    document.head.appendChild(iftStyle);
  }
}

function updateStylesheetUrl() {
  const urLink = document.getElementById("google-fonts-unicode-range");
  const iftLink = document.getElementById("google-fonts-ift-link");
  const iftStyle = document.getElementById("google-fonts-ift-hardcoded");
  const pillCode = document.getElementById("endpoint-pill-code");
  const targetVal = document.getElementById("target-font-val");
  const targetSub = document.getElementById("target-font-sub");

  const isUnicodeRange = currentFontMode === "unicode-range";
  const query = activeFont.googleFontsQuery;
  const usesIftCssUrl = Boolean(activeFont.iftCssUrl);

  if (pillCode) {
    if (isUnicodeRange) {
      pillCode.textContent = `fonts.googleapis.com/css2?${query}`;
    } else if (usesIftCssUrl) {
      pillCode.textContent = activeFont.iftCssUrl.replace(/^https?:\/\//, "");
    } else {
      pillCode.textContent = "Hardcoded @font-face (fonts.gstatic.com)";
    }
  }

  if (targetVal) {
    targetVal.textContent = isUnicodeRange
      ? `${activeFont.name} (unicode-range)`
      : `${activeFont.name} (tech(incremental))`;
  }

  if (targetSub) {
    if (isUnicodeRange) {
      targetSub.textContent = "Via Google Fonts Production endpoint";
    } else if (usesIftCssUrl) {
      targetSub.textContent = "Via Google Fonts IFT CSS endpoint";
    } else {
      targetSub.textContent = "Via hardcoded @font-face (fonts.gstatic.com)";
    }
  }

  let changed = false;
  if (isUnicodeRange) {
    const nextHref = `https://fonts.googleapis.com/css2?${query}`;
    if (iftStyle && iftStyle.media !== "not all") {
      iftStyle.media = "not all";
      changed = true;
    }
    if (iftLink && iftLink.media !== "not all") {
      iftLink.media = "not all";
      changed = true;
    }
    if (urLink) {
      if (urLink.media !== "all") {
        urLink.media = "all";
        changed = true;
      }
      if (urLink.getAttribute("href") !== nextHref) {
        urLink.href = nextHref;
        changed = true;
      }
    }
  } else {
    if (urLink && urLink.media !== "not all") {
      urLink.media = "not all";
      changed = true;
    }
    if (usesIftCssUrl && iftLink) {
      if (iftStyle && iftStyle.media !== "not all") {
        iftStyle.media = "not all";
        changed = true;
      }
      if (iftLink.media !== "all") {
        iftLink.media = "all";
        changed = true;
      }
      if (iftLink.getAttribute("href") !== activeFont.iftCssUrl) {
        iftLink.href = activeFont.iftCssUrl;
        changed = true;
      }
    } else if (iftStyle && iftStyle.media !== "all") {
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

function updateSample(index, { updateUrl = true } = {}) {
  currentIndex = Math.max(0, Math.min(activeSamples.length - 1, index));

  document.querySelectorAll(".sample-btn").forEach((btn) => {
    btn.classList.toggle("active", parseInt(btn.dataset.index, 10) === currentIndex);
  });

  const prevBtn = document.getElementById("prev-btn");
  const nextBtn = document.getElementById("next-btn");
  prevBtn.disabled = currentIndex === 0;
  nextBtn.disabled = currentIndex === activeSamples.length - 1;
  document.getElementById("sample-counter").textContent = `${currentIndex + 1} of ${activeSamples.length}`;

  const sample = activeSamples[currentIndex];
  document.getElementById("info-header-title").textContent =
    `About Sample ${currentIndex + 1}: ${sample.name}`;
  document.getElementById("info-explanation").innerHTML = sample.explanation;

  document.getElementById("specimen-heading-title").textContent =
    `Sample ${currentIndex + 1}: ${sample.name}`;
  document.getElementById("title-tag").textContent = sample.titleTag;
  document.getElementById("paragraph-tag").textContent = sample.paragraphTag;

  document.getElementById("demo-title").innerHTML = sample.titleHtml;
  document.getElementById("demo-paragraph").innerHTML = sample.paragraphHtml;

  updateStylesheetUrl();
  if (updateUrl) syncUrlState();
  checkActiveFont();
}

function setFontMode(
  mode,
  { updateUrl = true, skipFontCheck = false, updateStylesheet = true } = {}
) {
  const normalizedMode = VALID_FONT_MODES.has(mode) ? mode : "ift";
  currentFontMode = normalizedMode;
  const titleEl = document.getElementById("demo-title");
  const paraEl = document.getElementById("demo-paragraph");

  const modeClass = normalizedMode === "unicode-range" ? "unicode-range" : "ift";
  titleEl.className = "specimen-title specimen-text font-mode-" + modeClass;
  paraEl.className = "specimen-paragraph specimen-text font-mode-" + modeClass;

  document.querySelectorAll(".toggle-option").forEach((opt) => {
    opt.classList.toggle("active", opt.dataset.mode === normalizedMode);
  });

  const iftPanel = document.getElementById("transfer-ift-panel");
  const urPanel = document.getElementById("transfer-ur-panel");
  if (iftPanel) iftPanel.classList.toggle("is-active", normalizedMode === "ift");
  if (urPanel) urPanel.classList.toggle("is-active", normalizedMode === "unicode-range");
  updateTransferMetrics();

  if (updateStylesheet) updateStylesheetUrl();
  if (updateUrl) syncUrlState();
  if (!skipFontCheck) checkActiveFont();
}

function applyState({ sampleIndex, mode }) {
  setFontMode(mode, { updateUrl: false, skipFontCheck: true, updateStylesheet: false });
  updateSample(sampleIndex, { updateUrl: false });
}

function renderSidebar() {
  const heading = document.getElementById("sidebar-heading");
  if (heading) heading.textContent = `${activeFont.name} Test Samples`;

  const list = document.getElementById("sample-list");
  if (!list) return;
  list.textContent = "";

  const setupLi = document.createElement("li");
  setupLi.className = "sidebar-setup-item";
  const setupLink = document.createElement("a");
  setupLink.className = "sample-btn sample-link";
  setupLink.href = "index.html";
  setupLink.innerHTML =
    `<svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">` +
    `<path d="M9.25 15.25L4 10l5.25-5.25 1.06 1.06L6.87 9.25H16v1.5H6.87l3.44 3.44-1.06 1.06z"/>` +
    `</svg><span>Setup &amp; All Demos</span>`;
  setupLi.appendChild(setupLink);
  list.appendChild(setupLi);

  activeSamples.forEach((sample, idx) => {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sample-btn";
    btn.dataset.index = String(idx);

    const numSpan = document.createElement("span");
    numSpan.className = "sample-num";
    numSpan.textContent = String(idx + 1);

    const nameSpan = document.createElement("span");
    nameSpan.textContent = sample.name;

    btn.appendChild(numSpan);
    btn.appendChild(nameSpan);
    btn.addEventListener("click", () => updateSample(idx));
    li.appendChild(btn);
    list.appendChild(li);
  });
}

function renderFontSwitcher() {
  const switcher = document.getElementById("font-switcher");
  if (!switcher) return;

  if (FONTS.length <= 1) {
    switcher.hidden = true;
    return;
  }

  switcher.hidden = false;
  switcher.textContent = "";
  FONTS.forEach((font) => {
    const link = document.createElement("a");
    link.className = "font-switcher-link" + (font.id === activeFont.id ? " active" : "");
    link.href = `demo.html?font=${encodeURIComponent(font.id)}`;
    link.textContent = font.name;
    switcher.appendChild(link);
  });
}

function renderUnknownFontError(requestedId) {
  const layout = document.getElementById("demo-layout");
  const errorSection = document.getElementById("unknown-font-view");
  const msg = document.getElementById("unknown-font-message");
  const linksEl = document.getElementById("unknown-font-links");

  if (layout) layout.hidden = true;
  if (errorSection) errorSection.hidden = false;
  if (msg) {
    msg.textContent = `No demo font matches "${requestedId}". Choose one of the available demos below or return to the setup page.`;
  }
  if (linksEl) {
    linksEl.textContent = "";
    FONTS.forEach((font) => {
      const a = document.createElement("a");
      a.className = "ctrl-btn primary";
      a.href = `demo.html?font=${encodeURIComponent(font.id)}`;
      a.textContent = `${font.name} Demo`;
      linksEl.appendChild(a);
    });
    const back = document.createElement("a");
    back.className = "ctrl-btn";
    back.href = "index.html";
    back.textContent = "Setup & All Demos";
    linksEl.appendChild(back);
  }
}

function updateBrowserSupportMetric() {
  const hasIftSupport =
    typeof CSS !== "undefined" && CSS.supports && CSS.supports("font-tech(incremental)");
  const supportEl = document.getElementById("browser-support-val");
  if (supportEl) {
    supportEl.classList.toggle("metric-supported", Boolean(hasIftSupport));
    supportEl.classList.toggle("metric-unsupported", !hasIftSupport);
    supportEl.textContent = hasIftSupport
      ? "Supported (Enabled)"
      : "Not Supported (Draft/Experimental)";
  }
}

window.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(window.location.search);
  const requestedFontId = params.get("font");
  const resolvedFont = requestedFontId ? getFontById(requestedFontId) : getDefaultFont();

  if (!resolvedFont) {
    renderUnknownFontError(requestedFontId);
    return;
  }

  activeFont = resolvedFont;
  activeSamples = resolveFontSamples(activeFont);

  // Update document & header metadata
  const demoTitle = activeFont.demoTitle || `${activeFont.name} — IFT`;
  document.title = demoTitle;
  const headingEl = document.getElementById("demo-header-title");
  if (headingEl) {
    headingEl.textContent = demoTitle;
  }
  const subtitleEl = document.getElementById("demo-header-subtitle");
  if (subtitleEl) {
    subtitleEl.textContent = activeFont.headerSubtitle || activeFont.shortDescription || "";
  }

  initFontStyles(activeFont);
  renderFontSwitcher();
  renderSidebar();
  updateBrowserSupportMetric();
  updateTransferMetrics();

  document
    .getElementById("prev-btn")
    .addEventListener("click", () => updateSample(currentIndex - 1));
  document
    .getElementById("next-btn")
    .addEventListener("click", () => updateSample(currentIndex + 1));

  document.querySelectorAll(".toggle-option").forEach((opt) => {
    opt.addEventListener("click", () => setFontMode(opt.dataset.mode));
  });

  for (const linkId of ["google-fonts-unicode-range", "google-fonts-ift-link"]) {
    const link = document.getElementById(linkId);
    if (link) {
      link.addEventListener("load", () => {
        if (document.fonts && document.fonts.ready) {
          document.fonts.ready.then(checkActiveFont);
        } else {
          checkActiveFont();
        }
      });
    }
  }

  if (document.fonts && document.fonts.addEventListener) {
    document.fonts.addEventListener("loadingdone", checkActiveFont);
  }

  applyState(readStateFromUrl());

  if (params.has("font") || params.has("sample") || params.has("mode")) {
    syncUrlState({ replace: true });
  }

  window.addEventListener("popstate", () => {
    applyState(readStateFromUrl());
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(checkActiveFont);
  }
});
