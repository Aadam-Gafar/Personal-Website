// ── config ────────────────────────────────────────────────────────────────────
// Add a project: { name, description, languages?: [], links?: [{ label, url }] }
// links[] holds every card link (repos, store URLs, live demos, etc.)

const PROJECTS = [
    {
        name: 'Weight Forecasting Pipeline',
        description: 'Weight forecasting pipeline for athletes using daily nutrition data. Predicts weight trajectory from MacroFactor exports to support controlled weight cuts for combat sports.',
        languages: ['Jupyter Notebook'],
        links: [
            { label: 'github ↗', url: 'https://github.com/Aadam-Gafar/Weight-Forecasting-Pipeline' },
        ],
    },
    {
        name: 'Mono: a distraction-free video library',
        description: `A desktop app for browsing and watching videos on your computer. Turns your folders into a searchable, streaming-style library without any data leaving your machine.`,
        languages: ['HTML', 'CSS', 'JavaScript', 'Rust'],
        links: [
            { label: 'store ↗', url: 'https://apps.microsoft.com/detail/9N6D00VZBLR2?hl=en-us&gl=GB&ocid=pdpshare' },
            { label: 'website ↗', url: 'https://monoapp.uk' }
        ],
    },
];

// ── constants ─────────────────────────────────────────────────────────────────

const LANG_COLORS = {
    Python: '#3572A5', JavaScript: '#f1e05a', HTML: '#e34c26',
    CSS: '#563d7c', TypeScript: '#2b7489', 'Jupyter Notebook': '#DA5B0B',
    Rust: '#dea584',
};

const BOOT_START_DELAY = 180;
const BOOT_TYPE_SPEED = 24;
const BOOT_ENTER_DELAY = 1000;
const FLOW_INTERVAL = 24;
const FLOW_ROWS_PER_FRAME = 4;
const FLOW_EDGE_ROWS = 6;
const DECODE_INTERVAL = 16;
const DECODE_CHARS_PER_FRAME = 2;
const MATRIX_GLITCH_SYMBOLS = '@#%&$WM8B';
const MATRIX_ART_FILE = 'face.txt';

// ── helpers ───────────────────────────────────────────────────────────────────

const link = (href, text, cls) => {
    const attr = cls ? ` class="${cls}"` : '';
    return href
        ? `<a${attr} href="${href}" target="_blank" rel="noopener">${text}</a>`
        : `<span${attr}>${text}</span>`;
};

async function fetchMatrixArt(file) {
    const r = await fetch(file, { cache: 'force-cache' });
    return r.ok ? (await r.text()).replace(/\r\n?/g, '\n') : '';
}

// The portrait is ~28k characters. It renders as one element per row so
// every animation frame touches only the few affected rows instead of
// re-parsing the whole artwork into DOM. CSS does all the sizing from the
// column count (see #matrix-portrait); rows start blank and keep their
// height, so the layout is final before the print-in starts.
async function initMatrixPortrait() {
    const portrait = document.getElementById('matrix-portrait');
    if (!portrait) return;

    try {
        const rows = cropToInk((await fetchMatrixArt(MATRIX_ART_FILE)).split('\n'));
        if (!rows.length) return;

        portrait.style.setProperty('--cols', Math.max(...rows.map(row => row.length)));
        const rowEls = rows.map(() => {
            const el = document.createElement('span');
            el.className = 'ascii-row';
            return el;
        });
        portrait.append(...rowEls);

        const start = () => flowInPortrait(rowEls, rows);

        if (document.documentElement.classList.contains('booting')) {
            window.addEventListener('bootdone', start, { once: true });
        } else {
            start();
        }
    } catch {
        portrait.remove();
    }
}

// trims the blank rows and columns around the art, so its box is the drawing itself
function cropToInk(rows) {
    const inked = rows.map(row => /\S/.test(row));
    const first = inked.indexOf(true);
    if (first < 0) return [];
    const body = rows.slice(first, inked.lastIndexOf(true) + 1);
    const left = Math.min(...body.filter(row => /\S/.test(row)).map(row => row.search(/\S/)));
    const right = Math.max(...body.map(row => row.trimEnd().length));
    return body.map(row => row.slice(left, right));
}

const scrambleRow = row => [...row].map(char =>
    /\S/.test(char)
        ? MATRIX_GLITCH_SYMBOLS[Math.floor(Math.random() * MATRIX_GLITCH_SYMBOLS.length)]
        : char
).join('');

// reveals the art top-to-bottom: a scrambled leading edge sweeps down,
// resolving into the final characters row by row. Each frame writes only the
// rows entering or leaving the edge zone.
function flowInPortrait(rowEls, rows) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        rowEls.forEach((el, i) => { el.textContent = rows[i]; });
        return;
    }

    let edge = 0;

    const step = () => {
        for (let i = Math.max(edge - FLOW_ROWS_PER_FRAME, 0); i < Math.min(edge, rows.length); i++) {
            rowEls[i].classList.remove('matrix-glitch');
            rowEls[i].textContent = rows[i];
        }

        if (edge >= rows.length) return;

        for (let i = edge; i < Math.min(edge + FLOW_EDGE_ROWS, rows.length); i++) {
            rowEls[i].classList.add('matrix-glitch');
            rowEls[i].textContent = scrambleRow(rows[i]);
        }

        edge += FLOW_ROWS_PER_FRAME;
        window.setTimeout(step, FLOW_INTERVAL);
    };

    step();
}

// ── projects ──────────────────────────────────────────────────────────────────

function buildCard(p) {
    const titleUrl = p.links?.[0]?.url;
    const langs = (p.languages || []).map(lang => {
        const dot = LANG_COLORS[lang] ? `<span class="lang-dot" style="background:${LANG_COLORS[lang]}"></span>` : '';
        return `<span class="meta-item">${dot} ${lang}</span>`;
    }).join('');
    return `<article class="card">
    <div class="card-body">
      <div class="card-header">
        <h3>${link(titleUrl, p.name)}</h3>
        <div class="card-links">${(p.links || []).map(l => link(l.url, l.label, 'button')).join('')}</div>
      </div>
      ${p.description ? `<p class="card-desc">${p.description}</p>` : ''}
      ${langs ? `<div class="card-meta detail">${langs}</div>` : ''}
    </div>
  </article>`;
}

function initProjects() {
    document.getElementById('project-grid').innerHTML = PROJECTS.map(buildCard).join('');
}

// ── boot sequence ─────────────────────────────────────────────────────────────
// Types the masthead prompt, "presses enter", then reveals the page by
// dropping html.booting (set inline in <head>; absent for reduced motion).

function initBootSequence() {
    const root = document.documentElement;
    if (!root.classList.contains('booting')) return;

    const reveal = () => {
        root.classList.remove('booting');
        decodeText(document.querySelector('h1'));
        window.dispatchEvent(new Event('bootdone'));
    };
    const cursor = document.querySelector('.cursor');
    const promptText = document.querySelector('.prompt > span')?.firstChild;

    if (!promptText) {
        reveal();
        return;
    }

    const fullText = promptText.textContent;
    let typed = 0;
    promptText.textContent = '';

    const type = () => {
        typed += 1;
        promptText.textContent = fullText.slice(0, typed);

        if (typed < fullText.length) {
            window.setTimeout(type, BOOT_TYPE_SPEED);
        } else {
            cursor?.classList.add('waiting');            // cursor blinks while idle
            window.setTimeout(reveal, BOOT_ENTER_DELAY); // enter ↵
        }
    };

    window.setTimeout(type, BOOT_START_DELAY);
}

// resolves an element's text left to right from scrambled glitch characters
function decodeText(el) {
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const finalText = el.textContent;
    let resolved = 0;

    const step = () => {
        if (resolved >= finalText.length) {
            el.textContent = finalText;
            return;
        }

        el.textContent = [...finalText].map((char, i) =>
            i < resolved || !/\S/.test(char)
                ? char
                : MATRIX_GLITCH_SYMBOLS[Math.floor(Math.random() * MATRIX_GLITCH_SYMBOLS.length)]
        ).join('');

        resolved += DECODE_CHARS_PER_FRAME;
        window.setTimeout(step, DECODE_INTERVAL);
    };

    step();
}

// ── init ──────────────────────────────────────────────────────────────────────

initBootSequence();
initMatrixPortrait();
initProjects();
