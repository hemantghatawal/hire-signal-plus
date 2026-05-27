# Runbook — Daily Job Scan (no Anthropic API)

The hands-on way to run the pipeline without paying for `yarn score`. Instead of
calling the Anthropic API to score jobs, you use the **`score-jobs` Claude Code
skill** to score them in the CLI for free, then push the good ones to Discord.

Three steps: **monitor → score (via skill) → notify**.

## Prerequisites (one-time)

Finish [Getting Started](README.md#getting-started) first. This runbook specifically needs:

- **[Claude Code](https://claude.com/claude-code)** installed, run from the repo root — the scoring step is a skill (`.claude/skills/score-jobs/`).
- **Turso**, because the `score-jobs` skill reads and writes through `turso db shell`:
  - `turso` CLI installed and authenticated (`turso auth login`)
  - A database named `job-monitor` (`turso db create job-monitor`)
  - `.env` pointed at it:
    ```
    DB_BACKEND=turso
    TURSO_DATABASE_URL=...   # turso db show job-monitor --url
    TURSO_AUTH_TOKEN=...     # turso db tokens create job-monitor
    ```
- **`profile/scoring-brief.md`** filled in (`cp profile/scoring-brief.example.md profile/scoring-brief.md`).
- **Discord bot** configured (`DISCORD_BOT_TOKEN`, `DISCORD_CHANNEL_ID`) for the notify step.

You do **not** need `ANTHROPIC_API_KEY` for this flow — the skill replaces `yarn score`. (You'd only need it if you fall back to `yarn score`.)

## 1. Ingest new jobs

```bash
yarn monitor
```

Polls every board in `config/companies.json`, applies the keyword and staleness
filters, prunes stale data, and inserts new postings into Turso. New scorable
jobs land with `passed_filter = 1`, `is_seed = 0`, and `scored_at = NULL`.

> ⚠️ **The first run is large.** On an empty database this isn't a trickle — it
> pulls in *every* matching job from the last 14 days across all companies in
> `config/companies.json` (~450), since they default to `seed: false`. So Step 2
> will have hundreds of jobs to score and Step 3 will push every 7+ to Discord at
> once. To keep it manageable: score **one company at a time** — `/score-jobs Stripe`
> rather than a bare `/score-jobs` — and expect a busy first `yarn notify`. If you'd
> rather skip the existing backlog entirely, set the companies you don't care about
> yet to `seed: true` in `config/companies.json` *before* this first run; they'll be
> ingested silently (`is_seed = 1`) and only genuinely new postings will surface
> afterward.

## 2. Score with the skill (no API)

In Claude Code, run from the repo root:

```
/score-jobs              # score all unscored jobs
/score-jobs Stripe       # or scope to a single company
```

Claude reads your `profile/scoring-brief.md` and the rubric in
`src/score/claude.ts`, scores each unscored job, and writes the results back to
Turso via SQL. It shows you the notifiable jobs (overall score ≥ 7) and asks for
confirmation before notifying. Full procedure:
[`.claude/skills/score-jobs/SKILL.md`](.claude/skills/score-jobs/SKILL.md).

> ⚠️ The skill's quick-triage shortcuts assume the original author's preferences
> (Dallas-based, remote-US, frontend-leaning, $175K–$220K). Edit Steps 2–3 of
> `SKILL.md` — and the rubric in `src/score/claude.ts` — to match your own brief,
> otherwise scores reflect someone else's priorities.

## 3. Notify

```bash
yarn notify
```

Sends Discord embeds for jobs scoring ≥ 7 that haven't been notified yet. The
skill offers to run this for you at the end of Step 2; you can also run it on its own.

## Verify nothing was missed

```bash
turso db shell job-monitor "SELECT count(*) FROM jobs WHERE passed_filter = 1 AND is_seed = 0 AND scored_at IS NULL;"
```

Should return `0` once scoring is complete.
