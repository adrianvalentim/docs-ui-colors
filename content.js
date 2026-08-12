(() => {
  "use strict";

  const STORAGE_DEFAULTS = {
    docsUiTheme: "default",
    docsUiCustomColor: "#5c6f91",
  };
  const ATTRIBUTE = "data-docs-ui-theme";
  const PRESET_THEMES = new Set(["dark", "paper"]);
  const CUSTOM_PROPERTIES = {
    surface: "--dui-surface",
    surfaceRaised: "--dui-surface-raised",
    surfaceHover: "--dui-surface-hover",
    surfaceActive: "--dui-surface-active",
    border: "--dui-border",
    text: "--dui-text",
    textMuted: "--dui-text-muted",
    accent: "--dui-accent",
    iconFilter: "--dui-icon-filter",
  };
  let settings = { ...STORAGE_DEFAULTS };

  function clearCustomPalette(root) {
    for (const property of Object.values(CUSTOM_PROPERTIES)) {
      root.style.removeProperty(property);
    }
  }

  function applyTheme() {
    const root = document.documentElement;

    if (!root) {
      return;
    }

    clearCustomPalette(root);

    if (settings.docsUiTheme === "custom") {
      const palette = globalThis.DocsUiPalette.createPalette(
        settings.docsUiCustomColor,
      );

      for (const [key, property] of Object.entries(CUSTOM_PROPERTIES)) {
        root.style.setProperty(property, palette[key]);
      }

      root.setAttribute(ATTRIBUTE, "custom");
    } else if (PRESET_THEMES.has(settings.docsUiTheme)) {
      root.setAttribute(ATTRIBUTE, settings.docsUiTheme);
    } else {
      root.removeAttribute(ATTRIBUTE);
    }
  }

  chrome.storage.sync.get(STORAGE_DEFAULTS, (result) => {
    settings = { ...settings, ...result };
    applyTheme();
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "sync") {
      return;
    }

    let needsUpdate = false;

    for (const key of Object.keys(STORAGE_DEFAULTS)) {
      if (changes[key]) {
        settings[key] = changes[key].newValue ?? STORAGE_DEFAULTS[key];
        needsUpdate = true;
      }
    }

    if (needsUpdate) {
      applyTheme();
    }
  });
})();
