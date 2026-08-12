(() => {
  "use strict";

  const STORAGE_DEFAULTS = {
    docsUiTheme: "default",
    docsUiCustomColor: "#5c6f91",
    docsUiRecentColors: [],
  };
  const MAX_RECENT_COLORS = 5;
  const buttons = [...document.querySelectorAll("[data-theme]")];
  const customOption = document.querySelector(".custom-option");
  const colorInput = document.querySelector("#custom-color");
  const recentSection = document.querySelector("#recent-section");
  const recentColors = document.querySelector("#recent-colors");
  let history = [];

  function showSelection(theme) {
    for (const button of buttons) {
      button.setAttribute(
        "aria-checked",
        String(button.dataset.theme === theme),
      );
    }

    customOption.dataset.selected = String(theme === "custom");
  }

  function normalizeColor(value) {
    return /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : null;
  }

  function renderHistory() {
    recentColors.replaceChildren();
    recentSection.hidden = history.length === 0;

    for (const color of history) {
      const swatch = document.createElement("button");
      swatch.type = "button";
      swatch.className = "recent-color";
      swatch.dataset.color = color;
      swatch.style.backgroundColor = color;
      swatch.setAttribute("aria-label", `Use recent color ${color}`);
      recentColors.append(swatch);
    }
  }

  function saveCustomColor(value) {
    const color = normalizeColor(value);

    if (!color) {
      return;
    }

    history = [color, ...history.filter((item) => item !== color)].slice(
      0,
      MAX_RECENT_COLORS,
    );
    colorInput.value = color;
    showSelection("custom");
    renderHistory();
    chrome.storage.sync.set({
      docsUiTheme: "custom",
      docsUiCustomColor: color,
      docsUiRecentColors: history,
    });
  }

  chrome.storage.sync.get(STORAGE_DEFAULTS, (result) => {
    colorInput.value = normalizeColor(result.docsUiCustomColor) || STORAGE_DEFAULTS.docsUiCustomColor;
    history = Array.isArray(result.docsUiRecentColors)
      ? result.docsUiRecentColors
          .map(normalizeColor)
          .filter(Boolean)
          .slice(0, MAX_RECENT_COLORS)
      : [];
    showSelection(result.docsUiTheme);
    renderHistory();
  });

  for (const button of buttons) {
    button.addEventListener("click", () => {
      const theme = button.dataset.theme;
      showSelection(theme);
      chrome.storage.sync.set({ docsUiTheme: theme });
    });
  }

  colorInput.addEventListener("change", () => {
    saveCustomColor(colorInput.value);
  });

  recentColors.addEventListener("click", (event) => {
    const swatch = event.target.closest("[data-color]");

    if (swatch) {
      saveCustomColor(swatch.dataset.color);
    }
  });
})();
