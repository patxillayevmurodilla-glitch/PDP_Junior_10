(() => {
  "use strict";
  const one = (s, root = document) => root.querySelector(s);
  const app = one("#studio");
  const esc = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  const number = (n) => (n != null && Number.isFinite(+n) ? Number(n).toLocaleString("uz-UZ") : "—");
  const date = (v) =>
    v && !isNaN(Date.parse(v))
      ? new Intl.DateTimeFormat("uz-UZ", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          timeZone: "Asia/Tashkent",
        }).format(new Date(v))
      : "—";
  const paths = {
    chart: "M3 20h18M6 16v-5m6 5V4m6 12V8",
    calendar: "M3 6h18v15H3zM3 11h18M8 3v5m8-5v5m-8 7h2m4 0h2",
    arrow: "M4 12h16m-7-7 7 7-7 7",
    card: "M2 5h20v14H2zM2 10h20m-16 5h3",
    box: "M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5",
    star: "M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",
    lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2",
    book: "M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14",
    test: "M4 5h16v16H4zM8 3v4m8-4v4m-8 6 3 3 5-6",
    check: "M4 12l5 5L20 6",
    clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
  };
  function icon(id) {
    return '<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="' + paths[id] + '"/></svg>';
  }
  const coin = '<i class="token" aria-hidden="true">★</i>';
  function art() {
    return '<img class="orbit-art" alt="" fetchpriority="high" src="static/img/orbit.webp">';
  }
  function media(url) {
    if (!url) return "";
    try {
      const path = String(url).trim();
      const u = new URL(path, /^\/?static\//.test(path) ? location.href : (PDPApi.BASE_URL || location.origin) + "/");
      return ["https:", "http:", "file:"].includes(u.protocol) ? esc(u.href) : "";
    } catch {
      return "";
    }
  }
  const api = window.PDPApi?.student;
  function userKey() {
    try {
      const body = PDPApi.accessToken().split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      const claims = JSON.parse(atob(body));
      if (claims.user_id || claims.sub) return claims.user_id || claims.sub;
    } catch {}
    return KTAuth.currentUser().id;
  }
  function wallet(n) {
    document.querySelectorAll("[data-wallet]").forEach((el) => (el.textContent = number(n)));
  }
  function busy(btn, on = true) {
    btn.disabled = on;
    btn.classList.toggle("waiting", on);
    btn.setAttribute("aria-busy", String(on));
  }
  function loading(msg = "Yuklanmoqda") {
    if (msg === "Natija hisoblanmoqda") {
      app.innerHTML =
        '<div class="sheet result-wait" role="status"><div>' +
        icon("chart") +
        "</div><h3>" +
        esc(msg) +
        '</h3><div class="launch-track"></div></div>';
      return;
    }
    app.innerHTML =
      '<div class="skeleton" role="status"><span class="hint">' +
      esc(msg) +
      "</span><i></i><i></i><i></i></div>";
  }
  function error(e, retry = () => location.reload()) {
    app.innerHTML =
      '<div class="sheet blank" role="alert"><h2>Ma’lumotni olib bo‘lmadi</h2><p>' +
      esc(e.message) +
      '</p><button class="action">Qayta urinish</button></div>';
    one("button", app).onclick = retry;
  }
  function modal(title, html, ok, cancel = "Yopish") {
    document.querySelectorAll(".orbit-dialog[open][data-busy]").forEach((old) => {
      old.close();
      old.remove();
    });
    const d = document.createElement("dialog");
    d.className = "orbit-dialog";
    d.setAttribute("aria-labelledby", "orbit-title");
    d.innerHTML =
      '<h2 id="orbit-title">' +
      esc(title) +
      "</h2>" +
      html +
      '<div class="button-row"><button class="action soft" data-cancel>' +
      esc(cancel) +
      "</button>" +
      (ok ? '<button class="action" data-ok>' + esc(ok) + "</button>" : "") +
      "</div>";
    document.body.append(d);
    const close = () => {
      if (d.dataset.busy) return;
      d.classList.add("leaving");
      setTimeout(() => d.close(), 120);
    };
    one("[data-cancel]", d).onclick = close;
    d.oncancel = (e) => {
      e.preventDefault();
      close();
    };
    d.onclose = () => d.remove();
    d.showModal();
    return d;
  }
  function confirm(title, html, label, submit) {
    const d = modal(title, html, label, "Bekor qilish");
    one("[data-ok]", d).onclick = async (e) => {
      if (d.dataset.busy) return;
      d.dataset.busy = "1";
      busy(e.currentTarget);
      one("[data-cancel]", d).disabled = true;
      try {
        await submit(d);
      } finally {
        d.close();
        d.remove();
      }
    };
  }
  function progress(n) {
    return '<div class="meter"><i style="width:' + Math.min(100, Math.max(0, +n || 0)) + '%"></i></div>';
  }
  function metric(label, value, symbol, tone, href) {
    return (
      '<a class="sheet metric ' +
      tone +
      '" href="' +
      href +
      '"><span class="stamp">' +
      (symbol === "coin" ? coin : icon(symbol)) +
      "</span><div><small>" +
      esc(label) +
      "</small><strong>" +
      esc(value) +
      "</strong></div></a>"
    );
  }
  const status = {
    pending: "Kutilmoqda",
    completed: "Yakunlangan",
    cancelled: "Bekor qilingan",
    delivered: "Topshirildi",
    approved: "Tasdiqlangan",
  };
  function orders(list) {
    return list.length
      ? list
          .map(
            (o) =>
              '<div class="order-row"><span class="stamp">' +
              icon("box") +
              "</span><div><b>" +
              esc(o.title) +
              "</b><small>" +
              date(o.date) +
              " · " +
              esc(status[o.status] || o.status) +
              "</small></div><b>" +
              (o.status === "cancelled" ? "" : "−") +
              number(o.price) +
              " " +
              coin +
              "</b></div>",
          )
          .join("")
      : "<p>Hali buyurtma yo‘q.</p>";
  }
  function offline() {
    let banner = one("#offline");
    if (!banner) {
      banner = document.createElement("div");
      banner.id = "offline";
      banner.setAttribute("role", "status");
      banner.textContent = "Internet aloqasi yo‘q. Ulanishni tekshiring.";
      document.body.append(banner);
    }
    banner.hidden = navigator.onLine;
  }
  offline();
  addEventListener("online", offline);
  addEventListener("offline", offline);
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (
      a &&
      !e.ctrlKey &&
      !e.metaKey &&
      !a.target &&
      a.origin === location.origin &&
      a.pathname !== location.pathname
    )
      document.body.classList.add("changing");
  });
  addEventListener("pageshow", () => document.body.classList.remove("changing"));
  if (one(".sp-sidebar")) {
    const sidebar = one(".sp-sidebar");
    const logo = one(".sb-wordmark");
    if (logo) logo.classList.add("logo-img");
    const watch = () => {
      sidebar.inert = innerWidth <= 900 && !document.body.classList.contains("sp-menu-open");
    };
    new MutationObserver(watch).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    addEventListener("resize", watch);
    watch();
    if (!["dashboard", "shop", "coin"].includes(app?.dataset.screen) && window.KTAuth.currentUser())
      api
        .shopBalance()
        .then((r) => wallet(r.data.balance))
        .catch(() => wallet(null));
  }
  addEventListener("pageshow", (e) => {
    if (e.persisted && one(".sp-sidebar")) location.reload();
  });
  window.Orbit = {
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
    userKey,
    wallet,
    busy,
    loading,
    error,
    modal,
    confirm,
    progress,
    metric,
    orders,
  };
})();
