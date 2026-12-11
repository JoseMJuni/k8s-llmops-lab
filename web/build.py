#!/usr/bin/env python3
"""Build web/content.js (the data behind the learning roadmap) from the repo's Markdown.

Usage: python web/build.py

Sources:
  NN-*/LEARNING.md         one per phase, with all its weeks ("## Week N · Title"), topics
                           ("### Goal N · Title") and lessons
  web/quizzes/week-NN.json questions per topic; the first option is the correct one
The site can also show every document in LIBRARY, plus any repo file they link to.
Standard library only.
"""
from __future__ import annotations

import hashlib
import html
import json
import posixpath
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LINK = re.compile(r"\[((?:[^\[\]]|\[[^\]]*\])+)\]\(([^)\s]+)\)")
CHECKBOX = re.compile(r"^\[[ x]\] ")
LIBRARY = [  # (group on the reference documents page, glob patterns)
    ("Definitions and references", ["docs/*.md"]),
    ("Benchmarks and tools", ["benchmarks/*.md", "benchmarks/reports/*.md", "benchmarks/configs/*.env",
                              "benchmarks/scripts/*.*", "tools/*.py"]),
    ("Phases", ["[0-9][0-9]-*/README.md"]),
    ("About the repo", ["README.md", "web/README.md"]),
]
linked: list[str] = []  # repo files referenced so far; embedded at the end


def read(rel: str) -> str:
    return (ROOT / rel).read_text(encoding="utf-8")


def short_hash(text: str) -> str:
    return hashlib.sha1(text.encode()).hexdigest()[:8]


def plain(md: str) -> str:
    return re.sub(r"[`*]", "", LINK.sub(r"\1", md)).strip()


# --- Markdown subset to HTML -------------------------------------------------

def resolve(url: str, src: str) -> str | None:
    """Repo path a relative link points to (folders give their README), or None."""
    path = posixpath.normpath(posixpath.join(posixpath.dirname(src), url.split("#")[0]))
    if path.startswith(".."):
        return None
    if (ROOT / path).is_dir():
        path = posixpath.normpath(posixpath.join(path, "README.md"))
    return path if (ROOT / path).is_file() else None


def inline(md: str, src: str) -> str:
    stash: list[str] = []

    def keep(fragment: str) -> str:
        stash.append(fragment)
        return f"\0{len(stash) - 1}\0"

    def link(m: re.Match) -> str:
        label, url = m.group(1), m.group(2)
        if re.match(r"https?://", url):
            return keep(f'<a href="{html.escape(url)}" target="_blank" rel="noopener">') + label + keep("</a>")
        path = resolve(url, src)
        if not path:
            return label
        if path.endswith("/LEARNING.md"):  # the site shows it as week pages, not as a file
            first = re.search(r"^## Week (\d+)", read(path), re.M)
            return keep(f'<a href="#/w{int(first.group(1)):02d}">') + label + keep("</a>")
        linked.append(path)
        return keep(f'<a href="#/file/{html.escape(path)}">') + label + keep("</a>")

    md = LINK.sub(link, md)
    md = re.sub(r"`([^`]+)`", lambda m: keep(f"<code>{html.escape(m.group(1))}</code>"), md)
    out = html.escape(md, quote=False)
    out = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", out)
    out = re.sub(r"(?<![\w*])\*([^*\s][^*]*)\*(?![\w*])", r"<em>\1</em>", out)
    out = re.sub(r"(?<!\w)_([^_]+)_(?!\w)", r"<em>\1</em>", out)
    return re.sub("\0(\\d+)\0", lambda m: stash[int(m.group(1))], out)


def cells(row: str) -> list[str]:
    return [c.strip() for c in row.strip().strip("|").split("|")]


def is_rule(row: str) -> bool:
    return bool(re.fullmatch(r"[\s|:-]+", row)) and "-" in row


def to_html(md: str, src: str) -> str:
    lines, out, i = md.splitlines(), [], 0
    block_start = re.compile(r"\s*(```|#{1,6} |\||>|[-*] |\d+\. |---+$)")
    while i < len(lines):
        line = lines[i]
        if not line.strip():
            i += 1
        elif line.strip().startswith("```"):
            body, i = [], i + 1
            while i < len(lines) and not lines[i].strip().startswith("```"):
                body.append(lines[i])
                i += 1
            i += 1
            out.append(f"<pre><code>{html.escape(chr(10).join(body))}</code></pre>")
        elif m := re.match(r"(#{1,6}) (.*)", line):
            level = len(m.group(1))
            out.append(f"<h{level}>{inline(m.group(2), src)}</h{level}>")
            i += 1
        elif re.fullmatch(r"---+", line.strip()):
            out.append("<hr>")
            i += 1
        elif line.startswith("|"):
            rows = []
            while i < len(lines) and lines[i].startswith("|"):
                rows.append(lines[i])
                i += 1
            head = "".join(f"<th>{inline(c, src)}</th>" for c in cells(rows[0]))
            body = "".join("<tr>" + "".join(f"<td>{inline(c, src)}</td>" for c in cells(r)) + "</tr>"
                           for r in rows[1:] if not is_rule(r))
            out.append(f'<div class="scroll"><table><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table></div>')
        elif line.startswith(">"):
            body = []
            while i < len(lines) and lines[i].startswith(">"):
                body.append(lines[i][1:].strip())
                i += 1
            out.append(f"<blockquote>{inline(' '.join(body), src)}</blockquote>")
        elif m := re.match(r"([-*]|\d+\.) ", line):
            ordered = m.group(1)[0].isdigit()
            opening = f'<ol start="{m.group(1)[:-1]}">' if ordered else "<ul>"
            marker = re.compile(r"\d+\. (.*)" if ordered else r"[-*] (.*)")
            items = []
            while i < len(lines) and (m := marker.match(lines[i])):
                text, i = CHECKBOX.sub("", m.group(1)), i + 1
                while i < len(lines) and lines[i].startswith("  ") and not block_start.match(lines[i]):
                    text, i = text + " " + lines[i].strip(), i + 1
                items.append(f"<li>{inline(text, src)}</li>")
            out.append(opening + "".join(items) + ("</ol>" if ordered else "</ul>"))
        else:
            body = [line.strip()]
            i += 1
            while i < len(lines) and lines[i].strip() and not block_start.match(lines[i]):
                body.append(lines[i].strip())
                i += 1
            out.append(f"<p>{inline(' '.join(body), src)}</p>")
    return "\n".join(out)


# --- Roadmap structure -------------------------------------------------------

def split_on(pattern: str, text: str) -> list[tuple[re.Match, str]]:
    """(heading match, body up to the next matching heading) for each match."""
    found = list(re.finditer(pattern, text, re.M))
    ends = [m.start() for m in found[1:]] + [len(text)]
    return [(m, text[m.end():end]) for m, end in zip(found, ends)]


def lesson(md: str, src: str, topic_id: str, kind: str = "", why: str = "", time: str = "") -> dict:
    """The id comes from the first URL, so reordering resources keeps the user's progress."""
    m = LINK.search(md)
    minutes = re.search(r"(\d+)\s*min", time)
    return dict(id=f"{topic_id}-{short_hash(m.group(2) if m else md)}",
                title=plain(m.group(1) if m else md), html=inline(md, src),
                kind=re.sub(r",?\s*optional", "", kind, flags=re.I).strip(),
                why=inline(why, src), min=int(minutes.group(1)) if minutes else 0,
                optional="optional" in (kind + why).lower())


def project(heading: re.Match, body: str, src: str, topic_id: str) -> dict:
    """A "#### Case study · Title (time)" or "#### Research · Title (time)" section."""
    kind, title, time = heading.groups()
    where = f"{src}: {kind} · {title}"
    answer = re.search(r"<details>\s*<summary>.*?</summary>(.*?)</details>", body, re.S)
    if answer:
        body = body[: answer.start()] + body[answer.end():]
    parts = re.split(r"^\*\*(Tasks|A good answer):\*\*$", body, flags=re.M)
    if len(parts) != 5 or (parts[1], parts[3]) != ("Tasks", "A good answer"):
        sys.exit(f"{where}: needs '**Tasks:**' and then '**A good answer:**', each on its own line")
    return dict(id=f"{topic_id}-{'case' if kind == 'Case study' else 'research'}", kind=kind, title=title,
                time=time or "", brief=to_html(parts[0], src), tasks=to_html(parts[2], src),
                criteria=to_html(parts[4], src), answer=to_html(answer.group(1), src) if answer else "")


def guide_topic(number: int, title: str, body: str, src: str, week_id: str) -> dict:
    tid = f"{week_id}-t{number}"
    body = re.sub(r"^---+\s*$", "", body, flags=re.M)
    found = split_on(r"^#### (Case study|Research) · (.+?)(?: \(([^()]*)\))?$", body)
    projects = [project(m, text, src, tid) for m, text in found]
    if found:
        body = body[: found[0][0].start()]
    practice, practice_time = [], ""
    if m := re.search(r"^\*\*Practice(?: \(([^)]*)\))?:\*\*(.*)\Z", body, re.M | re.S):
        practice_time, rest = m.group(1) or "", m.group(2).strip()
        steps = re.findall(r"^\d+\. (.+)$", rest, re.M) or [re.sub(r"\s*\n\s*", " ", rest)]
        practice = [dict(id=f"{tid}-p{n}", title=plain(s), html=inline(s, src)) for n, s in enumerate(steps, 1)]
        body = body[: m.start()]
    # The lessons table is the one whose first column is "#". Other tables belong to the explanation.
    table = re.search(r"^\| # \|.*\n(?:\|.*(?:\n|\Z))+", body, re.M)
    if not table:
        sys.exit(f"{src}: goal {number} has no lessons table (first column '#')")
    lessons = []
    for row in table.group(0).splitlines()[2:]:
        c = cells(row)
        if len(c) != 5:
            sys.exit(f"{src}: expected 5 columns (#, Resource, Type, Why, Time) in: {row}")
        lessons.append(lesson(c[1], src, tid, c[2], c[3], c[4]))
    return dict(id=tid, title=title, intro=to_html(body[: table.start()], src), note=to_html(body[table.end():], src),
                lessons=lessons, practice=practice, practiceTime=practice_time, projects=projects)


def load_library() -> list[dict]:
    groups = []
    for title, patterns in LIBRARY:
        items = []
        for path in (p for pattern in patterns for p in sorted(ROOT.glob(pattern))):
            rel = path.relative_to(ROOT).as_posix()
            heading = re.search(r"^# (.+)$", read(rel), re.M) if rel.endswith(".md") else None
            items.append(dict(path=rel, title=plain(heading.group(1)) if heading else path.name))
            linked.append(rel)
        groups.append(dict(title=title, items=items))
    return groups


def load_week(number: int, title: str, body: str, src: str) -> dict:
    week_id = f"w{number:02d}"
    head = re.split(r"^### ", body, maxsplit=1, flags=re.M)[0]
    sections = {h.group(1): text for h, text in split_on(r"^### (.+)$", body)}
    topics = [guide_topic(int(g.group(1)), g.group(2), text, src, week_id)
              for name, text in sections.items() if (g := re.match(r"Goal (\d+) · (.+)", name))]
    checks = re.findall(r"^- \[[ x]\] (.+)$", sections.get("Self-check", ""), re.M)
    return dict(id=week_id, n=number, title=title, source=src, written=bool(topics),
                head=to_html(re.sub(r"^(---+|_Lessons to be added\._)\s*$", "", head, flags=re.M), src),
                # A week that is not written yet still counts as one topic.
                topics=topics or [dict(id=f"{week_id}-t1", title=title, intro="", note="", lessons=[],
                                       practice=[], practiceTime="", projects=[])],
                selfcheck=[dict(id=f"{week_id}-s{short_hash(c)}", title=plain(c), html=inline(c, src)) for c in checks])


def load_phases() -> list[dict]:
    phases = []
    for path in sorted(ROOT.glob("[0-9][0-9]-*/LEARNING.md")):
        src = path.relative_to(ROOT).as_posix()
        text = read(src)
        title = re.search(r"^# Phase (\d+) · (.+)$", text, re.M)
        if not title:
            sys.exit(f"{src}: needs a first line like '# Phase 01 · Title'")
        phases.append(dict(n=int(title.group(1)), title=title.group(2), weeks=[
            load_week(int(m.group(1)), m.group(2), body, src)
            for m, body in split_on(r"^## Week (\d+) · (.+)$", text)]))
    return phases


def add_quizzes(phases: list[dict]) -> int:
    topics = {t["id"]: t for p in phases for w in p["weeks"] for t in w["topics"]}
    for t in topics.values():
        t["quiz"] = []
    total = 0
    for path in sorted((ROOT / "web/quizzes").glob("week-*.json")):
        src = path.relative_to(ROOT).as_posix()
        for tid, questions in json.loads(read(src)).items():
            if tid not in topics:
                sys.exit(f"{src}: unknown topic {tid}. Topics: {', '.join(sorted(topics))}")
            for q in questions:
                where = f"{src}: {tid}: {q.get('q', '?')[:60]}"
                options = q.get("options", [])
                if len(options) < 3 or len(set(options)) != len(options):
                    sys.exit(f"{where}: needs at least 3 different options")
                if not q.get("why"):
                    sys.exit(f"{where}: needs a 'why'")
                if q.get("ref"):
                    if not (ROOT / q["ref"]).is_file():
                        sys.exit(f"{where}: ref {q['ref']} does not exist")
                    linked.append(q["ref"])
                topics[tid]["quiz"].append(dict(
                    id=short_hash(tid + q["q"]), q=inline(q["q"], src),
                    options=[inline(o, src) for o in options],
                    why=inline(q["why"], src), ref=q.get("ref", "")))
                total += 1
    return total


def embed_files() -> dict[str, str]:
    files: dict[str, str] = {}
    while linked:
        rel = linked.pop()
        if rel not in files:
            text = read(rel)
            files[rel] = (to_html(text, rel) if rel.endswith(".md")
                          else f"<h1>{html.escape(rel)}</h1><pre><code>{html.escape(text)}</code></pre>")
    return dict(sorted(files.items()))


def main() -> None:
    phases = load_phases()
    questions = add_quizzes(phases)
    data = dict(phases=phases, library=load_library(), files=embed_files())
    (ROOT / "web/content.js").write_text(
        "// Generated by web/build.py. Do not edit.\nwindow.CONTENT = "
        + json.dumps(data, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8", newline="\n")
    weeks = [w for p in phases for w in p["weeks"]]
    topics = [t for w in weeks for t in w["topics"]]
    print(f"web/content.js: {len(phases)} phases, {len(weeks)} weeks, {len(topics)} topics, "
          f"{sum(len(t['lessons']) for t in topics)} resources, {questions} questions, {len(data['files'])} files")


if __name__ == "__main__":
    main()
