import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFile(resolve(root, path), "utf8");

const manifest = JSON.parse(await read("manifest.json"));
const content = await read("content.js");
const palette = await read("palette.js");
const popup = await read("popup.js");
const popupHtml = await read("popup.html");
const themeCss = await read("theme.css");

assert.equal(manifest.manifest_version, 3, "Manifest V3 is required");
assert.deepEqual(manifest.permissions, ["storage"], "Only storage permission is needed");
assert.equal(manifest.background, undefined, "No background worker should be present");
assert.equal(manifest.host_permissions, undefined, "Do not request broad host access");
assert.deepEqual(manifest.content_scripts[0].matches, [
  "https://docs.google.com/document/*",
]);
assert.equal(manifest.content_scripts[0].run_at, "document_start");

for (const path of [
  "manifest.json",
  manifest.action.default_popup,
  ...manifest.content_scripts[0].css,
  ...manifest.content_scripts[0].js,
]) {
  assert.ok((await stat(resolve(root, path))).isFile(), `${path} must exist`);
}

for (const forbidden of ["MutationObserver", "setInterval", "setTimeout", "requestAnimationFrame"]) {
  assert.ok(!content.includes(forbidden), `content script must not use ${forbidden}`);
}

assert.ok(content.includes("chrome.storage.onChanged"));
assert.ok(content.includes('settings.docsUiTheme === "custom"'));
assert.ok(palette.includes("createPalette"));
assert.ok(popup.includes("chrome.storage.sync.set"));
assert.ok(popup.includes("docsUiRecentColors"));
assert.ok(popup.includes("MAX_RECENT_COLORS = 5"));
assert.ok(popupHtml.includes('type="color"'), "Popup must expose a native color wheel");
assert.ok(popupHtml.includes('id="recent-colors"'));
assert.ok(themeCss.includes('data-docs-ui-theme="dark"'));
assert.ok(themeCss.includes('data-docs-ui-theme="paper"'));
assert.ok(themeCss.includes(".navigation-widget"), "Document tabs must be themed");
assert.ok(themeCss.includes("#kix-horizontal-ruler"), "Horizontal ruler must be themed");
assert.ok(
  themeCss.includes("body.docs-body-pageless"),
  "Pageless Docs ruler override must win the cascade",
);
assert.ok(
  themeCss.includes("background-color: var(--dui-surface-raised) !important"),
  "Toolbar controls must use the raised palette shade",
);
assert.ok(themeCss.includes(".chapter-item-label-and-buttons-container-selected"));
assert.ok(themeCss.includes(".docs-title-input-label-inner"));
assert.ok(
  themeCss.includes("color: var(--dui-surface) !important"),
  "Resting title input must stay visually hidden behind its label",
);
assert.ok(themeCss.includes(".docs-title-input:focus"));
assert.ok(!themeCss.includes(".kix-page"), "Document page must remain untouched");
assert.ok(!themeCss.includes(".kix-canvas"), "Document canvas must remain untouched");

await import(new URL("../palette.js", import.meta.url));
const darkPalette = globalThis.DocsUiPalette.createPalette("#202124");
const lightPalette = globalThis.DocsUiPalette.createPalette("#eee7da");

assert.equal(darkPalette.surface, "#202124");
assert.notEqual(darkPalette.surfaceRaised, darkPalette.surface);
assert.equal(darkPalette.text, "#f8f9fa");
assert.equal(lightPalette.text, "#202124");
assert.equal(globalThis.DocsUiPalette.normalizeHex("invalid"), null);

console.log("Extension validation passed.");
