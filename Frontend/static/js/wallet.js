(() => {
  "use strict";
  const { app, api, one, esc, number, icon, coin, media, wallet, loading, error, progress, orders, userKey } = Orbit;
  if (!KTAuth.currentUser()) return;
  const key = "pdp.goal.1." + userKey();
  let goal = "",
    balance,
    products,
    log,
    items,
    status = "all";
  try {
    goal = localStorage.getItem(key) || "";
  } catch {}
  function choose(value) {
    goal = value;
    try {
      if (value) localStorage.setItem(key, value);
      else localStorage.removeItem(key);
    } catch {}
    showGoal();
  }
  function showGoal() {
    const node = one("#saving");
    if (!products) {
      node.innerHTML =
        '<p>Maqsadlar yuklanmadi.</p><button class="text-link" data-reload>Qayta urinish</button>';
      return;
    }
    const target = items.find((p) => String(p.id) === goal);
    const missing = goal && !target;
    node.innerHTML = `<p>Sovg‘ani tanlang va qancha coin kerakligini kuzating.</p>
    <select aria-label="Maqsadni tanlash" class="search" id="pick" ${items.length ? "" : "disabled"}>
    <option value="">${items.length ? "Sovg‘ani tanlang" : "Hozircha sovg‘alar yo‘q"}</option>
    ${items.map((p) => `<option ${p === target ? "selected" : ""} value="${esc(p.id)}">${esc(p.title)} · ${number(p.price)} coin</option>`).join("")}
    </select>
    ${
      target
        ? `<div class="line"><strong>${number(Math.min(balance, target.price))} / ${number(target.price)}</strong><b>${Math.min(100, Math.floor((100 * balance) / (+target.price || 1)))}%</b></div>
    ${progress((100 * balance) / (+target.price || 1))}
    <div class="line goal-note" role="status"><b>${balance >= target.price ? "Coin yetarli!" : "Yana " + number(target.price - balance) + " coin kerak"}</b><a class="text-link" href="shop.html?product=${encodeURIComponent(target.id)}">Do‘konda ko‘rish →</a></div>`
        : missing
          ? "<small>Tanlangan mahsulot xarid qilingan yoki hozir mavjud emas.</small>"
          : "<small>Maqsad shu brauzerda saqlanadi. Tanlash coin sarflamaydi.</small>"
    }`;
    one("#pick").onchange = (e) => {
      choose(e.target.value);
      one("#pick").focus({ preventScroll: true });
    };
  }
  function showLog() {
    const list = one("#wallet-log");
    if (!log) {
      list.innerHTML =
        '<p>Buyurtmalarni yuklab bo‘lmadi.</p><button class="text-link" data-reload>Qayta urinish</button>';
      return;
    }
    const shown = log.filter((o) => status === "all" || o.status === status);
    list.innerHTML = orders(shown);
  }
  async function load() {
    loading("Balans tekshirilmoqda");
    try {
      const [profile, catalog, history] = await Promise.allSettled([
        api.dashboard(),
        api.shop({ category: "all" }),
        api.shopOrders(),
      ]);
      const d = profile.value?.data,
        coins = d?.coins;
      products = catalog.value?.data?.products;
      log = history.value?.data;
      balance = catalog.value?.data?.balance ?? coins?.total_coin;
      if (balance == null) throw profile.reason || catalog.reason || new Error("Balans topilmadi.");
      if (d) {
        PDPApi.identity.set(d.student, d.course);
        PDPStudentTopbar.setData(d);
      }
      wallet(balance);
      items = products?.filter(
        (p) =>
          p.in_stock &&
          !log?.some(
            (o) => o.status !== "cancelled" && (o.product_id ? o.product_id === p.id : o.title === p.title),
          ),
      );
      const lines = [
        ["Akademiyadan", coins?.api_coin, "book", "blue", "+"],
        ["Testlardan", coins?.test_coin, "test", "mint", "+"],
        ["Sarflangan", coins?.spent_coin, "box", "purple", "−"],
      ];
      const giftCards = products ? (products.map(p => {
        const purchased = log?.some(o => o.status !== "cancelled" && (o.product_id ? o.product_id === p.id : o.title === p.title));
        const state = purchased ? "Buyurtma berilgan" : !p.in_stock ? "Tugagan" : balance >= p.price ? "Sotib olish" : "Yana " + number(p.price - balance) + " coin kerak";
        const src = media(p.image);
        return `<article class="sheet product wallet-gift"><div class="product-img" aria-hidden="true"><span>${esc(p.emoji || "🎁")}</span>${src ? `<img alt="" loading="lazy" src="${src}">` : ""}</div><h3>${esc(p.title || p.name)}</h3><p>${esc(p.description)}</p><div class="line"><b>${coin} ${number(p.price)}</b><small>${number(p.stock)} ta qoldi</small></div><a class="action ${purchased || !p.in_stock || balance < p.price ? "soft" : ""}" href="shop.html?product=${encodeURIComponent(p.id)}">${esc(state)} ${icon("arrow")}</a></article>`;
      }).join("") || '<p>Hozircha sovg‘alar yo‘q.</p>') : '<p>Sovg‘alar yuklanmadi.</p><button class="text-link" data-reload>Qayta urinish</button>';
      status = "all";
      app.innerHTML = `<section class="feature vault"><div><span class="eyebrow">Mening balansim</span>
       <h2>${number(balance)} <span>coin</span></h2>
       <div class="button-row"><a class="action light" href="bilim.html">${icon("test")} Test yechish</a>
       <a class="action glass" href="shop.html">Coin do‘koni ${icon("arrow")}</a></div></div>
       <div class="treasure" aria-hidden="true">${coin}${coin}${coin}<b>✦</b><b>✦</b></div></section>
       <div class="split wallet-grid">
       <section class="sheet panel"><div class="line"><h3>Coin hisobi</h3><button class="text-link" data-reload>Yangilash ↻</button></div>
       ${coins && coins.total_coin === balance ? lines.map(([label, v, symbol, tone, sign]) => `<div class="order-row ${tone}"><span class="stamp">${icon(symbol)}</span><div>${label}</div><b>${v ? sign : ""}${number(v)} ${coin}</b></div>`).join("") : "<p>Hisob tafsilotlarini yangilang.</p>"}
       </section>
       <section class="sheet panel"><h3>Jamg‘arish maqsadi</h3><div id="saving"></div></section></div>
       <section class="sheet earn-strip"><span class="stamp">${coin}</span><div><h3>Coin qanday yig‘iladi?</h3>
       <p>Har bir savolga birinchi marta to‘g‘ri javob bersangiz, 1 coin olasiz. Takroriy javob uchun coin berilmaydi.</p></div><a class="text-link" href="bilim.html">Bilimni tekshirish →</a></section>
       <section class="sheet panel wallet-gifts"><div class="line"><div><h3>Sovg‘alar katalogi</h3><p>Testlarda coin yig‘ing va do‘kondan sovg‘a tanlang.</p></div><a class="text-link" href="shop.html">Barcha sovg‘alar →</a></div><div class="wallet-gift-grid">${giftCards}</div></section>
       <section class="sheet panel"><div class="line"><h3>Buyurtmalarim</h3><select aria-label="Buyurtma holati" id="order-filter" class="search">
       <option value="all">Barchasi</option><option value="pending">Kutilmoqda</option><option value="completed">Yakunlangan</option><option value="cancelled">Bekor qilingan</option></select></div><div id="wallet-log" aria-live="polite"></div></section>`;
      showGoal();
      showLog();
      one("#order-filter").onchange = (e) => {
        status = e.target.value;
        showLog();
      };
    } catch (e) {
      error(e, load);
    }
  }
  app.addEventListener("error", e => { if (e.target.matches(".wallet-gift img")) e.target.remove(); }, true);
  app.addEventListener("click", (e) => {
    if (e.target.closest("[data-reload]")) load();
  });
  load();
})();
