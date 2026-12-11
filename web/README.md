# Learning route

A local site to study this repo: pick a week, open its lessons, tick what you have learned and test yourself with quizzes. Open [`index.html`](index.html) in a browser; it needs no server and nothing to install.

Each week page shows the whole section of that week in the phase's `LEARNING.md`. **All resources**, in the sidebar, gathers the links of every week in one list. **Reference documents** opens the definitions, benchmark method and scripts.

Progress lives in that browser's local storage. Use **Export** and **Import** to back it up or move it to another browser.

## Updating the content

`content.js` is generated, so never edit it. Change the sources, then run:

```bash
python web/build.py
```

| To change | Edit |
|---|---|
| Phases, weeks, goals, explanations, lessons, practice, self-check | `NN-*/LEARNING.md`, one per phase, with the same headings and table columns as weeks 0 and 1 |
| Quizzes | `web/quizzes/week-NN.json` |

## Case studies and research

Each goal in `LEARNING.md` can end with these two sections, after **Practice**. `Case study` counts towards the progress of the topic; `Research` is optional. The model answer can be left out.

```markdown
#### Case study · Title (75 min)

Situation, data and constraints.

**Tasks:**

1. First task.

**A good answer:**

- First criterion.

<details>
<summary>Model answer</summary>

Text, tables or lists.

</details>
```

Answers written on the page are saved with the progress. **Download as Markdown** turns one into a file, for example to keep it in the repo.

## Quiz format

Each key is a topic: `w02-t1` is the first topic of week 2. The **first option is the correct one**; the site shuffles them. `ref` is optional and points to a repo file.

```json
{
  "w02-t1": [
    {
      "q": "Question text, with `code` if needed",
      "options": ["Correct answer", "Wrong", "Wrong", "Wrong"],
      "why": "Shown after answering.",
      "ref": "docs/vram-sizing.md"
    }
  ]
}
```

Saved progress is tied to the resource URL, the position of the topic and practice step, and the question text. Changing any of those resets the tick for that item.
