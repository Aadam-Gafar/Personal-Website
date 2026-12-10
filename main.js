// ── config ────────────────────────────────────────────────────────────────────
// Add a project: { name, description, languages?: [], url? }
// url: where the card's title links (repo, website, demo); the title gets ↗

const PROJECTS = [
    {
        name: 'Weight Forecasting Pipeline',
        description: 'Weight forecasting pipeline for athletes using daily nutrition data. Predicts weight trajectory from MacroFactor exports to support controlled weight cuts for combat sports.',
        languages: ['Jupyter Notebook'],
        url: 'https://github.com/Aadam-Gafar/Weight-Forecasting-Pipeline',
    },
    {
        name: 'Mono: a distraction-free video library',
        description: `A desktop app for browsing and watching videos on your computer. Turns your folders into a searchable, streaming-style library without any data leaving your machine.`,
        languages: ['HTML', 'CSS', 'JavaScript', 'Rust'],
        url: 'https://monoapp.uk',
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
const PROMPT_DROP_DURATION = 400;
const PROMPT_DROP_EASING = 'steps(8, end)';
const FLOW_INTERVAL = 24;
const FLOW_ROWS_PER_FRAME = 4;
const FLOW_EDGE_ROWS = 6;
const DECODE_INTERVAL = 16;
const DECODE_CHARS_PER_FRAME = 2;
const MATRIX_GLITCH_SYMBOLS = '@#%&$WM8B';
const MATRIX_ART_FILE = 'face.txt';
// idle signal noise on the portrait; [min, max] pairs are picked from at random
const NOISE_IDLE = [2500, 5000];   // ms between bursts
const NOISE_FRAMES = 4;            // stepped frames per burst
const NOISE_INTERVAL = 40;         // ms per frame
const NOISE_BAND = [1, 5];         // rows that slip together
const NOISE_SLIP = [1, 5];        // columns the band slips by, either way
const NOISE_RUN = [10, 50];        // columns in a corrupted run
const NOISE_CORRUPT_CHANCE = .5;   // per row, per frame

// ── helpers ───────────────────────────────────────────────────────────────────

const randInt = ([min, max]) => min + Math.floor(Math.random() * (max - min + 1));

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

        const start = () => flowInPortrait(rowEls, rows, () => noisePortrait(portrait, rowEls, rows));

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
// rows entering or leaving the edge zone. done runs once the art is printed;
// with reduced motion the art appears at once and done never runs.
function flowInPortrait(rowEls, rows, done) {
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

        if (edge >= rows.length) {
            done();
            return;
        }

        for (let i = edge; i < Math.min(edge + FLOW_EDGE_ROWS, rows.length); i++) {
            rowEls[i].classList.add('matrix-glitch');
            rowEls[i].textContent = scrambleRow(rows[i]);
        }

        edge += FLOW_ROWS_PER_FRAME;
        window.setTimeout(step, FLOW_INTERVAL);
    };

    step();
}

// moves a row sideways by whole columns (right when positive), keeping its length
const slipRow = (row, cols) => cols > 0
    ? ' '.repeat(cols) + row.slice(0, -cols)
    : row.slice(-cols) + ' '.repeat(-cols);

// scrambles one run of a row's characters, like a corrupted packet
function corruptRow(row) {
    const length = randInt(NOISE_RUN);
    const start = randInt([0, Math.max(row.length - length, 0)]);
    return row.slice(0, start) + scrambleRow(row.slice(start, start + length)) + row.slice(start + length);
}

// idle signal noise once the art is printed: every few seconds a band of rows
// slips sideways by whole columns and some of its rows corrupt, for a few
// stepped frames, then it snaps back. Bursts stay in the rows above the hero
// text so the headline never sits on moving art, and skip while the tab is
// hidden or the portrait is off screen.
function noisePortrait(portrait, rowEls, rows) {
    const text = document.querySelector('.hero-text');
    let onScreen = true;
    new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; }).observe(portrait);

    const burst = () => {
        const rowHeight = rowEls[0].getBoundingClientRect().height;
        const clear = text
            ? Math.floor((text.getBoundingClientRect().top - portrait.getBoundingClientRect().top) / rowHeight)
            : rows.length;
        const size = randInt(NOISE_BAND);
        if (clear < size) {
            schedule();
            return;
        }

        const first = randInt([0, Math.min(clear, rows.length) - size]);
        const band = rowEls.slice(first, first + size);
        let frame = 0;

        const step = () => {
            if (frame === NOISE_FRAMES) {
                band.forEach((el, i) => { el.textContent = rows[first + i]; });
                schedule();
                return;
            }

            const slip = randInt(NOISE_SLIP) * (Math.random() < .5 ? -1 : 1);
            band.forEach((el, i) => {
                const row = rows[first + i];
                el.textContent = slipRow(Math.random() < NOISE_CORRUPT_CHANCE ? corruptRow(row) : row, slip);
            });

            frame += 1;
            window.setTimeout(step, NOISE_INTERVAL);
        };

        step();
    };

    const schedule = () => window.setTimeout(
        () => (document.hidden || !onScreen ? schedule() : burst()),
        randInt(NOISE_IDLE)
    );

    schedule();
}

// ── projects ──────────────────────────────────────────────────────────────────

function buildCard(p) {
    const title = p.url
        ? `<a href="${p.url}" target="_blank" rel="noopener">${p.name} ↗</a>`
        : p.name;
    const langs = (p.languages || []).map(lang => {
        const dot = LANG_COLORS[lang] ? `<span class="lang-dot" style="background:${LANG_COLORS[lang]}"></span>` : '';
        return `<span class="meta-item">${dot} ${lang}</span>`;
    }).join('');
    return `<article class="card">
    <h3>${title}</h3>
    ${p.description ? `<p class="card-desc">${p.description}</p>` : ''}
    ${langs ? `<div class="card-footer meta">${langs}</div>` : ''}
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

    // the prompt types in the hero's top-left corner; on reveal the layout
    // moves it onto the headline, and it animates down from where it was
    const prompt = document.querySelector('.prompt');
    const reveal = () => {
        const before = prompt?.getBoundingClientRect().top;
        root.classList.remove('booting');
        const after = prompt?.getBoundingClientRect().top;
        prompt?.animate(
            [{ transform: `translateY(${before - after}px)` }, { transform: 'none' }],
            { duration: PROMPT_DROP_DURATION, easing: PROMPT_DROP_EASING }
        );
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
