(() => {
  "use strict";
  const { app, api, one, esc, number, coin, media, icon, wallet, loading, error, modal, confirm, orders } =
    Orbit;
  if (!KTAuth.currentUser()) return;
  let sort = "",
    focusId = new URLSearchParams(location.search).get("product");
  let catalog,
    history,
    balance,
    category = "all",
    term = "",
    busy = false;
  const title = (p) => p.title || p.name;
  const owned = (p, rows) =>
    rows?.find(
      (o) => o.status !== "cancelled" && (o.product_id ? o.product_id === p.id : o.title === title(p)),
    );
  async function load() {
    loading("Do‘kon ochilmoqda");
    try {
      const [products, log] = await Promise.allSettled([api.shop({ category: "all" }), api.shopOrders()]);
      if (products.status === "rejected") throw products.reason;
      catalog = products.value.data;
      history = log.value?.data;
      balance = catalog.balance;
      wallet(balance);
      if (!catalog.categories.some((c) => c.id === category)) category = "all";
      app.innerHTML = `<section class="feature store-head"><div><span class="eyebrow">Mening balansim</span><h2>${coin} ${number(balance)} coin</h2>
 <div class="button-row"><button class="action light" id="orders">Buyurtmalarim</button><button class="action glass" id="earn">Coin yig‘ish</button></div></div>
 <div class="coin-stack" aria-hidden="true">${coin}${coin}${coin}</div></section>
 ${!history ? '<p class="warn">Buyurtmalarni tekshirib bo‘lmadi. Xarid qilish uchun <button id="again">yangilang</button>.</p>' : ""}
 <div class="tools"><div class="pills">${catalog.categories.map((c) => `<button data-tab="${esc(c.id)}">${esc(c.label)}</button>`).join("")}</div>
 <div class="store-filters"><input class="search" type="search" aria-label="Mahsulot qidirish" placeholder="Mahsulot qidirish…" value="${esc(term)}"><select class="search" id="sort" aria-label="Saralash"><option value="">Saralash</option><option value="low">Avval arzonlari</option><option value="high">Avval qimmatlari</option><option value="can">Coinim yetadi</option></select></div></div><div class="product-list" aria-live="polite"></div>`;
      one("#orders").onclick = async () => {
        const d = modal(
          "Buyurtmalarim",
          '<div class="order-log"><div class="skeleton small"><i></i></div></div>',
        );
        const log = one(".order-log", d);
        try {
          history = (await api.shopOrders()).data;
          log.innerHTML = orders(history);
          draw();
        } catch (e) {
          log.textContent = e.message;
        }
      };
      one("#earn").onclick = () =>
        modal(
          "Coin qanday yig‘iladi?",
          `<p>Har bir savolga birinchi marta to‘g‘ri javob berganingizda 1 coin va 1 ball olasiz. Shu savolni takrorlash qo‘shimcha coin bermaydi.</p><p>Akademiyada hisoblangan coinlar ham balansga kiradi.</p><details class="rules"><summary>Boshqa faoliyatlar</summary><p>Kunlik vazifalar, ketma-ket faollik, maqsadlar va yutuqlar uchun alohida coin mukofoti hozircha belgilanmagan.</p></details><a class="text-link" href="bilim.html">Testlarni ko‘rish →</a>`,
        );
      one("#again")?.addEventListener("click", load);
      one(".pills").onclick = (e) => {
        if (e.target.dataset.tab) {
          category = e.target.dataset.tab;
          draw();
        }
      };
      one("#sort").value = sort;
      one("#sort").onchange = (e) => {
        sort = e.target.value;
        draw();
      };
      one(".search").oninput = (e) => {
        term = e.target.value;
        draw();
      };
      draw();
      if (focusId) {
        const b = [...app.querySelectorAll("[data-buy]")].find((b) => b.dataset.buy === focusId);
        if (b) {
          b.closest("article").classList.add("goal-product");
          b.closest("article").scrollIntoView({ block: "center" });
        } else if (!category || category === "all") {
          const note = document.createElement("p");
          note.className = "warn";
          note.textContent = "Tanlangan mahsulot topilmadi.";
          one(".product-list").before(note);
        }
        focusId = null;
      }
    } catch (e) {
      error(e, load);
    }
  }
  function draw() {
    app
      .querySelectorAll("[data-tab]")
      .forEach((b) => b.setAttribute("aria-pressed", b.dataset.tab === category));
    const products = catalog.products.filter(
      (p) =>
        (sort !== "can" || (p.price <= balance && p.in_stock && !owned(p, history))) &&
        (category === "all" || p.category === category) &&
        title(p).toLowerCase().includes(term.trim().toLowerCase()),
    );
    if (["low", "high"].includes(sort))
      products.sort((a, b) => (sort === "high" ? b.price - a.price : a.price - b.price));
    one(".product-list").innerHTML =
      products
        .map((p) => {
          const order = owned(p, history),
            src = media(p.image);
          const label = order
            ? order.status === "pending"
              ? "Buyurtma berilgan"
              : "Xarid qilingan"
            : !p.in_stock
              ? "Tugagan"
              : balance < p.price
                ? "Coin yetarli emas"
                : "Sotib olish";
          return `<article class="sheet product"><div class="product-img" aria-hidden="true"><span>${esc(p.emoji || "🎁")}</span>${src ? `<img alt="" loading="lazy" src="${src}">` : ""}</div>
 <h3>${esc(title(p))}</h3><p>${esc(p.description)}</p><div class="line"><b>${coin} ${number(p.price)}</b><small>${number(p.stock)} ta qoldi</small></div>
 <button class="action ${order || balance < p.price ? "soft" : ""}" data-buy="${esc(p.id)}" ${!history || !p.in_stock || order ? "disabled" : ""}>${label}</button></article>`;
        })
        .join("") ||
      '<div class="sheet blank"><h3>Mahsulot topilmadi</h3><p>Boshqa bo‘limni tanlang yoki qidiruvni tozalang.</p></div>';
  }
  app.addEventListener(
    "error",
    (e) => {
      if (e.target.matches(".product-img img")) e.target.remove();
    },
    true,
  );
  app.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-buy]");
    if (!btn || busy || !history) return;
    const p = catalog.products.find((p) => String(p.id) === btn.dataset.buy);
    if (!p || owned(p, history) || !p.in_stock) return;
    if (balance < p.price) {
      modal(
        "Coin yetarli emas",
        `<p>${esc(title(p))} uchun yana ${number(p.price - balance)} coin kerak.</p><a class="text-link" href="bilim.html">Testlarga o‘tish →</a>`,
      );
      return;
    }
    confirm(
      "Xaridni tasdiqlaysizmi?",
      `<p>${esc(title(p))}</p><div class="line">Narxi <b>${number(p.price)} coin</b></div><div class="line">Xariddan keyin <b>${number(balance - p.price)} coin</b></div>`,
      "Sotib olish",
      () => buy(p),
    );
  });
  async function buy(p) {
    if (busy) return;
    busy = true;
    let sent = false;
    try {
      const purchase = async () => {
        const [log, info, funds] = await Promise.all([
          api.shopOrders(),
          api.shopProduct(p.id),
          api.shopBalance(),
        ]);
        if (owned(p, log.data)) throw new Error("Bu mahsulotga avval buyurtma berilgan.");
        if (!info.data.in_stock) throw new Error("Mahsulot tugagan.");
        if (funds.data.balance < p.price) throw new Error("Coin yetarli emas.");
        if (info.data.price !== p.price || title(info.data) !== title(p) || funds.data.balance !== balance)
          throw new Error("Narx yoki balans o‘zgardi. Ma’lumotni tekshirib, qayta tasdiqlang.");
        sent = true;
        const r = await api.createShopOrder(p.id);
        if (!r.data?.order?.id || r.data.balance == null) throw new Error("Buyurtma holatini tekshiring.");
        wallet(r.data.balance);
        modal(
          "Buyurtma qabul qilindi",
          orders([r.data.order]) + "<p>Qolgan balans — " + number(r.data.balance) + " coin.</p>",
        );
      };
      if (navigator.locks) await navigator.locks.request("pdp-shop-order", purchase);
      else await purchase();
    } catch (e) {
      const uncertain = sent && (!e.status || e.status >= 500);
      modal(
        uncertain ? "Xarid holati noma’lum" : e.status === 0 ? "Tarmoq xatosi" : "Xarid amalga oshmadi",
        "<p>" +
          esc(uncertain ? "Qayta xarid qilishdan oldin buyurtmalaringizni tekshiring." : e.message) +
          "</p>",
      );
    } finally {
      busy = false;
      load();
    }
  }
  load();
})();
