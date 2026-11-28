import { DEALS, CHECKED_AT } from "./deals.js";

const money = (n) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const discountPct = (d) => Math.round((1 - d.sale / d.usual) * 100);
const saving = (d) => d.usual - d.sale;

// Deal score 0-100: discount depth counts most, dollar saving breaks the tie,
// and an inflated-reference verdict is marked down so a big percentage alone
// cannot top the list.
function dealScore(d) {
  const pct = discountPct(d);
  const savePart = Math.min(saving(d) / 1700, 1) * 25;
  let score = pct * 0.75 + savePart;
  if (d.verdict.includes("inflated reference")) score -= 8;
  if (d.verdict.startsWith("Modest")) score -= 4;
  return Math.max(1, Math.min(100, Math.round(score)));
}

function verdictClass(v) {
  if (v.startsWith("Strong") || v.startsWith("Doorbuster")) return "v-strong";
  if (v.startsWith("Solid")) return "v-solid";
  if (v.includes("inflated")) return "v-warn";
  return "v-modest";
}

const els = {
  search: document.getElementById("search"),
  category: document.getElementById("filter-category"),
  store: document.getElementById("filter-store"),
  discount: document.getElementById("filter-discount"),
  sort: document.getElementById("sort"),
  grid: document.getElementById("deal-grid"),
  line: document.getElementById("result-line"),
  empty: document.getElementById("empty"),
};

function fillSelect(select, values, allLabel) {
  select.innerHTML = "";
  const all = document.createElement("option");
  all.value = "all";
  all.textContent = allLabel;
  select.appendChild(all);
  for (const v of values) {
    const o = document.createElement("option");
    o.value = v;
    o.textContent = v;
    select.appendChild(o);
  }
}

function cardHtml(d) {
  const pct = discountPct(d);
  const score = dealScore(d);
  return `
  <article class="deal-card">
    <div class="deal-top">
      <span class="store-tag">${d.store}</span>
      <span class="cat-tag">${d.category}</span>
    </div>
    <h3>${d.product}</h3>
    <div class="price-row">
      <span class="sale-price">${money(d.sale)}</span>
      <span class="usual-price">${money(d.usual)}</span>
      <span class="off-badge">${pct}% off</span>
    </div>
    <p class="save-line">Save ${money(saving(d))} vs ${d.usualLabel.toLowerCase()} price</p>
    <div class="verdict ${verdictClass(d.verdict)}">
      <strong>Really a deal? ${d.verdict}</strong>
      <p>${d.verdictWhy}</p>
    </div>
    <div class="score-row">
      <span>Deal score <strong>${score}/100</strong></span>
      <div class="score-bar"><div class="score-fill" style="width:${score}%"></div></div>
    </div>
    <p class="meta">Checked ${d.checked} - ${d.source}</p>
    <a class="store-link" href="${d.url}" target="_blank" rel="noopener">View at ${d.store}</a>
  </article>`;
}

function visibleDeals() {
  const q = els.search.value.trim().toLowerCase();
  const cat = els.category.value;
  const store = els.store.value;
  const minOff = Number(els.discount.value);
  let list = DEALS.filter((d) => {
    if (cat !== "all" && d.category !== cat) return false;
    if (store !== "all" && d.store !== store) return false;
    if (discountPct(d) < minOff) return false;
    if (q && !(d.product + " " + d.store + " " + d.category).toLowerCase().includes(q)) return false;
    return true;
  });
  const by = {
    score: (a, b) => dealScore(b) - dealScore(a),
    discount: (a, b) => discountPct(b) - discountPct(a),
    saving: (a, b) => saving(b) - saving(a),
    "price-low": (a, b) => a.sale - b.sale,
    "price-high": (a, b) => b.sale - a.sale,
  };
  return list.sort(by[els.sort.value] || by.score);
}

function render() {
  const list = visibleDeals();
  els.grid.innerHTML = list.map(cardHtml).join("");
  els.empty.hidden = list.length !== 0;
  els.line.textContent = list.length === DEALS.length
    ? `Showing all ${list.length} checked deals, best score first.`
    : `Showing ${list.length} of ${DEALS.length} checked deals.`;
}

function initStats() {
  document.getElementById("checked-at").textContent = CHECKED_AT;
  document.getElementById("stat-count").textContent = String(DEALS.length);
  document.getElementById("stat-stores").textContent = String(new Set(DEALS.map((d) => d.store)).size);
  document.getElementById("stat-best").textContent = Math.max(...DEALS.map(discountPct)) + "%";
  document.getElementById("stat-save").textContent = money(Math.max(...DEALS.map(saving))).replace(".00", "");
}

fillSelect(els.category, [...new Set(DEALS.map((d) => d.category))].sort(), "All categories");
fillSelect(els.store, [...new Set(DEALS.map((d) => d.store))].sort(), "All stores");

// Deep links: ?q=tv&category=TVs&store=Best%20Buy&discount=40&sort=price-low
// opens the finder already filtered, so a shared link lands on the same view.
const params = new URLSearchParams(location.search);
if (params.get("q")) els.search.value = params.get("q");
if (params.get("category")) els.category.value = params.get("category");
if (params.get("store")) els.store.value = params.get("store");
if (params.get("discount")) els.discount.value = params.get("discount");
if (params.get("sort")) els.sort.value = params.get("sort");

initStats();
render();

for (const el of [els.search, els.category, els.store, els.discount, els.sort]) {
  el.addEventListener("input", render);
  el.addEventListener("change", render);
}
