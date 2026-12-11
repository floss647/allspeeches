# Production Workflow — idea to upload

One video moves through 7 stages. Track every video as a row in `pipeline/tracker.csv`.

```
 1 SCOUT  →  2 PICK  →  3 SCRIPT  →  4 NARRATE  →  5 SOURCE VISUALS  →  6 EDIT  →  7 PUBLISH + REPURPOSE
 (agents)    (you)      (agent+you)   (you)         (agent+you)          (you)       (you, Metricool)
```

---

## 1. SCOUT — agents find stories (weekly, ~0 min of your time)
- Run the `story-scout` agent (see `.claude/agents/story-scout.md`) with a theme, e.g.
  *"Find 10 comeback stories from Africa and South America about public-speaking fear."*
- Output goes to `pipeline/story-bank.csv`: one row per story, with source URL and a **rights** column:
  - `PD-verbatim` — public domain, can be read word-for-word
  - `retell` — facts only; you tell it in your own words
  - `permission` — need the person's or publisher's OK first

## 2. PICK — you choose (15 min/week)
Score each story 1–5 on: **Hook** (can it grab in 3 s?), **Feeling** (inspire / funny / moving), **Confidence angle** (does it connect to speaking up or self-belief?), **Visuals** (can we illustrate it legally?).
Anything with 14+ out of 20 goes into `tracker.csv` with status `scripting`.

## 3. SCRIPT — agent drafts, you make it yours (20–30 min)
- Run `script-writer` with the story row. It uses `templates/script-long.md` or `templates/script-short.md`.
- Structure: **Hook (0–3 s) → Stakes → Struggle → Turn → Payoff → Lesson for YOU → CTA**.
- Read it aloud once. Cut anything you'd never say. **Your voice is the product**, and also what keeps the channel monetizable (see `POLICY.md`).

## 4. NARRATE — you (15–30 min)
- Record in a quiet, soft-furnished room, 15–20 cm from the mic, 2–3 takes of the hook.
- Clean it up: Audacity (noise reduction, normalize to −14 LUFS for YouTube) or Adobe Podcast Enhance.
- Save as `narration/<video-id>.wav` (keep raw files out of git; they're large).

## 5. SOURCE VISUALS — agent shortlists, you approve (20 min)
- Run `footage-scout` with the script. It returns a shot list mapping each script line to a clip/photo **with source URL and licence**.
- Only use sources from `sources/approved-sources.md`.
- Every asset gets a line in `sources/licence-log.csv`. This is the record that protects you if a Content ID claim or strike lands.

## 6. EDIT — you (1–3 h long-form, 30–45 min Short)
- DaVinci Resolve (free) or CapCut desktop. Narration first, visuals cut to the voice.
- Music under −20 dB beneath the voice. Burned-in captions on Shorts.
- Thumbnail (long-form): one face/emotion + 3–4 words max. Canva or Photopea.

## 7. PUBLISH + REPURPOSE — you (20 min)
- Title = curiosity + emotion, e.g. *"He Froze On Stage. 20 Years Later He Did This."*
- Description: summary, sources and credits (CC-BY needs attribution), link to allspeechesgreatandsmall.com.
- One long-form video → 3–5 Shorts → TikTok, Reels and LinkedIn via Metricool.
- Update `tracker.csv` → `published`, with the URL. Check analytics at 48 h and 7 days.

---

## Weekly rhythm (starting cadence)
| Day | Task |
|---|---|
| Mon | Run scouts, pick 3 stories |
| Tue | Script and narrate all 3 (batch recording) |
| Wed–Thu | Edit 1 long-form + 3 Shorts |
| Fri | Publish long-form; schedule Shorts Sat–Mon |
| Sun | 20-min analytics review: what hooked, what dropped |

Target for the first 90 days: **1 long-form + 3–5 Shorts per week.** Consistency beats volume.
