/* =============================================================
   SmartParts interactive demo (simulation)
   Runs fully in the browser with the demo catalog in data.js.
   Nothing is sent anywhere and no real order is placed.
   ============================================================= */
(() => {
  const root = document.getElementById("sim");
  if (!root) return;
  const { shops, cars, parts, DELIVERY_FEE, formatBD, carLabel, CONDITION_LABELS, CONDITION_HINTS, ETA_TEXT } = window.SMARTPARTS_DATA;

  const ICONS = {
    Brakes: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="6"/><path d="M9 14c6-5 12-6 18-5M38 33c-5 6-12 8-19 6" stroke-width="5" stroke-linecap="round" opacity=".55"/></svg>',
    Filters: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="12" y="8" width="24" height="32" rx="4"/><path d="M17 8v32M22 8v32M27 8v32M32 8v32" opacity=".55"/></svg>',
    Ignition: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M24 4v8M18 12h12v8H18zM20 20h8v12h-8zM24 32v6M21 38h6"/><path d="M34 14l4-3M36 22h5M14 14l-4-3M12 22H7" opacity=".55"/></svg>',
    Suspension: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M24 4v6M24 38v6M16 10h16M16 38h16M17 14l14 4-14 4 14 4-14 4 14 4"/></svg>',
    Electrical: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="7" y="14" width="34" height="24" rx="3"/><path d="M14 14v-4h6v4M28 14v-4h6v4M14 26h6M31 23v6M28 26h6"/></svg>',
  };
  const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="m5 12 5 5 9-10"/></svg>';
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const byId = (id) => parts.find((p) => p.id === id);

  const state = {
    view: "car",
    car: null,
    category: "All",
    condition: "All",
    maxPrice: "",
    search: "",
    partId: null,
    cart: [],                   // [{id, qty}]
    checkout: { building: "12", road: "34", block: "567", area: "Isa Town", phone: "", policy: false },
    errors: {},
    order: null,
    stage: 0,
    autoplay: null,
  };

  const STEP_OF = { car: 1, parts: 2, detail: 2, cart: 2, checkout: 3, track: 4 };
  const STEP_NAMES = ["Choose your car", "Pick parts", "Check out", "Track the order"];

  const condBadge = (c) => `<span class="badge cond-${c}">${CONDITION_LABELS[c]}</span>`;
  const otherOptions = (p) => parts.filter((o) => o.oem === p.oem && o.id !== p.id && o.fits.includes(state.car));

  const cartCount = () => state.cart.reduce((n, l) => n + l.qty, 0);
  const subtotal = () => state.cart.reduce((s, l) => s + byId(l.id).price * l.qty, 0);
  const addToCart = (id) => {
    const line = state.cart.find((l) => l.id === id);
    if (line) line.qty = Math.min(10, line.qty + 1);
    else state.cart.push({ id, qty: 1 });
  };

  /* ---------- Views ---------- */
  function viewCar() {
    const makes = [...new Set(cars.map((c) => c.make))];
    return `
      <h3>Which car is the part for?</h3>
      <p class="sim-hint">SmartParts only shows parts that fit the car you choose. The demo catalog has two cars, each in two generations.</p>
      <form id="car-form" class="car-pick" novalidate>
        <div class="field">
          <label for="make">Make</label>
          <select id="make" required><option value="">Choose a make</option>${makes.map((m) => `<option>${m}</option>`).join("")}</select>
        </div>
        <div class="field">
          <label for="model">Model</label>
          <select id="model" required disabled><option value="">Choose a model</option></select>
        </div>
        <div class="field">
          <label for="gen">Years and engine</label>
          <select id="gen" required disabled><option value="">Choose the years</option></select>
        </div>
        <div class="btn-row" style="grid-column:1/-1;margin-top:6px">
          <button class="btn btn-primary" type="submit" id="show-parts" disabled>Show parts for my car</button>
          <button class="btn btn-outline" type="button" data-quick="v2">Quick start: Toyota Camry 2018–2024</button>
        </div>
      </form>`;
  }

  function partCard(p) {
    return `
      <article class="card">
        <div class="card-img" aria-hidden="true">${ICONS[p.category]}</div>
        <div>${condBadge(p.condition)}</div>
        <div class="name">${esc(p.name)}</div>
        <div class="brand-name">${esc(p.brand)} <span class="oem">OEM ${p.oem}</span></div>
        <div class="foot">
          ${p.inStock ? `<span class="price">${formatBD(p.price)}</span>` : '<span class="price out">Out of stock</span>'}
          <button class="btn btn-outline btn-sm" data-detail="${p.id}" aria-label="View details of ${esc(p.name)}, ${esc(p.brand)}">Details</button>
        </div>
        <button class="btn btn-primary btn-sm" data-add="${p.id}" ${p.inStock ? "" : "disabled"}>${p.inStock ? "Add to cart" : "Out of stock"}</button>
      </article>`;
  }

  function viewParts() {
    const cats = ["All", ...new Set(parts.map((p) => p.category))];
    const q = state.search.trim().toLowerCase();
    const max = Number(state.maxPrice) || Infinity;
    const list = parts.filter((p) =>
      p.fits.includes(state.car) &&
      (state.category === "All" || p.category === state.category) &&
      (state.condition === "All" || p.condition === state.condition) &&
      (!p.inStock ? max === Infinity : p.price <= max) &&
      (!q || p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q) || p.oem.toLowerCase().includes(q)));
    const car = cars.find((c) => c.id === state.car);
    return `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;align-items:center;margin-bottom:16px">
        <h3 style="margin:0">Parts that fit your car</h3>
        <span class="car-chip">${esc(carLabel(car))} <button data-go="car">Change car</button></span>
      </div>
      <div class="toolbar">
        <div class="field">
          <label for="search">Search by name or OEM number</label>
          <input id="search" type="search" placeholder="Try “oil filter” or “SP-1015”" value="${esc(state.search)}" autocomplete="off" />
        </div>
        <div class="field">
          <label for="maxprice">Price</label>
          <select id="maxprice">
            ${[["", "Any price"], ["5", "Up to 5 BD"], ["10", "Up to 10 BD"], ["25", "Up to 25 BD"], ["50", "Up to 50 BD"]].map(([v, t]) => `<option value="${v}" ${state.maxPrice === v ? "selected" : ""}>${t}</option>`).join("")}
          </select>
        </div>
      </div>
      <div class="chips" role="group" aria-label="Condition">
        ${["All", "genuine", "aftermarket", "used"].map((c) => `<button class="chip" data-cond="${c}" aria-pressed="${state.condition === c}">${c === "All" ? "Any condition" : CONDITION_LABELS[c]}</button>`).join("")}
      </div>
      <div class="chips" role="group" aria-label="Category">
        ${cats.map((c) => `<button class="chip" data-cat="${c}" aria-pressed="${state.category === c}">${c}</button>`).join("")}
      </div>
      <p class="sim-hint" aria-live="polite">${list.length} part${list.length === 1 ? "" : "s"} found</p>
      ${list.length ? `<div class="cards">${list.map(partCard).join("")}</div>`
        : `<div class="empty">No parts match for this car. Try another category or clear the search.</div>`}`;
  }

  function viewDetail() {
    const p = byId(state.partId);
    const fits = p.fits.map((id) => cars.find((c) => c.id === id));
    return `
      <button class="text-link" data-go="parts" style="background:none;border:0;padding:0;font:inherit;cursor:pointer;margin-bottom:16px">Back to parts</button>
      <div class="detail">
        <div class="card-img" aria-hidden="true">${ICONS[p.category]}</div>
        <div>
          <h3>${esc(p.name)}</h3>
          <p class="muted">${esc(p.brand)}, ${p.category}, OEM ${p.oem}</p>
          <p style="margin-top:10px">${condBadge(p.condition)} <span class="small muted">${CONDITION_HINTS[p.condition]}</span></p>
          <p style="margin-top:12px">${esc(p.description)}</p>
          <div style="margin-top:14px">
            <span class="badge badge-ok">${CHECK.replace("<svg", '<svg width="14" height="14"')} Fits your car</span>
            <span class="badge badge-info">Delivery in ${ETA_TEXT}</span>
          </div>
          <p style="margin-top:14px;font-weight:650">Fits these cars</p>
          <ul class="fits-list">${fits.map((c) => `<li>${esc(carLabel(c))}</li>`).join("")}</ul>
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:16px;margin-top:20px">
            ${p.inStock ? `<span class="price" style="font-size:1.4rem;font-weight:800;color:var(--navy-900)">${formatBD(p.price)}</span>` : '<span class="badge badge-gray">Out of stock</span>'}
            <button class="btn btn-primary" data-add="${p.id}" ${p.inStock ? "" : "disabled"}>${p.inStock ? "Add to cart" : "Out of stock"}</button>
          </div>
          ${otherOptions(p).length ? `
          <div class="options">
            <p style="font-weight:650">Other options for this part (OEM ${p.oem})</p>
            ${otherOptions(p).map((o) => `<button class="option-row" data-detail="${o.id}">
              <span>${condBadge(o.condition)} ${esc(o.brand)}</span>
              <span>${o.inStock ? formatBD(o.price) : "Out of stock"}</span>
            </button>`).join("")}
          </div>` : ""}
        </div>
      </div>`;
  }

  function totalsHtml() {
    const sub = subtotal();
    return `
      <div class="totals">
        <div><span>Parts</span><span>${formatBD(sub)}</span></div>
        <div><span>Delivery</span><span>${formatBD(DELIVERY_FEE)}</span></div>
        <div class="grand"><span>Total, cash on delivery</span><span>${formatBD(sub + DELIVERY_FEE)}</span></div>
      </div>`;
  }

  function viewCart() {
    if (!state.cart.length) {
      return `<h3>Your cart</h3><div class="empty" style="margin-top:12px">Your cart is empty. Add a part to continue.<div style="margin-top:14px"><button class="btn btn-primary" data-go="${state.car ? "parts" : "car"}">Browse parts</button></div></div>`;
    }
    return `
      <h3>Your cart</h3>
      <p class="sim-hint">Prices are in Bahraini dinars. You pay in cash when the parts arrive.</p>
      <ul class="line-items">
        ${state.cart.map((l) => {
          const p = byId(l.id);
          return `<li>
            <div><div style="font-weight:650">${esc(p.name)}</div><div class="small muted">${esc(p.brand)}, ${CONDITION_LABELS[p.condition]}, ${formatBD(p.price)} each</div></div>
            <div class="qty" role="group" aria-label="Quantity of ${esc(p.name)}">
              <button data-dec="${p.id}" aria-label="Remove one">−</button><span>${l.qty}</span><button data-inc="${p.id}" aria-label="Add one" ${l.qty >= 10 ? "disabled" : ""}>+</button>
            </div>
            <strong>${formatBD(p.price * l.qty)}</strong>
          </li>`;
        }).join("")}
      </ul>
      ${totalsHtml()}
      <div class="btn-row" style="justify-content:flex-end;margin-top:18px">
        <button class="btn btn-outline" data-go="parts">Keep shopping</button>
        <button class="btn btn-primary" data-go="checkout">Check out</button>
      </div>`;
  }

  function fieldHtml(id, label, value, opts = {}) {
    const err = state.errors[id];
    return `<div class="field">
      <label for="co-${id}">${label}</label>
      <input id="co-${id}" name="${id}" value="${esc(value)}" ${opts.attrs || ""} aria-invalid="${Boolean(err)}" aria-describedby="co-${id}-err ${opts.help ? `co-${id}-help` : ""}" />
      ${opts.help ? `<span class="help" id="co-${id}-help">${opts.help}</span>` : ""}
      <span class="error" id="co-${id}-err">${err || ""}</span>
    </div>`;
  }

  function viewCheckout() {
    const c = state.checkout;
    const areas = ["Manama", "Muharraq", "Riffa", "Isa Town", "Hamad Town", "Sitra", "Tubli", "Budaiya", "Saar", "Juffair"];
    return `
      <h3>Check out</h3>
      <p class="sim-hint">The address is sample data. Type any 8-digit number starting with 3 or 6 as the phone number.</p>
      <div class="checkout">
        <form id="checkout-form" novalidate>
          <div class="form-2" style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px">
            ${fieldHtml("building", "Building", c.building, { attrs: 'inputmode="numeric"' })}
            ${fieldHtml("road", "Road", c.road, { attrs: 'inputmode="numeric"' })}
            ${fieldHtml("block", "Block", c.block, { attrs: 'inputmode="numeric"' })}
          </div>
          <div class="field">
            <label for="co-area">Area</label>
            <select id="co-area" name="area">${areas.map((a) => `<option ${a === c.area ? "selected" : ""}>${a}</option>`).join("")}</select>
          </div>
          ${fieldHtml("phone", "Phone number", c.phone, { attrs: 'inputmode="tel" autocomplete="off" placeholder="8 digits, e.g. 3XXXXXXX"', help: "+973 is added for you." })}
          <div class="field">
            <span class="label">Expected delivery</span>
            <div class="mini-row" style="justify-content:flex-start"><span class="badge badge-info">${ETA_TEXT}</span><span class="small muted">From the moment you place the order.</span></div>
          </div>
          <div class="field">
            <span class="label">Payment</span>
            <div class="mini-row" style="justify-content:flex-start"><span class="badge badge-info">Cash on delivery</span><span class="small muted">Check the part at your door, then pay.</span></div>
          </div>
          <div class="field">
            <label class="check"><input type="checkbox" id="co-policy" name="policy" ${c.policy ? "checked" : ""} aria-invalid="${Boolean(state.errors.policy)}" aria-describedby="co-policy-err" /> <span>I've read and accept the return policy. In the app, the full policy is shown at this step.</span></label>
            <span class="error" id="co-policy-err">${state.errors.policy || ""}</span>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-outline" data-go="cart">Back to cart</button>
            <button type="submit" class="btn btn-primary">Place order</button>
          </div>
        </form>
        <aside class="summary" aria-label="Order summary">
          <h4 style="margin-bottom:10px">Order summary</h4>
          <ul style="margin:0;padding-left:18px;display:grid;gap:6px">${state.cart.map((l) => `<li>${l.qty} × ${esc(byId(l.id).name)} <span class="muted">(${esc(byId(l.id).brand)}, ${CONDITION_LABELS[byId(l.id).condition]})</span></li>`).join("")}</ul>
          ${totalsHtml()}
        </aside>
      </div>`;
  }

  /* ---------- Order tracking ---------- */
  const STATUSES = [
    ["pending", "Order placed", `Expected delivery in ${ETA_TEXT}.`],
    ["assigned", "Driver on the way to the shops", "A delivery partner driver took your order."],
    ["ready", "Parts checked and ready", "The shops checked every part and packed it."],
    ["picked_up", "Picked up", "The driver has every part and is heading to you."],
    ["delivered", "Delivered", "You checked the parts and paid in cash."],
  ];

  function buildEvents(order) {
    const byShop = {};
    order.items.forEach((it) => { (byShop[it.shopId] ||= []).push(it); });
    const shopIds = Object.keys(byShop);
    const ev = [];
    ev.push({ status: 0, who: "System", text: `Order ${order.number} placed. The stock is reserved, and each part goes to the cheapest shop that has that exact option: ${shopIds.length} shop${shopIds.length > 1 ? "s" : ""} in this order. The order goes straight to the drivers.` });
    shopIds.forEach((s) => ev.push({ status: 0, who: `${shops[s].name}, ${shops[s].area}`, text: `Real-time alert: ${byShop[s].length} item${byShop[s].length > 1 ? "s" : ""} to check and pack within 30 minutes. The shop sees only its own items, not the customer's details.` }));
    ev.push({ status: 1, who: "Delivery partner", text: "A driver took the order right away and is heading to the shops while they prepare. Only now does the driver see the delivery address." });
    shopIds.forEach((s, i) => ev.push({ status: i === shopIds.length - 1 ? 2 : 1, who: `${shops[s].name}, ${shops[s].area}`, text: `Checked every part (right part, right condition) and marked it ready: ${byShop[s].map((it) => byId(it.id).name).join(", ")}.` }));
    ev.push({ status: 3, who: "Delivery partner", text: `Collected everything from ${shopIds.map((s) => shops[s].area).join(" and ")}. "Picked up" only unlocks when every part is ready.` });
    ev.push({ status: 4, who: "Delivery partner", text: `Delivered. The customer checked the parts and paid ${formatBD(order.total)} in cash.` });
    ev.push({ status: 4, who: "Admin panel", text: "The cash is tracked until it reaches the team. Each shop is paid weekly, and the delivery partner per delivery." });
    return ev;
  }

  function viewTrack() {
    const o = state.order;
    const shown = o.events.slice(0, state.stage + 1);
    const current = shown[shown.length - 1].status;
    const finished = state.stage >= o.events.length - 1;
    return `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;align-items:baseline;margin-bottom:18px">
        <h3 style="margin:0">Order ${o.number}</h3>
        <span class="muted small">${o.items.length} part line${o.items.length > 1 ? "s" : ""}, ${formatBD(o.total)} cash on delivery</span>
      </div>
      <div class="track">
        <div>
          <h4 style="margin-bottom:4px">What the customer sees</h4>
          <p class="small muted" style="margin-bottom:16px">The customer sees one order from SmartParts. Shop names never appear.</p>
          <ol class="timeline" aria-live="polite">
            ${STATUSES.map(([, title, desc], i) => `<li class="${i < current || (finished && i === current) ? "done" : i === current ? "now" : ""}">
              <span class="dot" aria-hidden="true"></span><strong>${title}</strong><small>${desc}</small>
            </li>`).join("")}
          </ol>
          ${current < 3 ? '<p class="small muted">The customer can cancel until the driver picks the order up.</p>' : ""}
        </div>
        <div class="behind">
          <h4>Behind the scenes</h4>
          <p class="sub">What the shops, the delivery partner and the admin see. The shops are fictional demo shops.</p>
          <ul class="log">${shown.map((e) => `<li><span class="who">${esc(e.who)}</span>${esc(e.text)}</li>`).join("")}</ul>
        </div>
      </div>
      ${finished ? '<div class="done-box">That\'s the full journey: one order, parts from local shops, one delivery.</div>' : ""}
      <div class="track-actions">
        ${finished ? "" : `<button class="btn btn-primary" data-next>Show next step</button>
          <button class="btn btn-outline" data-auto>${state.autoplay ? "Pause" : "Play the rest"}</button>`}
        <button class="btn btn-outline" data-restart>Start a new demo order</button>
      </div>`;
  }

  /* ---------- Render ---------- */
  function render(focusHeading = true) {
    const step = STEP_OF[state.view];
    root.querySelector(".steps").innerHTML = STEP_NAMES.map((n, i) =>
      `<li class="${i + 1 < step ? "done" : ""}" ${i + 1 === step ? 'aria-current="step"' : ""}><span class="n">${i + 1 < step ? "✓" : i + 1}</span><span>${n}</span></li>`).join("");
    root.querySelector("[data-cart-count]").textContent = cartCount();
    const body = root.querySelector(".sim-body");
    body.innerHTML = { car: viewCar, parts: viewParts, detail: viewDetail, cart: viewCart, checkout: viewCheckout, track: viewTrack }[state.view]();
    if (state.view === "car") wireCarForm();
    if (focusHeading) {
      const h = body.querySelector("h3");
      if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    }
  }

  function go(view) {
    stopAuto();
    state.view = view;
    state.errors = {};
    render();
    const top = root.getBoundingClientRect().top + window.scrollY - 84;
    if (window.scrollY > top) window.scrollTo({ top, behavior: "smooth" });
  }

  function wireCarForm() {
    const make = root.querySelector("#make"), model = root.querySelector("#model"), gen = root.querySelector("#gen"), btn = root.querySelector("#show-parts");
    make.addEventListener("change", () => {
      const models = [...new Set(cars.filter((c) => c.make === make.value).map((c) => c.model))];
      model.innerHTML = '<option value="">Choose a model</option>' + models.map((m) => `<option>${m}</option>`).join("");
      model.disabled = !make.value;
      gen.innerHTML = '<option value="">Choose the years</option>'; gen.disabled = true; btn.disabled = true;
    });
    model.addEventListener("change", () => {
      const gens = cars.filter((c) => c.make === make.value && c.model === model.value);
      gen.innerHTML = '<option value="">Choose the years</option>' + gens.map((c) => `<option value="${c.id}">${c.years} (${c.engine})</option>`).join("");
      gen.disabled = !model.value; btn.disabled = true;
    });
    gen.addEventListener("change", () => { btn.disabled = !gen.value; });
    root.querySelector("#car-form").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!gen.value) return;
      state.car = gen.value; state.category = "All"; state.condition = "All"; state.maxPrice = ""; state.search = "";
      state.cart = state.cart.filter((l) => byId(l.id).fits.includes(state.car));
      go("parts");
    });
  }

  function validateCheckout(form) {
    const c = state.checkout;
    c.building = form.building.value.trim(); c.road = form.road.value.trim(); c.block = form.block.value.trim();
    c.area = form.area.value; c.phone = form.phone.value.replace(/\s+/g, ""); c.policy = form.policy.checked;
    const e = {};
    if (!/^\d{1,4}$/.test(c.building)) e.building = "Enter the building number.";
    if (!/^\d{1,4}$/.test(c.road)) e.road = "Enter the road number.";
    if (!/^\d{3,4}$/.test(c.block)) e.block = "Blocks have 3 or 4 digits.";
    if (!/^[36]\d{7}$/.test(c.phone)) e.phone = "Enter 8 digits starting with 3 or 6.";
    if (!c.policy) e.policy = "Accept the return policy to place the order.";
    state.errors = e;
    return Object.keys(e);
  }

  function placeOrder() {
    const items = state.cart.map((l) => ({ id: l.id, qty: l.qty, shopId: byId(l.id).shopId }));
    const total = subtotal() + DELIVERY_FEE;
    const order = { number: "SP-" + String(Math.floor(1000 + Math.random() * 9000)), items, total };
    order.events = buildEvents(order);
    state.order = order; state.stage = 0; state.cart = [];
    go("track");
  }

  const stopAuto = () => { if (state.autoplay) { clearInterval(state.autoplay); state.autoplay = null; } };
  function nextStage() {
    if (state.stage < state.order.events.length - 1) state.stage++;
    if (state.stage >= state.order.events.length - 1) stopAuto();
    render(false);
  }

  /* ---------- Events ---------- */
  root.addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.quick) { state.car = t.dataset.quick; state.category = "All"; state.condition = "All"; state.maxPrice = ""; state.search = ""; go("parts"); }
    else if (t.dataset.go) go(t.dataset.go);
    else if (t.dataset.cond) { state.condition = t.dataset.cond; render(false); root.querySelector(`[data-cond="${t.dataset.cond}"]`).focus(); }
    else if (t.dataset.cat) { state.category = t.dataset.cat; render(false); root.querySelector(`[data-cat="${t.dataset.cat}"]`).focus(); }
    else if (t.dataset.detail) { state.partId = t.dataset.detail; go("detail"); }
    else if (t.dataset.add) {
      addToCart(t.dataset.add);
      render(false);
      const again = root.querySelector(`[data-add="${t.dataset.add}"]`);
      if (again) { again.textContent = "Added ✓"; again.focus(); setTimeout(() => { if (again.isConnected) again.textContent = "Add to cart"; }, 1200); }
    }
    else if (t.dataset.inc) { addToCart(t.dataset.inc); render(false); }
    else if (t.dataset.dec) {
      const l = state.cart.find((x) => x.id === t.dataset.dec);
      l.qty--; if (l.qty <= 0) state.cart = state.cart.filter((x) => x !== l);
      render(false);
    }
    else if (t.hasAttribute("data-open-cart")) go("cart");
    else if (t.hasAttribute("data-next")) { stopAuto(); nextStage(); }
    else if (t.hasAttribute("data-auto")) {
      if (state.autoplay) { stopAuto(); render(false); }
      else { state.autoplay = setInterval(nextStage, 1600); render(false); }
    }
    else if (t.hasAttribute("data-restart")) { stopAuto(); state.order = null; state.car = null; go("car"); }
  });

  root.addEventListener("change", (e) => {
    if (e.target.id === "maxprice") { state.maxPrice = e.target.value; render(false); root.querySelector("#maxprice").focus(); }
  });

  root.addEventListener("input", (e) => {
    if (e.target.id === "search") {
      state.search = e.target.value;
      const pos = e.target.selectionStart;
      render(false);
      const s = root.querySelector("#search"); s.focus(); s.setSelectionRange(pos, pos);
    }
  });

  root.addEventListener("submit", (e) => {
    if (e.target.id !== "checkout-form") return;
    e.preventDefault();
    const bad = validateCheckout(e.target);
    if (bad.length) {
      render(false);
      const first = root.querySelector(`#co-${bad[0]}`);
      if (first) first.focus();
      return;
    }
    placeOrder();
  });

  render(false);
})();
