(() => {
  "use strict";
  const $ = selector => document.querySelector(selector);
  const searchInput = $("#searchInput");
  const typeFilter = $("#typeFilter");
  const categoryFilter = $("#categoryFilter");
  const sortFilter = $("#sortFilter");
  const resetButton = $("#resetFilters");
  const favoritesOnly = $("#favoritesOnly");
  const grids = {
    game: $("#gamesGrid"), app: $("#appsGrid"),
    browser: $("#browserGrid"), website: $("#websitesGrid")
  };
  let items = [];
  const esc = window.OSAMA.escapeHTML;
  const safeImage = value => window.OSAMA.safeHttpUrl(value) || "assets/images/cover-placeholder.svg";

  function makeCard(item) {
    const image = safeImage(item.image);
    const title = esc(item.title);
    const category = esc(item.categoryLabel || item.category || "عام");
    const summary = esc(item.summary);
    const id = encodeURIComponent(item.id);
    const saved = window.OSAMA.isFavorite(item.id);
    return `<article class="content-card">
      <a class="card-image" href="details.html?id=${id}" aria-label="تفاصيل ${title}">
        <img src="${esc(image)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='assets/images/cover-placeholder.svg'">
        ${item.featured ? '<span class="featured-badge">اختيار مميز</span>' : ""}
      </a>
      <div class="card-body">
        <div class="card-meta"><span>${esc(window.OSAMA.typeLabel(item.type))}</span><span>${category}</span></div>
        <h3><a href="details.html?id=${id}">${title}</a></h3>
        <p>${summary}</p>
        <div class="card-actions">
          <a class="card-more" href="details.html?id=${id}">التفاصيل <span>←</span></a>
          <button class="favorite-btn ${saved ? "is-saved" : ""}" type="button" data-favorite="${esc(item.id)}" aria-label="${saved ? "إزالة من" : "إضافة إلى"} المفضلة" aria-pressed="${saved}">${saved ? "♥" : "♡"}</button>
        </div>
      </div>
    </article>`;
  }

  function matches(item, query, type, category) {
    if (type !== "all" && item.type !== type) return false;
    if (category !== "all" && item.category !== category) return false;
    if (favoritesOnly.checked && !window.OSAMA.isFavorite(item.id)) return false;
    if (!query) return true;
    const haystack = [item.title, item.summary, item.description, item.category,
      item.categoryLabel, item.platform, item.url, ...(item.tags || [])]
      .join(" ").toLocaleLowerCase("ar");
    return haystack.includes(query.toLocaleLowerCase("ar"));
  }

  function render() {
    const query = searchInput.value.trim();
    const type = typeFilter.value;
    const category = categoryFilter.value;
    const filtered = items.filter(item => matches(item, query, type, category));
    if (sortFilter.value === "title") filtered.sort((a,b) => a.title.localeCompare(b.title, "ar"));
    else if (sortFilter.value === "featured") filtered.sort((a,b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    else filtered.sort((a,b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));

    Object.values(grids).forEach(grid => { if (grid) grid.innerHTML = ""; });
    const groups = {game:[], app:[], browser:[], website:[]};
    filtered.forEach(item => { if (groups[item.type]) groups[item.type].push(item); });
    Object.entries(groups).forEach(([kind, list]) => {
      const grid = grids[kind];
      if (!grid) return;
      grid.innerHTML = list.length
        ? list.map(makeCard).join("")
        : `<div class="empty-inline"><span>✦</span><strong>${favoritesOnly.checked ? "لا توجد عناصر محفوظة تطابق اختيارك" : "لا يوجد محتوى في هذا القسم بعد"}</strong><small>يمكنك إضافة محتوى جديد من أداة الإضافة.</small></div>`;
    });
    $("#resultsCount").textContent = `يعرض ${filtered.length} من ${items.length} عنصر`;
    $("#totalCount").textContent = String(items.length);
    $("#favoriteCount").textContent = String(window.OSAMA.getFavorites().filter(id => items.some(item => item.id === id)).length);
  }

  function setupCategories() {
    const categories = [...new Map(items.map(item => [item.category, item.categoryLabel || item.category])).entries()].filter(([key]) => key);
    categoryFilter.innerHTML = '<option value="all">كل الأقسام</option>' +
      categories.map(([key,label]) => `<option value="${esc(key)}">${esc(label)}</option>`).join("");
  }

  async function init() {
    try {
      const response = await fetch("data/content.json", {cache:"no-cache"});
      if (!response.ok) throw new Error("تعذر تحميل ملف المحتوى.");
      const data = await response.json();
      if (!data || !Array.isArray(data.items)) throw new Error("بنية ملف JSON غير صحيحة.");
      const ids = new Set();
      items = data.items.filter(item => {
        if (!item || !item.id || !item.title || !["game","app","browser","website"].includes(item.type)) return false;
        if (ids.has(item.id)) return false;
        ids.add(item.id);
        return true;
      });
      setupCategories();
      render();
    } catch (error) {
      $("#resultsCount").textContent = "تعذر تحميل المحتوى";
      Object.values(grids).forEach(grid => {
        if (grid) grid.innerHTML = `<div class="empty-inline error-state">${esc(error.message)}<br>تحقق من ملف data/content.json.</div>`;
      });
    }
  }

  [searchInput, typeFilter, categoryFilter, sortFilter, favoritesOnly].forEach(control => control.addEventListener("input", render));
  resetButton.addEventListener("click", () => {
    searchInput.value = ""; typeFilter.value = "all"; categoryFilter.value = "all";
    sortFilter.value = "newest"; favoritesOnly.checked = false; render();
  });
  document.addEventListener("click", event => {
    const button = event.target.closest("[data-favorite]");
    if (!button) return;
    window.OSAMA.toggleFavorite(button.dataset.favorite);
    render();
  });
  document.querySelectorAll("[data-type-link]").forEach(button => button.addEventListener("click", () => {
    typeFilter.value = button.dataset.typeLink; searchInput.value = "";
    categoryFilter.value = "all"; favoritesOnly.checked = false; render();
    $("#catalog").scrollIntoView({behavior:"smooth"});
  }));
  init();
})();