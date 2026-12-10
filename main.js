// ── config ────────────────────────────────────────────────────────────────────
// Add a project: { name, description, languages?: [], url? }
// url: where the card's title links (repo, website, demo); the title gets ↗

const PROJECTS = [
    {
        name: 'Weight Forecasting Pipeline',
        description: 'A statistical model that uses imported nutritional data to help coaches and athletes navigate weight cuts safely.',
        languages: ['Jupyter Notebook'],
        url: 'https://github.com/Aadam-Gafar/Weight-Forecasting-Pipeline',
    },
    {
        name: 'Mono, Your Private Cinema',
        description: 'Every video on your PC, in one place. No sign-up. No ads. No internet required. Available on the Microsoft Store.',
        languages: ['HTML', 'CSS', 'JavaScript', 'Rust'],
        url: 'https://monoapp.uk',
    },
];

// ── constants ─────────────────────────────────────────────────────────────────

const FONT_WAIT = 1000;            // most ms the boot waits for the fonts
const BOOT_START_DELAY = 180;      // ms the cursor blinks before the prompt types
const TYPE_SPEED = 24;             // ms per character the hero prompt types
const BOOT_ENTER_DELAY = 1000;     // ms the cursor blinks before enter
const ART_WAIT = 2000;             // most ms past that the boot waits for the portrait art
const PROMPT_DROP_DURATION = 400;
const PROMPT_DROP_EASING = 'steps(8, end)';
// switching to a shorter tab panel: how the page eases down to its new
// height. No quicker than the browser's smooth scroll, so the scroll leads
const PANEL_SHRINK_DURATION = 500;
const PANEL_SHRINK_EASING = 'ease-in-out';
// print-ins: rows printed per frame, rows in the scrambled edge, ms per frame.
// Section text prints a line at a time, at about the portrait's speed on screen
const PORTRAIT_FLOW = { rowsPerFrame: 4, edgeRows: 6, interval: 24 };
const TEXT_FLOW = { rowsPerFrame: 1, edgeRows: 2, interval: 48 };
const DECODE_INTERVAL = 16;
const DECODE_CHARS_PER_FRAME = 2;
const MATRIX_GLITCH_SYMBOLS = '@#%&$WM8B';
const MATRIX_ART_FILE = 'face.txt';
// idle signal noise on the portrait; [min, max] pairs are picked from at random
const NOISE_IDLE = [1000, 5000];   // ms between bursts
const NOISE_FRAMES = 4;            // stepped frames per burst
const NOISE_INTERVAL = 40;         // ms per frame
const NOISE_BAND = [1, 5];         // rows that slip together
const NOISE_SLIP = [1, 5];        // columns the band slips by, either way
const NOISE_RUN = [10, 50];        // columns in a corrupted run
const NOISE_CORRUPT_CHANCE = .5;   // per row, per frame

// ── helpers ───────────────────────────────────────────────────────────────────

const randInt = ([min, max]) => min + Math.floor(Math.random() * (max - min + 1));

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const sleep = ms => new Promise(resolve => window.setTimeout(resolve, ms));

// a promise's value, or null if it takes longer than ms
const within = (promise, ms) => Promise.race([promise, sleep(ms).then(() => null)]);

// types text into an element one character at a time, then calls done
function typeInto(el, text, done) {
    let typed = 0;

    const step = () => {
        typed += 1;
        el.textContent = text.slice(0, typed);
        if (typed < text.length) {
            window.setTimeout(step, TYPE_SPEED);
        } else {
            done();
        }
    };

    window.setTimeout(step, TYPE_SPEED);
}

// resolves an element's text left to right from scrambled glitch characters
function decodeText(el) {
    if (!el || prefersReducedMotion()) return;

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

// ── portrait ──────────────────────────────────────────────────────────────────
// The portrait is ~28k characters. It renders as one element per row so
// every animation frame touches only the few affected rows instead of
// re-parsing the whole artwork into DOM. CSS does all the sizing from the
// column count (see #matrix-portrait); rows start blank and keep their
// height, so the layout is final before the print-in starts.

async function fetchMatrixArt(file) {
    const r = await fetch(file, { cache: 'force-cache' });
    return r.ok ? (await r.text()).replace(/\r\n?/g, '\n') : '';
}

// the art as rows, trimmed to the drawing; null if it's missing or fails to load
async function loadArt() {
    try {
        const rows = cropToInk((await fetchMatrixArt(MATRIX_ART_FILE)).split('\n'));
        return rows.length ? rows : null;
    } catch {
        return null;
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

// fills the portrait with one blank element per art row and returns them;
// with no art the portrait is removed, and it returns null
function buildPortrait(portrait, rows) {
    if (!rows) {
        portrait.remove();
        return null;
    }

    portrait.style.setProperty('--cols', Math.max(...rows.map(row => row.length)));
    const rowEls = rows.map(() => {
        const el = document.createElement('span');
        el.className = 'ascii-row';
        return el;
    });
    portrait.append(...rowEls);
    return rowEls;
}

// without the boot: the art appears as soon as it loads, then idles
async function showPortrait(art) {
    const portrait = document.getElementById('matrix-portrait');
    const rows = await art;
    const rowEls = buildPortrait(portrait, rows);
    if (!rowEls) return;

    rowEls.forEach((el, i) => { el.textContent = rows[i]; });
    if (!prefersReducedMotion()) noisePortrait(portrait, rowEls, rows);
}

const scrambleRow = row => [...row].map(char =>
    /\S/.test(char)
        ? MATRIX_GLITCH_SYMBOLS[Math.floor(Math.random() * MATRIX_GLITCH_SYMBOLS.length)]
        : char
).join('');

// the print-in, for the portrait and section text: a scrambled leading edge
// sweeps down, resolving into the final text row by row. A row is a list of
// [element, text] cells, blank or .unprinted until the edge reaches them.
// Each frame writes only the rows entering or leaving the edge zone; done
// runs once everything is printed. reach(i) runs while row i is in the
// edge, for anything that appears with that row (the cards' boxes).
// Returns a function that stops the print where it is.
function flowIn(rows, { rowsPerFrame, edgeRows, interval }, done, reach = () => {}) {
    const print = (row, scrambled) => row.forEach(([el, text]) => {
        el.classList.remove('unprinted');
        el.classList.toggle('matrix-glitch', scrambled);
        el.textContent = scrambled ? scrambleRow(text) : text;
    });
    let edge = 0;
    let stopped = false;

    const step = () => {
        if (stopped) return;

        for (let i = Math.max(edge - rowsPerFrame, 0); i < Math.min(edge, rows.length); i++) {
            print(rows[i], false);
        }

        if (edge >= rows.length) {
            done();
            return;
        }

        for (let i = edge; i < Math.min(edge + edgeRows, rows.length); i++) {
            print(rows[i], true);
            reach(i);
        }

        edge += rowsPerFrame;
        window.setTimeout(step, interval);
    };

    step();
    return () => { stopped = true; };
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
    const langs = (p.languages || []).map(lang => `<span>${lang}</span>`).join('');
    return `<article class="card">
    <h3>${title}</h3>
    ${p.description ? `<p class="card-desc">${p.description}</p>` : ''}
    ${langs ? `<div class="card-footer meta">${langs}</div>` : ''}
  </article>`;
}

function initProjects() {
    document.getElementById('projects').innerHTML = PROJECTS.map(buildCard).join('');
}

// ── tabs ──────────────────────────────────────────────────────────────────────

// One panel is always open, the first tab's (projects) to start: a tab
// switches to its panel, and the open tab does nothing. The arrow keys
// move between the tabs, as in any tab list; only the open tab is in the
// tab order. Panels are hidden here rather than in the HTML, so without JS
// all of them show. Switching prints the new panel in, or with reduced
// motion shows it at once. Returns the open tab, which the boot prints in
function initTabs() {
    const motion = !prefersReducedMotion();
    const row = document.querySelector('.tabs');
    const section = row.closest('section');

    const tabs = [...document.querySelectorAll('.tab')].map(button => {
        const panel = document.getElementById(button.getAttribute('aria-controls'));
        const tab = { button, panel, stop: () => {} };
        if (motion) Object.assign(tab, printable(panel));
        return tab;
    });

    const setOpen = open => tabs.forEach(tab => {
        tab.button.setAttribute('aria-selected', tab === open);
        tab.button.tabIndex = tab === open ? 0 : -1;
        tab.panel.hidden = tab !== open;
    });

    // swaps the open panel without the page jumping. A shorter panel
    // shortens the page, and if that leaves you scrolled past its new end,
    // the browser pulls the scroll back in: all at once, that's a jump. So
    // the section holds the height it shows while the panels swap, then
    // eases down to its new one, and the page slides instead. A taller
    // panel lengthens the page at once, which moves nothing. Returns how
    // far the page has still to shrink
    let shrinking = null;
    const swapTo = tab => {
        const from = section.getBoundingClientRect().height;   // mid-shrink, where it's got to
        section.style.height = `${from}px`;
        shrinking?.cancel();
        setOpen(tab);
        // the height the content sets, measured while the section is held:
        // down to the panel's bottom, plus the section's bottom padding
        const to = tab.panel.getBoundingClientRect().bottom - section.getBoundingClientRect().top
            + parseFloat(getComputedStyle(section).paddingBottom);
        if (to < from) {
            shrinking = section.animate(
                { height: [`${from}px`, `${to}px`] },
                { duration: PANEL_SHRINK_DURATION, easing: PANEL_SHRINK_EASING }
            );
        }
        section.style.height = '';
        return Math.max(from - to, 0);
    };

    // switching scrolls the page so the tab row is at the top of the
    // screen: the panel is right below it to read, and the other tabs stay
    // in reach. Below a short panel there isn't a screen of page for that,
    // so the scroll stops where the page ends. It's aimed by the page's
    // final height, not the one it shows while it shrinks, so the scroll
    // and the shrink end in the same place. A smooth scroll, so you see
    // where you've gone; with reduced motion the panel swaps and the page
    // jumps there at once
    const switchTo = tab => {
        const open = tabs.find(other => !other.panel.hidden);
        if (tab === open) return;
        open.stop();
        if (!motion) {
            setOpen(tab);
            row.scrollIntoView({ block: 'start' });
            return;
        }
        hideContent(tab);
        const shrink = swapTo(tab);
        const page = document.documentElement;
        const top = Math.min(
            window.scrollY + row.getBoundingClientRect().top - parseFloat(getComputedStyle(row).scrollMarginTop),
            page.scrollHeight - shrink - page.clientHeight
        );
        window.scrollTo({ top, behavior: 'smooth' });
        tab.stop = printContent(tab, () => {});
    };

    tabs.forEach((tab, i) => {
        tab.button.addEventListener('click', () => switchTo(tab));
        tab.button.addEventListener('keydown', e => {
            const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
            if (!step) return;
            const next = tabs[(i + step + tabs.length) % tabs.length];
            next.button.focus();
            switchTo(next);
        });
    });

    setOpen(tabs[0]);
    return tabs[0];
}

// ── text print-ins ────────────────────────────────────────────────────────────
// Section text and cards print in line by line, like the portrait: during
// the boot, and when a tab switches panels.

// the text and cards of an element, ready to print in
const printable = el => ({ cells: splitWords(el), cards: [...el.querySelectorAll('.card')] });

// wraps each word of an element's text in a span, so the print-in can find
// the lines by position, and returns [span, text] cells. The spans stay
// after the print-in: separate spans add up to a hair more width than one
// run of text, so putting the text back would move a line break that sits
// right at the column's edge
function splitWords(el) {
    const nodes = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) nodes.push(walker.currentNode);

    return nodes.flatMap(node => {
        const cells = [];
        node.replaceWith(...node.data.split(/(\s+)/).filter(Boolean).map(part => {
            if (!/\S/.test(part)) return part;
            const word = document.createElement('span');
            word.textContent = part;
            cells.push([word, part]);
            return word;
        }));
        return cells;
    });
}

// content before its print-in: words hidden, cards clipped away entirely
function hideContent({ cells, cards }) {
    cells.forEach(([word, text]) => {
        word.className = 'unprinted';
        word.textContent = text;
    });
    cards.forEach(card => { card.style.clipPath = 'inset(0 0 100% 0)'; });
}

// groups word cells into print-in rows: one row per line on the page
function linesOf(cells) {
    const lines = [];
    let top = -Infinity;
    for (const cell of cells) {
        const y = cell[0].getBoundingClientRect().top;
        if (Math.abs(y - top) > 2) {
            lines.push([]);
            top = y;
        }
        lines.at(-1).push(cell);
    }
    return lines;
}

// how much of a line's card to keep clipped off below that line: none for
// the card's last line, so its bottom padding and border print with it
function boxReveals(lines) {
    return lines.map(([[word]], i) => {
        const card = word.closest('.card');
        if (!card) return null;
        const last = lines[i + 1]?.[0][0].closest('.card') !== card;
        const below = last ? 0 : card.getBoundingClientRect().bottom - word.getBoundingClientRect().bottom;
        return [card, below];
    });
}

// prints the content, the cards' boxes printing down with their text;
// returns a function that stops the print
function printContent(content, done) {
    const lines = linesOf(content.cells);
    const reveals = boxReveals(lines);
    return flowIn(lines, TEXT_FLOW, done, i => {
        if (!reveals[i]) return;
        const [card, below] = reveals[i];
        card.style.clipPath = below ? `inset(0 0 ${below}px 0)` : '';
    });
}

// ── boot ──────────────────────────────────────────────────────────────────────
// The page comes up like a terminal, one step after another: the cursor
// blinks while the fonts load, the prompt types, "enter" drops it onto the
// headline as that decodes in, the portrait prints, the about text prints,
// then the tab buttons glitch in as the open panel prints below them.
//
// The boot owns the page through data-boot on <html>, set inline in <head>
// (see "boot" in style.css). Each animated element is marked data-step in
// the HTML and stays hidden until its step starts, which removes the mark in
// the same moment it sets up the element's starting state, so nothing can
// show before its turn. The boot ends, removing data-boot, once its last
// step has started, or at once on an error, with everything shown. If
// data-boot is gone by the time this script runs (reduced motion, or the 3s
// fallback in <head> gave up waiting for it), the page is already complete
// and is left as it is.

// a step starts: its element leaves the boot's hold
const startStep = el => el.removeAttribute('data-step');

async function boot(openTab, art) {
    const root = document.documentElement;
    root.dataset.boot = 'typing';   // taken over: the fallback in <head> stands down

    try {
        await within(Promise.all([
            document.fonts.load('1em "Kode Mono"'),
            document.fonts.load('1em "Geist Mono"'),
        ]), FONT_WAIT);
        await typePrompt();
        await sleep(BOOT_ENTER_DELAY);

        const portrait = document.getElementById('matrix-portrait');
        const rows = await within(art, ART_WAIT);
        const rowEls = buildPortrait(portrait, rows);
        enter();

        if (rowEls) {
            startStep(portrait);
            await new Promise(done => flowIn(rows.map((row, i) => [[rowEls[i], row]]), PORTRAIT_FLOW, done));
            noisePortrait(portrait, rowEls, rows);
        }

        const about = document.getElementById('about');
        const aboutText = printable(about);
        hideContent(aboutText);
        startStep(about);
        await new Promise(done => printContent(aboutText, done));

        // the boot hands the open panel to the tabs mid-print, so a switch
        // can stop it
        const tabs = document.querySelector('.tabs');
        hideContent(openTab);
        startStep(tabs.closest('section'));
        tabs.querySelectorAll('.tab').forEach(button => decodeText(button));
        openTab.stop = printContent(openTab, () => {});
    } catch (error) {
        showAll();
        throw error;
    } finally {
        delete root.dataset.boot;
    }
}

// the prompt types out after a beat: the cursor is solid while it types,
// blinking either side
function typePrompt() {
    const text = document.querySelector('.prompt > [data-step]');
    const cursor = document.querySelector('.cursor');
    const fullText = text.textContent;
    text.textContent = '';
    startStep(text);

    return new Promise(resolve => window.setTimeout(() => {
        cursor.classList.add('typing');
        typeInto(text, fullText, () => {
            cursor.classList.remove('typing');
            resolve();
        });
    }, BOOT_START_DELAY));
}

// enter ↵: the text block drops from the top of the hero to the bottom, the
// prompt animating down onto the headline, which decodes in
function enter() {
    const prompt = document.querySelector('.prompt');
    const headline = document.querySelector('h1');
    const before = prompt.getBoundingClientRect().top;

    document.documentElement.dataset.boot = 'printing';
    startStep(headline);
    decodeText(headline);

    const after = prompt.getBoundingClientRect().top;
    prompt.animate(
        [{ transform: `translateY(${before - after}px)` }, { transform: 'none' }],
        { duration: PROMPT_DROP_DURATION, easing: PROMPT_DROP_EASING }
    );
}

// after an error mid-boot: whatever the boot was holding back shows as it is
function showAll() {
    document.querySelectorAll('.unprinted').forEach(el => el.classList.remove('unprinted'));
    document.querySelectorAll('.card').forEach(card => { card.style.clipPath = ''; });
}

// ── init ──────────────────────────────────────────────────────────────────────

initProjects();
const openTab = initTabs();
const art = loadArt();   // loads while the prompt types

if (document.documentElement.dataset.boot === 'waiting') {
    boot(openTab, art);
} else {
    showPortrait(art);
}
