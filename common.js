(() => {
  "use strict";
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const menuButton = $("#menuToggle");
  const nav = $("#mainNav");

  if (menuButton && nav) {
    menuButton.addEventListener("click", () => {
      const expanded = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!expanded));
      nav.classList.toggle("is-open", !expanded);
    });
    nav.addEventListener("click", event => {
      if (event.target.closest("a")) {
        nav.classList.remove("is-open");
        menuButton.setAttribute("aria-expanded", "false");
      }
    });
  }

  const THEME_KEY = "osama-store-theme-v1";
  const themeButton = $("#themeToggle");
  const applyTheme = theme => {
    document.documentElement.dataset.theme = theme;
    if (themeButton) themeButton.textContent = theme === "light" ? "☾" : "☼";
  };
  let savedTheme = "dark";
  try { savedTheme = localStorage.getItem(THEME_KEY) || "dark"; } catch {}
  applyTheme(savedTheme === "light" ? "light" : "dark");
  if (themeButton) themeButton.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    applyTheme(next);
    try { localStorage.setItem(THEME_KEY, next); } catch {}
  });

  document.querySelectorAll("[data-year]").forEach(node => {
    node.textContent = new Date().getFullYear();
  });

  const FAVORITES_KEY = "osama-store-favorites-v1";
  const readFavorites = () => {
    try {
      const value = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
      return Array.isArray(value) ? value.filter(id => typeof id === "string") : [];
    } catch { return []; }
  };

  window.OSAMA = {
    escapeHTML(value) {
      return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
      })[char]);
    },
    safeHttpUrl(value) {
      try {
        const url = new URL(value, window.location.href);
        return ["http:", "https:"].includes(url.protocol) ? url.href : "";
      } catch { return ""; }
    },
    typeLabel(type) {
      return ({game:"لعبة", app:"تطبيق", browser:"لعبة / أداة متصفح", website:"موقع إلكتروني"})[type] || "محتوى";
    },
    getFavorites: readFavorites,
    isFavorite(id) { return readFavorites().includes(String(id)); },
    toggleFavorite(id) {
      const favorites = readFavorites();
      const key = String(id);
      const next = favorites.includes(key) ? favorites.filter(item => item !== key) : [...favorites, key];
      try { localStorage.setItem(FAVORITES_KEY, JSON.stringify(next)); } catch {}
      return next.includes(key);
    }
  };
})();