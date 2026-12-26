/**
 * Renders public/resume-en.pdf and public/resume-cs.pdf from scripts/cv-data.mjs,
 * and the same pages as .html for reading inside the site.
 *
 *   node scripts/build-cv.mjs
 *
 * Needs Playwright's Chromium. PLAYWRIGHT_CHROMIUM overrides the executable path.
 */
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { shared, en, cs } from "./cv-data.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const publicDir = resolve(here, "..", "public");

const esc = (v) =>
	String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const render = (d) => `<!doctype html>
<html lang="${d.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<meta name="robots" content="noindex">
<title>${esc(shared.name)}, CV</title>
<base target="_blank">
<style>
  :root {
    --ink: #16161a;
    --body: #33333b;
    --soft: #6b6b75;
    --accent: #b45309;
    --rule: #dcdcdc;
  }
  * { box-sizing: border-box; }
  @page { size: A4; margin: 12mm 14mm; }
  html, body { margin: 0; padding: 0; }
  body {
    /* One font covering Latin + Latin Extended-A in a single face. Split webfont
       subsets (Google serves latin and latin-ext separately) fracture Czech words
       across two faces, which mangles PDF text extraction for ATS parsers. */
    font-family: "Liberation Sans", Arial, Helvetica, sans-serif;
    font-size: 9.2pt;
    line-height: 1.42;
    color: var(--body);
    -webkit-font-smoothing: antialiased;
  }

  header { margin-bottom: 11pt; }
  h1 {
    margin: 0;
    font-size: 21pt;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--ink);
  }
  .role {
    margin: 1pt 0 6pt;
    font-size: 10.5pt;
    font-weight: 500;
    color: var(--accent);
  }
  .contact { font-size: 8.4pt; color: var(--soft); }
  .contact a { color: var(--soft); text-decoration: none; }
  .sep { padding: 0 4pt; color: #c4c4c4; }

  h2 {
    margin: 0 0 5pt;
    padding-bottom: 2.5pt;
    border-bottom: 0.9pt solid var(--accent);
    font-size: 8pt;
    font-weight: 700;
    letter-spacing: 0.13em;
    text-transform: uppercase;
    color: var(--accent);
  }
  section { margin-bottom: 10pt; }
  section:last-child { margin-bottom: 0; }

  .profile { margin: 0; text-align: justify; }

  .job { margin-bottom: 7.5pt; break-inside: avoid; }
  .job:last-child { margin-bottom: 0; }
  .job-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 10pt;
  }
  .job-role { font-size: 9.8pt; font-weight: 600; color: var(--ink); }
  .job-company { font-weight: 500; color: var(--body); }
  .job-period {
    font-size: 8.4pt;
    font-weight: 500;
    color: var(--accent);
    white-space: nowrap;
  }
  .job-meta { font-size: 8pt; color: var(--soft); margin-top: 0.5pt; }

  ul { margin: 3pt 0 0; padding: 0; list-style: none; }
  li { position: relative; padding-left: 9pt; margin-bottom: 1.6pt; }
  li::before {
    content: "";
    position: absolute;
    left: 1pt;
    top: 4.3pt;
    width: 2.6pt;
    height: 2.6pt;
    border-radius: 50%;
    background: var(--accent);
  }

  .grid-row {
    display: grid;
    grid-template-columns: 88pt 1fr;
    gap: 3pt 8pt;
    margin-bottom: 2.4pt;
  }
  .grid-label { font-weight: 600; color: var(--ink); }

  .two-col {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10pt 20pt;
  }
  .lang-row {
    display: flex;
    justify-content: space-between;
    gap: 8pt;
    margin-bottom: 1.6pt;
  }
  .lang-name { font-weight: 600; color: var(--ink); }
  .lang-level { color: var(--soft); }
  .edu-school { font-weight: 600; color: var(--ink); }
  .edu-period { color: var(--soft); font-size: 8.4pt; }

  /* Read inside the site rather than printed. */
  @media screen {
    html { background: #fff; color-scheme: light; }
    body { max-width: 210mm; margin: 0 auto; padding: 12mm 14mm; zoom: 1.2; }
    .contact a:hover { text-decoration: underline; }
    .contact a, .whole { display: inline-block; }
  }
  @media screen and (max-width: 700px) {
    body { padding: 18px; font-size: 10.6pt; zoom: 1; }
    .profile { text-align: left; }
    .contact { font-size: 10pt; line-height: 1.9; }
    .job-head { display: block; }
    .job-period, .job-meta, .edu-period { font-size: 9.5pt; }
    .grid-row, .two-col { grid-template-columns: 1fr; }
    .grid-row { gap: 0; margin-bottom: 6pt; }
    li::before { top: 5.4pt; }
  }
</style>
</head>
<body>
  <header>
    <h1>${esc(shared.name)}</h1>
    <p class="role">${esc(d.title)}</p>
    <div class="contact">
      ${esc(shared.location)}<span class="sep">·</span><span class="whole">${esc(shared.phone)}</span><span class="sep">·</span><a href="mailto:${esc(shared.email)}">${esc(shared.email)}</a>
    </div>
    <div class="contact" style="margin-top:1.5pt">
      ${shared.links
        .map((l) => `<a href="${esc(l.href)}">${esc(l.label)}</a>`)
        .join('<span class="sep">·</span>')}
    </div>
  </header>

  <section>
    <h2>${esc(d.sections.profile)}</h2>
    <p class="profile">${esc(d.profile)}</p>
  </section>

  <section>
    <h2>${esc(d.sections.experience)}</h2>
    ${d.experience
      .map(
        (job) => `<div class="job">
      <div class="job-head">
        <div>
          <span class="job-role">${esc(job.role)}</span>
          <span class="sep">·</span><span class="job-company">${esc(job.company)}</span>
        </div>
        <div class="job-period">${esc(job.period)}</div>
      </div>
      <div class="job-meta">${esc(job.meta)}</div>
      <ul>${job.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>
    </div>`,
      )
      .join("")}
  </section>

  <section>
    <h2>${esc(d.sections.skills)}</h2>
    ${d.skills
      .map(
        ([label, value]) =>
          `<div class="grid-row"><div class="grid-label">${esc(label)}</div><div>${esc(value)}</div></div>`,
      )
      .join("")}
  </section>

  <div class="two-col">
    <section>
      <h2>${esc(d.sections.languages)}</h2>
      ${d.languages
        .map(
          ([name, level]) =>
            `<div class="lang-row"><span class="lang-name">${esc(name)}</span><span class="lang-level">${esc(level)}</span></div>`,
        )
        .join("")}
    </section>
    <section>
      <h2>${esc(d.sections.education)}</h2>
      <div class="edu-school">${esc(d.education.school)}</div>
      <div class="edu-period">${esc(d.education.period)}</div>
    </section>
  </div>
</body>
</html>`;

const browser = await chromium.launch({
	executablePath: process.env.PLAYWRIGHT_CHROMIUM || undefined,
});

for (const data of [en, cs]) {
	const page = await browser.newPage();
	const html = render(data);
	writeFileSync(resolve(publicDir, `resume-${data.lang}.html`), html.replace(/[ \t]+$/gm, ""));
	await page.setContent(html, { waitUntil: "networkidle" });
	await page.evaluate(() => document.fonts.ready);
	const pdf = await page.pdf({
		format: "A4",
		printBackground: true,
		preferCSSPageSize: true,
	});
	writeFileSync(resolve(publicDir, `resume-${data.lang}.pdf`), pdf);
	console.log(`resume-${data.lang}.pdf — ${(pdf.length / 1024).toFixed(1)} kB`);
	await page.close();
}

await browser.close();
