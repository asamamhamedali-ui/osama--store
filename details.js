(() => {
  "use strict";
  const root = document.querySelector("#detailRoot");
  const esc = window.OSAMA.escapeHTML;
  const safeUrl = window.OSAMA.safeHttpUrl;
  const id = new URLSearchParams(location.search).get("id");

  function showError(message) {
    root.innerHTML = `<div class="empty-state"><div class="empty-symbol">!</div><h1>تعذر عرض المحتوى</h1><p>${esc(message)}</p><a class="btn btn-primary" href="index.html">العودة للرئيسية</a></div>`;
  }

  function render(item, site) {
    const image = safeUrl(item.image) || safeUrl(site.defaultImage) || "assets/images/cover-placeholder.svg";
    const destination = safeUrl(item.url);
    const tags = Array.isArray(item.tags) ? item.tags : [];
    const tagHTML = tags.map(tag => `<span class="tag">${esc(tag)}</span>`).join("");
    const saved = window.OSAMA.isFavorite(item.id);
    const actionLabel = item.type === "browser" ? "تشغيل في المتصفح" : item.type === "website" ? "زيارة الموقع" : "الانتقال إلى الرابط";
    root.innerHTML = `<article class="detail-layout">
      <div class="detail-cover"><img src="${esc(image)}" alt="غلاف ${esc(item.title)}" onerror="this.onerror=null;this.src='assets/images/cover-placeholder.svg'"></div>
      <div class="detail-info">
        <div class="card-meta"><span>${esc(window.OSAMA.typeLabel(item.type))}</span><span>${esc(item.categoryLabel || item.category || "عام")}</span>${item.featured ? "<span>اختيار مميز</span>" : ""}</div>
        <h1>${esc(item.title)}</h1><p class="detail-summary">${esc(item.summary)}</p>
        <div class="spec-grid">
          <div><small>المنصة</small><strong>${esc(item.platform || "غير محدد")}</strong></div>
          <div><small>الإصدار</small><strong>${esc(item.version || "غير محدد")}</strong></div>
          <div><small>الحجم</small><strong>${esc(item.size || "غير محدد")}</strong></div>
          <div><small>آخر تحديث</small><strong>${esc(item.updatedAt || "غير محدد")}</strong></div>
        </div>
        ${destination ? `<a class="btn btn-primary detail-action" href="${esc(destination)}" target="_blank" rel="noopener noreferrer">${actionLabel} <span>↗</span></a>` : `<p class="callout">لم تتم إضافة رابط صالح لهذا العنصر بعد.</p>`}
        <button class="btn btn-ghost detail-favorite" id="detailFavorite" type="button" aria-pressed="${saved}">${saved ? "♥ إزالة من المفضلة" : "♡ أضف إلى المفضلة"}</button>
      </div>
      <section class="detail-description"><h2>عن ${esc(item.title)}</h2><p>${esc(item.description || item.summary).replace(/\n/g,"<br>")}</p>${tagHTML ? `<div class="tag-list">${tagHTML}</div>` : ""}<p class="detail-disclaimer">تحقق من المصدر والترخيص ومتطلبات التشغيل قبل استخدام الروابط الخارجية. OSAMA STORE لا يضمن محتوى المواقع الخارجية.</p></section>
    </article>`;
    $("#detailFavorite").addEventListener("click", () => {
      const nowSaved = window.OSAMA.toggleFavorite(item.id);
      $("#detailFavorite").textContent = nowSaved ? "♥ إزالة من المفضلة" : "♡ أضف إلى المفضلة";
      $("#detailFavorite").setAttribute("aria-pressed", String(nowSaved));
    });
    document.title = `${item.title} | OSAMA STORE`;
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.content = item.summary || `تفاصيل ${item.title}`;
  }

  async function init() {
    if (!id) return showError("لم يتم تحديد عنصر. ارجع إلى الصفحة الرئيسية واختر محتوى.");
    try {
      const [contentResponse, siteResponse] = await Promise.all([
        fetch("data/content.json"), fetch("data/site.json")
      ]);
      if (!contentResponse.ok) throw new Error("تعذر تحميل بيانات المحتوى.");
      const data = await contentResponse.json();
      const site = siteResponse.ok ? await siteResponse.json() : {};
      const item = Array.isArray(data.items) ? data.items.find(entry => entry.id === id) : null;
      if (!item) return showError("هذا العنصر غير موجود أو تم نقله.");
      render(item, site);
    } catch (error) { showError(error.message || "حدث خطأ غير متوقع."); }
  }
  init();
})();