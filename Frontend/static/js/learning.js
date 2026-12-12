(() => {
  "use strict";
  const {
    app,
    api,
    one,
    esc,
    date,
    number,
    icon,
    coin,
    media,
    art,
    wallet,
    busy,
    loading,
    error,
    modal,
    confirm,
    progress,
    metric,
    orders,
  } = Orbit;
  if (!KTAuth.currentUser()) return;
  const screen = app.dataset.screen;
  const lang = () => KTSettings.read().lang;
  const data = (r) => r.data ?? r;
  const byId = (rows, id) => rows.find((r) => String(r.id) === String(id));
  const includes = (s, t) => String(s ?? "").toLowerCase().includes(String(t ?? "").trim().toLowerCase());
  // The local journal stores references and summaries returned by the API. It never grants rewards or unlocks modules.
  const { userKey } = Orbit;
  const key = "pdp.journal.1." + userKey();
  function read() {
    try {
      const j = JSON.parse(localStorage.getItem(key));
      if (j?.active && Array.isArray(j.log)) return j;
    } catch {}
    return { active: {}, log: [] };
  }
  let journal = read();
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(journal));
    } catch {}
  }
  window.addEventListener("storage", (e) => {
    if (e.key === key) journal = read();
  });
  const attempts = (id) => journal.log.filter((r) => r.id === id);
  const done = (id) => attempts(id).some((r) => !r.unanswered);
  const best = (id) => Math.max(...attempts(id).map((r) => r.percent));
  function recent(limit = 5) {
    return journal.log.length
      ? journal.log
          .slice(0, limit)
          .map(
            (r) =>
              `<a class="order-row" href="bilim.html#result/${esc(r.session)}"><span class="stamp">${icon("test")}</span><div><b>${esc(r.name)}</b><small>${date(r.date)} · ${esc(r.spent_time)}</small></div><b>${number(r.percent)}%</b></a>`,
          )
          .join("")
      : "<p>Testni tugatganingizda natijangiz shu yerda ko‘rinadi.</p>";
  }
  function panel(title, href, label, content) {
    return `<section class="sheet panel"><div class="line"><h3>${title}</h3><a class="text-link" href="${href}">${label} →</a></div>${content}</section>`;
  }
  async function dashboard() {
    try {
      const d = data(await api.dashboard());
      const s = d.student || {}, c = d.course || {}, f = d.finance || {}, w = d.coins || {}, l = d.lesson || {}, scores = d.scores || {};
      PDPApi.identity.set(s, c);
      PDPStudentTopbar.setData(d);
      wallet(w.total_coin);
      const day = Array.isArray(l.lesson_date) ? l.lesson_date[0] : l.lesson_date;
      const chart = (d.module_barchart || [])
        .map((m, i) => {
          const n = m.score ?? m.value ?? m.percent ?? m.total_score;
          return (
            '<div class="line">' +
            esc(m.module_name || m.name || m.label || "Modul " + (i + 1)) +
            "<b>" +
            number(n) +
            "%</b></div>" +
            progress(n)
          );
        })
        .join("");
      const next = l.id || day || l.start_time;
      const first = s.first_name || s.full_name?.split(" ")[0] || "O‘quvchi";
      app.innerHTML = `<section class="feature welcome"><div><span class="eyebrow">${esc([c.name, s.group_name].filter(Boolean).join("  •  ")) || "PDP Junior"}</span>
 <h2>Salom, ${esc(first)}!</h2><p>Bugun qaysi mavzuni sinab ko‘ramiz?</p>
 <div class="button-row"><a class="action light" href="bilim.html">${icon("test")} Testlarni ochish</a><a class="action glass" href="lessons.html">Darslar ${icon("arrow")}</a></div></div>${art()}</section>
 ${d.sync_warning ? '<p class="warn">' + esc(d.sync_warning) + "</p>" : ""}
 <div class="metrics">${metric("Umumiy ball", number(scores.total_score), "star", "purple", "ranking.html")}${metric("Coin balansi", number(w.total_coin), "coin", "gold", "coin.html")}${metric("Davomat", number(f.attendance_average_percent) + "%", "calendar", "mint", "lessons.html")}${metric("Qarzdorlik", number(f.all_debtor) + " so‘m", "card", "blue", "payment.html")}</div>
 <div class="split">
 ${panel("O‘quv jarayoni", "lessons.html", "Darslar", '<div id="course-progress"><div class="skeleton small"><i></i></div></div>' + chart)}
 ${panel("Keyingi dars", "lessons.html", "Kurs", `<div class="schedule"><span class="stamp">${icon("calendar")}</span><div><b>${next ? esc(c.name) + " · " + date(day) : "Dars hali belgilanmagan"}</b><small>${next ? esc([l.start_time, l.end_time].filter(Boolean).join(" – ") + " " + (l.status || "")) : "Vaqt belgilanganda shu yerda ko‘rinadi."}</small></div></div>${l.attendance ? "<p>Davomat · " + esc(l.attendance) + "</p>" : ""}`)}
 ${panel("Oxirgi testlar", "bilim.html", "Barchasi", recent() + "<small>Shu brauzerdagi natijalar</small>")}
 ${panel("Coin hisobi", "coin.html", "Coinlarim", `<div class="line">Akademiyadan <b>${number(w.api_coin)} ${coin}</b></div><div class="line">Testlardan <b>${number(w.test_coin)} ${coin}</b></div><div class="line">Sarflangan <b>${number(w.spent_coin)} ${coin}</b></div><div id="latest-orders"></div>`)}
 </div>
 ${panel("Akademiya yangiliklari", "gallery.html", "Galereya", '<div id="bulletin"><div class="skeleton small"><i></i></div></div>')}
 <div class="sheet line identity"><div><b>${esc(s.full_name)}</b><small>${esc(s.phone_number)}</small></div><a class="text-link" href="profile.html">Profil va yutuqlar →</a></div>${d.last_synced_at ? "<small>Yangilandi · " + date(d.last_synced_at) + "</small>" : ""}`;
      PDPApi.public
        .gallery()
        .then((r) => {
          const rows = data(r).items || [];
          one("#bulletin").innerHTML =
            rows
              .slice(0, 3)
              .map((item) => {
                const name =
                  typeof item.title === "string" ? item.title : item.title?.[lang()] || item.title?.uz || "Yangilik";
                return `<a class="order-row" href="gallery.html?post=${encodeURIComponent(item.id)}"><div><b>${esc(name)}</b><small>${esc(item.date)}</small></div>${icon("arrow")}</a>`;
              })
              .join("") || "<p>Hozircha yangilik yo‘q.</p>";
        })
        .catch(() => (one("#bulletin").textContent = "Yangiliklar yuklanmadi."));
      api
        .shopOrders()
        .then((r) => (one("#latest-orders").innerHTML = orders(data(r).slice(0, 2))))
        .catch(() => (one("#latest-orders").textContent = "Buyurtmalarni yuklab bo‘lmadi."));
      try {
        const { modules } = data(await api.modules()),
          available = data(await api.testLessons()).modules;
        const current =
            available.find((m) => m.lessons.some((l) => l.questions_count && !done(l.id))) ||
            available.filter((m) => m.lessons.some((l) => l.questions_count)).at(-1) ||
            available[0],
          count = modules.length;
        one("#course-progress").innerHTML = count
          ? `<div class="line"><b>${esc(c.name)}</b><small>${available.length} / ${count} modul ochiq</small></div>${progress((100 * available.length) / count)}${current ? `<a class="schedule" href="lessons.html#/module/${current.id}"><span class="stamp">${icon("book")}</span><div><b>${esc(current.name)}</b><small>${current.lessons_count} ta dars</small></div>${icon("arrow")}</a>` : ""}`
          : "<p>Modullar hali qo‘shilmagan.</p>";
      } catch {
        one("#course-progress").textContent = "Modul ma’lumotlari hozircha mavjud emas.";
      }
    } catch (e) {
      error(e, dashboard);
    }
  }
  let modules = [],
    tests = [],
    course,
    filter = "",
    term = "",
    current,
    timer,
    working = false,
    version = 0;
  async function curriculum() {
    const visible = data(await api.testLessons());
    course = visible.course;
    modules = visible.modules.map((m) => ({ ...m, open: true }));
    tests = modules.flatMap((m) =>
      m.lessons.filter((l) => l.questions_count > 0).map((l) => ({ ...l, module: m.id, subject: m.name })),
    );
    if (screen === "lessons") {
      const [all, list] = await Promise.all([api.modules(), api.lessons()]);
      modules = data(all).modules.map(
        (m) =>
          byId(modules, m.id) || {
            ...m,
            open: false,
            lessons: data(list).lessons.filter((l) => l.module_id === m.id),
          },
      );
    }
  }
  function testLink(t) {
    const resume = journal.active[t.id];
    return `<button class="action" data-start="${t.id}">${resume ? "Davom etish" : done(t.id) ? "Qayta ishlash" : "Boshlash"} ${icon("arrow")}</button>`;
  }
  function renderList(m) {
    const target = one("#items");
    if (screen === "bilim") {
      const items = tests.filter(
        (t) => (!filter || String(t.module) === filter) && includes(t.name + " " + t.subject, term),
      );
      target.innerHTML = items
        .map(
          (t) =>
            `<article class="sheet test-item"><span class="stamp">${icon("test")}</span><div><small>${esc(t.subject)}</small><h3>${esc(t.name)}</h3><small>${t.questions_count} ta savol · ${t.estimated_duration_minutes} daqiqa${t.difficulty ? " · " + esc(t.difficulty) : ""}${attempts(t.id).length ? " · Eng yaxshi " + best(t.id) + "%" : ""}</small></div><span class="prize">${coin} +1 / savol</span>${testLink(t)}</article>`,
        )
        .join("");
    } else if (m) {
      target.innerHTML = m.lessons
        .filter((l) => includes(l.name, term))
        .map(
          (l) =>
            `<article class="sheet test-item"><span class="stamp">${l.order}</span><div><h3>${esc(l.name)}</h3><small>${l.questions_count ? l.questions_count + " ta savol · " + l.estimated_duration_minutes + " daqiqa" : "Test hali qo‘shilmagan"}${done(l.id) ? " · Bajarildi" : ""}</small></div>${l.questions_count ? testLink(l) : ""}</article>`,
        )
        .join("");
    } else {
      target.innerHTML = modules
        .filter((x) => includes(x.name + " " + x.lessons.map((l) => l.name).join(" "), term))
        .map((x) => {
          const group = x.lessons.filter((l) => l.questions_count),
            complete = group.filter((l) => done(l.id)).length;
          return `<a class="sheet module ${x.open ? "" : "locked"}" ${x.open ? 'href="#/module/' + x.id + '"' : 'aria-disabled="true"'}><div class="line"><span class="stamp">${icon(x.open ? "book" : "lock")}</span><small>${x.order}-modul</small></div><h3>${esc(x.name)}</h3><p>${x.lessons_count} ta dars · ${x.open ? group.length + " ta test" : "Yopiq"}</p>${x.open ? progress((100 * complete) / (group.length || 1)) + '<div class="line"><small>' + complete + " ta test bajarildi</small>" + icon("arrow") + "</div>" : ""}</a>`;
        })
        .join("");
    }
    if (!target.childElementCount)
      target.innerHTML =
        '<div class="sheet blank"><h3>' +
        (term || filter
          ? "Hech narsa topilmadi"
          : screen === "bilim"
            ? "Hozircha testlar yo‘q"
            : "Darslar topilmadi") +
        "</h3><p>" +
        (term || filter ? "Filtr yoki qidiruvni o‘zgartiring." : "Kurs yangilanganda shu yerda ko‘rinadi.") +
        "</p></div>";
  }
  function library(m) {
    const exams = screen === "bilim";
    const completed = tests.filter((t) => done(t.id)).length;
    const scores = tests.flatMap((t) => attempts(t.id).map((a) => a.percent));
    const trend = journal.log.slice(0, 8).reverse();
    const chart =
      trend.length > 1
        ? '<div class="trend" aria-label="So‘nggi urinishlar">' +
          trend
            .map(
              (x) =>
                '<a href="#result/' +
                esc(x.session) +
                '" title="' +
                esc(x.name) +
                '"><small>' +
                number(x.percent) +
                '%</small><i style="height:' +
                Math.max(3, Math.min(100, +x.percent)) +
                'px"></i></a>',
            )
            .join("") +
          "</div>"
        : "";
    app.innerHTML = `<section class="feature compact"><div><span class="eyebrow">${esc(course.name)}</span><h2>${exams ? "Bilimingizni sinang" : m ? esc(m.name) : "Kurs modullari"}</h2><p>${exams ? "Har bir savolga ilk to‘g‘ri javob uchun 1 coin." : "Moduldagi barcha test savollariga javob berib, keyingisini oching."}</p></div>${art()}</section>
 ${exams ? `<div class="metrics trio">${metric("Ochiq testlar", tests.length, "book", "blue", "#available")}${metric("Bajarilgan", completed, "check", "mint", "#history")}${metric("Eng yaxshi natija", scores.length ? Math.max(...scores) + "%" : "—", "star", "gold", "#history")}</div>${progress((100 * completed) / (tests.length || 1))}` : ""}
 <div class="tools" id="available">${
   m
     ? '<a class="text-link" href="#/modules">← Barcha modullar</a>'
     : exams
       ? '<select class="search" aria-label="Modullar"><option value="">Barcha modullar</option>' +
         modules
           .filter((x) => tests.some((t) => t.module === x.id))
           .map((x) => '<option value="' + x.id + '">' + esc(x.name) + "</option>")
           .join("") +
         "</select>"
       : "<h3>Modulni tanlang</h3>"
 }
 <input type="search" class="search" aria-label="Qidirish" placeholder="Mavzu qidirish…"></div>
 <div class="${exams || m ? "test-list" : "module-list"}" id="items"></div>
 ${exams ? '<section id="history" class="sheet panel"><h3>Oxirgi natijalar</h3>' + chart + '<div id="attempt-list">' + recent() + "</div>" + (journal.log.length > 5 ? '<button class="text-link" id="show-all">Barchasini ko‘rish</button>' : "") + "</section>" : ""}<small>Bajarilgan testlar va natijalar shu brauzerdagi urinishlar asosida ko‘rsatiladi.</small>`;
    one("#show-all")?.addEventListener("click", (e) => {
      one("#attempt-list").innerHTML = recent(400);
      e.target.remove();
    });
    term = filter = "";
    renderList(m);
    one("#studio input").oninput = (e) => {
      term = e.target.value;
      renderList(m);
    };
    const select = one("#studio select");
    if (select)
      select.onchange = (e) => {
        filter = e.target.value;
        renderList(m);
      };
  }
  function askStart(id) {
    const t = byId(tests, id);
    if (!t) return;
    if (journal.active[id]) {
      location.hash = "test/" + id;
      return;
    }
    confirm(
      t.name,
      `<p>${t.questions_count} ta savol · ${t.estimated_duration_minutes} daqiqa</p><p>Vaqt test ochilganda boshlanadi. Javoblarni vaqt tugashidan oldin yuboring. Yuborilgan javobni o‘zgartirib bo‘lmaydi.</p>`,
      "Testni boshlash",
      () => {
        location.hash = "test/" + id;
      },
    );
  }
  const clock = (n) => String(Math.floor(n / 60)).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0");
  function storeActive() {
    const { id, sid, answers, drafts, index } = current;
    journal.active[id] = { sid, answers, drafts, index };
    save();
  }
  async function start(t, v) {
    loading("Savollar olinmoqda");
    const legacy = "pdp_active_test_" + course.id + "_" + t.id;
    const saved = journal.active[t.id] || {};
    let sid = saved.sid;
    try {
      sid = sid || localStorage.getItem(legacy) || sessionStorage.getItem(legacy);
    } catch {}
    let r;
    if (sid) {
      try {
        r = data(await api.testSession(sid, lang()));
      } catch (e) {
        if (e.status !== 404) throw e;
        delete journal.active[t.id];
        save();
        try {
          localStorage.removeItem(legacy);
          sessionStorage.removeItem(legacy);
        } catch {}
        return error(
          new Error("Oldingi test topilmadi. Testlar ro‘yxatiga qayting."),
          () => (location.hash = "list"),
        );
      }
    } else r = data(await api.startTest({ lesson_id: t.id, module_id: t.module }, lang()));
    const session = r.session;
    if (v !== version) {
      journal.active[t.id] = { ...saved, sid: session.session_id };
      save();
      return;
    }
    sid = session.session_id;
    current = {
      ...t,
      sid,
      questions: r.questions.map((q) => q.question),
      answers: saved.answers || {},
      drafts: saved.drafts || {},
      index: saved.index || 0,
      answered: session.answered_count,
      deadline: Date.now() + 1000 * session.remaining_seconds,
      legacy,
    };
    storeActive();
    if (session.is_finished) return result(sid, t.id);
    if (!current.questions[current.index]) current.index = 0;
    if (!session.remaining_seconds) current.deadline = Date.now() + 1300;
    if (!current.questions.length) throw new Error("Savollar topilmadi.");
    drawQuestion();
    timer = setInterval(tick, 500);
    tick();
  }
  function tick() {
    const el = one("#time");
    if (!el || !current) return;
    const left = Math.max(0, Math.ceil((current.deadline - Date.now()) / 1000));
    el.textContent = clock(left);
    el.classList.toggle("urgent", left < 60);
    if (!left && !working) {
      clearInterval(timer);
      document.querySelectorAll(".orbit-dialog").forEach((d) => d.close());
      // Never request a result early if the local clock drifted.
      route();
    }
  }
  function drawQuestion(reset = true) {
    const c = current,
      q = c.questions[c.index],
      saved = c.answers[q.id],
      chosen = saved?.selected_option || c.drafts[q.id];
    const count = c.questions.length;
    const last = c.answered >= count - 1 && !saved;
    const nextIndex =
      c.index + 1 < count ? c.index + 1 : c.questions.findIndex((x) => !c.answers[x.id] && x.id !== q.id);
    const url = media(q.image_url);
    app.innerHTML = `<div class="sheet quiz"><div class="line"><a href="#list" class="text-link">← Testlar</a><b class="clock">${icon("clock")} <span id="time">—</span></b></div>
 <small>${esc(c.name)} · ${c.answered} / ${count} ta javob yuborildi</small>${progress((100 * c.answered) / count)}
 <div class="steps">${c.questions.map((x, i) => `<button class="${c.answers[x.id] ? "sent" : c.drafts[x.id] ? "draft" : ""}" aria-pressed="${c.index === i}" data-index="${i}">${i + 1}</button>`).join("")}</div>
 <div class="quiz-key"><span>Yuborildi</span><span>Tanlandi</span><button class="text-link" data-skip>Javobsiz (${c.questions.filter((x) => !c.answers[x.id] && !c.drafts[x.id]).length})</button></div>
 <h2 data-no-translate>${esc(q.text)}</h2>${url ? '<img class="question-img" src="' + url + '" alt="Savol rasmi">' : ""}
 <div class="choices" data-no-translate>${Object.entries(q.options)
   .map(
     ([k, v]) =>
       `<button data-choice="${esc(k)}" class="choice ${saved ? (k === saved.correct_option ? "right" : k === chosen ? "wrong" : "") : ""}" aria-pressed="${chosen === k}" ${saved ? "disabled" : ""}><b>${esc(k)}</b><span>${esc(v)}</span></button>`,
   )
   .join("")}</div>
 <p role="status" id="feedback">${saved ? (saved.is_correct ? "To‘g‘ri javob!" : "To‘g‘ri javob — " + esc(saved.correct_option)) : chosen ? "Javob tanlandi. Uni hozir yoki test oxirida yuboring." : "Variantni tanlang va javobni yuboring."}</p>
 <div class="button-row"><button class="action soft" data-index="${c.index - 1}" ${c.index ? "" : "disabled"}>Oldingi</button>
 ${!saved ? `<button class="action" data-send ${chosen ? "" : "disabled"}>${last ? "Yuborish va yakunlash" : "Javobni yuborish"}</button>` : ""}
 <button class="action ${saved ? "" : "soft"}" data-index="${nextIndex}" ${nextIndex < 0 ? "disabled" : ""}>Keyingi</button></div>
 <button class="text-link end-test" data-end>Testni yakunlash</button></div>`;
    tickDisplay();
    if (reset) one(".quiz").scrollIntoView({ block: "start" });
  }
  function tickDisplay() {
    one("#time").textContent = clock(Math.max(0, Math.ceil((current.deadline - Date.now()) / 1000)));
  }
  // An interrupted response may already have been recorded. Reconcile using the server's count.
  async function submitChoice(c, q) {
    const a = data(await api.answerTest(c.sid, { question_id: q.id, selected_option: c.drafts[q.id] }));
    if (c !== current) return false;
    c.answers[q.id] = a;
    delete c.drafts[q.id];
    c.deadline = Date.now() + a.remaining_seconds * 1000;
    c.answered = Math.max(c.answered + (a.already_answered ? 0 : 1), Object.keys(c.answers).length);
    storeActive();
    if (a.finished) return true;
    if (a.already_answered) {
      const { session } = data(await api.testSession(c.sid, lang()));
      c.answered = session.answered_count;
      c.deadline = Date.now() + 1000 * session.remaining_seconds;
      return session.is_finished;
    }
    return false;
  }
  function updateBalance() {
    api
      .shopBalance()
      .then((x) => wallet(x.data.balance))
      .catch(() => wallet(null));
  }
  async function deliver(c, questions, finish, dialog) {
    if (working || current !== c) return;
    working = true;
    if (one("[data-send]")) busy(one("[data-send]"));
    try {
      for (const [i, q] of questions.entries()) {
        if (current !== c) return;
        if (dialog) one("[data-ok]", dialog).textContent = i + 1 + " / " + questions.length;
        const finished = await submitChoice(c, q);
        if (current !== c) return;
        if (finished) return await result(c.sid, c.id);
      }
      if (finish) return await result(c.sid, c.id);
      updateBalance();
      drawQuestion(false);
    } catch (e) {
      if (current !== c) return;
      try {
        const { session } = data(await api.testSession(c.sid, lang()));
        if (current !== c) return;
        if (session.is_finished) return await result(c.sid, c.id);
        c.answered = session.answered_count;
        c.deadline = Date.now() + 1000 * session.remaining_seconds;
      } catch {}
      if (current !== c) return;
      updateBalance();
      drawQuestion(false);
      one("#feedback").textContent = e.message + " Tanlovlaringiz saqlandi. Qayta urinib ko‘ring.";
    } finally {
      working = false;
    }
  }
  function send(dialog) {
    const c = current;
    if (!c) return;
    const q = c.questions[c.index];
    if (c.drafts[q.id] && !c.answers[q.id]) return deliver(c, [q], false, dialog);
  }
  async function result(sid, id) {
    clearInterval(timer);
    const v = version;
    current = null;
    loading("Natija hisoblanmoqda");
    try {
      const r = data(await api.testResult(sid, lang()));
      if (v !== version) return;
      const prev = journal.log.find((x) => x.session === sid);
      if (id) {
        journal.log = [
          {
            id,
            name: byId(tests, id)?.name || current?.name,
            session: sid,
            percent: r.percent,
            spent_time: r.spent_time,
            unanswered: r.unanswered,
            date: prev?.date || new Date().toISOString(),
          },
          ...journal.log.filter((x) => x.session !== sid),
        ].slice(0, 400);
        delete journal.active[id];
        save();
        try {
          const old = "pdp_active_test_" + course.id + "_" + id;
          localStorage.removeItem(old);
          sessionStorage.removeItem(old);
        } catch {}
      }
      api
        .shopBalance()
        .then((x) => wallet(x.data.balance))
        .catch(() => wallet(null));
      app.innerHTML = `<section class="sheet quiz result"><div class="ring-score" style="--score:${Number(r.percent)}%"><b>${number(r.percent)}%</b></div>
 <h2>${r.unanswered ? "Test yakunlandi · javobsiz savollar bor" : r.percent === 100 ? "Ajoyib! Barchasi to‘g‘ri" : r.percent >= 70 ? "Yaxshi natija!" : "Test yakunlandi"}</h2>
 <p>${r.percent === 100 ? "Keyingi mavzuga o‘tishga tayyorsiz." : "Xatolarni ko‘rib chiqing va yana mashq qiling."}</p>
 <div class="result-grid">${[
   ["Ball", r.correct + " / " + r.total],
   ["To‘g‘ri", r.correct],
   ["Xato", r.wrong],
   ["Javobsiz", r.unanswered],
   ["Vaqt", r.spent_time],
 ]
   .map(([k, v]) => "<div><small>" + k + "</small><b>" + esc(v) + "</b></div>")
   .join("")}</div>
 <div class="button-row"><a class="action" href="#list">Boshqa test</a><a class="action soft" href="shop.html">Coin do‘koni</a></div><a class="balance-result" href="coin.html">${coin} <span>Coin balansi</span> <b data-wallet>—</b> ${icon("arrow")}</a>
 ${r.questions?.length ? "<h3>Javoblar tahlili</h3>" + r.questions.map((q) => `<details><summary>${q.order}. ${esc(q.text)} · ${q.is_correct ? "✓" : q.is_answered ? "Xato" : "Javobsiz"}</summary>${media(q.image_url) ? '<img alt="Savol rasmi" class="question-img" src="' + media(q.image_url) + '">' : ""}<p>Javobingiz — ${esc(q.options[q.selected_option] ?? "—")}</p><b>To‘g‘ri javob — ${esc(q.options[q.correct_option])}</b></details>`).join("") : ""}</section>`;
      const lessonId = id || prev?.id;
      if (lessonId) {
        const retry = document.createElement("button");
        retry.className = "action soft";
        retry.textContent = "Qayta ishlash";
        retry.dataset.retry = "";
        one(".result .button-row").append(retry);
        retry.onclick = async () => {
          busy(retry);
          try {
            await curriculum();
            if (v !== version) return;
            if (byId(tests, lessonId)) askStart(lessonId);
            else modal("Test topilmadi", "<p>Testlar ro‘yxatini yangilang.</p>");
          } catch (e) {
            modal("Ma’lumotni olib bo‘lmadi", "<p>" + esc(e.message) + "</p>");
          } finally {
            busy(retry, false);
          }
        };
      }
      if (r.questions?.length) {
        const details = [...app.querySelectorAll(".result details")];

        const tabs = document.createElement("div");
        tabs.className = "pills review-tabs";
        const filters = [
          ["Barchasi", () => true],
          ["Xato", (q) => q.is_answered && !q.is_correct],
          ["Javobsiz", (q) => !q.is_answered],
        ];
        filters.forEach(([label, check], i) => {
          const count = r.questions.filter(check).length;
          if (!count) return;
          const btn = document.createElement("button");
          btn.dataset.review = i;
          btn.innerHTML = "<span>" + label + "</span> · " + count;
          btn.setAttribute("aria-pressed", i === 0);
          btn.onclick = () => {
            for (const item of tabs.children) item.setAttribute("aria-pressed", btn === item);
            details.forEach((el, j) => {
              el.hidden = !check(r.questions[j]);
              el.open = i > 0 && !el.hidden;
            });
          };
          tabs.append(btn);
        });
        details[0].before(tabs);
      }
      if (id) history.replaceState(null, "", "#result/" + sid);
      window.scrollTo(0, 0);
    } catch (e) {
      error(e, () => result(sid, id));
    }
  }
  app.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || working) return;
    const a = b.dataset;
    if (a.start) return askStart(a.start);
    if (!current || !one("#time")) return;
    const c = current,
      q = c.questions[c.index];
    if (a.skip != null) {
      const next = c.questions.findIndex((x, i) => i > c.index && !c.answers[x.id] && !c.drafts[x.id]);
      const first = next < 0 ? c.questions.findIndex((x) => !c.answers[x.id] && !c.drafts[x.id]) : next;
      if (first >= 0) {
        c.index = first;
        storeActive();
        drawQuestion();
      } else one("#feedback").textContent = "Barcha savollarga javob tanlandi.";
      return;
    }
    if (a.index != null) {
      c.index = Number(a.index);
      storeActive();
      drawQuestion();
    }
    if (a.choice) {
      c.drafts[q.id] = a.choice;
      storeActive();
      drawQuestion(false);
      app.querySelector('[aria-pressed="true"].choice')?.focus({ preventScroll: true });
    }
    if (a.send != null) {
      if (c.answered >= c.questions.length - 1)
        confirm(
          "Testni yakunlaysizmi?",
          "<p>Oxirgi javob yuboriladi va natija chiqadi.</p>",
          "Yakunlash",
          send,
        );
      else send();
    }
    if (a.end != null) {
      const pending = c.questions.filter((x) => !c.answers[x.id] && c.drafts[x.id]);
      const left = Math.max(0, c.questions.length - c.answered - pending.length);
      confirm(
        "Testni yakunlaysizmi?",
        `<p>Tanlangan javoblar yuboriladi · ${pending.length}</p><p>Javobsiz savollar · ${left}</p>`,
        "Yakunlash",
        (dialog) => deliver(c, pending, true, dialog),
      );
    }
  });
  async function route() {
    const path = location.hash.replace(/^#\/?/, "").split("/");
    if (["available", "history"].includes(path[0]) && one("#items")) return;
    document.querySelectorAll(".orbit-dialog[open]").forEach((d) => d.close());
    const v = ++version;
    current = null;
    clearInterval(timer);
    loading();
    try {
      // The server finalizes on GET result. Only allow an already finalized local entry here.
      if (path[0] === "result" && journal.log.some((r) => r.session === path[1])) return result(path[1]);
      await curriculum();
      if (v !== version) return;
      const id = path[0] === "test" ? path[1] : path[2] === "lesson" ? path[3] : null;
      if (id && byId(tests, id)) return await start(byId(tests, id), v);
      const m = path[0] === "module" ? byId(modules, path[1]) : null;
      library(m?.open ? m : null);
      if (["available", "history"].includes(path[0])) document.getElementById(path[0])?.scrollIntoView();
      else scrollTo(0, 0);
    } catch (e) {
      if (v === version)
        error(e, () => {
          if (location.hash && location.hash !== "#list") location.hash = "list";
          else route();
        });
    }
  }
  if (screen === "dashboard") dashboard();
  else {
    addEventListener("hashchange", route);
    route();
  }
})();
