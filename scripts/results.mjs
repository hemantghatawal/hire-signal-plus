import { DatabaseSync as Database } from 'node:sqlite';
import { writeFileSync } from 'node:fs';
const db = new Database('data/jobs.db', { readOnly: true });
import { rank } from './rank.mjs';
const rows = db
  .prepare(
    `SELECT description,title,company_name,location,url,posted_at FROM jobs
 WHERE archived_at IS NULL
 AND (datetime(posted_at) IS NULL OR datetime(posted_at)>=datetime('now','-14 days'))
 ORDER BY datetime(posted_at) DESC, company_name`,
  )
  .all()
  .filter((j) => /^https:\/\//i.test(j.url));
db.close();
const jobs = rank(rows);
const esc = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('"', '&quot;');
writeFileSync(
  'data/jobs.html',
  `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Hire Signal Plus</title>
<style>body{font:16px/1.55 system-ui;background:#f4f7fa;color:#18314a;max-width:850px;margin:4% auto;padding:16px}article,input,select{background:white;border:1px solid #d3dfe8;border-radius:12px;padding:16px;margin:10px 0}input{width:100%;box-sizing:border-box;font:inherit}a{color:#07685b;font-weight:650;font-size:18px}small{float:right;color:#506680}</style>
<h1>Hire Signal Plus</h1>Updated ${new Date().toLocaleString()} · <b id="count">${jobs.length}</b> matches
<p>Ranked for 4 years of experience. Scores combine local AI similarity, skills, title, location and seniority. Check eligibility on the listing.</p>
<select id="role" aria-label="Role"><option value="">All roles</option><option>AI engineering</option><option>Frontend</option><option>Full stack</option></select>
<select id="area" aria-label="Location"><option value="yes">India or worldwide</option><option value="">All locations</option></select>
<input type="search" placeholder="Filter by role, company or location" aria-label="Search jobs">
${jobs.map((j) => `<article data-role="${esc(j.role)}" data-local="${j.local ? 'yes' : 'no'}"><strong>${j.score}/100 · ${esc(j.role)}${j.stretch ? ' · Stretch' : ''}</strong><br><small>${esc(j.posted_at?.slice(0, 10) || 'Date unknown')}</small>${esc(j.company_name)}<br><a target="_blank" rel="noopener noreferrer" href="${esc(j.url)}">${esc(j.title)}</a><br>${esc(j.location || 'Location unspecified')}<br>${esc(j.skills.join(' · ') || 'Title match')}</article>`).join('')}
<script>function update(){let n=0; for(const row of document.querySelectorAll('article')){row.hidden=(role.value && role.value!==row.dataset.role)||(area.value && area.value!==row.dataset.local)||!row.textContent.toLowerCase().includes(document.querySelector('input').value.toLowerCase());if(!row.hidden)n++}document.querySelector('#count').textContent=n}const role=document.querySelector('#role'),area=document.querySelector('#area');document.addEventListener('input',update);update()</script>`,
);
console.log(jobs.length, 'matches in data/jobs.html');
