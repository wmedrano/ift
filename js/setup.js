import { FONTS, getDefaultFont, resolveFontSamples } from "./fonts.js";

// Redirect legacy deep links (e.g. index.html?sample=2&mode=ift) to demo.html.
function maybeRedirectLegacySampleLink() {
  const params = new URLSearchParams(window.location.search);
  const rawSample = (params.get("sample") || "").trim().toLowerCase();
  if (!rawSample || rawSample === "setup") return false;

  const target = new URL("demo.html", window.location.href);
  target.searchParams.set("font", params.get("font") || getDefaultFont().id);
  target.searchParams.set("sample", rawSample);
  const mode = params.get("mode");
  if (mode) target.searchParams.set("mode", mode);
  window.location.replace(target.toString());
  return true;
}

function detectBrowserInfo() {
  const ua = navigator.userAgent || "";
  const brands = navigator.userAgentData?.brands || [];

  const chromiumBrand = brands.find((b) => b.brand === "Chromium" || b.brand === "Google Chrome");
  const uaChromeMatch = ua.match(/(?:Headless)?Chrome\/(\d+)|Chromium\/(\d+)|CriOS\/(\d+)/);
  const rawChromiumMajor = chromiumBrand?.version
    ? parseInt(chromiumBrand.version, 10)
    : uaChromeMatch
      ? parseInt(uaChromeMatch[1] || uaChromeMatch[2] || uaChromeMatch[3], 10)
      : null;
  const chromiumMajor = Number.isFinite(rawChromiumMajor) ? rawChromiumMajor : null;

  const preferredBrands = [
    ["Microsoft Edge", "Edge"],
    ["Opera", "Opera"],
    ["Brave", "Brave"],
    ["Google Chrome", "Chrome"],
    ["Chromium", "Chromium"],
  ];
  for (const [brandName, label] of preferredBrands) {
    const match = brands.find((b) => b.brand === brandName);
    if (match) {
      return {
        name: label,
        label: match.version ? `${label} ${match.version}` : label,
        chromiumMajor,
      };
    }
  }

  let m;
  if ((m = ua.match(/Edg(?:A|iOS)?\/(\d+)/))) {
    return { name: "Edge", label: `Edge ${m[1]}`, chromiumMajor };
  }
  if ((m = ua.match(/OPR\/(\d+)/))) {
    return { name: "Opera", label: `Opera ${m[1]}`, chromiumMajor };
  }
  if ((m = ua.match(/Firefox\/(\d+)/))) {
    return { name: "Firefox", label: `Firefox ${m[1]}`, chromiumMajor: null };
  }
  if ((m = ua.match(/Chromium\/(\d+)/))) {
    return { name: "Chromium", label: `Chromium ${m[1]}`, chromiumMajor };
  }
  if ((m = ua.match(/(?:Headless)?Chrome\/(\d+)|CriOS\/(\d+)/))) {
    const ver = m[1] || m[2];
    return { name: "Chrome", label: `Chrome ${ver}`, chromiumMajor };
  }
  if ((m = ua.match(/Version\/(\d+(?:\.\d+)?).*Safari\//))) {
    return { name: "Safari", label: `Safari ${m[1]}`, chromiumMajor: null };
  }
  return { name: "Unknown", label: "Unknown", chromiumMajor: null };
}

function updateSetupInstructions(browser, hasIftSupport) {
  const hintEl = document.getElementById("setup-version-hint");
  const primarySlot = document.getElementById("setup-primary-slot");
  const altSlot = document.getElementById("setup-alt-slot");
  const altSummary = document.getElementById("setup-alt-summary");
  const block161 = document.getElementById("setup-block-161");
  const block159 = document.getElementById("setup-block-159");

  const isLegacyIftBuild = browser.chromiumMajor === 159 || browser.chromiumMajor === 160;
  const isDedicatedFlagBuild = browser.chromiumMajor !== null && browser.chromiumMajor >= 161;
  const isOlderChromium = browser.chromiumMajor !== null && browser.chromiumMajor < 159;

  if (primarySlot && altSlot && altSummary && block161 && block159) {
    if (isLegacyIftBuild) {
      primarySlot.appendChild(block159);
      altSlot.appendChild(block161);
      altSummary.textContent = "Using Chrome 161 or newer?";
    } else {
      primarySlot.appendChild(block161);
      altSlot.appendChild(block159);
      altSummary.textContent = "Using Chrome 159–160?";
    }
  }

  if (!hintEl) return;

  hintEl.classList.remove("hint-ready", "hint-action", "hint-upgrade");
  if (hasIftSupport) {
    hintEl.classList.add("hint-ready");
    hintEl.innerHTML =
      `<strong>You&rsquo;re all set!</strong> IFT is already enabled in ` +
      `<strong>${browser.label}</strong> — launch a demo above to try it out.`;
  } else if (isDedicatedFlagBuild) {
    hintEl.classList.add("hint-action");
    hintEl.innerHTML =
      `<strong>Detected ${browser.label}:</strong> Turn on the dedicated ` +
      `<strong>Incremental Font Transfer</strong> flag below to enable IFT.`;
  } else if (isLegacyIftBuild) {
    hintEl.classList.add("hint-action");
    hintEl.innerHTML =
      `<strong>Detected ${browser.label}:</strong> Follow the steps below to enable ` +
      `<strong>Experimental Web Platform features</strong> ` +
      `(a dedicated IFT flag is available starting in Chrome 161).`;
  } else if (isOlderChromium) {
    hintEl.classList.add("hint-upgrade");
    hintEl.innerHTML =
      `<strong>Detected ${browser.label}:</strong> Update to <strong>Chrome 161 or newer</strong> ` +
      `(minimum 159), then enable the flag below.`;
  } else {
    hintEl.classList.add("hint-upgrade");
    hintEl.innerHTML =
      `<strong>Detected ${browser.label}:</strong> IFT currently requires ` +
      `<strong>Chrome 161 or newer</strong> (minimum 159). Open this page in Chrome and follow the steps below.`;
  }
}

// Known IFT limitations tracked by Chrome milestone.
// To mark an item shipped, set `shipped: true` alongside `targetVersion`.
// Users on Chrome >= `targetVersion` will see it collapsed under "Resolved in your Chrome".
const KNOWN_LIMITATIONS = [
  {
    id: "font-layout-features",
    title: "Font layout features (Small Caps)",
    detail: "Small Caps specimens will not render with true OpenType substitutions yet.",
    targetVersion: 162,
    shipped: false,
  },
  {
    id: "in-memory-reuse",
    title: "Patched font not reused in memory",
    detail:
      "When the font is recreated (such as switching between IFT and Unicode Range Subset), Chrome starts over from the base font instead of reusing the already-patched font in memory. This can cause:",
    effects: [
      {
        lead: "Unexpected flashes of text",
        text: " as patches are re-applied.",
      },
      {
        lead: "Higher network transfer totals",
        text: " — restarting on a different sample can fetch a different set of patches than before, making IFT appear to download more bytes than it normally would.",
      },
    ],
    targetVersion: null,
    shipped: false,
  },
  {
    id: "disk-caching",
    title: "Persistent / disk caching",
    detail:
      "Patched fonts are not cached across reloads or navigations yet, so patches are re-fetched and re-applied on revisit.",
    targetVersion: null,
    shipped: false,
  },
  {
    id: "shaping-network",
    title: "Shaping & network optimizations",
    detail: "Pending optimizations to text shaping and patch fetching are not in this build yet.",
    targetVersion: null,
    shipped: false,
  },
];

function buildLimitationRow(item, { resolvedForUser = false } = {}) {
  const li = document.createElement("li");
  li.className = "limitation-row";

  const textWrap = document.createElement("div");
  textWrap.className = "limitation-text";

  const title = document.createElement("h4");
  title.className = "limitation-title";
  title.textContent = item.title;

  const detail = document.createElement("p");
  detail.className = "limitation-detail";
  detail.textContent = item.detail;

  textWrap.appendChild(title);
  textWrap.appendChild(detail);

  if (item.effects && item.effects.length > 0) {
    const effectsList = document.createElement("ul");
    effectsList.className = "limitation-effects";
    for (const effect of item.effects) {
      const effectLi = document.createElement("li");
      const strong = document.createElement("strong");
      strong.textContent = effect.lead;
      effectLi.appendChild(strong);
      effectLi.appendChild(document.createTextNode(effect.text));
      effectsList.appendChild(effectLi);
    }
    textWrap.appendChild(effectsList);
  }

  const chip = document.createElement("span");
  chip.className = "limitation-chip";
  if (resolvedForUser) {
    chip.classList.add("chip-fixed");
    chip.textContent = `Fixed in Chrome ${item.targetVersion}+`;
  } else if (item.shipped && item.targetVersion) {
    chip.classList.add("chip-fixed");
    chip.textContent = `Fixed in Chrome ${item.targetVersion}+`;
  } else if (item.targetVersion) {
    chip.classList.add("chip-planned");
    chip.textContent = `Expected in Chrome ${item.targetVersion}`;
  } else {
    chip.classList.add("chip-pending");
    chip.textContent = "In progress";
  }

  li.appendChild(textWrap);
  li.appendChild(chip);
  return li;
}

function renderKnownLimitations(browser) {
  const container = document.getElementById("limitations-container");
  if (!container) return;

  const activeItems = [];
  const resolvedItems = [];

  for (const item of KNOWN_LIMITATIONS) {
    const isResolved =
      item.shipped &&
      item.targetVersion !== null &&
      browser.chromiumMajor !== null &&
      browser.chromiumMajor >= item.targetVersion;
    if (isResolved) {
      resolvedItems.push(item);
    } else {
      activeItems.push(item);
    }
  }

  container.textContent = "";

  if (activeItems.length > 0) {
    const list = document.createElement("ul");
    list.className = "limitation-list";
    for (const item of activeItems) {
      list.appendChild(buildLimitationRow(item));
    }
    container.appendChild(list);
  } else {
    const emptyMsg = document.createElement("p");
    emptyMsg.className = "limitations-empty";
    emptyMsg.textContent = `No known limitations apply to ${browser.label}.`;
    container.appendChild(emptyMsg);
  }

  if (resolvedItems.length > 0) {
    const details = document.createElement("details");
    details.className = "limitations-resolved";

    const summary = document.createElement("summary");
    summary.textContent = `Resolved in ${browser.label} (${resolvedItems.length})`;
    details.appendChild(summary);

    const resolvedList = document.createElement("ul");
    resolvedList.className = "limitation-list";
    for (const item of resolvedItems) {
      resolvedList.appendChild(buildLimitationRow(item, { resolvedForUser: true }));
    }
    details.appendChild(resolvedList);
    container.appendChild(details);
  }
}

function updateCompatibilitySection() {
  const hasIftSupport =
    typeof CSS !== "undefined" && CSS.supports && CSS.supports("font-tech(incremental)");
  const browser = detectBrowserInfo();
  const browserEl = document.getElementById("detected-browser");
  const statusEl = document.getElementById("ift-status");

  if (browserEl) {
    browserEl.textContent = browser.label;
  }

  if (statusEl) {
    statusEl.classList.toggle("status-supported", Boolean(hasIftSupport));
    statusEl.classList.toggle("status-unsupported", !hasIftSupport);
    statusEl.textContent = "";

    const msgSpan = document.createElement("span");
    if (hasIftSupport) {
      msgSpan.textContent = "IFT is enabled in this browser.";
      statusEl.appendChild(msgSpan);
    } else {
      if (browser.chromiumMajor === 159 || browser.chromiumMajor === 160) {
        msgSpan.textContent =
          "IFT is not enabled in this browser. Enable Experimental Web Platform features to turn it on. ";
      } else if (browser.chromiumMajor !== null && browser.chromiumMajor >= 161) {
        msgSpan.textContent =
          "IFT is not enabled in this browser. Enable the Incremental Font Transfer flag to turn it on. ";
      } else {
        msgSpan.textContent =
          "IFT is not enabled in this browser. IFT requires Chrome 161+ with the Incremental Font Transfer flag enabled (or Chrome 159–160 with Experimental Web Platform features enabled). ";
      }
      const jumpLink = document.createElement("a");
      jumpLink.className = "ift-status-link";
      jumpLink.href = "#setup-view";
      jumpLink.textContent = "How to Enable IFT ↓";
      msgSpan.appendChild(jumpLink);
      statusEl.appendChild(msgSpan);
    }
  }

  updateSetupInstructions(browser, hasIftSupport);
  renderKnownLimitations(browser);
}

function setupCopyButtons() {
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
}

function buildExpectedTransferEl(transfer) {
  const { ift, unicodeRange, scope } = transfer;
  const maxKb = Math.max(ift.kb, unicodeRange.kb, 1);
  const iftPct = Math.max(4, Math.min(100, (ift.kb / maxKb) * 100));
  const urPct = Math.max(4, Math.min(100, (unicodeRange.kb / maxKb) * 100));
  const savingsPct =
    unicodeRange.kb > 0 ? Math.round(((unicodeRange.kb - ift.kb) / unicodeRange.kb) * 100) : 0;

  const box = document.createElement("div");
  box.className = "demo-transfer-box";

  const header = document.createElement("div");
  header.className = "demo-transfer-header";

  const headingWrap = document.createElement("div");
  headingWrap.className = "demo-transfer-heading-wrap";

  const title = document.createElement("span");
  title.className = "demo-transfer-title";
  title.textContent = "Expected Bytes Transferred";
  headingWrap.appendChild(title);

  if (scope) {
    const scopeEl = document.createElement("span");
    scopeEl.className = "demo-transfer-scope";
    scopeEl.textContent = scope;
    headingWrap.appendChild(scopeEl);
  }

  header.appendChild(headingWrap);

  if (savingsPct > 0) {
    const savingsBadge = document.createElement("span");
    savingsBadge.className = "demo-transfer-savings";
    savingsBadge.textContent = `~${savingsPct}% less data`;
    header.appendChild(savingsBadge);
  }

  box.appendChild(header);

  const rows = document.createElement("div");
  rows.className = "demo-transfer-rows";

  const entries = [
    {
      label: "IFT",
      kb: ift.kb,
      detail: ift.detail,
      pct: iftPct,
      variant: "is-ift",
    },
    {
      label: "Unicode Range Subset",
      kb: unicodeRange.kb,
      detail: unicodeRange.detail,
      pct: urPct,
      variant: "is-ur",
    },
  ];

  for (const entry of entries) {
    const row = document.createElement("div");
    row.className = `demo-transfer-row ${entry.variant}`;

    const top = document.createElement("div");
    top.className = "demo-transfer-row-top";

    const labelGroup = document.createElement("div");
    labelGroup.className = "demo-transfer-label-group";

    const label = document.createElement("span");
    label.className = "demo-transfer-label";
    label.textContent = entry.label;
    labelGroup.appendChild(label);

    if (entry.detail) {
      const detail = document.createElement("span");
      detail.className = "demo-transfer-detail";
      detail.textContent = entry.detail;
      labelGroup.appendChild(detail);
    }

    const value = document.createElement("span");
    value.className = "demo-transfer-value";
    value.textContent = `${entry.kb.toFixed(1)} KB`;

    top.appendChild(labelGroup);
    top.appendChild(value);
    row.appendChild(top);

    const track = document.createElement("div");
    track.className = "demo-transfer-bar-track";
    track.setAttribute("aria-hidden", "true");

    const fill = document.createElement("div");
    fill.className = "demo-transfer-bar-fill";
    fill.style.width = `${entry.pct.toFixed(1)}%`;
    track.appendChild(fill);

    row.appendChild(track);
    rows.appendChild(row);
  }

  box.appendChild(rows);
  return box;
}

function renderDemoDirectory() {
  const container = document.getElementById("demo-directory");
  if (!container) return;

  const grouped = new Map();
  for (const font of FONTS) {
    const category = font.category || "Fonts";
    if (!grouped.has(category)) grouped.set(category, []);
    grouped.get(category).push(font);
  }

  container.textContent = "";
  for (const [category, fonts] of grouped) {
    const groupEl = document.createElement("div");
    groupEl.className = "demo-category-group";

    const heading = document.createElement("h4");
    heading.className = "setup-subheading";
    heading.textContent = category;
    groupEl.appendChild(heading);

    const grid = document.createElement("div");
    grid.className = "demo-card-grid";

    for (const font of fonts) {
      const sampleCount = resolveFontSamples(font).length;
      const card = document.createElement("article");
      card.className = "demo-font-card";

      const cardTop = document.createElement("div");
      cardTop.className = "demo-font-card-top";

      const displayTitle = font.cardTitle || font.demoTitle || font.name;

      const title = document.createElement("h5");
      title.className = "demo-font-name";
      title.textContent = displayTitle;

      const countBadge = document.createElement("span");
      countBadge.className = "demo-sample-count";
      countBadge.textContent = `${sampleCount} ${sampleCount === 1 ? "sample" : "samples"}`;

      cardTop.appendChild(title);
      cardTop.appendChild(countBadge);
      card.appendChild(cardTop);

      if (font.shortDescription) {
        const desc = document.createElement("p");
        desc.className = "demo-font-desc";
        desc.textContent = font.shortDescription;
        card.appendChild(desc);
      }

      if (font.tags && font.tags.length > 0) {
        const tagsWrap = document.createElement("div");
        tagsWrap.className = "demo-font-tags";
        font.tags.forEach((tag) => {
          const pill = document.createElement("span");
          pill.className = "demo-font-tag";
          pill.textContent = tag;
          tagsWrap.appendChild(pill);
        });
        card.appendChild(tagsWrap);
      }

      if (font.expectedTransfer?.ift && font.expectedTransfer?.unicodeRange) {
        card.appendChild(buildExpectedTransferEl(font.expectedTransfer));
      }

      const actions = document.createElement("div");
      actions.className = "demo-font-actions";

      const launchLink = document.createElement("a");
      launchLink.className = "ctrl-btn primary";
      launchLink.href = `demo.html?font=${encodeURIComponent(font.id)}`;
      launchLink.innerHTML =
        `<span>Launch ${displayTitle}</span>` +
        `<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M10.75 4.75L16 10l-5.25 5.25-1.06-1.06 3.44-3.44H4v-1.5h9.13L9.69 5.81l1.06-1.06z"/></svg>`;
      actions.appendChild(launchLink);

      card.appendChild(actions);
      grid.appendChild(card);
    }

    groupEl.appendChild(grid);
    container.appendChild(groupEl);
  }
}

function renderSidebarDemos() {
  const list = document.getElementById("sidebar-demo-list");
  if (!list) return;
  list.textContent = "";

  for (const font of FONTS) {
    const li = document.createElement("li");
    const link = document.createElement("a");
    link.className = "sample-btn sidebar-demo-link";
    link.href = `demo.html?font=${encodeURIComponent(font.id)}`;
    link.innerHTML =
      `<span>${font.cardTitle || font.demoTitle || font.name}</span>` +
      `<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">` +
      `<path d="M10.75 4.75L16 10l-5.25 5.25-1.06-1.06 3.44-3.44H4v-1.5h9.13L9.69 5.81l1.06-1.06z"/>` +
      `</svg>`;
    li.appendChild(link);
    list.appendChild(li);
  }
}

function setupSectionNavSpy() {
  const links = Array.from(document.querySelectorAll("#home-section-nav a[data-section]"));
  if (links.length === 0) return;

  const sections = links
    .map((link) => document.getElementById(link.dataset.section))
    .filter(Boolean);

  function setActive(sectionId) {
    links.forEach((link) => {
      link.classList.toggle("active", link.dataset.section === sectionId);
    });
  }

  links.forEach((link) => {
    link.addEventListener("click", () => {
      setActive(link.dataset.section);
    });
  });

  const syncFromHash = () => {
    const hash = window.location.hash.replace(/^#/, "");
    if (hash && sections.some((s) => s.id === hash)) {
      setActive(hash);
    }
  };
  syncFromHash();
  window.addEventListener("hashchange", syncFromHash);

  if (typeof IntersectionObserver === "undefined" || sections.length === 0) return;

  const visible = new Set();
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          visible.add(entry.target.id);
        } else {
          visible.delete(entry.target.id);
        }
      });

      const firstVisible = sections.find((section) => visible.has(section.id));
      if (firstVisible) {
        setActive(firstVisible.id);
      }
    },
    { rootMargin: "-80px 0px -55% 0px", threshold: 0 }
  );

  sections.forEach((section) => observer.observe(section));
}

if (!maybeRedirectLegacySampleLink()) {
  window.addEventListener("DOMContentLoaded", () => {
    updateCompatibilitySection();
    setupCopyButtons();
    renderDemoDirectory();
    renderSidebarDemos();
    setupSectionNavSpy();
  });
}
