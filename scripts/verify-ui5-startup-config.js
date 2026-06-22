const assert = require("assert");
const fs = require("fs");

const componentSource = fs.readFileSync("webapp/Component.js", "utf8");
const sandboxHtml = fs.readFileSync("webapp/test/flpSandbox.html", "utf8");
const sandboxConfig = fs.readFileSync("webapp/appconfig/fioriSandboxConfig.json", "utf8");
const manifest = JSON.parse(fs.readFileSync("webapp/manifest.json", "utf8"));

assert(
  !/init\s*:\s*async\s+function\s*\(/.test(componentSource),
  "Component init must not be async because UI5 init listeners must not return a Promise"
);
assert.strictEqual(
  manifest["sap.ui5"].dependencies.minUI5Version,
  "1.120.46",
  "manifest must use an existing UI5 CDN version"
);
assert.doesNotThrow(function () {
  JSON.parse(sandboxConfig);
}, "fioriSandboxConfig.json must contain valid JSON");
assert(
  sandboxHtml.includes('href="../favicon.ico"'),
  "flpSandbox favicon link must be quoted correctly"
);

console.log("UI5 startup config checks passed");
