import fs from 'node:fs';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';

const cfg = JSON.parse(fs.readFileSync('profile/config.json', 'utf8'));

const statsPath = 'profile/data/github.json';

const stats = fs.existsSync(statsPath)
  ? JSON.parse(fs.readFileSync(statsPath, 'utf8'))
  : {
      sample: true,
      commits: 128,
      pullRequests: 8,
      issues: 5,
      stars: 24,
      repos: 8,
      totalContributions: 320,
      days: [],
      languages: {
        C: 28,
        'C++': 24,
        JavaScript: 20,
        Python: 18,
        HTML: 10
      }
    };

// Dynamically load icons by their official slugs.
const iconBySlug = Object.fromEntries(
  Object.values(simpleIcons)
    .filter(icon => icon && typeof icon === 'object' && icon.slug)
    .map(icon => [icon.slug, icon])
);

const icons = {
  C: iconBySlug.c,
  'C++': iconBySlug.cplusplus,
  JavaScript: iconBySlug.javascript,
  Python: iconBySlug.python,
  HTML: iconBySlug.html5,
  CSS: iconBySlug.css3,
  Arduino: iconBySlug.arduino,
  GitHub: iconBySlug.github,
  Instagram: iconBySlug.instagram,
  LinkedIn: iconBySlug.linkedin
};

const light = {
  bg: '#FBF3EC',
  border: '#EAD3CC',
  text: '#1E0B0C',
  muted: '#7A5E5A',
  empty: '#F1E2DD',
  mid: '#F7C6BF',
  hot: '#F08A80',
  red: '#E1141A',
  deep: '#9A0B10'
};

const dark = {
  bg: '#140A0B',
  border: '#2E1A1C',
  text: '#FBF3EC',
  muted: '#A98F8B',
  empty: '#24100F',
  mid: '#5A0D12',
  hot: '#9A1218',
  red: '#E1141A',
  deep: '#FF5A5E'
};

fs.mkdirSync('profile/cards', { recursive: true });

const esc = s =>
  String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;'
  }[c]));

function svg(w, h, inner, c, anim = true) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <style>
      @keyframes pop {
        0%,8% { opacity:0; transform:scale(.3) }
        35%,88% { opacity:1; transform:scale(1) }
        96%,100% { opacity:0; transform:scale(.3) }
      }
      @keyframes sweep {
        0%,12% { opacity:0; transform:translateX(-100px) }
        35%,85% { opacity:.6; transform:translateX(900px) }
        100% { opacity:0; transform:translateX(1000px) }
      }
      .sq {
        transform-box:fill-box;
        transform-origin:center;
        ${anim ? 'animation:pop 12s ease-in-out infinite;' : ''}
      }
      .sweep { animation:sweep 12s ease-in-out infinite; }
    </style>
  </defs>
  <rect width="100%" height="100%" rx="18" fill="${c.bg}" stroke="${c.border}"/>
  ${inner}
  </svg>`;
}

function squares(x, y, cols, rows, size, gap, c, seed = 1) {
  let out = '';

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const n = (r * cols + col + seed * 17) % 19;

      const fill =
        n < 3 ? c.empty :
        n < 7 ? c.mid :
        n < 12 ? c.hot :
        n < 17 ? c.red :
        c.deep;

      out += `<rect class="sq"
        x="${x + col * (size + gap)}"
        y="${y + r * (size + gap)}"
        width="${size}"
        height="${size}"
        rx="2"
        fill="${fill}"
        style="animation-delay:${((r * cols + col) % 80) * 0.018}s"/>`;
    }
  }

  return out;
}

// Load and pixelate profile photograph.
async function portrait() {
  const input = await sharp('profile/avatar.jpg')
    .rotate()
    .resize(40, 40, {
      fit: 'cover',
      position: 'attention'
    })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  return input;
}

const p = await portrait();

const FONT = {
  P: ['11110','10001','10001','11110','10000','10000','10000'],
  R: ['11110','10001','10001','11110','10100','10010','10001'],
  I: ['11111','00100','00100','00100','00100','00100','11111'],
  Y: ['10001','10001','01010','00100','00100','00100','00100'],
  A: ['01110','10001','10001','11111','10001','10001','10001'],
  N: ['10001','11001','11001','10101','10011','10011','10001'],
  S: ['01111','10000','10000','01110','00001','00001','11110'],
  H: ['10001','10001','10001','11111','10001','10001','10001'],
  U: ['10001','10001','10001','10001','10001','10001','01110'],
  G: ['01110','10001','10000','10111','10001','10001','01110'],
  T: ['11111','00100','00100','00100','00100','00100','00100']
};

function pixelText(text, x, y, size, c) {
  let out = '';

  [...text.toUpperCase()].forEach((ch, i) => {
    const rows = FONT[ch] || FONT.I;

    rows.forEach((row, ry) => {
      [...row].forEach((bit, rx) => {
        if (bit === '1') {
          out += `<rect class="sq"
            x="${x + i * 6 * size + rx * size}"
            y="${y + ry * size}"
            width="${size - 1}"
            height="${size - 1}"
            rx="1"
            fill="${c.red}"
            style="animation-delay:${(i * 35 + ry * 5 + rx) * 0.012}s"/>`;
        }
      });
    });
  });

  return out;
}

// HEADER CARD
function header(c) {
  let pix = '';

  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      const i = (y * 40 + x) * 3;

      const lum =
        p.data[i] * 0.299 +
        p.data[i + 1] * 0.587 +
        p.data[i + 2] * 0.114;

      const red =
        lum > 190 ? c.empty :
        lum > 135 ? c.mid :
        lum > 75 ? c.hot :
        c.red;

      pix += `<rect class="sq"
        x="${40 + x * 5}"
        y="${42 + y * 5}"
        width="4.4"
        height="4.4"
        rx="1"
        fill="${red}"
        opacity="${lum < 35 ? 0.25 : 1}"
        style="animation-delay:${(y * 40 + x) * 0.001}s"/>`;
    }
  }

  const letters = pixelText(cfg.name, 610, 105, 10, c);

  return svg(
    1280,
    420,
    `
    <text x="55" y="35" fill="${c.muted}" font-family="monospace" font-size="16">
      ${esc(cfg.username)} / README.md
    </text>

    ${squares(30, 65, 40, 40, 5, 1, c, 2)}
    ${pix}

    <rect x="570" y="75" width="660" height="260" rx="12"
      fill="${c.bg}" opacity=".82"/>

    ${letters}

    <rect class="sweep" x="260" y="65" width="8" height="270"
      fill="${c.deep}" opacity=".5"/>

    <text x="300" y="250" font-family="monospace"
      font-size="25" fill="${c.text}">
      ${esc(cfg.role)}
    </text>

    <text x="300" y="292" font-family="monospace"
      font-size="20" fill="${c.muted}">
      ■ ${esc(cfg.location)}
    </text>
    `,
    c
  );
}

// ABOUT CARD
function about(c) {
  const rows = cfg.about.map((a, i) => `
    <text x="74" y="${92 + i * 54}" fill="${c.muted}"
      font-family="monospace" font-size="16">
      ${(i + 1).toString(16)}c${(i + 2).toString(16)}b${(i + 3).toString(16)}
    </text>

    <text x="210" y="${92 + i * 54}" fill="${c.text}"
      font-family="monospace" font-size="17">
      ${i === 0 ? '(HEAD → main) ' : ''}${esc(a.message)}
    </text>

    <text x="1190" y="${92 + i * 54}" text-anchor="end"
      fill="${c.muted}" font-family="monospace" font-size="15">
      ${esc(a.date)}
    </text>
  `).join('');

  return svg(
    1280,
    300,
    `
    <text x="38" y="42" fill="${c.red}"
      font-family="monospace" font-size="21">
      ■ about git log --graph
    </text>

    <path d="M52 65 V260" stroke="${c.red}" stroke-width="4"/>

    ${rows}

    ${[0,1,2,3].map(i =>
      `<circle cx="52" cy="${86 + i * 54}" r="8" fill="${c.red}"/>`
    ).join('')}
    `,
    c
  );
}

// TECHNOLOGY STACK CARD
function stack(c) {
  const items = cfg.stack.slice(0, 16);

  let out = `
    <text x="38" y="42" fill="${c.red}"
      font-family="monospace" font-size="21">
      ■ stack ls ~/stack
    </text>
  `;

  items.forEach((name, i) => {
    const x = 30 + (i % 8) * 155;
    const y = 65 + Math.floor(i / 8) * 112;
    const ic = icons[name];

    out += `
      <rect x="${x}" y="${y}" width="140" height="94"
        rx="12" fill="${c.empty}" stroke="${c.border}"/>

      ${
        ic
          ? `<g transform="translate(${x + 48} ${y + 12}) scale(1.8)">
               <path d="${ic.path}" fill="${c.red}"/>
             </g>`
          : `<text x="${x + 70}" y="${y + 48}"
               text-anchor="middle" font-size="30" fill="${c.red}">◆</text>`
      }

      <text x="${x + 70}" y="${y + 76}"
        text-anchor="middle" font-family="monospace"
        font-size="16" fill="${c.text}">
        ${esc(name)}
      </text>
    `;
  });

  return svg(1280, 300, out, c);
}

// GITHUB STATISTICS CARD
function statsCard(c) {
  const labels = [
    ['Commits', stats.commits],
    ['PRs', stats.pullRequests],
    ['Issues', stats.issues],
    ['Stars', stats.stars],
    ['Repos', stats.repos]
  ];

  let out = `
    <text x="28" y="40" fill="${c.red}"
      font-family="monospace" font-size="20">
      ■ github stats${stats.sample ? ' · Sample data' : ''}
    </text>
  `;

  labels.forEach(([n, v], i) => {
    const x = 25 + i * 120;
    const h = Math.max(12, Math.log10(Number(v) + 1) * 45);

    out += `
      <rect x="${x}" y="${130 - h}" width="82"
        height="${h}" rx="5" fill="${c.red}"/>

      <text x="${x + 41}" y="${119 - h}"
        text-anchor="middle" font-family="monospace"
        font-size="20" fill="${c.text}">
        ${v}
      </text>

      <text x="${x + 41}" y="155"
        text-anchor="middle" font-family="monospace"
        font-size="14" fill="${c.muted}">
        ${n}
      </text>
    `;
  });

  return svg(630, 180, out, c);
}

// PROGRAMMING LANGUAGES CARD
// PROGRAMMING LANGUAGES CARD — REAL REPOSITORY DATA
function languages(c) {
  const entries = Object.entries(stats.languages || {})
    .map(([name, value]) => [name, Number(value)])
    .filter(([, value]) => Number.isFinite(value) && value > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const languageColors = {
    JavaScript: '#F1E05A',
    TypeScript: '#3178C6',
    Python: '#3572A5',
    Java: '#B07219',
    'C++': '#F34B7D',
    C: '#555555',
    HTML: '#E34C26',
    CSS: '#563D7C',
    Shell: '#89E051',
    Go: '#00ADD8',
    Rust: '#DEA584',
    PHP: '#4F5D95',
    Ruby: '#701516',
    Dart: '#00B4AB',
    Kotlin: '#A97BFF',
    Swift: '#F05138'
  };

  const colorFor = name => languageColors[name] || c.red;
  const totalShown = entries.reduce((sum, [, value]) => sum + value, 0);
  let barX = 28;

  let out = `
    <text x="25" y="38" fill="${c.red}"
      font-family="monospace" font-size="20">
      ■ repository languages${stats.sample ? ' · Sample data' : ''}
    </text>
  `;

  if (!entries.length || stats.sample) {
    out += `<text x="28" y="105" fill="${c.muted}"
      font-family="monospace" font-size="16">
      Waiting for real GitHub language data
    </text>`;
  } else {
    for (const [name, value] of entries) {
      const width = 570 * value / totalShown;
      out += `<rect x="${barX}" y="57" width="${width}" height="17"
        fill="${colorFor(name)}"/>`;
      barX += width;
    }

    entries.forEach(([name, value], i) => {
      const y = 105 + i * 29;

      out += `
        <rect x="28" y="${y - 12}" width="12" height="12" rx="2"
          fill="${colorFor(name)}"/>
        <text x="50" y="${y}" font-family="monospace"
          font-size="15" fill="${c.text}">${esc(name)}</text>
        <rect x="190" y="${y - 10}" width="300" height="9" rx="4"
          fill="${c.empty}"/>
        <rect x="190" y="${y - 10}" width="${300 * value / 100}" height="9" rx="4"
          fill="${colorFor(name)}"/>
        <text x="575" y="${y}" text-anchor="end"
          font-family="monospace" font-size="15"
          fill="${c.text}">${Number(value.toFixed(1))}%</text>
      `;
    });
  }

  return svg(630, 250, out, c, false);
}

// CONTRIBUTION STREAK CARD
// Calculate consecutive contribution days from GitHub's actual calendar.
function contributionStreaks(days) {
  const ordered = [...(days || [])].sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  if (!ordered.length) return { current: 0, longest: 0 };

  let longest = 0;
  let run = 0;

  for (const day of ordered) {
    if (Number(day.contributionCount) > 0) {
      run++;
      longest = Math.max(longest, run);
    } else {
      run = 0;
    }
  }

  let index = ordered.length - 1;

  if (Number(ordered[index].contributionCount) === 0) {
    index--;
  }

  let current = 0;

  while (index >= 0 && Number(ordered[index].contributionCount) > 0) {
    current++;
    index--;
  }

  return { current, longest };
}

// CONTRIBUTION CALENDAR — REAL GITHUB DATA
function streak(c) {
  const days = [...(stats.days || [])].sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  const streakInfo = contributionStreaks(days);
  const cell = 12;
  const gap = 4;
  const startX = 280;
  const startY = 66;
  let heatmap = '';

  if (days.length) {
    const firstDate = new Date(days[0].date + 'T00:00:00Z');
    const firstSunday = new Date(firstDate);

    firstSunday.setUTCDate(
      firstSunday.getUTCDate() - firstSunday.getUTCDay()
    );

    for (const day of days) {
      const date = new Date(day.date + 'T00:00:00Z');

      const week = Math.floor(
        (date - firstSunday) / (7 * 24 * 60 * 60 * 1000)
      );

      const weekday = date.getUTCDay();
      const count = Number(day.contributionCount) || 0;

      const fill = count === 0 ? c.empty :
        count <= 3 ? c.mid :
        count <= 6 ? c.hot :
        count <= 9 ? c.red : c.deep;

      heatmap += `
        <rect x="${startX + week * (cell + gap)}"
          y="${startY + weekday * (cell + gap)}"
          width="${cell}" height="${cell}" rx="2" fill="${fill}">
          <title>${esc(day.date)}: ${count} contributions</title>
        </rect>`;
    }
  } else {
    heatmap = `<text x="${startX}" y="105" fill="${c.muted}"
      font-family="monospace" font-size="16">
      No contribution calendar data yet
    </text>`;
  }

  return svg(
    1280,
    190,
    `
    <text x="30" y="42" fill="${c.red}"
      font-family="monospace" font-size="21">
      ■ contribution activity${stats.sample ? ' · Sample data' : ''}
    </text>

    <text x="35" y="105" fill="${c.text}"
      font-size="42" font-family="monospace">
      ${Number(stats.totalContributions || 0).toLocaleString()}
    </text>

    <text x="35" y="132" fill="${c.muted}"
      font-family="monospace" font-size="14">
      contributions in the displayed period
    </text>

    <text x="35" y="163" fill="${c.text}"
      font-family="monospace" font-size="14">
      Current streak: ${streakInfo.current} days · Longest: ${streakInfo.longest} days
    </text>

    ${heatmap}
    `,
    c,
    false
  );
}

// PROJECTS CARD
function projects(c) {
  let out = `
    <text x="25" y="35" fill="${c.red}"
      font-family="monospace" font-size="20">
      ■ projects
    </text>
  `;

  cfg.projects.forEach((p, i) => {
    const x = 20 + (i % 2) * 630;
    const y = 55 + Math.floor(i / 2) * 145;

    out += `
      <a href="${esc(p.url)}">
        <rect x="${x}" y="${y}" width="600" height="125"
          rx="14" fill="${c.empty}" stroke="${c.border}"/>

        <text x="${x + 25}" y="${y + 40}"
          font-family="monospace" font-size="21"
          fill="${c.text}">
          ${esc(p.name)}
        </text>

        <text x="${x + 25}" y="${y + 70}"
          font-family="monospace" font-size="15"
          fill="${c.muted}">
          ${esc(p.description.slice(0, 68))}
        </text>

        <text x="${x + 25}" y="${y + 100}"
          font-family="monospace" font-size="14"
          fill="${c.red}">
          ${esc(p.language)} · ${esc(p.tags.join(' / '))}
        </text>
      </a>
    `;
  });

  return svg(1280, 355, out, c, false);
}

// FOOTER CARD
function footer(c) {
  return svg(
    1280,
    90,
    `
    <text x="35" y="50" fill="${c.red}"
      font-family="monospace" font-size="18">
      git push origin main
    </text>

    ${squares(300, 30, 45, 1, 12, 5, c, 9)}

    <text x="930" y="50" fill="${c.text}"
      font-family="monospace" font-size="18">
      Everything up-to-date.
    </text>
    `,
    c
  );
}

// GENERATE ALL CARDS
const cards = {
  header: header,
  about: about,
  stack: stack,
  stats: statsCard,
  languages: languages,
  streak: streak,
  projects: projects,
  footer: footer
};

for (const [name, fn] of Object.entries(cards)) {
  for (const [mode, theme] of [
    ['dark', dark],
    ['light', light]
  ]) {
    fs.writeFileSync(
      `profile/cards/${name}-${mode}.svg`,
      fn(theme)
    );
  }
}

// GENERATE README
const picture = (name, alt) => `
<picture>
  <source
    media="(prefers-color-scheme: dark)"
    srcset="profile/cards/${name}-dark.svg">
  <img
    src="profile/cards/${name}-light.svg"
    alt="${alt}"
    width="100%">
</picture>
`;

const readme = `
<div align="center">

${picture('header', 'Animated pixel portrait and name header')}

</div>

${picture('about', 'Animated about timeline')}

${picture('stack', 'Animated technology stack')}

<table>
<tr>
<td width="50%">
${picture('stats', 'GitHub statistics')}
</td>
<td width="50%">
${picture('languages', 'Programming language grid')}
</td>
</tr>
</table>

${picture('streak', 'Animated contribution calendar and streak')}

${picture('projects', 'Project cards')}

<div align="center">

[Instagram](${cfg.links.instagram}) ·
[GitHub](${cfg.links.github}) ·
[LinkedIn](${cfg.links.linkedin})

</div>

${picture('footer', 'Animated terminal footer')}
`;

fs.writeFileSync('README.md', readme);

console.log(
  'Rendered animated light and dark SVG cards and README.md'
);
