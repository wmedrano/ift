import { LATIN_SAMPLES } from "./samples/latin.js";

// Reusable fallback font stacks matching realistic web font deployments.
export const FALLBACKS = {
  sansSerif: {
    stack: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif',
    name: "System Sans-Serif",
    detail: "System UI / generic sans-serif fallback",
  },
  serif: {
    stack: 'Georgia, "Times New Roman", serif',
    name: "System Serif",
    detail: "System serif fallback",
  },
};

// Central sample builder registry. Add future script decks (e.g. CJK) here.
export const SAMPLE_BUILDERS = {
  ...LATIN_SAMPLES,
};

// Declarative registry of available font demos.
// Adding a new font (e.g. EB Garamond or a CJK font) only requires adding an entry here
// and referencing existing or new sample IDs.
export const FONTS = [
  {
    id: "roboto",
    name: "Roboto",
    cardTitle: "LGC Demo",
    demoTitle: "LGC IFT Demo",
    category: "Latin, Greek & Cyrillic (LGC)",
    shortDescription:
      "Latin, Greek, and Cyrillic (LGC) specimens rendered with Roboto — covering Basic Latin, Vietnamese diacritics, cross-script kerning, small caps, and variable weight/width axes.",
    headerSubtitle:
      "Latin, Greek & Cyrillic (LGC) specimens from the W3C IFT demo, rendered with Roboto",
    // Google Fonts CSS2 query used for Unicode Range Subset mode.
    googleFontsQuery: "family=Roboto:wdth,wght@75..100,100..900",
    // TODO: Migrate back to the Google Fonts Sandbox CSS endpoint
    // (`https://fonts.sandbox.google.com/css2?${googleFontsQuery}&is_ift=true`)
    // via `iftCssUrl` once fonts.sandbox.google.com is available on all devices.
    iftCssUrl: null,
    iftFaces: [
      {
        fontFamily: "Roboto",
        fontStyle: "normal",
        fontWeight: "100 900",
        fontStretch: "75% 100%",
        src: "url(https://fonts.gstatic.com/s/sandbox/roboto/v62/KFOmCnqEu92Fr1Me4GZLCzYlK7Hz.woff2) format('woff2') tech(incremental)",
        unicodeRange:
          "U+0000, U+0002, U+000D, U+0020-007E, U+00A0-017F, U+018F, U+0192, U+01A0-01A1, U+01AF-01B0, U+01F0, U+01FA-01FF, U+0218-021B, U+0237, U+0259, U+02BC, U+02C6-02C7, U+02C9, U+02D8-02DD, U+02F3, U+0300-0301, U+0303, U+0309, U+030F, U+0323, U+0384-038A, U+038C, U+038E-03A1, U+03A3-03CE, U+03D1-03D2, U+03D6, U+0400-0486, U+0488-0513, U+1E00-1E01, U+1E3E-1E3F, U+1E80-1E85, U+1E9E, U+1EA0-1EF9, U+1F4D, U+2000-200B, U+2010-2011, U+2013-2015, U+2017-201E, U+2020-2022, U+2025-2027, U+2030, U+2032-2033, U+2039-203A, U+203C, U+2044, U+2070, U+2074-208E, U+20A3-20A4, U+20A6-20AC, U+20B1, U+20B9-20BA, U+20BC-20BD, U+20C1, U+2105, U+2113, U+2116, U+2122, U+2126, U+212E, U+215B-215E, U+2202, U+2206, U+220F, U+2211-2212, U+221A, U+221E, U+222B, U+2248, U+2260, U+2264-2265, U+25A0, U+25CA-25CB, U+25CF, U+EE01-EE02, U+F6C3, U+FB01-FB04, U+FEFF, U+FFFC-FFFD",
      },
    ],
    fallback: FALLBACKS.sansSerif,
    // "probe" compares DOM box metrics against fallback; "font-face-and-probe" also checks
    // document.fonts load status (useful for CJK fonts whose glyphs share 1em widths).
    detectionStrategy: "probe",
    typography: {
      styleLabel: "Sans-serif",
      styleDescription: "proportional sans-serif",
      headlineWeight: 100,
      headlineWeightName: "thin",
      bodyWeight: 400,
      bodyWeightName: "regular",
      boldWeight: 900,
      condensedStretch: "75%",
      condensedHeadlineWeight: 300,
    },
    tags: ["Roboto", "Variable (wght, wdth)", "Latin · Vietnamese · Greek · Cyrillic"],
    expectedTransfer: {
      scope: "Across all 6 samples",
      ift: {
        kb: 157.4,
        detail: "1 base + 63 patches",
      },
      unicodeRange: {
        kb: 263.1,
        detail: "6 subsets",
      },
    },
    samples: [
      "basic-latin",
      "vietnamese",
      "cyrillic-greek",
      "cyrillic-kerning",
      "small-caps",
      "variable-width-weight",
    ],
  },
];

export function getFontById(id) {
  if (!id) return null;
  const normalized = id.trim().toLowerCase();
  return FONTS.find((font) => font.id === normalized) || null;
}

export function getDefaultFont() {
  return FONTS[0];
}

export function resolveFontSamples(font) {
  return (font.samples || []).map((entry) => {
    if (typeof entry === "string") {
      const builder = SAMPLE_BUILDERS[entry];
      if (!builder) {
        throw new Error(`Unknown sample ID "${entry}" in font "${font.id}"`);
      }
      return builder(font);
    }
    if (typeof entry === "function") {
      return entry(font);
    }
    if (entry && typeof entry === "object" && entry.id && SAMPLE_BUILDERS[entry.id]) {
      return { ...SAMPLE_BUILDERS[entry.id](font), ...entry };
    }
    return entry;
  });
}

export function buildFontFaceCss(faces) {
  return (faces || [])
    .map((face) => {
      const lines = [
        `  font-family: '${face.fontFamily}';`,
        face.fontStyle ? `  font-style: ${face.fontStyle};` : null,
        face.fontWeight ? `  font-weight: ${face.fontWeight};` : null,
        face.fontStretch ? `  font-stretch: ${face.fontStretch};` : null,
        `  src: ${face.src};`,
        face.unicodeRange ? `  unicode-range: ${face.unicodeRange};` : null,
      ].filter(Boolean);
      return `@font-face {\n${lines.join("\n")}\n}`;
    })
    .join("\n\n");
}

// Generates U+FFFE sentinel @font-face rules matching each face's descriptors so any locally
// installed OS copy of the font is shadowed when IFT is unsupported or not yet loaded.
export function buildSentinelCss(font) {
  const sourceFaces = font.sentinelFaces || font.iftFaces || [];
  const sentinelFaces = sourceFaces.map((face) => ({
    fontFamily: face.fontFamily || font.name,
    fontStyle: face.fontStyle || "normal",
    fontWeight: face.fontWeight || "100 900",
    fontStretch: face.fontStretch,
    src: 'url("data:font/woff2;base64,")',
    unicodeRange: "U+FFFE",
  }));
  return buildFontFaceCss(sentinelFaces);
}
