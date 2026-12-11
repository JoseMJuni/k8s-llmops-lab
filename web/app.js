"use strict";
{
  const KEY = "k8s-llmops-lab.progress";
  const PASS = 0.8;
  const WEEK_QUIZ_SIZE = 12;

  const $ = (id) => document.getElementById(id);
  const esc = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const count = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
  const shuffle = (list) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  // --- Content, indexed ---
  const { phases, files, library } = window.CONTENT;
  const weeks = phases.flatMap((p) => p.weeks.map((w) => Object.assign(w, { phase: p })));
  const topics = weeks.flatMap((w) => w.topics.map((t, i) => Object.assign(t, { week: w, i: i + 1 })));
  const questions = new Map(topics.flatMap((t) => t.quiz.map((q) => [q.id, Object.assign(q, { topic: t })])));

  // --- Progress: done {itemId: ISO date}, quiz {quizId: {best, last, total, date}}, missed [questionId],
  //     notes {projectId: text} ---
  const clean = (raw) => ({
    done: raw && typeof raw.done === "object" && raw.done ? raw.done : {},
    quiz: raw && typeof raw.quiz === "object" && raw.quiz ? raw.quiz : {},
    missed: raw && Array.isArray(raw.missed) ? raw.missed : [],
    notes: raw && typeof raw.notes === "object" && raw.notes ? raw.notes : {},
  });
  const load = () => {
    try {
      return clean(JSON.parse(localStorage.getItem(KEY)));
    } catch {
      return clean(null);
    }
  };
  let progress = load();
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(progress));
    } catch {
      $("notice").textContent = "This browser is blocking storage, so progress will be lost when you close the page. Export it first.";
    }
  };
  const isDone = (id) => id in progress.done;
  const setDone = (id, on) => {
    if (on) progress.done[id] = new Date().toISOString();
    else delete progress.done[id];
    save();
  };
  const missed = () => progress.missed.filter((id) => questions.has(id));

  const steps = (t) => [...t.lessons.filter((l) => !l.optional), ...t.practice, ...t.projects.filter((p) => p.kind === "Case study")];
  // Ticking every step leaves one step to go: marking the topic itself as learned.
  const topicShare = (t) => (isDone(t.id) ? 1 : steps(t).filter((s) => isDone(s.id)).length / (steps(t).length + 1));
  const weekShare = (w) => w.topics.reduce((sum, t) => sum + topicShare(t), 0) / w.topics.length;
  const phaseCount = (p) => {
    const all = p.weeks.flatMap((w) => w.topics);
    return `${all.filter((t) => isDone(t.id)).length} of ${all.length}`;
  };
  const nextTopic = () => topics.find((t) => !isDone(t.id));
  const topicUrl = (t) => `#/${t.week.id}/${t.i}`;

  // --- Route (sidebar) ---
  const openPhases = new Set();
  let routeWeek = null;
  function renderRoute(current) {
    // Arriving at a week opens its phase; after that the user decides what stays open.
    if (current && current !== routeWeek) openPhases.add(current.phase.n);
    routeWeek = current;
    const learned = topics.filter((t) => isDone(t.id)).length;
    $("total").textContent = `${learned} of ${topics.length} topics learned`;
    $("total-bar").style.width = `${(100 * learned) / topics.length}%`;
    const next = nextTopic();
    const pending = missed().length;
    $("actions").innerHTML =
      (next ? `<a class="button primary" href="${topicUrl(next)}">${Object.keys(progress.done).length ? "Continue" : "Start"}: week ${next.week.n}</a>` : "") +
      (pending ? `<a class="button" href="#/review">Review ${count(pending, "missed question")}</a>` : "");
    $("stations").innerHTML = phases
      .map((p) => `<details data-phase="${p.n}"${openPhases.has(p.n) ? " open" : ""}><summary><h2>${esc(p.title)}</h2><span>${phaseCount(p)}</span></summary><ol>${p.weeks
        .map((w) => {
          const share = weekShare(w);
          const state = share === 1 ? "learned" : share ? "in progress" : "";
          return `<li><a href="#/${w.id}" class="${share === 1 ? "learned" : ""}"${w === current ? ' aria-current="page"' : ""}>
            <span class="dot" style="--done:${share}"></span>
            <span>${esc(w.title)}<small>Week ${w.n}${state && `, ${state}`}</small></span></a></li>`;
        })
        .join("")}</ol></details>`)
      .join("");
  }

  // --- Week and topic ---
  const checkbox = (item) =>
    `<input type="checkbox" id="${item.id}" data-done="${item.id}" aria-label="Done: ${esc(item.title)}"${isDone(item.id) ? " checked" : ""}>`;

  const ICONS = [
    [/video/i, '<circle cx="8" cy="8" r="6.2"/><path d="m6.7 5.7 3.8 2.3-3.8 2.3z"/>'],
    [/paper|book/i, '<path d="M8 4.2C6.6 3 4.4 2.8 2 3v9.6c2.4-.2 4.6 0 6 1.2 1.4-1.2 3.6-1.4 6-1.2V3c-2.4-.2-4.6 0-6 1.2zm0 0v9.6"/>'],
    [/tool|calculator|course|tutorial/i, '<path d="m5 4.5-3 3.5 3 3.5m6-7L14 8l-3 3.5M9.2 3 6.8 13"/>'],
    [/case/i, '<path d="M2 5h12v8.5H2zM5.5 5V2.500h5V5M2 8.500h12"/>'],
    [/research/i, '<path d="M6.300 2v4.200L2.500 13.500h11L9.700 6.200V2M5.200 2h5.600M4.300 10.200h7.400"/>'],
    [/./, '<path d="M4 1.8h5.2L12.5 5v9.2h-8.500zM9 2v3.200h3.300M6.300 8.300h4M6.300 11h4"/>'],
  ];
  const kindLabel = (kind) =>
    kind && `<span class="kind"><svg viewBox="0 0 16 16" aria-hidden="true">${ICONS.find(([re]) => re.test(kind))[1]}</svg>${esc(kind)}</span>`;

  const lessonRow = (l) => `<li class="${isDone(l.id) ? "done" : ""}">${checkbox(l)}
    <div><div class="name">${l.html}</div>${l.why ? `<p>${l.why}</p>` : ""}</div>
    <div class="meta">${kindLabel(l.kind)}${l.min ? `<span>${l.min} min</span>` : ""}${l.optional ? "<span>Optional</span>" : ""}</div></li>`;
  // Every lesson link in one page. It shares its ticks with the week pages.
  function renderResources() {
    const listed = weeks.filter((w) => w.topics.some((t) => t.lessons.length));
    const lessons = listed.flatMap((w) => w.topics.flatMap((t) => t.lessons));
    const pending = weeks.length - listed.length;
    const shared = (files["docs/resources.md"] || "").replace(/<h1>.*?<\/h1>/, "");
    return `<a class="back" href="#/">All weeks</a>
      <header class="week-head"><div><h2>All resources</h2>
        <p>${lessons.filter((l) => isDone(l.id)).length} of ${lessons.length} done.${pending ? ` ${count(pending, "week")} without resources yet.` : ""}</p></div></header>
      ${listed.map((w) => `<section class="res-week" id="res-${w.id}"><h3><a href="#/${w.id}">Week ${w.n}: ${esc(w.title)}</a></h3>
        ${w.topics.map((t) => `<h4>${esc(t.title)}</h4><ul class="items">${t.lessons.map((l) => lessonRow({ ...l, why: "" })).join("")}</ul>`).join("")}</section>`).join("")}
      ${shared ? `<section class="res-week"><h3>Cross-phase references</h3>${shared}</section>` : ""}`;
  }

  const textRow = (s) => `<li class="${isDone(s.id) ? "done" : ""}">${checkbox(s)}<div class="name">${s.html}</div></li>`;

  function quizBox(id, title, text, url) {
    const r = progress.quiz[id];
    const result = r ? ` Best score ${r.best} of ${r.total}, last ${r.last} of ${r.total}.` : "";
    return `<div class="quiz-box"><div><h4>${title}</h4><p>${text}${result}</p></div>
      <a class="button primary" href="${url}">${r ? "Take it again" : "Start quiz"}</a></div>`;
  }

  const projectUrl = (t, p) => `${topicUrl(t)}/${p.id.split("-").pop()}`;
  const projectRow = (t) => (p) => `<li class="${isDone(p.id) ? "done" : ""}">${checkbox(p)}
    <div><div class="name"><a href="${projectUrl(t, p)}">${esc(p.title)}</a></div>
      <p>${p.kind === "Case study" ? "Professional case with data, assessment criteria and a model answer." : "An experiment to run and report."}${progress.notes[p.id] ? " You have a draft." : ""}</p></div>
    <div class="meta">${kindLabel(p.kind)}<span>${esc(p.time)}</span>${p.kind === "Research" ? "<span>Optional</span>" : ""}</div></li>`;

  const renderProject = (t, p) => `<p><a href="${topicUrl(t)}">Back to the topic</a></p>
    <article class="project">
      <div class="topic-head"><h2>${esc(p.title)}</h2>
        <label class="learn"><input type="checkbox" id="${p.id}" data-done="${p.id}"${isDone(p.id) ? " checked" : ""}>Done</label></div>
      <p class="lead">${esc(p.kind)}, ${esc(p.time)}. ${esc(t.title)}.</p>
      ${p.brief}
      <h3>Tasks</h3>${p.tasks}
      <h3>A good answer</h3>${p.criteria}
      <h3><label for="answer">Your answer</label></h3>
      <textarea id="answer" data-note="${p.id}" rows="12" placeholder="Write here. It is saved in this browser as you type."></textarea>
      <button type="button" id="download">Download as Markdown</button>
      ${p.answer ? `<details class="plan"><summary>Model answer (try it yourself first)</summary>${p.answer}</details>` : ""}
    </article>`;

  function topicView(t) {
    const minutes = t.lessons.filter((l) => !l.optional).reduce((sum, l) => sum + l.min, 0);
    const time = minutes ? `, about ${minutes >= 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60 ? `${minutes % 60} min` : ""}`.trim() : `${minutes} min`} without the optional ones` : "";
    return `<section class="topic">
      <div class="topic-head">${t.title === t.week.title ? "" : `<h3>${esc(t.title)}</h3>`}
        <label class="learn"><input type="checkbox" id="${t.id}" data-done="${t.id}"${isDone(t.id) ? " checked" : ""}>Topic learned</label></div>
      ${t.intro}
      ${t.lessons.length ? `<h4>Lessons <span>(${t.lessons.length}${time})</span></h4><ul class="items">${t.lessons.map(lessonRow).join("")}</ul>` : ""}
      ${t.note}
      ${t.practice.length ? `<h4>Practice ${t.practiceTime ? `<span>(${esc(t.practiceTime)})</span>` : ""}</h4><ul class="items text">${t.practice.map(textRow).join("")}</ul>` : ""}
      ${t.projects.length ? `<h4>Case study and research</h4><ul class="items">${t.projects.map(projectRow(t)).join("")}</ul>` : ""}
      ${t.quiz.length ? quizBox(t.id, "Topic quiz", `${count(t.quiz.length, "question")}.`, `${topicUrl(t)}/quiz`) : ""}
    </section>`;
  }

  const renderLibrary = () => `<a class="back" href="#/">All weeks</a>
    <header class="week-head"><div><h2>Reference documents</h2><p>Definitions, benchmark method and scripts that the lessons use.</p></div></header>
    ${library.map((g) => `<h4>${esc(g.title)}</h4><ul class="items docs">${g.items
      .map((d) => `<li><a href="#/file/${esc(d.path)}">${esc(d.title)}</a><code>${esc(d.path)}</code></li>`)
      .join("")}</ul>`).join("")}`;

  function renderWeek(w, t) {
    const percent = Math.round(100 * weekShare(w));
    const quizzed = w.topics.filter((x) => x.quiz.length);
    const pool = quizzed.reduce((n, x) => n + x.quiz.length, 0);
    const quizFile = `<code>web/quizzes/week-${String(w.n).padStart(2, "0")}.json</code>`;
    const missing = !w.written
      ? `The lessons of this week are not written yet. Add them to <code>${esc(w.source)}</code> and its questions to ${quizFile}, then run <code>python web/build.py</code>.`
      : pool ? "" : `This week has no quiz yet. Add its questions to ${quizFile}, then run <code>python web/build.py</code>.`;
    return `<a class="back" href="#/">All weeks</a>
      <header class="week-head"><div><h2>${esc(w.title)}</h2>
        <p>Week ${w.n}, ${esc(w.phase.title)}</p>
        ${w.written ? `<a class="button" href="#/resources/${w.id}">Resource list</a>` : ""}</div>
        <div class="ring" role="img" aria-label="${percent}% of this week done" style="--done:${weekShare(w)}">${percent}%</div></header>
      ${w.written ? `<details class="plan"><summary>Goals and plan of the week</summary>${w.head}</details>` : `<div class="plan">${w.head}</div>`}
      ${w.topics.length > 1 ? `<nav class="tabs" aria-label="Topics of this week">${w.topics
        .map((x) => {
          const s = steps(x);
          const state = isDone(x.id) ? "Learned" : s.length ? `${s.filter((i) => isDone(i.id)).length} of ${s.length} done` : "Not learned yet";
          return `<a href="${topicUrl(x)}" class="${isDone(x.id) ? "learned" : ""}"${x === t ? ' aria-current="true"' : ""}><span>${esc(x.title)}</span><small>${state}</small><div class="bar" aria-hidden="true"><i style="width:${100 * topicShare(x)}%"></i></div></a>`;
        })
        .join("")}</nav>` : ""}
      ${topicView(t)}
      ${missing ? `<div class="empty"><p>${missing}</p></div>` : ""}
      ${quizzed.length > 1 ? quizBox(w.id, "Week quiz", `${Math.min(WEEK_QUIZ_SIZE, pool)} random questions from all the topics of the week.`, `#/${w.id}/quiz`) : ""}
      ${w.selfcheck.length ? `<h4>Self-check <span>(answer out loud, without looking)</span></h4><ul class="items text">${w.selfcheck.map(textRow).join("")}</ul>` : ""}`;
  }

  // --- Quiz ---
  let quiz = null; // {key, title, back, list: [{q, order, picked}], at}

  // A week quiz takes the same number of questions from each topic, give or take one.
  function weekSample(w) {
    const piles = shuffle(w.topics.map((t) => shuffle(t.quiz)).filter((p) => p.length));
    const out = [];
    for (let i = 0; out.length < WEEK_QUIZ_SIZE && piles.some((p) => i < p.length); i++)
      for (const p of piles) if (i < p.length && out.length < WEEK_QUIZ_SIZE) out.push(p[i]);
    return shuffle(out);
  }

  function startQuiz(key, title, back, list) {
    quiz = { key, title, back, at: 0, list: list.map((q) => ({ q, order: shuffle(q.options.keys()), picked: null })) };
  }

  const mark = (d) => `<svg viewBox="0 0 18 18" aria-hidden="true"><path d="${d}"/></svg>`;
  const refLink = (q) =>
    q.ref ? `<p><a href="#/file/${esc(q.ref)}">Read more in ${esc(q.ref)}</a></p>`
    : q.topic.intro ? `<p><a href="#/explain/${q.topic.id}">Read the explanation of this topic</a></p>` : "";

  function renderQuiz() {
    const { list, at } = quiz;
    if (at >= list.length) return renderResult();
    const { q, order, picked } = list[at];
    const answered = picked !== null;
    return `<section class="quiz"><div class="quiz-head"><a href="${quiz.back}">Leave the quiz</a><p>Question ${at + 1} of ${list.length}</p></div>
      <h2>${esc(quiz.title)}</h2>
      <div class="bar" aria-hidden="true"><i style="width:${(100 * (at + (answered ? 1 : 0))) / list.length}%"></i></div>
      <p class="question">${q.q}</p>
      <ol class="options">${order
        .map((o, i) => {
          const verdict = !answered ? "" : o === 0 ? "right" : o === picked ? "wrong" : "";
          const label = { right: `${mark("m3.5 9.5 3.5 3.5 7.5-8")}Correct`, wrong: `${mark("m4.5 4.5 9 9m0-9-9 9")}Your answer`, "": "" }[verdict];
          return `<li><button type="button" data-pick="${o}" class="${verdict}"${answered ? " disabled" : ""}>
            <span class="key">${i + 1}</span><span>${q.options[o]}</span><span class="verdict">${label}</span></button></li>`;
        })
        .join("")}</ol>
      <div aria-live="polite">${answered
        ? `<div class="why"><p><strong>${picked === 0 ? "Correct." : "Not quite."}</strong> ${q.why}</p>${refLink(q)}</div>
           <button type="button" class="primary" id="next">${at + 1 < list.length ? "Next question" : "See the result"}</button>`
        : ""}</div></section>`;
  }

  function renderResult() {
    const wrong = quiz.list.filter((x) => x.picked !== 0);
    const right = quiz.list.length - wrong.length;
    const passed = right / quiz.list.length >= PASS;
    const topic = topics.find((t) => t.id === quiz.key);
    return `<section class="quiz"><h2>${esc(quiz.title)}</h2>
      <p class="score">${right} of ${quiz.list.length}</p>
      <p>${wrong.length === 0 ? "All correct." : passed ? "Passed. Go over the ones you missed below." : `You need ${Math.ceil(PASS * quiz.list.length)} to pass. Go over the ones you missed and try again.`}</p>
      <div class="row">
        ${topic && passed && !isDone(topic.id) ? `<button type="button" class="primary" id="learned">Mark topic as learned</button>` : ""}
        ${wrong.length ? `<button type="button" id="retry">Retry the ${count(wrong.length, "missed question")}</button>` : ""}
        <a class="button" href="${quiz.back}">Back</a></div>
      ${wrong.length ? `<h4>Missed</h4><ul class="review">${wrong
        .map(({ q, picked }) => `<li><p><strong>${q.q}</strong></p><p>You chose: ${q.options[picked]}</p><p>Correct: ${q.options[0]}</p><p>${q.why}</p>${refLink(q)}</li>`)
        .join("")}</ul>` : ""}</section>`;
  }

  function pick(option) {
    const item = quiz.list[quiz.at];
    if (!item || item.picked !== null) return;
    item.picked = option;
    const rest = progress.missed.filter((id) => id !== item.q.id);
    progress.missed = option === 0 ? rest : [...rest, item.q.id];
    save();
    render();
    $("next").focus();
  }

  function advance() {
    quiz.at++;
    if (quiz.at === quiz.list.length && quiz.key) {
      const score = quiz.list.filter((x) => x.picked === 0).length;
      const before = progress.quiz[quiz.key];
      const total = quiz.list.length;
      const best = before && before.total === total ? Math.max(before.best, score) : score;
      progress.quiz[quiz.key] = { best, last: score, total, date: new Date().toISOString() };
      save();
    }
    render();
    $("main").scrollTop = 0;
    $("main").focus();
  }

  let shown = null; // topic on screen

  // --- Router: #/, #/w01, #/w01/2, #/w01/2/quiz, #/w01/2/case, #/w01/2/research, #/w01/quiz, #/review, #/resources, #/resources/w01, #/library, #/explain/w00-t1, #/file/<path> ---
  function render() {
    const path = decodeURIComponent(location.hash.replace(/^#\/?/, ""));
    const [head, second, third] = path.split("/");
    let week = weeks.find((w) => w.id === head);
    let topic = week && week.topics[Number(second) - 1];
    document.body.classList.toggle("home", path === "");
    const explained = head === "explain" && topics.find((t) => t.id === second);
    const opened = topic && topic.projects.find((p) => p.id === `${topic.id}-${third}`);
    const inQuiz = path === "review" || (week && (second === "quiz" || (topic && third === "quiz")));

    if (path.startsWith("file/") && files[path.slice(5)]) {
      $("main").innerHTML = `<p><a href="#/" id="go-back">Back</a></p><article class="file">${files[path.slice(5)]}</article>`;
    } else if (explained) {
      $("main").innerHTML = `<p><a href="#/" id="go-back">Back</a></p><article class="file"><h1>${esc(explained.title)}</h1>${explained.intro}</article>`;
    } else if (opened) {
      $("main").innerHTML = renderProject(topic, opened);
      $("answer").value = progress.notes[opened.id] || "";
    } else if (head === "resources") {
      $("main").innerHTML = renderResources();
    } else if (path === "library") {
      $("main").innerHTML = renderLibrary();
    } else if (inQuiz) {
      if (!quiz || quiz.path !== path) {
        if (path === "review") startQuiz("", "Missed questions", "#/", shuffle(missed().map((id) => questions.get(id))));
        else if (second === "quiz") startQuiz(week.id, `Week ${week.n} quiz`, `#/${week.id}`, weekSample(week));
        else startQuiz(topic.id, topic.title, topicUrl(topic), shuffle(topic.quiz));
        quiz.path = path;
      }
      $("main").innerHTML = quiz.list.length
        ? renderQuiz()
        : `<h2>No questions here</h2><p>There is nothing to answer right now.</p><a class="button" href="${quiz.back}">Back</a>`;
    } else {
      // Without a topic in the URL, pick the first one to learn and stay on it while it gets ticked.
      topic = topic || shown || (week ? week.topics : topics).find((t) => !isDone(t.id)) || (week || weeks[0]).topics[0];
      shown = topic;
      week = topic.week;
      $("main").innerHTML = renderWeek(week, topic);
    }
    $("library").toggleAttribute("aria-current", path === "library");
    $("resources").toggleAttribute("aria-current", head === "resources");
    renderRoute(path.startsWith("file/") || explained || path === "review" || path === "library" || head === "resources" ? null : week);
  }

  let lastPath = null;
  function navigate() {
    const path = location.hash;
    shown = null;
    const fromRoute = $("stations").contains(document.activeElement);
    // Leaving a finished quiz starts a new one next time; opening a reference keeps it.
    if (quiz && path !== `#/${quiz.path}` && !/^#\/(file|explain)\//.test(path)) quiz = null;
    render();
    const sameWeek = lastPath !== null && /^#\/w\d+(\/\d+)?$/.test(path) && /^#\/w\d+(\/\d+)?$/.test(lastPath) && path.slice(0, 5) === lastPath.slice(0, 5);
    if (!sameWeek) {
      $("main").scrollTop = 0;
      scrollTo(0, 0);
      const target = path.match(/^#\/resources\/(w\d+)$/);
      if (target) $(`res-${target[1]}`)?.scrollIntoView();
    }
    if (lastPath === null) document.querySelector("#stations [aria-current]")?.scrollIntoView({ block: "center" });
    if (fromRoute) document.querySelector("#stations [aria-current]")?.focus({ preventScroll: true });
    lastPath = path;
  }

  // --- Events ---
  document.addEventListener("change", (e) => {
    const id = e.target.dataset.done;
    if (!id) return;
    setDone(id, e.target.checked);
    const folds = () => [...$("main").querySelectorAll("details")];
    const open = folds().map((d) => d.open);
    render();
    folds().forEach((d, i) => { d.open = open[i]; });
    $(id)?.focus();
  });

  $("main").addEventListener("input", (e) => {
    const id = e.target.dataset.note;
    if (!id) return;
    if (e.target.value.trim()) progress.notes[id] = e.target.value;
    else delete progress.notes[id];
    save();
  });

  // "toggle" does not bubble, so listen in the capture phase.
  $("stations").addEventListener("toggle", (e) => {
    const n = Number(e.target.dataset.phase);
    if (e.target.open) openPhases.add(n);
    else openPhases.delete(n);
  }, true);

  $("main").addEventListener("click", (e) => {
    const b = e.target.closest("button, a");
    if (!b) return;
    if (b.dataset.pick) pick(Number(b.dataset.pick));
    else if (b.id === "next") advance();
    else if (b.id === "download") {
      const title = $("main").querySelector("h2").textContent;
      download(`${$("answer").dataset.note}.md`, `# ${title}\n\n${$("answer").value.trim()}\n`, "text/markdown");
    }
    else if (b.id === "learned") {
      setDone(quiz.key, true);
      location.hash = quiz.back;
    } else if (b.id === "retry") {
      const path = quiz.path;
      startQuiz("", `${quiz.title.replace(/ \(missed\)$/, "")} (missed)`, quiz.back, shuffle(quiz.list.filter((x) => x.picked !== 0).map((x) => x.q)));
      quiz.path = path;
      render();
      $("main").scrollTop = 0;
    } else if (b.id === "go-back" && history.length > 1) {
      e.preventDefault();
      history.back();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (!quiz || e.target.matches?.("textarea, input") || e.ctrlKey || e.metaKey || e.altKey || !/^[1-9]$/.test(e.key)) return;
    document.querySelectorAll("[data-pick]:enabled")[Number(e.key) - 1]?.click();
  });

  function download(name, text, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  $("export").addEventListener("click", () => download("llmops-progress.json", JSON.stringify(progress, null, 1), "application/json"));
  $("import").addEventListener("click", () => $("import-file").click());
  $("import-file").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      const raw = JSON.parse(await file.text());
      if (!raw || typeof raw.done !== "object") throw new Error("not a progress file");
      if (!confirm("Replace the progress saved in this browser with the one in the file?")) return;
      progress = clean(raw);
      save();
      render();
      $("notice").textContent = "Progress imported.";
    } catch {
      $("notice").textContent = "That file is not a progress export, so nothing was changed.";
    }
  });

  // --- Theme: follows the system until the button picks the other one ---
  const THEME_KEY = "k8s-llmops-lab.theme";
  const systemDark = matchMedia("(prefers-color-scheme: dark)");
  const SUN = '<circle cx="10" cy="10" r="3.6"/><path d="M10 1.8v1.8m0 12.8v1.8M1.8 10h1.8m12.8 0h1.8M4.2 4.2l1.3 1.3m9 9 1.3 1.3m0-11.600-1.300 1.300m-9 9-1.300 1.300"/>';
  const MOON = '<path d="M17 11.800A7.300 7.300 0 0 1 8.200 3a7.300 7.300 0 1 0 8.800 8.800z"/>';
  const isDark = () => (document.documentElement.dataset.theme || (systemDark.matches ? "dark" : "light")) === "dark";
  function applyTheme(theme) {
    if (theme) document.documentElement.dataset.theme = theme;
    else delete document.documentElement.dataset.theme;
    $("theme").innerHTML = `<svg viewBox="0 0 20 20" aria-hidden="true">${isDark() ? SUN : MOON}</svg>`;
    $("theme").title = `Switch to ${isDark() ? "light" : "dark"} mode`;
    $("theme").setAttribute("aria-label", $("theme").title);
  }
  $("theme").addEventListener("click", () => {
    const dark = !isDark();
    const theme = dark === systemDark.matches ? "" : dark ? "dark" : "light"; // back to the system's: follow it again
    applyTheme(theme);
    try {
      if (theme) localStorage.setItem(THEME_KEY, theme);
      else localStorage.removeItem(THEME_KEY);
    } catch {} // blocked storage: the theme lasts until the page closes
  });
  systemDark.addEventListener("change", () => applyTheme(document.documentElement.dataset.theme));
  applyTheme(document.documentElement.dataset.theme);

  // Another tab changed the progress or the theme.
  addEventListener("storage", (e) => {
    if (e.key === THEME_KEY) applyTheme(e.newValue);
    if (e.key !== KEY) return;
    progress = load();
    render();
  });
  addEventListener("hashchange", navigate);
  navigate();
}
