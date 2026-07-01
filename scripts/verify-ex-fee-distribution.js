const assert = require("assert");
const path = require("path");

const controllerPath = path.join(__dirname, "..", "webapp", "controller", "ST", "MV00.controller.js");

let controllerDefinition;

global.sap = {
  ui: {
    define: function (_deps, factory) {
      const BaseController = {
        extend: function (_name, definition) {
          controllerDefinition = definition;
          return definition;
        }
      };
      const ODataModel = function () {};
      const Filter = function () {};
      const FilterOperator = {};
      const Sorter = function () {};
      const JSONModel = function () {};
      const MessageToast = {};
      const MessageBox = {};
      const Fragment = {};
      const NumberFormat = {
        getCurrencyInstance: function () {
          return { format: function (value) { return value; } };
        }
      };
      const FieldValidators = {};
      const MessageBoxUtil = {};
      const DateFormat = {
        getInstance: function () {
          return { format: function (value) { return value; } };
        },
        getDateInstance: function () {
          return { format: function (value) { return value; } };
        }
      };
      const Currency = function () {};
      const Spreadsheet = function () {};
      const ODataV4Model = function () {};

      return factory(
        BaseController,
        ODataModel,
        Filter,
        FilterOperator,
        Sorter,
        JSONModel,
        MessageToast,
        MessageBox,
        Fragment,
        NumberFormat,
        FieldValidators,
        MessageBoxUtil,
        DateFormat,
        Currency,
        Spreadsheet,
        ODataV4Model
      );
    },
    getCore: function () {
      return {};
    }
  }
};

delete require.cache[require.resolve(controllerPath)];
require(controllerPath);

assert(controllerDefinition, "MV00 controller definition should load");
assert.strictEqual(
  typeof controllerDefinition._distributeExFeeAmounts,
  "function",
  "MV00 should expose _distributeExFeeAmounts"
);

const rows = [
  { Netwr: "4054.70", Zdc1_p: "5.30" },
  { Netwr: "2407.37", Zdc1_p: "5.30" }
];

const result = controllerDefinition._distributeExFeeAmounts({
  items: rows,
  tableRows: rows.map((row) => Object.assign({}, row)),
  codeValue: "ZDC2",
  supplyAmount: 400000,
  taxAmount: 40000,
  invoiceAmount: 440000
});

assert.deepStrictEqual(
  result.map((row) => ({
    NetwrFees: row.NetwrFees,
    WmwstFees: row.WmwstFees,
    gross: Number(row.NetwrFees) + Number(row.WmwstFees)
  })),
  [
    { NetwrFees: "250985", WmwstFees: "25099", gross: 276084 },
    { NetwrFees: "149015", WmwstFees: "14901", gross: 163916 }
  ]
);

assert.strictEqual(
  result.reduce((sum, row) => sum + Number(row.NetwrFees), 0),
  400000,
  "supply total should stay balanced"
);
assert.strictEqual(
  result.reduce((sum, row) => sum + Number(row.WmwstFees), 0),
  40000,
  "tax total should stay balanced"
);
assert.strictEqual(
  result.reduce((sum, row) => sum + Number(row.NetwrFees) + Number(row.WmwstFees), 0),
  440000,
  "gross total should stay balanced"
);

console.log("EX fee distribution verification passed");
