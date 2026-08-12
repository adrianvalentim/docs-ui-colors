(() => {
  "use strict";

  function normalizeHex(value) {
    if (typeof value !== "string") {
      return null;
    }

    const normalized = value.trim().toLowerCase();
    return /^#[0-9a-f]{6}$/.test(normalized) ? normalized : null;
  }

  function toRgb(hex) {
    return {
      red: Number.parseInt(hex.slice(1, 3), 16),
      green: Number.parseInt(hex.slice(3, 5), 16),
      blue: Number.parseInt(hex.slice(5, 7), 16),
    };
  }

  function toHex({ red, green, blue }) {
    const channel = (value) => Math.round(value).toString(16).padStart(2, "0");
    return `#${channel(red)}${channel(green)}${channel(blue)}`;
  }

  function mix(first, second, secondWeight) {
    const a = toRgb(first);
    const b = toRgb(second);
    const firstWeight = 1 - secondWeight;

    return toHex({
      red: a.red * firstWeight + b.red * secondWeight,
      green: a.green * firstWeight + b.green * secondWeight,
      blue: a.blue * firstWeight + b.blue * secondWeight,
    });
  }

  function luminance(hex) {
    const { red, green, blue } = toRgb(hex);
    const linearize = (value) => {
      const channel = value / 255;
      return channel <= 0.04045
        ? channel / 12.92
        : ((channel + 0.055) / 1.055) ** 2.4;
    };

    return (
      0.2126 * linearize(red) +
      0.7152 * linearize(green) +
      0.0722 * linearize(blue)
    );
  }

  function contrast(first, second) {
    const brighter = Math.max(luminance(first), luminance(second));
    const darker = Math.min(luminance(first), luminance(second));
    return (brighter + 0.05) / (darker + 0.05);
  }

  function createPalette(value) {
    const surface = normalizeHex(value) || "#5c6f91";
    const lightText = "#f8f9fa";
    const darkText = "#202124";
    const text = contrast(surface, lightText) >= contrast(surface, darkText)
      ? lightText
      : darkText;
    const usesLightText = text === lightText;

    return {
      surface,
      surfaceRaised: mix(surface, "#ffffff", usesLightText ? 0.1 : 0.24),
      surfaceHover: mix(surface, usesLightText ? "#ffffff" : "#000000", 0.16),
      surfaceActive: mix(surface, usesLightText ? "#ffffff" : "#000000", 0.24),
      border: mix(surface, usesLightText ? "#ffffff" : "#000000", 0.32),
      text,
      textMuted: mix(text, surface, 0.4),
      accent: mix(surface, usesLightText ? "#ffffff" : "#000000", 0.68),
      iconFilter: usesLightText
        ? "invert(89%) sepia(7%) saturate(142%) hue-rotate(169deg) brightness(105%) contrast(90%)"
        : "none",
    };
  }

  globalThis.DocsUiPalette = Object.freeze({ createPalette, normalizeHex });
})();
