(() => {
  "use strict";
  const form = document.querySelector("#contentForm");
  const output = document.querySelector("#jsonOutput code");
  const copyButton = document.querySelector("#copyButton");
  const message = document.querySelector("#formMessage");
  let generated = "";

  const value = name => String(new FormData(form).get(name) || "").trim();
  const validUrl = raw => {
    if (!raw) return true;
    try { const url = new URL(raw); return ["https:","http:"].includes(url.protocol); }
    catch { return false; }
  };
  const setMessage = (text, error = false) => {
    message.textContent = text;
    message.classList.toggle("is-error", error);
  };

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const id = value("id");
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) return setMessage("المعرّف يجب أن يتكون من أحرف إنجليزية صغيرة وأرقام وشرطات.", true);
    try {
      const response = await fetch("data/content.json", {cache:"no-cache"});
      if (response.ok) {
        const current = await response.json();
        if (Array.isArray(current.items) && current.items.some(item => item.id === id)) {
          return setMessage("هذا المعرّف مستخدم بالفعل. اختر معرّفاً آخر لتجنب تكرار المحتوى.", true);
        }
      }
    } catch {
      return setMessage("تعذر فحص المعرّفات الحالية. شغّل الموقع عبر خادم محلي أو افتحه من رابط النشر ثم أعد المحاولة.", true);
    }
    const image = value("image");
    const url = value("url");
    if (!validUrl(image) || !validUrl(url)) return setMessage("تأكد من أن الروابط تبدأ بـ http:// أو https://.", true);

    const tags = value("tags").split(/[،,]/).map(tag => tag.trim()).filter(Boolean);
    const type = value("type");
    if (!["game", "app", "browser", "website"].includes(type)) return setMessage("اختر نوع محتوى صحيحاً.", true);
    const item = {
      id, title:value("title"), type, category:value("category"),
      categoryLabel:value("categoryLabel"), platform:value("platform"),
      size:value("size"), version:value("version"), image,
      summary:value("summary"), description:value("description"), url,
      tags, featured:new FormData(form).has("featured"),
      updatedAt:new Date().toISOString().slice(0,10)
    };
    generated = JSON.stringify(item, null, 2);
    output.textContent = generated;
    copyButton.disabled = false;
    setMessage("تم إنشاء JSON بنجاح. راجع البيانات ثم انسخ الكود.");
  });

  copyButton.addEventListener("click", async () => {
    if (!generated) return;
    try {
      await navigator.clipboard.writeText(generated);
      setMessage("تم نسخ الكود. أضفه داخل مصفوفة items في data/content.json.");
    } catch {
      const range = document.createRange();
      range.selectNodeContents(output);
      const selection = window.getSelection();
      selection.removeAllRanges(); selection.addRange(range);
      setMessage("تعذر النسخ التلقائي. تم تحديد النص؛ انسخه يدوياً باستخدام Ctrl+C أو أمر النسخ في جهازك.", true);
    }
  });

  form.addEventListener("reset", () => {
    generated = ""; output.textContent = "سيظهر كائن JSON هنا بعد إدخال البيانات والضغط على «توليد JSON».";
    copyButton.disabled = true; setMessage("");
  });
})();