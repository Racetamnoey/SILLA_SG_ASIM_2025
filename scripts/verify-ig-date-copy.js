const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

process.env.TZ = "America/New_York";

function pad2(value) {
  return String(value).padStart(2, "0");
}

function formatYmd(date) {
  return [
    date.getFullYear(),
    pad2(date.getMonth() + 1),
    pad2(date.getDate())
  ].join("-");
}

function loadController() {
  const sourcePath = path.join(__dirname, "..", "webapp", "controller", "ST", "MV00.controller.js");
  let source = fs.readFileSync(sourcePath, "utf8");

  source = source.replace(
    'return BaseController.extend("asim.controller.ST.MV00", {',
    'globalThis.__setMv00Private = function (values) { if (Object.prototype.hasOwnProperty.call(values, "sDetalView")) { sDetalView = values.sDetalView; } }; return BaseController.extend("asim.controller.ST.MV00", {'
  );

  let controller;
  const DateFormat = {
    getInstance: function () {
      return { format: formatYmd };
    },
    getDateInstance: function () {
      return { format: formatYmd };
    }
  };
  const NumberFormat = {
    getCurrencyInstance: function () {
      return { format: function (value, currency) { return currency ? String(value) + " " + currency : String(value); } };
    }
  };
  const BaseController = {
    extend: function (_name, definition) {
      return definition;
    }
  };
  const sandbox = {
    console,
    sap: {
      ui: {
        define: function (deps, factory) {
          const modules = deps.map(function (dep) {
            if (dep === "asim/controller/BaseController") {
              return BaseController;
            }
            if (dep === "sap/ui/core/format/DateFormat") {
              return DateFormat;
            }
            if (dep === "sap/ui/core/format/NumberFormat") {
              return NumberFormat;
            }
            return function () {};
          });
          controller = factory.apply(null, modules);
        }
      }
    }
  };

  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { filename: sourcePath });
  sandbox.__setMv00Private({ sDetalView: "IG01" });
  return controller;
}

function runTest(name, fn) {
  try {
    fn();
    console.log("PASS", name);
  } catch (error) {
    console.error("FAIL", name);
    console.error(" ", error.message);
    process.exitCode = 1;
  }
}

const controller = loadController();

runTest("copies date-only Hsdat without timezone day shift", function () {
  assert.strictEqual(controller._normalizeIgCopyValue("Hsdat", "2026-04-07"), "2026-04-07");
});

runTest("calculates Vfdat from the visible date-only Hsdat", function () {
  const rowData = { Hsdat: "2026-04-07", Maxlz: "10", Mtart: "ROH" };
  controller._applyIgShelfLifeDate(rowData);
  assert.strictEqual(rowData.Vfdat, "2026-04-18");
});

runTest("clears Vfdat when Hsdat is removed", function () {
  const rowData = { Hsdat: "", Maxlz: "10", Vfdat: "2026-04-18" };
  controller._applyIgShelfLifeDate(rowData);
  assert.strictEqual(rowData.Vfdat, "");
});

runTest("clears Vfdat when Maxlz is removed", function () {
  const rowData = { Hsdat: "2026-04-07", Maxlz: "", Vfdat: "2026-04-18" };
  controller._applyIgShelfLifeDate(rowData);
  assert.strictEqual(rowData.Vfdat, "");
});
