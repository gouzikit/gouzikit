#!/usr/bin/env node
/**
 * render.mjs — Generate light & dark editorial SVGs and README.md for github.com/gouzikit
 * Zero dependencies (Node.js 18+ built-ins only).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ASSETS = path.join(ROOT, 'assets');
fs.mkdirSync(ASSETS, { recursive: true });

const LIVE = process.argv.includes('--live') || process.env.LIVE === '1';
const USER = 'gouzikit';

const CONFIG = {
  name: 'Gouzi',
  taglineZh: '试图用 AI 搓点真正好用的零废话工具。',
  taglineEn: 'Building quiet, zero-bloat tools for AI coding.',
  starsTotal: '152',
  followers: '20',
  mottoZh: '每一款工具，都从真实踩坑里长出来。',
  colophon: 'GOUZIKIT · OPEN SOURCE · 2026',
  works: [
    {
      id: 'defender',
      repo: 'claude-defender',
      license: 'MIT',
      roman: 'i.',
      title: 'claude-defender',
      cn: '',
      stars: '81',
      meta: 'v1.5.1 · MIT',
      descZh: 'Claude Code 多账号防封隔离、IPv4 守卫、工作区沙箱与 30 秒在线体检。',
      descEn: 'Fail-closed multi-account sandbox, IPv4-only DoH guard & zero-dep Agent Skill.',
      url: 'https://github.com/gouzikit/claude-defender',
    },
    {
      id: 'loop',
      repo: 'loop',
      license: 'Apache-2.0',
      roman: 'ii.',
      title: 'loop',
      cn: '回环',
      stars: '70',
      meta: 'v1.2.75 · Apache-2.0',
      descZh: '轻量桌面 AI 编程工作台，免 Git 秒级存底回滚，多单并排审阅与手机加密接力。',
      descEn: 'Zero-Git snapshot workbench for Claude Code, Codex & Antigravity with E2E mobile handoff.',
      url: 'https://github.com/gouzikit/loop',
    },
  ],
};

async function ghJson(endpoint) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'gouzikit-profile-renderer',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  const res = await fetch(`https://api.github.com${endpoint}`, { headers });
  if (!res.ok) throw new Error(`GitHub API ${endpoint} failed: HTTP ${res.status}`);
  return res.json();
}

async function hydrateLiveStats() {
  const [user, repos] = await Promise.all([
    ghJson(`/users/${USER}`),
    ghJson(`/users/${USER}/repos?per_page=100&type=owner`),
  ]);
  const ownRepos = Array.isArray(repos) ? repos.filter((r) => !r.fork) : [];
  const totalStars = ownRepos.reduce((sum, r) => sum + (Number(r.stargazers_count) || 0), 0);
  CONFIG.starsTotal = totalStars.toLocaleString('en-US');
  CONFIG.followers = (Number(user.followers) || 0).toLocaleString('en-US');

  for (const w of CONFIG.works) {
    const repoObj = ownRepos.find((r) => r.name === w.repo);
    if (repoObj) {
      w.stars = (Number(repoObj.stargazers_count) || 0).toLocaleString('en-US');
    }
    try {
      const rel = await ghJson(`/repos/${USER}/${w.repo}/releases/latest`);
      if (rel?.tag_name) {
        w.meta = `${rel.tag_name} · ${w.license}`;
      }
    } catch {
      // Keep fallback meta if no latest release found
    }
  }
  console.log(`Live stats fetched: ${CONFIG.starsTotal} stars · ${CONFIG.followers} followers · works=${CONFIG.works.map((w) => `${w.repo}:${w.stars}(${w.meta})`).join(', ')}`);
}

const THEMES = {
  light: {
    ink: '#1F2328',
    body: '#57606A',
    muted: '#818B98',
    faint: '#9AA4B2',
    rule: '#E2E6EC',
    dot: '#D0D7DE',
    accent: '#4B6FFF',
    accentSoft: '#8DA4FF',
    dogOutline: '#1F2A56',
    dogFill: '#FFFFFF',
    dogShade: '#DCE4FF',
    dogCheek: '#F3A6B8',
    flowerCenter: '#F5C469',
    flowerStem: '#6AA87C',
  },
  dark: {
    ink: '#F0F6FC',
    body: '#C9D1D9',
    muted: '#A3B1C2',
    faint: '#8B99AC',
    rule: '#3B4656',
    dot: '#546275',
    accent: '#8BA8FF',
    accentSoft: '#B8CAFF',
    dogOutline: '#0D1117',
    dogFill: '#F0F6FC',
    dogShade: '#C6D4FA',
    dogCheek: '#F7B4C4',
    flowerCenter: '#FAD27D',
    flowerStem: '#8AD0A0',
  },
};

const SERIF = "Georgia,'Times New Roman','Songti SC',STSong,'Noto Serif CJK SC',SimSun,serif";
const KAITI = "'LXGW WenKai','Kaiti SC',STKaiti,'楷体',KaiTi,'Songti SC',Georgia,serif";
const SANS_ZH = "'Noto Sans SC','PingFang SC','Microsoft YaHei',-apple-system,sans-serif";

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function pixelPuppySvg(t, x, y, scale) {
  return `<g transform="translate(${x} ${y}) scale(${scale})" shape-rendering="crispEdges">
    <path fill="${t.dogOutline}" d="M3 1h2v1h-2M9 1h2v1h-2M2 2h1v3h-1M5 2h4v1h-4M11 2h1v3h-1M2 5h1v4h-1M11 5h1v4h-1M3 9h1v1h-1M10 9h1v1h-1M4 10h6v1h-6M3 11h1v4h-1M10 11h1v4h-1M11 11h2v1h-2M13 10h1v2h-1M4 15h2v1h-2M8 15h2v1h-2M6 14h2v1h-2"/>
    <path fill="${t.accent}" d="M3 2h2v3h-2M9 2h2v3h-2M11 12h2v1h-2M12 11h1v1h-1"/>
    <path fill="${t.accentSoft}" d="M4 2h1v2h-1M9 2h1v2h-1"/>
    <path fill="${t.dogFill}" d="M5 3h4v2h-4M3 5h8v4h-8M4 9h6v1h-6M4 11h6v3h-6M4 14h2v1h-2M8 14h2v1h-2"/>
    <path fill="${t.dogShade}" d="M4 12h1v2h-1M9 12h1v2h-1M5 13h4v1h-4"/>
    <path fill="${t.dogOutline}" d="M5 6h1v1h-1M8 6h1v1h-1M6 7h2v1h-2"/>
    <path fill="${t.dogCheek}" d="M4 7h1v1h-1M9 7h1v1h-1"/>
    <path fill="${t.accent}" d="M4 10h6v1h-6"/>
  </g>`;
}

function pixelFlowerSvg(t, x, y, scale) {
  return `<g transform="translate(${x} ${y}) scale(${scale})" shape-rendering="crispEdges">
    <rect x="2" y="0" width="1" height="1" fill="${t.accentSoft}"/>
    <rect x="1" y="1" width="1" height="1" fill="${t.accentSoft}"/>
    <rect x="3" y="1" width="1" height="1" fill="${t.accentSoft}"/>
    <rect x="2" y="2" width="1" height="1" fill="${t.accentSoft}"/>
    <rect x="2" y="1" width="1" height="1" fill="${t.flowerCenter}"/>
    <rect x="2" y="3" width="1" height="3" fill="${t.flowerStem}"/>
  </g>`;
}

function renderHero(mode) {
  const t = THEMES[mode];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="226" viewBox="0 0 900 226" role="img" aria-label="${esc(CONFIG.name)} — ${esc(CONFIG.taglineZh)} ${esc(CONFIG.taglineEn)}">
  <title>${esc(CONFIG.name)} — ${esc(CONFIG.taglineZh)}</title>
  <style>
    @keyframes dotPulse { 0%,100% { opacity: 1; } 50% { opacity: .4; } }
    @keyframes spinSlow { to { transform: rotate(360deg); } }
    @keyframes cloudDrift { 0%,100% { transform: translateX(0); } 50% { transform: translateX(28px); } }
    @keyframes birdFloat { 0%,100% { transform: translate(0, 0); } 50% { transform: translate(24px, -6px); } }
    @keyframes boatDrift { 0%,100% { transform: translateX(0); } 50% { transform: translateX(26px); } }
    @keyframes boatBob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-1.2px); } }
    @keyframes rippleBreath { 0%,100% { transform: scaleX(1); } 50% { transform: scaleX(.78); } }
    @keyframes starTwinkle { 0%,100% { opacity: .45; } 50% { opacity: 1; } }
    .dot { animation: dotPulse 4.6s ease-in-out infinite; }
    .rays { transform-box: fill-box; transform-origin: center; animation: spinSlow 90s linear infinite; }
    .cloud { animation: cloudDrift 30s ease-in-out infinite; }
    .birds { animation: birdFloat 42s ease-in-out infinite; }
    .boat { animation: boatDrift 56s ease-in-out infinite; }
    .bob { animation: boatBob 3.6s ease-in-out infinite; }
    .rp { transform-box: fill-box; transform-origin: center; animation: rippleBreath 5s ease-in-out infinite; }
    .tw { animation: starTwinkle 3.8s ease-in-out infinite; }
    @media (prefers-reduced-motion: reduce) {
      .dot,.rays,.cloud,.birds,.boat,.bob,.rp,.tw { animation: none; }
    }
  </style>

  <clipPath id="above-hz-${mode}"><rect x="0" y="0" width="900" height="190"/></clipPath>

  <!-- Subtle sky scene -->
  <g class="cloud" fill="${t.accent}" opacity="${mode === 'dark' ? '0.26' : '0.14'}">
    <rect x="478" y="38" width="16" height="4"/>
    <rect x="470" y="42" width="32" height="4"/>
    <rect x="466" y="46" width="42" height="4"/>
  </g>
  <g class="cloud" style="animation-delay:-12s" fill="${t.accent}" opacity="${mode === 'dark' ? '0.22' : '0.12'}">
    <rect x="692" y="24" width="14" height="3"/>
    <rect x="686" y="27" width="26" height="3"/>
    <rect x="682" y="30" width="34" height="3"/>
  </g>
  <g class="birds" fill="none" stroke="${t.accent}" stroke-width="1.2" stroke-linecap="round" opacity="${mode === 'dark' ? '0.72' : '0.52'}">
    <path d="M562 82 q3.5 -3.5 7 0 q3.5 -3.5 7 0"/>
    <path d="M584 94 q2.5 -2.8 5 0 q2.5 -2.8 5 0"/>
  </g>

  <!-- Rising sun on horizon -->
  <g clip-path="url(#above-hz-${mode})">
    <circle class="rays" cx="585" cy="190" r="42" fill="none" stroke="${t.accent}" stroke-width="1.4" stroke-linecap="round" stroke-dasharray="1.5 10" opacity="${mode === 'dark' ? '0.7' : '0.5'}"/>
    <circle cx="585" cy="190" r="30" fill="${t.accent}" opacity="${mode === 'dark' ? '0.14' : '0.06'}"/>
    <path d="M555 190 a30 30 0 0 1 60 0" fill="none" stroke="${t.accent}" stroke-width="1.5" opacity="${mode === 'dark' ? '0.82' : '0.62'}"/>
  </g>

  <!-- Tiny pixel boat -->
  <g transform="translate(442 190)">
    <g class="boat"><g class="bob" fill="${t.accent}" opacity="${mode === 'dark' ? '0.75' : '0.55'}" shape-rendering="crispEdges">
      <rect x="4" y="-10" width="2" height="2"/>
      <rect x="2" y="-8" width="4" height="2"/>
      <rect x="0" y="-6" width="6" height="2"/>
      <rect x="0" y="-4" width="10" height="2"/>
      <rect x="2" y="-2" width="6" height="2"/>
    </g></g>
  </g>

  <!-- Hairline horizon -->
  <line x1="0" y1="190" x2="900" y2="190" stroke="${t.rule}" stroke-width="1.15"/>
  <g class="rp" stroke="${t.accent}" stroke-width="1.15" stroke-linecap="round" opacity="${mode === 'dark' ? '0.48' : '0.28'}">
    <line x1="567" y1="200" x2="603" y2="200"/>
    <line x1="575" y1="207" x2="595" y2="207"/>
  </g>

  <!-- Pixel puppy & blossom on right horizon -->
  ${pixelPuppySvg(t, 780, 148, 2.65)}
  ${pixelFlowerSvg(t, 826, 177, 2.1)}

  <!-- Editorial Masthead (Left) -->
  <text x="2" y="64" font-family="${SERIF}" font-size="56" font-style="italic" fill="${t.ink}" letter-spacing="-0.8">${esc(CONFIG.name)}<tspan class="dot" font-style="normal" fill="${t.accent}">.</tspan></text>
  <text x="4" y="102" font-family="${KAITI}" font-size="16.5" fill="${t.body}" letter-spacing="0.4">${esc(CONFIG.taglineZh)}</text>
  <text x="4" y="124" font-family="${SERIF}" font-size="13.5" font-style="italic" fill="${t.muted}">${esc(CONFIG.taglineEn)}</text>

  <!-- Live stats whisper -->
  <g transform="translate(4 148)">
    <path class="tw" transform="translate(0 1) scale(0.95)" fill="${t.accent}" d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Zm0 2.445L6.615 5.5a.75.75 0 0 1-.564.41l-3.097.45 2.24 2.184a.75.75 0 0 1 .216.664l-.528 3.084 2.769-1.456a.75.75 0 0 1 .698 0l2.77 1.456-.53-3.084a.75.75 0 0 1 .216-.664l2.24-2.183-3.096-.45a.75.75 0 0 1-.564-.41L8 2.694Z"/>
    <text x="22" y="14" font-family="${SERIF}" font-size="15.5" fill="${t.ink}">${esc(CONFIG.starsTotal)}<tspan font-size="12.5" font-style="italic" fill="${t.muted}">  stars on GitHub</tspan><tspan fill="${t.dot}">   ·   </tspan><tspan fill="${t.ink}">${esc(CONFIG.followers)}</tspan><tspan font-size="12.5" font-style="italic" fill="${t.muted}">  followers</tspan><tspan fill="${t.dot}">   ·   </tspan><tspan font-size="12.5" font-style="italic" fill="${t.muted}">@gouzikit</tspan></text>
  </g>
</svg>`;
}

function renderLabel(mode, zh, en, lineStart = 215) {
  const t = THEMES[mode];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="36" viewBox="0 0 900 36" role="img" aria-label="${esc(zh)} · ${esc(en)}">
  <text x="2" y="23" font-family="${KAITI}" font-size="13.5" fill="${t.muted}" letter-spacing="0.8">${esc(zh)}<tspan fill="${t.dot}">  ·  </tspan><tspan font-family="${SERIF}" font-style="italic" letter-spacing="0.3">${esc(en)}</tspan></text>
  <line x1="${lineStart}" y1="19" x2="900" y2="19" stroke="${t.rule}" stroke-width="1"/>
</svg>`;
}

function renderWork(mode, w) {
  const t = THEMES[mode];
  const titleText = w.cn ? `${esc(w.title)}<tspan font-family="${KAITI}" font-size="16" fill="${t.muted}">  ${esc(w.cn)}</tspan>` : esc(w.title);
  const dotStart = w.cn ? 148 : 194;
  const rightTextLen = String(w.stars).length * 7.8 + 28 + String(w.meta).length * 6.5;
  const dotEnd = Math.min(760, Math.max(dotStart + 40, Math.round(898 - rightTextLen - 16)));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="84" viewBox="0 0 900 84" role="img" aria-label="${esc(w.title)}: ${esc(w.descZh)}">
  <text x="2" y="27" font-family="${SERIF}" font-size="15" font-style="italic" fill="${t.accent}">${esc(w.roman)}</text>
  <text x="34" y="28" font-family="${SERIF}" font-size="20.5" fill="${t.ink}" letter-spacing="-0.2">${titleText}</text>
  <line x1="${dotStart}" y1="24" x2="${dotEnd}" y2="24" stroke="${t.dot}" stroke-width="1.2" stroke-dasharray="1.5 6" stroke-linecap="round"/>
  <text x="898" y="27" text-anchor="end" font-family="${SERIF}" font-size="14" fill="${t.ink}">${esc(w.stars)} <tspan fill="${t.accent}">☆</tspan><tspan fill="${t.dot}">  ·  </tspan><tspan font-size="12.5" font-style="italic" fill="${t.muted}">${esc(w.meta)}</tspan></text>
  <text x="34" y="53" font-family="${SANS_ZH}" font-size="13.5" fill="${t.body}">${esc(w.descZh)}</text>
  <text x="34" y="73" font-family="${SERIF}" font-size="12.5" font-style="italic" fill="${t.muted}">${esc(w.descEn)}</text>
</svg>`;
}

function renderFooter(mode) {
  const t = THEMES[mode];
  const glow = mode === 'dark'
    ? `<defs><radialGradient id="ft-glow" cx="50%" cy="46%" r="36%"><stop offset="0%" stop-color="#8BA8FF" stop-opacity="0.14"/><stop offset="100%" stop-color="#8BA8FF" stop-opacity="0"/></radialGradient></defs><rect x="180" y="10" width="540" height="110" fill="url(#ft-glow)"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="126" viewBox="0 0 900 126" role="img" aria-label="${esc(CONFIG.mottoZh)}">
  ${glow}
  <line x1="0" y1="8" x2="900" y2="8" stroke="${t.rule}" stroke-width="1"/>
  ${pixelPuppySvg(t, 434, 18, 2.2)}
  <g stroke="${t.accent}" stroke-width="1.1" stroke-linecap="round" opacity="${mode === 'dark' ? '0.52' : '0.32'}">
    <line x1="436" y1="58" x2="464" y2="58"/>
    <line x1="442" y1="63" x2="458" y2="63"/>
  </g>
  ${pixelFlowerSvg(t, 282, 74, 1.9)}
  ${pixelFlowerSvg(t, 608, 74, 1.9)}
  <text x="450" y="88" text-anchor="middle" font-family="${KAITI}" font-size="15.5" fill="${mode === 'dark' ? t.ink : t.body}" letter-spacing="1.2">${esc(CONFIG.mottoZh)}</text>
  <text x="450" y="114" text-anchor="middle" font-family="${SERIF}" font-size="10.5" fill="${mode === 'dark' ? t.muted : t.faint}" letter-spacing="2.8">${esc(CONFIG.colophon)}</text>
</svg>`;
}

function renderChip(mode, label, accentDot = true) {
  const t = THEMES[mode];
  // Estimate width cleanly for mixed ASCII + CJK
  let units = 0;
  for (const ch of label) units += /[\u4e00-\u9fff]/.test(ch) ? 12.6 : 6.3;
  const padL = accentDot ? 22 : 12;
  const w = Math.ceil(padL + units + 14);
  const bg = mode === 'dark' ? '#161E2B' : '#F6F8FC';
  const stroke = mode === 'dark' ? '#36445A' : '#DCE3F0';
  const dot = accentDot ? `<circle cx="12" cy="14" r="2.6" fill="${t.accent}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="28" viewBox="0 0 ${w} 28" role="img" aria-label="${esc(label)}">
  <rect x="0.75" y="0.75" width="${w - 1.5}" height="26.5" rx="13.25" fill="${bg}" stroke="${stroke}" stroke-width="1"/>
  ${dot}
  <text x="${padL}" y="18" font-family="${SANS_ZH}" font-size="12" fill="${mode === 'dark' ? t.ink : t.body}">${esc(label)}</text>
</svg>`;
}

const CHIPS = [
  { id: 'playground', label: '30s 在线体检台', url: 'https://gouzikit.github.io/claude-defender/' },
  { id: 'sandbox', label: '工作区沙箱指南', url: 'https://github.com/gouzikit/claude-defender/blob/main/skills/claude-defender/references/workspace-sandbox-guide.md' },
  { id: 'whitelist', label: '白名单专线与分流', url: 'https://github.com/gouzikit/claude-defender/blob/main/skills/claude-defender/references/hybrid-whitelist-and-speed.md' },
  { id: 'x', label: 'X · @gouzikit', url: 'https://x.com/gouzikit' },
  { id: 'skill', label: 'npx skills add gouzikit/claude-defender', url: 'https://github.com/gouzikit/claude-defender#quick-start' },
];

if (LIVE) {
  await hydrateLiveStats();
}

const rev = {};
const writeAsset = (file, content) => {
  fs.writeFileSync(path.join(ASSETS, file), content, 'utf8');
  rev[file] = crypto.createHash('sha256').update(content).digest('hex').slice(0, 8);
};
const srcOf = (file) => `./assets/${file}?v=${rev[file]}`;

for (const mode of ['light', 'dark']) {
  writeAsset(`editorial-hero-${mode}.svg`, renderHero(mode));
  writeAsset(`label-works-${mode}.svg`, renderLabel(mode, '一些作品', 'some of my work', 214));
  writeAsset(`label-notes-${mode}.svg`, renderLabel(mode, '快速入口', 'quick links', 176));
  for (const w of CONFIG.works) {
    writeAsset(`work-${w.id}-${mode}.svg`, renderWork(mode, w));
  }
  for (const c of CHIPS) {
    writeAsset(`chip-${c.id}-${mode}.svg`, renderChip(mode, c.label, true));
  }
  writeAsset(`footer-${mode}.svg`, renderFooter(mode));
}

const chipsHtml = CHIPS.map(
  (c) =>
    `  <a href="${c.url}"><picture><source media="(prefers-color-scheme: dark)" srcset="${srcOf(`chip-${c.id}-dark.svg`)}" /><img src="${srcOf(`chip-${c.id}-light.svg`)}" alt="${esc(c.label)}" height="28" /></picture></a>`,
).join('\n');

const readme = `<!-- Generated by scripts/render.mjs -->

<p>
  <a href="https://github.com/gouzikit">
    <img src="./assets/portrait-watercolor.jpg" alt="Gouzi — A little puppy watching the sea in soft watercolor" width="100%" />
  </a>
</p>

<p>
  <a href="https://x.com/gouzikit">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="${srcOf('editorial-hero-dark.svg')}" />
      <source media="(prefers-color-scheme: light)" srcset="${srcOf('editorial-hero-light.svg')}" />
      <img src="${srcOf('editorial-hero-light.svg')}" alt="Gouzi — 试图用 AI 搓点真正好用的零废话工具" width="100%" />
    </picture>
  </a>
</p>

<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="${srcOf('label-works-dark.svg')}" />
    <source media="(prefers-color-scheme: light)" srcset="${srcOf('label-works-light.svg')}" />
    <img src="${srcOf('label-works-light.svg')}" alt="一些作品 · some of my work" width="100%" />
  </picture>
  <a href="https://github.com/gouzikit/claude-defender">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="${srcOf('work-defender-dark.svg')}" />
      <source media="(prefers-color-scheme: light)" srcset="${srcOf('work-defender-light.svg')}" />
      <img src="${srcOf('work-defender-light.svg')}" alt="claude-defender — Claude Code 多账号防封隔离、IPv4 守卫与工作区沙箱" width="100%" />
    </picture>
  </a>
  <a href="https://github.com/gouzikit/loop">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="${srcOf('work-loop-dark.svg')}" />
      <source media="(prefers-color-scheme: light)" srcset="${srcOf('work-loop-light.svg')}" />
      <img src="${srcOf('work-loop-light.svg')}" alt="loop 回环 — 轻量桌面 AI 编程工作台，免 Git 秒级存底回滚与手机加密接力" width="100%" />
    </picture>
  </a>
</p>

<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="${srcOf('label-notes-dark.svg')}" />
    <source media="(prefers-color-scheme: light)" srcset="${srcOf('label-notes-light.svg')}" />
    <img src="${srcOf('label-notes-light.svg')}" alt="快速入口 · quick links" width="100%" />
  </picture>
</p>

<p>
${chipsHtml}
</p>

<p>
  <a href="https://github.com/gouzikit">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="${srcOf('footer-dark.svg')}" />
      <source media="(prefers-color-scheme: light)" srcset="${srcOf('footer-light.svg')}" />
      <img src="${srcOf('footer-light.svg')}" alt="每一款工具，都从真实踩坑里长出来。— GouziKit" width="100%" />
    </picture>
  </a>
</p>
`;

fs.writeFileSync(path.join(ROOT, 'README.md'), readme, 'utf8');
console.log('Rendered editorial assets and README.md successfully.');
