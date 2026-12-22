import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { passesFilter, isFreshEnough } from '../src/ingest/filter.ts';
const { roles, years } = JSON.parse(readFileSync('profile/local.json', 'utf8'));
const patterns = [
  /\b(ai|ml|llms?|genai|agentic|agents|machine learning|artificial intelligence)\b/i,
  /front[ -]?end|\bui\b|react|web developer/i,
  /full[ -]?stack/i,
];
const matches = (s, k) => new RegExp('\\b' + k.replaceAll('.', '\\.?') + 's?\\b', 'i').test(s);
export function rank(rows) {
  const jobs = rows.filter(
    (j) =>
      passesFilter(j.title) &&
      isFreshEnough(j.posted_at) &&
      !/\b(staff|principal|director|distinguished|architect|head|manager)\b/i.test(j.title),
  );
  const input = [
    roles.map((r) => r.summary),
    ...jobs.map((j) => [
      j.title +
        '. ' +
        (j.description || '')
          .replace(/<[^>]*>/g, ' ')
          .split(/[.!?]\s+/)
          .filter((s) => roles.some((r) => r.skills.some((k) => matches(s, k))))
          .join('. ')
          .slice(0, 550),
    ]),
  ];
  const sims = JSON.parse(execFileSync('.local/bin/embed', [], { input: JSON.stringify(input) }));
  return jobs
    .flatMap((j, i) => {
      const text = j.title + ' ' + (j.description || '');
      const explicit =
        patterns[2].test(j.title) && !patterns[0].test(j.title)
          ? 2
          : patterns.findIndex((p) => p.test(j.title));
      const scores = roles.map((r, k) => {
        const skills = r.skills.filter((s) => matches(text, s));
        const value =
          35 * Math.max(0, sims[i][k]) +
          Math.min(30, skills.length * 6) +
          (explicit === k ? 20 : 0);
        return { value, skills, role: r.name, k };
      });
      const best = explicit >= 0 ? scores[explicit] : scores.sort((a, b) => b.value - a.value)[0];
      if (
        explicit < 0 &&
        (best.skills.length < 2 ||
          !/react|next\.?js|front[ -]?end|full[ -]?stack|\bllms?\b|generative ai|agentic|langchain|langgraph|ai agents/i.test(
            text,
          ))
      )
        return [];
      const local =
        /\b(india|bengaluru|bangalore|hyderabad|pune|gurugram|gurgaon|noida|delhi|mumbai|chennai|jaipur|kolkata)\b/i.test(
          j.location,
        ) || /worldwide|anywhere in the world|global remote/i.test(j.location);
      const min = Number(
        text.match(
          /\b(\d{1,2})\+?\s*(?:years|yrs)\b(?: of)?(?: relevant| professional| industry| software| engineering| work| development){0,4} experience/i,
        )?.[1],
      );
      const stretch = min > years || /\b(senior|sr|lead)\b/i.test(j.title);
      return [
        {
          ...j,
          local,
          role: best.role,
          skills: best.skills,
          stretch,
          score: Math.round(Math.max(0, best.value + (local ? 15 : 0) - (stretch ? 12 : 0))),
        },
      ];
    })
    .sort((a, b) => Number(b.local) - Number(a.local) || b.score - a.score);
}
