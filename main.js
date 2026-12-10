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

const BOOT_START_DELAY = 180;
const TYPE_SPEED = 24;             // ms per character: the hero prompt and section labels
const BOOT_ENTER_DELAY = 1000;
const PROMPT_DROP_DURATION = 400;
const PROMPT_DROP_EASING = 'steps(8, end)';
// print-ins: rows printed per frame, rows in the scrambled edge, ms per frame.
// Section text prints a line at a time, at about the portrait's speed on screen
const PORTRAIT_FLOW = { rowsPerFrame: 4, edgeRows: 6, interval: 24 };
const TEXT_FLOW = { rowsPerFrame: 1, edgeRows: 2, interval: 48 };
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

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// types text into a text node one character at a time, then calls done
function typeInto(node, text, done) {
    let typed = 0;

    const step = () => {
        typed += 1;
        node.textContent = text.slice(0, typed);
        if (typed < text.length) {
            window.setTimeout(step, TYPE_SPEED);
        } else {
            done();
        }
    };

    window.setTimeout(step, TYPE_SPEED);
}

async function fetchMatrixArt(file) {
    const r = await fetch(file, { cache: 'force-cache' });
    return r.ok ? (await r.text()).replace(/\r\n?/g, '\n') : '';
}

// The portrait is ~28k characters. It renders as one element per row so
// every animation frame touches only the few affected rows instead of
// re-parsing the whole artwork into DOM. CSS does all the sizing from the
// column count (see #matrix-portrait); rows start blank and keep their
// height, so the layout is final before the print-in starts. Fires
// portraitdone once the art is printed (or failed to load), which starts
// the sections.
async function initMatrixPortrait() {
    const portrait = document.getElementById('matrix-portrait');
    const done = () => window.dispatchEvent(new Event('portraitdone'));
    if (!portrait) {
        done();
        return;
    }

    try {
        const rows = cropToInk((await fetchMatrixArt(MATRIX_ART_FILE)).split('\n'));
        if (!rows.length) {
            done();
            return;
        }

        portrait.style.setProperty('--cols', Math.max(...rows.map(row => row.length)));
        const rowEls = rows.map(() => {
            const el = document.createElement('span');
            el.className = 'ascii-row';
            return el;
        });
        portrait.append(...rowEls);

        if (prefersReducedMotion()) {
            rowEls.forEach((el, i) => { el.textContent = rows[i]; });
            return;
        }

        const start = () => flowIn(rows.map((row, i) => [[rowEls[i], row]]), PORTRAIT_FLOW, () => {
            noisePortrait(portrait, rowEls, rows);
            done();
        });

        if (document.documentElement.classList.contains('booting')) {
            window.addEventListener('bootdone', start, { once: true });
        } else {
            start();
        }
    } catch {
        portrait.remove();
        done();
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

// ── about and tabs ────────────────────────────────────────────────────────────
// After the hero the page keeps printing like a terminal: the about text
// prints in like the portrait, then the tab buttons type in one after
// another like the hero prompt, each box appearing as its typing starts.
// Each step waits for the one before and for its element to scroll into
// view; one already scrolled past appears at once. A tab button shows its
// panel below the row and prints it in, each card's box printing down with
// its text. One panel is open at a time; the open tab's button closes it.

// the text and cards of an element, ready to print in
const printable = el => ({ cells: splitWords(el), cards: [...el.querySelectorAll('.card')] });

function initIntro() {
    if (prefersReducedMotion()) return;

    const about = document.getElementById('about');
    const aboutText = printable(about);
    hideContent(aboutText);
    const buttons = [...document.querySelectorAll('.tab')];
    buttons.forEach(button => button.classList.add('unprinted'));

    const steps = [
        {
            el: about.firstElementChild,
            print: done => printContent(aboutText, done),
            show: () => showContent(aboutText),
        },
        ...buttons.map(button => ({
            el: button,
            print: done => typeButton(button, done),
            show: () => button.classList.remove('unprinted'),
        })),
    ];

    const next = i => {
        if (i === steps.length) return;
        const step = steps[i];
        whenReached(step.el, () => {
            if (step.el.getBoundingClientRect().bottom < 0) {
                step.show();
                next(i + 1);
            } else {
                step.print(() => next(i + 1));
            }
        });
    };

    window.addEventListener('portraitdone', () => next(0), { once: true });
}

// panels are hidden here rather than in the HTML, so without JS all of
// them show. With reduced motion a panel appears without its print-in
function initTabs() {
    const motion = !prefersReducedMotion();

    const tabs = [...document.querySelectorAll('.tab')].map(button => {
        const panel = document.getElementById(button.getAttribute('aria-controls'));
        const tab = { button, panel, stop: () => {} };
        if (motion) Object.assign(tab, printable(panel));
        panel.hidden = true;
        return tab;
    });

    const close = tab => {
        tab.stop();
        tab.button.setAttribute('aria-expanded', 'false');
        tab.panel.hidden = true;
    };

    const open = tab => {
        tab.button.setAttribute('aria-expanded', 'true');
        if (motion) hideContent(tab);
        tab.panel.hidden = false;
        if (motion) tab.stop = printContent(tab, () => {});
    };

    tabs.forEach(tab => tab.button.addEventListener('click', () => {
        const wasOpen = !tab.panel.hidden;
        tabs.filter(other => !other.panel.hidden).forEach(close);
        if (!wasOpen) open(tab);
    }));
}

// types a button's label in like the hero prompt, the cursor solid while it
// types. The button keeps its full width, so the row doesn't shift
function typeButton(button, done) {
    const node = button.firstChild;
    const text = node.textContent;
    button.style.minWidth = `${button.getBoundingClientRect().width}px`;
    node.textContent = '';
    button.classList.replace('unprinted', 'typing');

    typeInto(node, text, () => {
        button.classList.remove('typing');
        button.style.minWidth = '';
        done();
    });
}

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

function showContent({ cells, cards }) {
    cells.forEach(([word, text]) => {
        word.removeAttribute('class');
        word.textContent = text;
    });
    cards.forEach(card => { card.style.clipPath = ''; });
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

// calls go once the element is fully in view, or scrolled past
function whenReached(el, go) {
    const check = () => {
        if (el.getBoundingClientRect().bottom > window.innerHeight) return;
        window.removeEventListener('scroll', check);
        window.removeEventListener('resize', check);
        go();
    };
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    check();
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
    promptText.textContent = '';

    window.setTimeout(() => typeInto(promptText, fullText, () => {
        cursor?.classList.add('waiting');            // cursor blinks while idle
        window.setTimeout(reveal, BOOT_ENTER_DELAY); // enter ↵
    }), BOOT_START_DELAY);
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

// ── init ──────────────────────────────────────────────────────────────────────

// the intro listens for portraitdone, so it's set up before the portrait
initProjects();
initTabs();
initIntro();
initBootSequence();
initMatrixPortrait();
