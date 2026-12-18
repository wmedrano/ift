// Reusable Latin / Pan-European specimen sample builders.
// Each builder takes a font config object from js/fonts.js and returns a resolved sample
// so fonts like Roboto and EB Garamond can share specimen decks with accurate typography
// and commentary.

function formatWeightDesc(weight, name) {
  return name ? `${name} (${weight})` : `${weight}`;
}

export const LATIN_SAMPLES = {
  "basic-latin": (font) => {
    const {
      headlineWeight = 400,
      headlineWeightName = "",
      bodyWeight = 400,
      bodyWeightName = "",
    } = font.typography || {};
    const weightSummary =
      headlineWeight === bodyWeight
        ? `${formatWeightDesc(bodyWeight, bodyWeightName)} weight`
        : `${formatWeightDesc(headlineWeight, headlineWeightName)} and ${formatWeightDesc(bodyWeight, bodyWeightName)} weights`;

    return {
      id: "basic-latin",
      name: "Basic Latin",
      explanation: `
        <p><strong>Initial Font Baseline:</strong> In this first sample, only Basic Latin characters and the ${weightSummary} of ${font.name} are needed. Instead of downloading the full font up front, IFT starts with a compact base font containing starter glyphs and a patch map.</p>
        <p>Watch the <strong>IFT Bytes Transferred</strong> metric below as you step through the remaining samples: the browser fetches only the incremental patches needed for new scripts, OpenType features, and variable axes, extending the font in place.</p>
      `,
      titleHtml: `<span style="font-weight: ${headlineWeight};">In this first sample only basic latin support is loaded.</span>`,
      titleTag: `weight: ${headlineWeight}`,
      paragraphHtml: `
        <span style="font-weight: ${bodyWeight};">
          A peep at some distant orb has power to raise and purify our thoughts like a strain of sacred music, or a noble picture, or a passage from the grander poets. It always does one good.
        </span>
      `,
      paragraphTag: `weight: ${bodyWeight}`,
    };
  },

  vietnamese: (font) => {
    const { headlineWeight = 400, bodyWeight = 400 } = font.typography || {};
    return {
      id: "vietnamese",
      name: "Vietnamese Diacritics",
      explanation: `
        <p><strong>Cross-Subset Kerning &amp; Composed Characters:</strong> Vietnamese relies heavily on stacked diacritics (like <mark class="highlight-target">ộ</mark> and <mark class="highlight-target">ậ</mark>). With traditional <code>unicode-range</code> slicing, interacting codepoints often split across arbitrary subsets, causing broken diacritics and missing kerning between Latin and Vietnamese characters.</p>
        <p>IFT solves this by extending the existing font binary with a patch, maintaining full OpenType functional equivalence without broken kerning.</p>
      `,
      titleHtml: `<span style="font-weight: ${headlineWeight};">Bầu trời trong xanh thăm thẳm, không một gợn mây.</span>`,
      titleTag: `weight: ${headlineWeight} · Vietnamese`,
      paragraphHtml: `
        <span style="font-weight: ${bodyWeight};">
          Phải áp dụng chế độ giáo dục miễn phí, ít nhất là ở bậc tiểu học và giáo dục cơ sở.<br/><br/>
          Chúng tôi đã đạt tới độ cao rất lớn trong khí quyển vì bầu trời tối đen và các vì sao không còn lấp lánh. Ảo giác về đường chân trời khiến đám mây ảm đạm bên dưới lõm xuống và chiếc xe như trôi bồng bềnh giữa quả cầu khổng lồ tăm tối.
        </span>
      `,
      paragraphTag: `weight: ${bodyWeight} · Vietnamese`,
    };
  },

  "cyrillic-greek": (font) => {
    const { headlineWeight = 400, bodyWeight = 400 } = font.typography || {};
    return {
      id: "cyrillic-greek",
      name: "Cyrillic + Greek",
      explanation: `
        <p><strong>Multi-Script Single-Patch Augmentation:</strong> Here the text encounters both Greek and Cyrillic alphabets. With IFT, the encoder can group related scripts or frequency bands so the client fetches the needed glyph patches in a single parallel round-trip rather than downloading dozens of discrete subset slices.</p>
      `,
      titleHtml: `<span style="font-weight: ${headlineWeight};">Алая вспышка осветила силуэт зазубренного крыла.</span>`,
      titleTag: `weight: ${headlineWeight} · Cyrillic`,
      paragraphHtml: `
        <span style="font-weight: ${bodyWeight};">
          <strong>[Greek]</strong> Είναι προικισμένοι με λογική και συνείδηση, και οφείλουν να συμπεριφέρονται μεταξύ τους με πνεύμα αδελφοσύνης. Όλοι οι άνθρωποι γεννιούνται ελεύθεροι και ίσοι στην αξιοπρέπεια και τα δικαιώματα.<br/><br/>
          <strong>[Cyrillic]</strong> Высокая гравитация выматывала его, но мышцы изо всех сил пытались приспособиться. Обессиленный, он уже не валился в постель сразу после занятий. Кошмары, не покидавшие его, стали только хуже.
        </span>
      `,
      paragraphTag: `weight: ${bodyWeight} · Greek & Cyrillic`,
    };
  },

  "cyrillic-kerning": (font) => {
    const { headlineWeight = 400, bodyWeight = 400 } = font.typography || {};
    return {
      id: "cyrillic-kerning",
      name: "Cyrillic Kerning & Punctuation",
      explanation: `
        <p><strong>Cross-Script Punctuation Kerning:</strong> Kerning between punctuation marks and Cyrillic letters is often broken in <code>unicode-range</code> subsetting because punctuation kerning rules are typically defined only in the Latin subset file. IFT patches the actual <code>GPOS</code> kerning table directly, guaranteeing identical typography across scripts.</p>
      `,
      titleHtml: `<span style="font-weight: ${headlineWeight};">Возвращаться назад предстояло в одиночку.</span>`,
      titleTag: `weight: ${headlineWeight} · Cyrillic`,
      paragraphHtml: `
        <span style="font-weight: ${bodyWeight};">
          Мелкие детали значительно замедлили бы работу, поэтому, вопреки моему первоначальному намерению, я решил создать существо огромного размера: мощное, около двух с половиной метров ростом. Потратив несколько месяцев на сбор материалов, я приступил к делу.
        </span>
      `,
      paragraphTag: `weight: ${bodyWeight} · Cyrillic`,
    };
  },

  "small-caps": (font) => {
    const { headlineWeight = 400, bodyWeight = 400 } = font.typography || {};
    return {
      id: "small-caps",
      name: "Small Caps (c2sc, smcp)",
      explanation: `
        <p><strong>OpenType Layout Feature Loading:</strong> True small caps (<code>font-variant: small-caps</code> via <code>c2sc</code> and <code>smcp</code>) are usually omitted from standard web font subsets to save bandwidth, causing browsers to synthesize fake scaled-down capitals. IFT allows optional layout tables and alternate glyphs to be fetched on demand only when small-caps styling is used.</p>
      `,
      titleHtml: `<span style="font-variant: small-caps; font-weight: ${headlineWeight}; font-size: 1.15em;">Small Caps &amp; Petite Capitals</span>`,
      titleTag: `features: c2sc, smcp · weight: ${headlineWeight}`,
      paragraphHtml: `
        <span style="font-variant: small-caps; font-weight: ${bodyWeight}; font-size: 1.1em;">
          The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs. This text exercises genuine OpenType small caps glyph substitution rather than artificial browser synthesis.
        </span>
      `,
      paragraphTag: `features: c2sc, smcp · weight: ${bodyWeight}`,
    };
  },

  "variable-width-weight": (font) => {
    const {
      condensedStretch = "75%",
      condensedHeadlineWeight = 300,
      boldWeight = 900,
      bodyWeight = 400,
    } = font.typography || {};
    return {
      id: "variable-width-weight",
      name: "Variable Design Space Augmentation",
      explanation: `
        <p><strong>On-Demand Axis Extension:</strong> Instead of forcing the client to download variation deltas (<code>gvar</code>, <code>HVAR</code>) for every conceivable width and weight axis extreme upfront, IFT segments the design space so the <strong>condensed width (<code>wdth: ${condensedStretch}</code>)</strong> and <strong>heavy weight (<code>wght: ${boldWeight}</code>)</strong> data are only transferred when the page styling requests them.</p>
      `,
      titleHtml: `<span style="font-weight: ${condensedHeadlineWeight}; font-stretch: ${condensedStretch};">Variable <span style="font-weight: ${boldWeight};">Design Space</span> Augmentation (Condensed)</span>`,
      titleTag: `stretch: ${condensedStretch} · weights: ${condensedHeadlineWeight} & ${boldWeight}`,
      paragraphHtml: `
        <span style="font-weight: ${bodyWeight}; font-stretch: ${condensedStretch};">
          Here the width axis (wdth: ${condensedStretch}) has been requested on demand to display this paragraph in ${font.name}'s condensed style, paired with a variable bold (${boldWeight}) title.
        </span>
      `,
      paragraphTag: `stretch: ${condensedStretch} · weight: ${bodyWeight}`,
    };
  },
};
