import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const W = 756;
const H = 1344;
const OUT_ROOT = 'public/assets/images/finale_comic_layers';
const INK = '#18141c';

const DEFS = `
  <defs>
    <linearGradient id="hairMain" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#3f2d21"/>
      <stop offset="50%" stop-color="#2a1d15"/>
      <stop offset="100%" stop-color="#19110c"/>
    </linearGradient>
    <linearGradient id="hairDark" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#2c1e16"/>
      <stop offset="100%" stop-color="#160f0b"/>
    </linearGradient>
    <linearGradient id="hairBuzz" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#36271d" stop-opacity="0.96"/>
      <stop offset="70%" stop-color="#36271d" stop-opacity="0.78"/>
      <stop offset="100%" stop-color="#36271d" stop-opacity="0.18"/>
    </linearGradient>
    <linearGradient id="hairFadeSide" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#291d15" stop-opacity="0.94"/>
      <stop offset="55%" stop-color="#36271d" stop-opacity="0.58"/>
      <stop offset="100%" stop-color="#36271d" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="beardMain" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#34241a"/>
      <stop offset="55%" stop-color="#231811"/>
      <stop offset="100%" stop-color="#160f0b"/>
    </linearGradient>
    <linearGradient id="cleanTee" x1="0%" y1="0%" x2="100%" y2="10%">
      <stop offset="0%" stop-color="#60b0e8"/>
      <stop offset="52%" stop-color="#75c3f4"/>
      <stop offset="100%" stop-color="#4d95ca"/>
    </linearGradient>
    <linearGradient id="stainedTee" x1="0%" y1="0%" x2="100%" y2="15%">
      <stop offset="0%" stop-color="#8b8e81"/>
      <stop offset="52%" stop-color="#9c9e90"/>
      <stop offset="100%" stop-color="#707265"/>
    </linearGradient>
    <linearGradient id="jacketDark" x1="0%" y1="0%" x2="100%" y2="10%">
      <stop offset="0%" stop-color="#2b313c"/>
      <stop offset="55%" stop-color="#363f4d"/>
      <stop offset="100%" stop-color="#1e232c"/>
    </linearGradient>
    <linearGradient id="galaDark" x1="0%" y1="0%" x2="100%" y2="10%">
      <stop offset="0%" stop-color="#1e232e"/>
      <stop offset="52%" stop-color="#28303d"/>
      <stop offset="100%" stop-color="#151921"/>
    </linearGradient>
    <linearGradient id="whiteShirt" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#eaecf0"/>
      <stop offset="50%" stop-color="#f8f9fb"/>
      <stop offset="100%" stop-color="#d5dae2"/>
    </linearGradient>
    <linearGradient id="skinFit" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#df9e76"/>
      <stop offset="45%" stop-color="#ecb085"/>
      <stop offset="100%" stop-color="#cf8a69"/>
    </linearGradient>
    <linearGradient id="skinHeavy" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#e5a479"/>
      <stop offset="50%" stop-color="#f2b587"/>
      <stop offset="100%" stop-color="#da926d"/>
    </linearGradient>
    <linearGradient id="glassTint" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#dff2ff" stop-opacity="0.22"/>
      <stop offset="55%" stop-color="#ffffff" stop-opacity="0.04"/>
      <stop offset="100%" stop-color="#ffdcb0" stop-opacity="0.16"/>
    </linearGradient>
    <radialGradient id="stain1" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#5a402a" stop-opacity="0.62"/>
      <stop offset="65%" stop-color="#6b4f34" stop-opacity="0.30"/>
      <stop offset="100%" stop-color="#6b4f34" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="stain2" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#4e3d28" stop-opacity="0.54"/>
      <stop offset="70%" stop-color="#5e492e" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#5e492e" stop-opacity="0"/>
    </radialGradient>
    <filter id="softStain">
      <feGaussianBlur stdDeviation="2.2"/>
    </filter>
  </defs>
`;

function wrapSvg(body) {
  return Buffer.from(
    `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${DEFS}${body}</svg>`
  );
}

async function saveSvgWebp(outPath, body) {
  await sharp(wrapSvg(body))
    .ensureAlpha()
    .webp({ quality: 90, alphaQuality: 100, effort: 3 })
    .toFile(outPath);
}

const FIT = {
  cx: 242,
  crown: 492,
  hairline: 556,
  earL: 176,
  earR: 306,
  eyeLX: 215,
  eyeRX: 274,
  eyeY: 612,
  mouthX: 243,
  mouthY: 675,
  chinY: 716,
  jawL: 181,
  jawR: 303,
  isHeavy: false,
};

const HEAVY = {
  cx: 263,
  crown: 452,
  hairline: 516,
  earL: 176,
  earR: 334,
  eyeLX: 236,
  eyeRX: 297,
  eyeY: 574,
  mouthX: 268,
  mouthY: 641,
  chinY: 685,
  jawL: 185,
  jawR: 330,
  isHeavy: true,
};

/* ============================================================================
   HAIR BUILDERS — Organic graphic-novel silhouettes matching base crown tightly
   ============================================================================ */
function buildHairSvg(rig, style) {
  const { cx, hairline, isHeavy } = rig;
  const s = isHeavy ? 1.075 : 1.0;
  const tx = (x) => Math.round((x - 242) * s + cx);
  const ty = (y) => Math.round((y - 556) * s + hairline);

  if (style === 'buzz') {
    return `
      <g>
        <path d="M ${tx(177)},${ty(596)}
                 C ${tx(173)},${ty(548)} ${tx(180)},${ty(508)} ${tx(206)},${ty(496)}
                 C ${tx(230)},${ty(489)} ${tx(260)},${ty(490)} ${tx(280)},${ty(499)}
                 C ${tx(304)},${ty(510)} ${tx(309)},${ty(552)} ${tx(305)},${ty(596)}
                 L ${tx(298)},${ty(596)}
                 C ${tx(297)},${ty(570)} ${tx(292)},${ty(555)} ${tx(276)},${ty(552)}
                 L ${tx(205)},${ty(552)}
                 C ${tx(189)},${ty(555)} ${tx(184)},${ty(570)} ${tx(182)},${ty(596)} Z"
              fill="url(#hairBuzz)"/>
        ${Array.from({ length: 140 }, (_, i) => {
          const px = tx(184 + ((i * 23) % 116));
          const py = ty(497 + ((i * 19) % 54));
          if (py > ty(548) && px > tx(195) && px < tx(286)) return '';
          return `<circle cx="${px}" cy="${py}" r="1.1" fill="#17100c" opacity="${(0.30 + (i % 4) * 0.12).toFixed(2)}"/>`;
        }).join('')}
        <path d="M ${tx(256)},${ty(494)} C ${tx(282)},${ty(500)} ${tx(296)},${ty(516)} ${tx(302)},${ty(538)}"
              fill="none" stroke="#a6774d" stroke-width="2.4" stroke-linecap="round" opacity="0.48"/>
      </g>`;
  }

  if (style === 'fade') {
    return `
      <g>
        <path d="M ${tx(174)},${ty(606)} C ${tx(170)},${ty(562)} ${tx(176)},${ty(526)} ${tx(186)},${ty(518)} L ${tx(192)},${ty(554)} C ${tx(185)},${ty(570)} ${tx(182)},${ty(588)} ${tx(180)},${ty(606)} Z" fill="url(#hairFadeSide)"/>
        <path d="M ${tx(307)},${ty(606)} C ${tx(310)},${ty(562)} ${tx(304)},${ty(526)} ${tx(294)},${ty(518)} L ${tx(288)},${ty(554)} C ${tx(295)},${ty(570)} ${tx(298)},${ty(588)} ${tx(300)},${ty(606)} Z" fill="url(#hairFadeSide)"/>
        <path d="M ${tx(180)},${ty(548)}
                 C ${tx(174)},${ty(516)} ${tx(190)},${ty(492)} ${tx(218)},${ty(486)}
                 C ${tx(244)},${ty(481)} ${tx(272)},${ty(485)} ${tx(290)},${ty(496)}
                 C ${tx(304)},${ty(506)} ${tx(308)},${ty(528)} ${tx(299)},${ty(549)}
                 C ${tx(292)},${ty(555)} ${tx(280)},${ty(548)} ${tx(264)},${ty(546)}
                 C ${tx(242)},${ty(544)} ${tx(216)},${ty(546)} ${tx(194)},${ty(552)}
                 C ${tx(186)},${ty(554)} ${tx(182)},${ty(552)} ${tx(180)},${ty(548)} Z"
              fill="url(#hairMain)" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M ${tx(194)},${ty(526)} Q ${tx(230)},${ty(502)} ${tx(276)},${ty(504)}" fill="none" stroke="#7c593e" stroke-width="3" stroke-linecap="round" opacity="0.72"/>
        <path d="M ${tx(204)},${ty(536)} Q ${tx(242)},${ty(518)} ${tx(286)},${ty(520)}" fill="none" stroke="${INK}" stroke-width="1.9" stroke-linecap="round"/>
        <path d="M ${tx(218)},${ty(508)} Q ${tx(254)},${ty(496)} ${tx(288)},${ty(508)}" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M ${tx(278)},${ty(493)} Q ${tx(298)},${ty(508)} ${tx(299)},${ty(532)}" fill="none" stroke="#b88150" stroke-width="2.2" stroke-linecap="round" opacity="0.52"/>
      </g>`;
  }

  if (style === 'combed') {
    return `
      <g>
        <path d="M ${tx(174)},${ty(600)}
                 C ${tx(168)},${ty(552)} ${tx(176)},${ty(506)} ${tx(206)},${ty(493)}
                 C ${tx(234)},${ty(484)} ${tx(266)},${ty(486)} ${tx(288)},${ty(497)}
                 C ${tx(308)},${ty(509)} ${tx(311)},${ty(556)} ${tx(305)},${ty(600)}
                 L ${tx(298)},${ty(598)}
                 C ${tx(297)},${ty(568)} ${tx(291)},${ty(550)} ${tx(274)},${ty(548)}
                 C ${tx(246)},${ty(544)} ${tx(216)},${ty(546)} ${tx(196)},${ty(552)}
                 C ${tx(184)},${ty(556)} ${tx(181)},${ty(574)} ${tx(180)},${ty(598)} Z"
              fill="url(#hairMain)" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M ${tx(186)},${ty(532)} C ${tx(216)},${ty(506)} ${tx(256)},${ty(502)} ${tx(290)},${ty(522)}" fill="none" stroke="#7c593e" stroke-width="3.6" stroke-linecap="round" opacity="0.65"/>
        <path d="M ${tx(188)},${ty(542)} C ${tx(218)},${ty(520)} ${tx(258)},${ty(518)} ${tx(292)},${ty(536)}" fill="none" stroke="${INK}" stroke-width="1.9" stroke-linecap="round"/>
        <path d="M ${tx(198)},${ty(512)} C ${tx(228)},${ty(496)} ${tx(264)},${ty(496)} ${tx(288)},${ty(510)}" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/>
      </g>`;
  }

  if (style === 'curtains') {
    return `
      <g>
        <!-- Layered center-parted curtain hair with sharp dynamic tapered locks -->
        <path d="M ${tx(170)},${ty(612)}
                 C ${tx(160)},${ty(560)} ${tx(170)},${ty(506)} ${tx(206)},${ty(486)}
                 C ${tx(222)},${ty(479)} ${tx(238)},${ty(486)} ${tx(242)},${ty(496)}
                 C ${tx(246)},${ty(485)} ${tx(266)},${ty(479)} ${tx(282)},${ty(488)}
                 C ${tx(315)},${ty(506)} ${tx(322)},${ty(562)} ${tx(312)},${ty(612)}
                 L ${tx(300)},${ty(600)} L ${tx(294)},${ty(584)}
                 C ${tx(280)},${ty(562)} ${tx(262)},${ty(548)} ${tx(242)},${ty(534)}
                 C ${tx(222)},${ty(548)} ${tx(204)},${ty(562)} ${tx(190)},${ty(584)}
                 L ${tx(182)},${ty(600)} Z"
              fill="url(#hairMain)" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
        <!-- Tapered left lock framing temple/brow -->
        <path d="M ${tx(242)},${ty(496)}
                 C ${tx(220)},${ty(506)} ${tx(198)},${ty(534)} ${tx(186)},${ty(586)}
                 L ${tx(196)},${ty(574)} L ${tx(198)},${ty(590)}
                 C ${tx(212)},${ty(568)} ${tx(226)},${ty(548)} ${tx(240)},${ty(528)} Z"
              fill="#332319" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
        <!-- Tapered right lock framing temple/brow -->
        <path d="M ${tx(242)},${ty(496)}
                 C ${tx(264)},${ty(506)} ${tx(286)},${ty(534)} ${tx(298)},${ty(586)}
                 L ${tx(288)},${ty(574)} L ${tx(286)},${ty(590)}
                 C ${tx(272)},${ty(568)} ${tx(258)},${ty(548)} ${tx(244)},${ty(528)} Z"
              fill="#291c15" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M ${tx(236)},${ty(502)} C ${tx(212)},${ty(520)} ${tx(194)},${ty(544)} ${tx(184)},${ty(574)}" fill="none" stroke="#855f42" stroke-width="2.8" stroke-linecap="round" opacity="0.65"/>
        <path d="M ${tx(248)},${ty(502)} C ${tx(272)},${ty(520)} ${tx(290)},${ty(544)} ${tx(300)},${ty(574)}" fill="none" stroke="#a6774d" stroke-width="2.8" stroke-linecap="round" opacity="0.58"/>
      </g>`;
  }

  if (style === 'long') {
    return `
      <g>
        <!-- Feathered shaggy locks flowing behind ears down to collar (matches fede_intermedio_head_long!) -->
        <path d="M ${tx(174)},${ty(600)}
                 C ${tx(158)},${ty(626)} ${tx(148)},${ty(656)} ${tx(144)},${ty(682)}
                 L ${tx(158)},${ty(674)} L ${tx(154)},${ty(704)}
                 L ${tx(170)},${ty(688)} L ${tx(174)},${ty(716)}
                 L ${tx(186)},${ty(686)} L ${tx(180)},${ty(624)} Z"
              fill="url(#hairDark)" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M ${tx(308)},${ty(600)}
                 C ${tx(324)},${ty(626)} ${tx(334)},${ty(656)} ${tx(338)},${ty(682)}
                 L ${tx(324)},${ty(674)} L ${tx(328)},${ty(704)}
                 L ${tx(312)},${ty(688)} L ${tx(308)},${ty(716)}
                 L ${tx(296)},${ty(686)} L ${tx(302)},${ty(624)} Z"
              fill="url(#hairDark)" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
        <!-- Main tousled shaggy crown with dynamic flared tufts -->
        <path d="M ${tx(168)},${ty(604)}
                 L ${tx(152)},${ty(588)} L ${tx(163)},${ty(570)}
                 C ${tx(154)},${ty(542)} ${tx(164)},${ty(510)} ${tx(188)},${ty(494)}
                 C ${tx(206)},${ty(481)} ${tx(228)},${ty(479)} ${tx(242)},${ty(490)}
                 C ${tx(258)},${ty(478)} ${tx(284)},${ty(481)} ${tx(302)},${ty(496)}
                 C ${tx(324)},${ty(514)} ${tx(332)},${ty(546)} ${tx(321)},${ty(572)}
                 L ${tx(332)},${ty(588)} L ${tx(314)},${ty(606)}
                 L ${tx(304)},${ty(596)}
                 C ${tx(294)},${ty(562)} ${tx(274)},${ty(544)} ${tx(242)},${ty(528)}
                 C ${tx(212)},${ty(544)} ${tx(192)},${ty(564)} ${tx(180)},${ty(596)} Z"
              fill="url(#hairMain)" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
        <!-- Dynamic wave flow lines & warm rim light -->
        <path d="M ${tx(236)},${ty(496)} C ${tx(206)},${ty(508)} ${tx(182)},${ty(534)} ${tx(170)},${ty(584)}" fill="none" stroke="#855f42" stroke-width="2.8" stroke-linecap="round" opacity="0.65"/>
        <path d="M ${tx(248)},${ty(496)} C ${tx(278)},${ty(508)} ${tx(304)},${ty(534)} ${tx(314)},${ty(584)}" fill="none" stroke="#b07a49" stroke-width="2.8" stroke-linecap="round" opacity="0.6"/>
        <path d="M ${tx(220)},${ty(506)} C ${tx(198)},${ty(524)} ${tx(186)},${ty(552)} ${tx(178)},${ty(586)}" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M ${tx(264)},${ty(506)} C ${tx(286)},${ty(524)} ${tx(298)},${ty(552)} ${tx(306)},${ty(586)}" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M ${tx(160)},${ty(642)} Q ${tx(156)},${ty(674)} ${tx(166)},${ty(696)}" fill="none" stroke="#5c412d" stroke-width="2" stroke-linecap="round" opacity="0.72"/>
        <path d="M ${tx(322)},${ty(642)} Q ${tx(326)},${ty(674)} ${tx(316)},${ty(696)}" fill="none" stroke="#a6774d" stroke-width="2.2" stroke-linecap="round" opacity="0.6"/>
      </g>`;
  }

  if (style === 'side_part') {
    return `
      <g>
        <path d="M ${tx(174)},${ty(600)}
                 C ${tx(168)},${ty(548)} ${tx(176)},${ty(498)} ${tx(206)},${ty(486)}
                 C ${tx(236)},${ty(476)} ${tx(274)},${ty(482)} ${tx(298)},${ty(499)}
                 C ${tx(312)},${ty(512)} ${tx(312)},${ty(558)} ${tx(305)},${ty(600)}
                 L ${tx(297)},${ty(596)}
                 C ${tx(296)},${ty(566)} ${tx(290)},${ty(548)} ${tx(274)},${ty(544)}
                 C ${tx(248)},${ty(538)} ${tx(218)},${ty(540)} ${tx(202)},${ty(530)}
                 C ${tx(192)},${ty(542)} ${tx(184)},${ty(556)} ${tx(180)},${ty(598)} Z"
              fill="url(#hairMain)" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M ${tx(202)},${ty(530)} C ${tx(206)},${ty(510)} ${tx(214)},${ty(497)} ${tx(224)},${ty(489)}"
              fill="none" stroke="#e4b390" stroke-width="2.2" stroke-linecap="round" opacity="0.86"/>
        <path d="M ${tx(212)},${ty(514)} C ${tx(242)},${ty(500)} ${tx(276)},${ty(504)} ${tx(298)},${ty(526)}" fill="none" stroke="#7c593e" stroke-width="3.2" stroke-linecap="round" opacity="0.68"/>
        <path d="M ${tx(210)},${ty(526)} C ${tx(242)},${ty(516)} ${tx(274)},${ty(520)} ${tx(295)},${ty(538)}" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M ${tx(218)},${ty(500)} C ${tx(248)},${ty(488)} ${tx(278)},${ty(492)} ${tx(296)},${ty(510)}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
      </g>`;
  }

  if (style === 'slick_back') {
    return `
      <g>
        <path d="M ${tx(174)},${ty(600)}
                 C ${tx(168)},${ty(552)} ${tx(176)},${ty(504)} ${tx(206)},${ty(488)}
                 C ${tx(236)},${ty(476)} ${tx(270)},${ty(478)} ${tx(294)},${ty(494)}
                 C ${tx(310)},${ty(510)} ${tx(311)},${ty(556)} ${tx(305)},${ty(600)}
                 L ${tx(298)},${ty(596)}
                 C ${tx(297)},${ty(566)} ${tx(292)},${ty(548)} ${tx(276)},${ty(544)}
                 C ${tx(248)},${ty(538)} ${tx(224)},${ty(538)} ${tx(198)},${ty(544)}
                 C ${tx(186)},${ty(548)} ${tx(181)},${ty(570)} ${tx(180)},${ty(596)} Z"
              fill="url(#hairMain)" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
        <!-- Sleek diagonal back-swept comb sheen (no straight cross lines!) -->
        ${[-34, -18, -2, 14, 30].map((o) => `
          <path d="M ${tx(242 + o)},${ty(538)} C ${tx(242 + o * 0.88 + 4)},${ty(514)} ${tx(242 + o * 0.72 + 8)},${ty(496)} ${tx(242 + o * 0.6 + 10)},${ty(485)}"
                fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" opacity="0.82"/>
        `).join('')}
        <path d="M ${tx(198)},${ty(522)} Q ${tx(240)},${ty(504)} ${tx(286)},${ty(518)}" fill="none" stroke="#966c49" stroke-width="4" stroke-linecap="round" opacity="0.5"/>
        <path d="M ${tx(212)},${ty(508)} Q ${tx(250)},${ty(495)} ${tx(284)},${ty(506)}" fill="none" stroke="#c89462" stroke-width="2.2" stroke-linecap="round" opacity="0.38"/>
      </g>`;
  }

  // textured_crop — soft organic tapered forward crop clumps
  return `
    <g>
      <path d="M ${tx(174)},${ty(600)} C ${tx(172)},${ty(558)} ${tx(176)},${ty(522)} ${tx(186)},${ty(512)} L ${tx(192)},${ty(548)} C ${tx(184)},${ty(564)} ${tx(181)},${ty(582)} ${tx(180)},${ty(600)} Z" fill="url(#hairFadeSide)"/>
      <path d="M ${tx(307)},${ty(600)} C ${tx(309)},${ty(558)} ${tx(304)},${ty(522)} ${tx(294)},${ty(512)} L ${tx(288)},${ty(548)} C ${tx(296)},${ty(564)} ${tx(299)},${ty(582)} ${tx(300)},${ty(600)} Z" fill="url(#hairFadeSide)"/>
      <path d="M ${tx(178)},${ty(548)}
               C ${tx(174)},${ty(514)} ${tx(190)},${ty(490)} ${tx(218)},${ty(486)}
               C ${tx(244)},${ty(482)} ${tx(274)},${ty(486)} ${tx(292)},${ty(498)}
               C ${tx(306)},${ty(510)} ${tx(308)},${ty(534)} ${tx(300)},${ty(552)}
               C ${tx(292)},${ty(560)} ${tx(286)},${ty(558)} ${tx(279)},${ty(552)}
               C ${tx(272)},${ty(562)} ${tx(262)},${ty(562)} ${tx(254)},${ty(552)}
               C ${tx(244)},${ty(564)} ${tx(232)},${ty(564)} ${tx(222)},${ty(552)}
               C ${tx(212)},${ty(562)} ${tx(200)},${ty(562)} ${tx(194)},${ty(552)}
               C ${tx(186)},${ty(558)} ${tx(182)},${ty(556)} ${tx(178)},${ty(548)} Z"
            fill="url(#hairMain)" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
      <path d="M ${tx(204)},${ty(502)} Q ${tx(200)},${ty(524)} ${tx(196)},${ty(542)}" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M ${tx(228)},${ty(496)} Q ${tx(226)},${ty(520)} ${tx(224)},${ty(544)}" fill="none" stroke="#7c593e" stroke-width="2.6" stroke-linecap="round" opacity="0.72"/>
      <path d="M ${tx(252)},${ty(496)} Q ${tx(256)},${ty(520)} ${tx(254)},${ty(544)}" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M ${tx(274)},${ty(502)} Q ${tx(282)},${ty(522)} ${tx(284)},${ty(544)}" fill="none" stroke="#a6774d" stroke-width="2.4" stroke-linecap="round" opacity="0.58"/>
    </g>`;
}

/* ============================================================================
   BEARD BUILDERS — Smooth tapered cheeklines matching real comic beards
   ============================================================================ */
function buildBeardSvg(rig, style) {
  const { cx, mouthX, mouthY, chinY, jawL, jawR, isHeavy } = rig;
  const w = jawR - jawL;

  if (style === 'scruffy') {
    const dots = [];
    for (let i = 0; i < 240; i++) {
      const t = (i % 24) / 23;
      const row = Math.floor(i / 24);
      const px = jawL + 8 + t * (w - 16) + ((row % 2) * 2.5);
      const curveY = chinY - Math.pow((t - 0.5) * 2, 2) * (isHeavy ? 62 : 56);
      const py = curveY - row * (isHeavy ? 3.8 : 3.4);
      if (py < mouthY - 12 && Math.abs(px - mouthX) < (isHeavy ? 40 : 34)) continue;
      if (py > mouthY - 8 && py < mouthY + 12 && Math.abs(px - mouthX) < (isHeavy ? 38 : 30)) continue;
      dots.push(`<line x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${(px + (t - 0.5) * 1.4).toFixed(1)}" y2="${(py + 3.2).toFixed(1)}" stroke="#2c1e16" stroke-width="1.35" stroke-linecap="round" opacity="${(0.30 + (i % 4) * 0.1).toFixed(2)}"/>`);
    }
    for (let i = 0; i < 36; i++) {
      const t = i / 35;
      const px = mouthX - (isHeavy ? 34 : 28) + t * (isHeavy ? 68 : 56);
      const py = mouthY - (isHeavy ? 14 : 13) + Math.abs(t - 0.5) * 6;
      dots.push(`<line x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${px.toFixed(1)}" y2="${(py + 3.8).toFixed(1)}" stroke="#2c1e16" stroke-width="1.3" opacity="0.46"/>`);
    }
    return `<g>${dots.join('')}</g>`;
  }

  if (style === 'trimmed') {
    const mx = mouthX, my = mouthY, cy = chinY + (isHeavy ? 4 : 2);
    return `
      <g>
        <!-- Slim tapered sideburns curving organically into neatly boxed jaw beard -->
        <path d="M ${jawL - 1},${my - 48}
                 Q ${jawL + 4},${my - 46} ${jawL + 6},${my - 30}
                 C ${jawL + 8},${my - 4} ${mx - (isHeavy ? 44 : 36)},${my + 12} ${mx - (isHeavy ? 34 : 26)},${my + 16}
                 C ${mx - 14},${my + 22} ${mx + 14},${my + 22} ${mx + (isHeavy ? 34 : 26)},${my + 16}
                 C ${mx + (isHeavy ? 44 : 36)},${my + 12} ${jawR - 8},${my - 4} ${jawR - 6},${my - 30}
                 Q ${jawR - 4},${my - 46} ${jawR + 1},${my - 48}
                 C ${jawR + 4},${my - 10} ${jawR - 4},${cy - 20} ${cx + (isHeavy ? 36 : 28)},${cy - 1}
                 C ${cx + 12},${cy + 8} ${cx - 12},${cy + 8} ${cx - (isHeavy ? 36 : 28)},${cy - 1}
                 C ${jawL + 4},${cy - 20} ${jawL - 4},${my - 10} ${jawL - 1},${my - 48} Z"
              fill="url(#beardMain)" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M ${mx - 8},${my + 10} Q ${mx},${my + 13} ${mx + 8},${my + 10} L ${mx + 5},${my + 22} Q ${mx},${my + 25} ${mx - 5},${my + 22} Z" fill="#271b14"/>
        <path d="M ${mx - (isHeavy ? 35 : 29)},${my - 2}
                 C ${mx - (isHeavy ? 27 : 21)},${my - 13} ${mx - 10},${my - 15} ${mx},${my - 11}
                 C ${mx + 10},${my - 15} ${mx + (isHeavy ? 27 : 21)},${my - 13} ${mx + (isHeavy ? 35 : 29)},${my - 2}
                 C ${mx + (isHeavy ? 27 : 21)},${my - 6} ${mx + 12},${my - 7} ${mx},${my - 4}
                 C ${mx - 12},${my - 7} ${mx - (isHeavy ? 27 : 21)},${my - 6} ${mx - (isHeavy ? 35 : 29)},${my - 2} Z"
              fill="url(#beardMain)" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>
        ${[-30, -18, -6, 6, 18, 30].map((o) => `
          <line x1="${cx + o}" y1="${cy - 16}" x2="${cx + o * 1.04}" y2="${cy - 1}" stroke="#59402e" stroke-width="1.3" stroke-linecap="round" opacity="0.58"/>
        `).join('')}
      </g>`;
  }

  if (style === 'full') {
    const mx = mouthX, my = mouthY, cy = chinY + (isHeavy ? 24 : 22);
    return `
      <g>
        <!-- Full comic beard with smooth organic cheek slope into sideburns -->
        <path d="M ${jawL - 3},${my - 54}
                 Q ${jawL + 6},${my - 50} ${jawL + 10},${my - 32}
                 C ${jawL + 14},${my - 6} ${mx - (isHeavy ? 46 : 38)},${my + 6} ${mx - (isHeavy ? 35 : 27)},${my + 13}
                 C ${mx - 14},${my + 19} ${mx + 14},${my + 19} ${mx + (isHeavy ? 35 : 27)},${my + 13}
                 C ${mx + (isHeavy ? 46 : 38)},${my + 6} ${jawR - 14},${my - 6} ${jawR - 10},${my - 32}
                 Q ${jawR - 6},${my - 50} ${jawR + 3},${my - 54}
                 C ${jawR + 10},${my - 8} ${jawR + 4},${cy - 26} ${cx + (isHeavy ? 44 : 36)},${cy - 5}
                 C ${cx + 22},${cy + 14} ${cx - 22},${cy + 14} ${cx - (isHeavy ? 44 : 36)},${cy - 5}
                 C ${jawL - 4},${cy - 26} ${jawL - 10},${my - 8} ${jawL - 3},${my - 54} Z"
              fill="url(#beardMain)" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M ${mx - (isHeavy ? 40 : 34)},${my + 2}
                 C ${mx - (isHeavy ? 32 : 26)},${my - 14} ${mx - 12},${my - 17} ${mx},${my - 12}
                 C ${mx + 12},${my - 17} ${mx + (isHeavy ? 32 : 26)},${my - 14} ${mx + (isHeavy ? 40 : 34)},${my + 2}
                 C ${mx + (isHeavy ? 30 : 24)},${my - 4} ${mx + 14},${my - 6} ${mx},${my - 3}
                 C ${mx - 14},${my - 6} ${mx - (isHeavy ? 30 : 24)},${my - 4} ${mx - (isHeavy ? 40 : 34)},${my + 2} Z"
              fill="url(#beardMain)" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
        ${[-42, -30, -18, -6, 6, 18, 30, 42].map((o, idx) => `
          <path d="M ${cx + o},${cy - 32 + Math.abs(o) * 0.14} Q ${cx + o * 0.9},${cy - 10} ${cx + o * 0.78},${cy + 2 - Math.abs(o) * 0.1}"
                fill="none" stroke="${idx % 2 === 0 ? '#604531' : INK}" stroke-width="${idx % 2 === 0 ? 1.7 : 1.4}" stroke-linecap="round" opacity="0.62"/>
        `).join('')}
        <path d="M ${jawR + 4},${my - 10} C ${jawR + 2},${cy - 22} ${cx + 36},${cy - 6} ${cx + 20},${cy + 6}"
              fill="none" stroke="#966843" stroke-width="2.1" stroke-linecap="round" opacity="0.46"/>
      </g>`;
  }

  if (style === 'goatee') {
    const mx = mouthX, my = mouthY, cy = chinY + (isHeavy ? 8 : 6);
    return `
      <g>
        <path d="M ${mx - (isHeavy ? 35 : 29)},${my + 2}
                 C ${mx - (isHeavy ? 27 : 21)},${my - 14} ${mx - 10},${my - 16} ${mx},${my - 12}
                 C ${mx + 10},${my - 16} ${mx + (isHeavy ? 27 : 21)},${my - 14} ${mx + (isHeavy ? 35 : 29)},${my + 2}
                 C ${mx + (isHeavy ? 36 : 30)},${my + 18} ${mx + (isHeavy ? 28 : 22)},${cy - 4} ${mx + (isHeavy ? 17 : 13)},${cy + 4}
                 C ${mx + 8},${cy + 9} ${mx - 8},${cy + 9} ${mx - (isHeavy ? 17 : 13)},${cy + 4}
                 C ${mx - (isHeavy ? 28 : 22)},${cy - 4} ${mx - (isHeavy ? 36 : 30)},${my + 18} ${mx - (isHeavy ? 35 : 29)},${my + 2} Z
                 M ${mx - (isHeavy ? 25 : 20)},${my - 1}
                 C ${mx - 12},${my - 6} ${mx + 12},${my - 6} ${mx + (isHeavy ? 25 : 20)},${my - 1}
                 C ${mx + (isHeavy ? 25 : 20)},${my + 10} ${mx + 12},${my + 13} ${mx},${my + 13}
                 C ${mx - 12},${my + 13} ${mx - (isHeavy ? 25 : 20)},${my + 10} ${mx - (isHeavy ? 25 : 20)},${my - 1} Z"
              fill="url(#beardMain)" fill-rule="evenodd" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
        ${[-12, -4, 4, 12].map((o) => `
          <line x1="${mx + o}" y1="${my + 18}" x2="${mx + o * 0.88}" y2="${cy + 3}" stroke="#59402e" stroke-width="1.3" stroke-linecap="round" opacity="0.6"/>
        `).join('')}
      </g>`;
  }

  const mx = mouthX, my = mouthY;
  return `
    <g>
      <path d="M ${mx - (isHeavy ? 37 : 31)},${my + 1}
               C ${mx - (isHeavy ? 30 : 24)},${my - 14} ${mx - 11},${my - 16} ${mx},${my - 12}
               C ${mx + 11},${my - 16} ${mx + (isHeavy ? 30 : 24)},${my - 14} ${mx + (isHeavy ? 37 : 31)},${my + 1}
               C ${mx + (isHeavy ? 28 : 22)},${my - 4} ${mx + 12},${my - 6} ${mx},${my - 3}
               C ${mx - 12},${my - 6} ${mx - (isHeavy ? 28 : 22)},${my - 4} ${mx - (isHeavy ? 37 : 31)},${my + 1} Z"
            fill="url(#beardMain)" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M ${mx - 19},${my - 10} Q ${mx - 10},${my - 13} ${mx - 3},${my - 9}" fill="none" stroke="#6d4f38" stroke-width="1.7" stroke-linecap="round" opacity="0.68"/>
      <path d="M ${mx + 19},${my - 10} Q ${mx + 10},${my - 13} ${mx + 3},${my - 9}" fill="none" stroke="#6d4f38" stroke-width="1.7" stroke-linecap="round" opacity="0.68"/>
    </g>`;
}

/* ============================================================================
   GLASSES — Sleek dark rectangular frames centered cleanly over base eyes
   ============================================================================ */
function buildGlassesSvg(rig) {
  const { eyeLX, eyeRX, eyeY, earL, earR, isHeavy } = rig;
  const lw = isHeavy ? 52 : 48;
  const lh = isHeavy ? 31 : 29;
  const lx = eyeLX - lw / 2;
  const rx = eyeRX - lw / 2;
  const top = eyeY - lh / 2 + 1;
  const bStart = lx + lw;
  const bEnd = rx;
  return `
    <g>
      <path d="M ${lx + 1},${top + 9} L ${earL},${top + 4}" stroke="${INK}" stroke-width="5.2" stroke-linecap="round"/>
      <path d="M ${lx + 1},${top + 9} L ${earL},${top + 4}" stroke="#3e3945" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M ${rx + lw - 1},${top + 9} L ${earR},${top + 4}" stroke="${INK}" stroke-width="5.2" stroke-linecap="round"/>
      <path d="M ${rx + lw - 1},${top + 9} L ${earR},${top + 4}" stroke="#3e3945" stroke-width="2.4" stroke-linecap="round"/>
      <rect x="${lx}" y="${top}" width="${lw}" height="${lh}" rx="7" fill="url(#glassTint)" stroke="${INK}" stroke-width="4.2"/>
      <rect x="${rx}" y="${top}" width="${lw}" height="${lh}" rx="7" fill="url(#glassTint)" stroke="${INK}" stroke-width="4.2"/>
      <rect x="${lx + 1}" y="${top + 1}" width="${lw - 2}" height="${lh - 2}" rx="6" fill="none" stroke="#4f4957" stroke-width="1.4"/>
      <rect x="${rx + 1}" y="${top + 1}" width="${lw - 2}" height="${lh - 2}" rx="6" fill="none" stroke="#4f4957" stroke-width="1.4"/>
      <path d="M ${bStart - 1},${top + 9} Q ${(bStart + bEnd) / 2},${top + 3} ${bEnd + 1},${top + 9}" fill="none" stroke="${INK}" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M ${bStart - 1},${top + 9} Q ${(bStart + bEnd) / 2},${top + 3} ${bEnd + 1},${top + 9}" fill="none" stroke="#4f4957" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M ${lx + 9},${top + 5} L ${lx + 18},${top + 5} L ${lx + 10},${top + lh - 5} L ${lx + 4},${top + lh - 5} Z" fill="#ffffff" opacity="0.28"/>
      <path d="M ${rx + 9},${top + 5} L ${rx + 18},${top + 5} L ${rx + 10},${top + lh - 5} L ${rx + 4},${top + lh - 5} Z" fill="#ffffff" opacity="0.28"/>
    </g>`;
}

/* ============================================================================
   OUTFIT BUILDERS — Zero collar/cuff leaks, seamless bare arms on tees
   ============================================================================ */
function buildOutfitSvg(rig, outfit) {
  if (!rig.isHeavy) {
    // FIT FEDE — extend forearms past base blue cuffs (y=1226 left, y=1208 right)
    const leftArm = `M 52,882 L 18,1032 L 38,1228 L 100,1224 L 110,1054 L 118,918 Z`;
    const rightArm = `M 390,874 L 426,1022 L 434,1208 L 374,1212 L 366,1048 L 356,904 Z`;
    if (outfit === 'clean' || outfit === 'stained') {
      const isStained = outfit === 'stained';
      const fill = isStained ? 'url(#stainedTee)' : 'url(#cleanTee)';
      const shade = isStained ? '#66675c' : '#3d7fb0';
      const rib = isStained ? '#7d7f72' : '#57a8de';
      const stains = isStained ? `
        <g filter="url(#softStain)">
          <ellipse cx="176" cy="912" rx="22" ry="15" fill="url(#stain1)"/>
          <ellipse cx="294" cy="872" rx="16" ry="12" fill="url(#stain2)"/>
          <ellipse cx="222" cy="1076" rx="28" ry="18" fill="url(#stain1)"/>
          <ellipse cx="268" cy="1128" rx="18" ry="12" fill="url(#stain2)"/>
          <ellipse cx="144" cy="1028" rx="12" ry="9" fill="url(#stain2)"/>
        </g>` : '';
      return `
        <g>
          <path d="${leftArm}" fill="url(#skinFit)" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
          <path d="${rightArm}" fill="url(#skinFit)" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
          <path d="M 76,955 L 68,1164" fill="none" stroke="#b97758" stroke-width="2.2" stroke-linecap="round" opacity="0.62"/>
          <path d="M 392,950 L 399,1158" fill="none" stroke="#b97758" stroke-width="2.2" stroke-linecap="round" opacity="0.62"/>
          <path d="M 52,882 Q 86,900 116,912" fill="none" stroke="#a6694e" stroke-width="7" opacity="0.48"/>
          <path d="M 358,898 Q 378,890 396,876" fill="none" stroke="#a6694e" stroke-width="7" opacity="0.48"/>
          <!-- Full short-sleeve crew-neck tee extending past blue shirt hem -->
          <path d="M 162,714
                   C 142,726 92,746 62,770
                   C 46,784 36,818 30,868
                   L 44,896
                   Q 80,916 116,920
                   L 106,1040
                   L 108,1194
                   C 178,1228 290,1232 366,1204
                   L 368,1040
                   L 358,906
                   Q 388,898 408,876
                   L 404,800
                   C 398,772 374,752 332,732
                   C 312,724 302,716 296,712
                   C 292,756 268,782 238,782
                   C 202,782 178,754 162,714 Z"
                fill="${fill}" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
          <path d="M 162,714 C 178,754 202,782 238,782 C 268,782 292,756 296,712
                   L 282,716 C 276,748 258,766 236,766 C 210,766 190,746 178,717 Z"
                fill="${rib}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
          <path d="M 114,918 L 114,1192 C 140,1204 158,1210 176,1212 L 160,1048 Q 140,972 114,918 Z" fill="${shade}" opacity="0.32"/>
          <path d="M 358,906 L 366,1042 L 362,1200 C 342,1206 326,1208 316,1208 L 328,1030 Z" fill="${shade}" opacity="0.42"/>
          <path d="M 118,902 Q 168,912 222,908" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
          <path d="M 278,904 Q 320,906 352,892" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
          <path d="M 122,1154 Q 210,1188 358,1166" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" opacity="0.55"/>
          <path d="M 110,1184 C 178,1216 290,1222 364,1194" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" opacity="0.7"/>
          <path d="M 318,728 C 354,742 388,766 400,796" fill="none" stroke="#ffd8a0" stroke-width="3" stroke-linecap="round" opacity="0.38"/>
          ${stains}
        </g>`;
    }

    // Fit outfit_jacket — full collar & cuff & hem coverage
    return `
      <g>
        <path d="M 162,714 C 176,758 202,786 240,786 C 272,786 292,758 296,714 L 308,1224 L 160,1228 Z"
              fill="url(#whiteShirt)" stroke="${INK}" stroke-width="3"/>
        <path d="M 176,718 C 194,756 212,772 238,772 C 264,772 280,754 288,718" fill="none" stroke="${INK}" stroke-width="2.4"/>
        <path d="M 200,910 Q 240,918 282,912" fill="none" stroke="#9aa3ad" stroke-width="2" stroke-linecap="round"/>
        <path d="M 196,1054 Q 240,1062 280,1056" fill="none" stroke="#9aa3ad" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M 164,712
                 C 138,724 90,746 58,770
                 C 38,788 28,828 22,892
                 L 12,1042 L 26,1228
                 L 100,1222 L 114,1022 L 116,964
                 L 104,1204 C 128,1220 164,1228 192,1228
                 L 188,926 C 184,846 176,780 164,712 Z"
              fill="url(#jacketDark)" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
        <path d="M 296,712
                 C 324,726 364,746 392,770
                 C 412,788 424,828 430,892
                 L 442,1042 L 438,1212
                 L 372,1212 L 362,1022 L 358,964
                 L 364,1208 C 340,1220 306,1226 278,1228
                 L 284,926 C 288,846 294,780 296,712 Z"
              fill="url(#jacketDark)" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
        <path d="M 164,712 L 136,764 L 156,782 L 144,812 L 188,926 L 194,856 C 190,796 180,746 164,712 Z"
              fill="#3d4655" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M 296,712 L 324,764 L 304,782 L 316,812 L 284,926 L 278,856 C 282,796 290,746 296,712 Z"
              fill="#3d4655" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M 118,1076 L 176,1084 L 176,1096 L 118,1088 Z" fill="#232832" stroke="${INK}" stroke-width="2.2"/>
        <path d="M 296,1084 L 354,1076 L 354,1088 L 296,1096 Z" fill="#232832" stroke="${INK}" stroke-width="2.2"/>
        <path d="M 28,1194 L 98,1190" fill="none" stroke="${INK}" stroke-width="2.4"/>
        <path d="M 374,1180 L 436,1182" fill="none" stroke="${INK}" stroke-width="2.4"/>
        <path d="M 310,724 C 350,740 388,764 406,796" fill="none" stroke="#ffd8a0" stroke-width="3" stroke-linecap="round" opacity="0.42"/>
      </g>`;
  }

  // HEAVY FEDE — seamless bare upper arms blending into base forearms with NO seam line!
  const heavyArmL = `M 40,860 L 2,1022 L 10,1080 L 108,1074 L 112,882 Z`;
  const heavyArmR = `M 398,856 L 428,1018 L 434,1072 L 376,1072 L 368,882 Z`;
  if (outfit === 'clean' || outfit === 'stained') {
    const isStained = outfit === 'stained';
    const fill = isStained ? 'url(#stainedTee)' : 'url(#cleanTee)';
    const shade = isStained ? '#66675c' : '#3d7fb0';
    const rib = isStained ? '#7d7f72' : '#57a8de';
    const stains = isStained ? `
      <g filter="url(#softStain)">
        <ellipse cx="182" cy="884" rx="26" ry="18" fill="url(#stain1)"/>
        <ellipse cx="308" cy="848" rx="18" ry="14" fill="url(#stain2)"/>
        <ellipse cx="242" cy="1034" rx="34" ry="22" fill="url(#stain1)"/>
        <ellipse cx="164" cy="996" rx="18" ry="12" fill="url(#stain2)"/>
        <ellipse cx="304" cy="1086" rx="22" ry="14" fill="url(#stain1)"/>
      </g>` : '';
    return `
      <g>
        <!-- Bare arms without horizontal bottom stroke so they merge seamlessly into base forearms -->
        <path d="${heavyArmL}" fill="url(#skinHeavy)"/>
        <path d="${heavyArmR}" fill="url(#skinHeavy)"/>
        <path d="M 40,860 L 2,1022 L 10,1080" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
        <path d="M 112,882 L 108,1074" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
        <path d="M 398,856 L 428,1018 L 434,1072" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
        <path d="M 368,882 L 376,1072" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
        <path d="M 64,920 L 58,1054" fill="none" stroke="#c07c5a" stroke-width="2.2" stroke-linecap="round" opacity="0.5"/>
        <path d="M 396,918 L 404,1048" fill="none" stroke="#c07c5a" stroke-width="2.2" stroke-linecap="round" opacity="0.5"/>
        <!-- Full heavy short-sleeve tee covering collar and hem 100% -->
        <path d="M 160,690
                 C 138,704 88,726 52,754
                 C 30,770 20,806 16,862
                 L 34,884
                 Q 72,906 108,906
                 C 90,982 86,1062 96,1158
                 C 162,1202 296,1208 384,1164
                 C 400,1080 398,996 378,900
                 Q 404,894 422,870
                 L 414,792
                 C 408,764 384,740 340,720
                 C 324,712 316,700 310,692
                 C 302,738 278,766 242,768
                 C 202,770 174,738 160,690 Z"
              fill="${fill}" stroke="${INK}" stroke-width="3.8" stroke-linejoin="round"/>
        <path d="M 160,690 C 174,738 202,770 242,768 C 278,766 302,738 310,692
                 L 296,695 C 288,732 268,752 242,752 C 212,752 188,728 176,693 Z"
              fill="${rib}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M 106,906 C 90,982 88,1064 96,1156 C 138,1180 166,1188 186,1190 L 154,1040 Q 134,966 106,906 Z" fill="${shade}" opacity="0.34"/>
        <path d="M 378,900 C 396,994 396,1080 380,1162 C 350,1174 330,1180 316,1180 L 348,1030 Z" fill="${shade}" opacity="0.44"/>
        <path d="M 118,912 Q 218,936 336,912" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" opacity="0.6"/>
        <path d="M 122,1076 Q 222,1104 352,1084" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" opacity="0.45"/>
        <path d="M 98,1148 C 164,1192 296,1198 380,1154" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity="0.68"/>
        <path d="M 326,712 C 364,730 396,754 410,788" fill="none" stroke="#ffd8a0" stroke-width="3.2" stroke-linecap="round" opacity="0.4"/>
        ${stains}
      </g>`;
  }

  if (outfit === 'jacket') {
    return `
      <g>
        <path d="M 160,690 C 174,738 202,772 246,772 C 282,772 304,738 310,692 L 324,1194 L 156,1196 Z"
              fill="url(#whiteShirt)" stroke="${INK}" stroke-width="3"/>
        <path d="M 176,694 C 194,736 214,756 244,756 C 272,756 290,734 298,694" fill="none" stroke="${INK}" stroke-width="2.4"/>
        <path d="M 192,920 Q 246,938 296,922" fill="none" stroke="#9aa3ad" stroke-width="2" stroke-linecap="round"/>
        <path d="M 194,1072 Q 248,1088 294,1074" fill="none" stroke="#9aa3ad" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M 162,688
                 C 136,704 86,728 50,756
                 C 24,776 12,824 6,896
                 L -2,1022 L 8,1078 L 106,1072
                 L 106,964
                 C 90,1030 88,1096 96,1162
                 C 128,1182 164,1194 200,1196
                 L 192,916 C 186,834 176,762 162,688 Z"
              fill="url(#jacketDark)" stroke="${INK}" stroke-width="3.8" stroke-linejoin="round"/>
        <path d="M 310,690
                 C 340,708 378,730 404,760
                 C 424,782 432,832 434,900
                 L 442,1020 L 434,1070 L 376,1070
                 L 368,964
                 C 394,1030 396,1096 382,1164
                 C 352,1182 322,1190 290,1194
                 L 296,916 C 300,834 306,762 310,690 Z"
              fill="url(#jacketDark)" stroke="${INK}" stroke-width="3.8" stroke-linejoin="round"/>
        <path d="M 2,1032 L 108,1028 L 106,1072 L 8,1078 Z" fill="#232832" stroke="${INK}" stroke-width="3"/>
        <path d="M 374,1026 L 440,1026 L 434,1070 L 376,1070 Z" fill="#232832" stroke="${INK}" stroke-width="3"/>
        <path d="M 162,688 L 134,744 L 156,764 L 144,798 L 192,916 L 198,844 C 194,780 182,726 162,688 Z"
              fill="#3d4655" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M 310,690 L 338,748 L 316,768 L 326,798 L 296,916 L 290,844 C 294,780 304,728 310,690 Z"
              fill="#3d4655" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M 114,1054 L 180,1064 L 180,1076 L 114,1066 Z" fill="#232832" stroke="${INK}" stroke-width="2.2"/>
        <path d="M 310,1064 L 368,1054 L 368,1066 L 310,1076 Z" fill="#232832" stroke="${INK}" stroke-width="2.2"/>
        <path d="M 326,706 C 366,726 400,750 416,788" fill="none" stroke="#ffd8a0" stroke-width="3.2" stroke-linecap="round" opacity="0.42"/>
      </g>`;
  }

  // Heavy outfit_gala — crisp white collared dress shirt + dark charcoal-navy gala blazer + burgundy pocket square
  return `
    <g>
      <path d="M 160,690 C 176,738 206,772 250,772 C 284,772 304,738 310,692 L 324,1194 L 156,1196 Z"
            fill="url(#whiteShirt)" stroke="${INK}" stroke-width="3"/>
      <path d="M 160,690 L 194,768 L 244,744 L 216,698 Z" fill="#f2f4f7" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M 310,692 L 284,768 L 244,744 L 268,698 Z" fill="#e6eaf0" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
      <line x1="250" y1="752" x2="264" y2="1194" stroke="#c3cad4" stroke-width="3"/>
      <line x1="250" y1="752" x2="264" y2="1194" stroke="${INK}" stroke-width="1.6"/>
      ${[812, 876, 944, 1014, 1086, 1152].map((y, i) => `<circle cx="${251 + i * 2.2}" cy="${y}" r="3.4" fill="#d0d6df" stroke="${INK}" stroke-width="1.4"/>`).join('')}
      <path d="M 162,688
               C 136,704 86,728 50,756
               C 24,776 12,824 6,896
               L -2,1022 L 8,1078 L 106,1072
               L 106,964
               C 90,1030 88,1096 96,1162
               C 128,1182 164,1194 202,1196
               L 196,916 C 188,834 176,762 162,688 Z"
            fill="url(#galaDark)" stroke="${INK}" stroke-width="3.8" stroke-linejoin="round"/>
      <path d="M 310,690
               C 340,708 378,730 404,760
               C 424,782 432,832 434,900
               L 442,1020 L 434,1070 L 376,1070
               L 368,964
               C 394,1030 396,1096 382,1164
               C 352,1182 322,1190 290,1194
               L 296,916 C 300,834 306,762 310,690 Z"
            fill="url(#galaDark)" stroke="${INK}" stroke-width="3.8" stroke-linejoin="round"/>
      <path d="M 2,1032 L 108,1028 L 106,1072 L 8,1078 Z" fill="#181d26" stroke="${INK}" stroke-width="3"/>
      <path d="M 374,1026 L 440,1026 L 434,1070 L 376,1070 Z" fill="#181d26" stroke="${INK}" stroke-width="3"/>
      <path d="M 10,1066 L 104,1062" stroke="#f2f4f7" stroke-width="3.6"/>
      <path d="M 378,1060 L 432,1060" stroke="#f2f4f7" stroke-width="3.6"/>
      <path d="M 162,688 L 130,746 L 152,770 L 138,804 L 196,916 L 204,846 C 198,782 184,728 162,688 Z"
            fill="#2b3342" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
      <path d="M 310,690 L 342,748 L 320,772 L 332,806 L 296,916 L 290,846 C 294,782 304,728 310,690 Z"
            fill="#2b3342" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
      <path d="M 314,884 L 326,864 L 338,874 L 348,860 L 360,884 Z" fill="#7c2838" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <line x1="308" y1="886" x2="366" y2="882" stroke="${INK}" stroke-width="3"/>
      <path d="M 114,1052 L 180,1062 L 180,1074 L 114,1064 Z" fill="#171b24" stroke="${INK}" stroke-width="2.2"/>
      <path d="M 310,1062 L 368,1052 L 368,1064 L 310,1074 Z" fill="#171b24" stroke="${INK}" stroke-width="2.2"/>
      <path d="M 326,706 C 366,726 400,750 416,788" fill="none" stroke="#ffd8a0" stroke-width="3.2" stroke-linecap="round" opacity="0.45"/>
    </g>`;
}

async function buildVariant(folder, rig) {
  const dir = path.join(OUT_ROOT, folder);
  fs.mkdirSync(dir, { recursive: true });

  await saveSvgWebp(path.join(dir, 'outfit_stained.webp'), buildOutfitSvg(rig, 'stained'));
  await saveSvgWebp(path.join(dir, 'outfit_clean.webp'), buildOutfitSvg(rig, 'clean'));
  await saveSvgWebp(path.join(dir, 'outfit_jacket.webp'), buildOutfitSvg(rig, 'jacket'));

  if (!rig.isHeavy && fs.existsSync('.playwright-cli/cal/gala_fit_cutout.png')) {
    // Crop strictly ABOVE the trousers (top 84% of gala_fit_cutout = jacket + white shirt + belt!)
    // so Fit Fede's natural base jeans stay clean and visible beneath the blazer hem!
    const gMeta = await sharp('.playwright-cli/cal/gala_fit_cutout.png').metadata();
    const blazerOnly = await sharp('.playwright-cli/cal/gala_fit_cutout.png')
      .extract({ left: 0, top: 0, width: gMeta.width, height: Math.round(gMeta.height * 0.815) })
      .resize(466, 514, { fit: 'fill' })
      .toBuffer();

    await sharp({
      create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } }
    })
      .composite([
        { input: blazerOnly, left: 2, top: 714 }
      ])
      .webp({ quality: 92, alphaQuality: 100, effort: 3 })
      .toFile(path.join(dir, 'outfit_gala.webp'));
  } else {
    await saveSvgWebp(path.join(dir, 'outfit_gala.webp'), buildOutfitSvg(rig, 'gala'));
  }

  for (const h of ['buzz', 'combed', 'curtains', 'fade', 'long', 'side_part', 'slick_back', 'textured_crop']) {
    await saveSvgWebp(path.join(dir, `hair_${h}.webp`), buildHairSvg(rig, h));
  }
  for (const b of ['scruffy', 'trimmed', 'full', 'goatee', 'mustache']) {
    await saveSvgWebp(path.join(dir, `beard_${b}.webp`), buildBeardSvg(rig, b));
  }
  await saveSvgWebp(path.join(dir, 'glasses.webp'), buildGlassesSvg(rig));

  console.log(`Built 18 crisp transparent layers for ${folder}`);
}

await buildVariant('17_selfie', FIT);
await buildVariant('17_selfie_heavy', HEAVY);

// Render contact strips
async function makeStrip(folder, outFile, combos, cropTop) {
  const dir = path.join(OUT_ROOT, folder);
  const tiles = [];
  for (const [, layers] of combos) {
    const comp = await sharp(path.join(dir, 'base.webp'))
      .composite(layers.map((f) => ({ input: path.join(dir, f) })))
      .png()
      .toBuffer();
    const tile = await sharp(comp)
      .extract({ left: 0, top: cropTop, width: 490, height: 1344 - cropTop })
      .resize(260, 482)
      .png()
      .toBuffer();
    tiles.push(tile);
  }
  await sharp({
    create: { width: 260 * tiles.length, height: 482, channels: 4, background: { r: 15, g: 23, b: 42, alpha: 1 } }
  })
    .composite(tiles.map((input, idx) => ({ input, left: idx * 260, top: 0 })))
    .png()
    .toFile(outFile);
}

const combos = [
  ['base', []],
  ['gala_long_full_glasses', ['outfit_gala.webp', 'hair_long.webp', 'beard_full.webp', 'glasses.webp']],
  ['clean_fade_trimmed', ['outfit_clean.webp', 'hair_fade.webp', 'beard_trimmed.webp']],
  ['jacket_curtains_goatee_glasses', ['outfit_jacket.webp', 'hair_curtains.webp', 'beard_goatee.webp', 'glasses.webp']],
  ['stained_buzz_scruffy', ['outfit_stained.webp', 'hair_buzz.webp', 'beard_scruffy.webp']],
];
await makeStrip('17_selfie', '.playwright-cli/preview/fit_strip_v2.png', combos, 430);
await makeStrip('17_selfie_heavy', '.playwright-cli/preview/heavy_strip_v2.png', combos, 400);

const headCombos = [
  ['combed_mustache', ['hair_combed.webp', 'beard_mustache.webp']],
  ['side_part_trimmed', ['hair_side_part.webp', 'beard_trimmed.webp', 'glasses.webp']],
  ['slick_back_goatee', ['hair_slick_back.webp', 'beard_goatee.webp']],
  ['textured_crop_full', ['hair_textured_crop.webp', 'beard_full.webp']],
];
await makeStrip('17_selfie', '.playwright-cli/preview/fit_heads_v2.png', headCombos, 430);
await makeStrip('17_selfie_heavy', '.playwright-cli/preview/heavy_heads_v2.png', headCombos, 400);

// Clean up heavy temporary preview strips on public? Leave scripts/ for reproducibility.
console.log('ALL V2 LAYERS & STRIPS COMPLETE!');
