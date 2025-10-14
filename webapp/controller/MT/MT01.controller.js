sap.ui.define([
    "asim/controller/BaseController",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "sap/m/Text",
    "sap/m/Label",
    "sap/ui/table/Column",
    "asim/sheetjs/xlsx.full.min"
], function (
    BaseController,
    JSONModel,
    MessageBox,
    MessageToast,
    Text,
    Label,
    TableColumn
) {
    "use strict";
    const MAX_FILE_SIZE_MB = 10;
    const SERVICE_NAME = "asim01Service";
    const ITEM_SERVICE_NAME = "asim02Service";
    const CONTRACT_ENTITY = "/YI_ASIM0010N";
    const ITEM_ENTITY = "/YI_ASIM0020N";

    const HEADER_FIELDS = Object.freeze([
        "Reqyr", "Reqno", "Reqmu", "Reqdt", "Bukrs", "Bukrst", "Ekorg", "Ekorgt", "Ekgrp", "Ekgrpt",
        "Lifnr", "Lifnrt", "Loekz", "Lifre", "Lifret", "Inco1", "Inco1t", "Inco2", "Zterm", "Ztermt",
        "Zcdno1", "Zcdno1t", "Zcdno2", "Zcdno2t", "Zcdno3", "Zcdno3t", "Zcdno4", "Zcdno4t", "Netwr",
        "Waers", "Waers2", "Opdat", "Opbnk", "Opbnkt", "Opnum", "Opamt", "Opwrs", "Pterm", "Ptermt",
        "Zbd1t", "Pedat", "Pdate", "Oedat", "Oplif", "Oplift", "Sdate", "Edate", "Colif", "Colift",
        "Filif", "Filift", "Cont1", "Cont2", "Acdat", "Bokno", "Conrt", "Conrtt", "Trdat", "Trbln",
        "Rqrsf", "Bbrsf", "Bbamt", "Bbwrs", "Bbdat", "Bbgb", "Bbgbt", "Rqche", "Isdat", "Rqweek",
        "Bbno", "Bblif", "Bblift", "Bbrate", "Remak", "CreatedType", "Feegb", "Feegbt", "Gbno",
        "Ebeln", "ChkEbeln", "ChkVbeln", "ChkFollow", "Rqche"
    ]);

    const ITEM_FIELDS = Object.freeze([
        "ParentUUID", "Reqyr", "Reqno", "Itmno", "Loekz", "Ebeln", "Ebelp", "Werks", "Werkst",
        "Matnr", "Maktx", "Lgort", "Lgortt", "Reqmg", "Reqms", "Reqnr", "Reqwr", "Waers", "Peinh",
        "Reqmg1", "Reqms1", "Vbeln", "Zebeln", "Zebelp", "Remak", "Knttp", "Sakto", "Anln1", "Kostl",
        "Zdc1_p", "Zdc2_p", "Eindt", "Chk", "Modmg", "Blmns", "Chk_iv", "Modmg_iv", "Blmns_iv",
        "Modpr", "excmng", "excgb", "ItemIndex"
    ]);

    const HEADER_FIELD_MAP = HEADER_FIELDS.reduce(function (acc, field) {
        acc[field.toUpperCase()] = field;
        return acc;
    }, Object.create(null));

    const ITEM_FIELD_MAP = ITEM_FIELDS.reduce(function (acc, field) {
        acc[field.toUpperCase()] = field;
        return acc;
    }, Object.create(null));

    const HEADER_READ_ONLY = new Set([
        "Uuid", "Delete_mc", "delete_contract_ac", "Update_mc", "to_Item",
        "CreatedBy", "CreatedAt", "LastChangedBy", "LastChangedAt", "LocalLastChangedAt"
    ]);

    const ITEM_READ_ONLY = new Set([
        "Uuid", "Delete_mc", "Update_mc"
    ]);

    const HEADER_FORCE_STRING = new Set([
        "Reqyr", "Reqno", "Reqmu", "Opnum", "Cont1", "Cont2", "Bokno", "Trbln", "Bbno",
        "Gbno", "Ebeln", "Lifnr", "Lifre", "Opbnk", "Oplif", "Colif", "Filif", "Zbd1t"
    ]);

    const ITEM_FORCE_STRING = new Set([
        "Reqyr", "Reqno", "Itmno", "Ebeln", "Ebelp", "Werks", "Matnr", "Lgort", "Vbeln",
        "Zebeln", "Zebelp", "Knttp", "Sakto", "Anln1", "Kostl"
    ]);

    const HEADER_NUMERIC_FIELDS = new Set([
        "Netwr", "Opamt", "Rqrsf", "Bbrsf", "Bbamt", "Bbrate"
    ]);

    const ITEM_NUMERIC_FIELDS = new Set([
        "Reqmg", "Reqnr", "Reqwr", "Peinh", "Reqmg1", "Zdc1_p", "Zdc2_p",
        "Modmg", "Modmg_iv", "Modpr", "excmng"
    ]);

    const NUMERIC_DECIMAL_PLACES = Object.freeze({
        Reqwr: 2,
        Reqnr: 2,
        Reqmg: 3,
        Reqmg1: 3,
        Zdc1_p: 9,
        Zdc2_p: 9,
        Modpr: 2,
        Modmg: 3,
        Modmg_iv: 3,
        excmng: 3,
        Netwr: 3,
        Opamt: 3,
        Bbamt: 3,
        Rqrsf: 5,
        Bbrsf: 5,
        Bbrate: 5
    });

    const HEADER_DATE_FIELDS = new Set([
        "Reqdt", "Opdat", "Pedat", "Pdate", "Oedat", "Sdate", "Edate", "Acdat",
        "Trdat", "Bbdat", "Isdat"
    ]);

    const ITEM_DATE_FIELDS = new Set([
        "Eindt"
    ]);

    return BaseController.extend("asim.controller.MT.MT01", {
        onInit: function () {
            this._oBundle = this.getResourceBundle();
            this._requiredHeaderFields = new Set();
            this._requiredItemFields = new Set();
            this._fieldLabels = {};
            this._currentPreviewHeaders = [];
            this._oTable = this.byId("mtPreviewTable");
            this._oUploader = this.byId("mtExcelUploader");

            const oModel = new JSONModel(this._createInitialState());
            oModel.setSizeLimit(10000);
            this.getView().setModel(oModel, "mtView");

            this._initializeSteps();
        },

        _createInitialState: function () {
            return {
                upload: {
                    fileName: "",
                    displayName: this._oBundle ? this._oBundle.getText("mt01NoData") : "",
                    isReady: false,
                    statusState: "None",
                    statusText: "",
                    rowCount: 0
                },
                steps: [],
                rows: [],
                progress: {
                    value: 0,
                    display: "0%",
                    state: "None"
                },
                activity: []
            };
        },

        _initializeSteps: function () {
            const oModel = this.getView().getModel("mtView");
            const aSteps = [
                this._buildStep("REQ", "mt01ReqStepTitle", "mt01ReqStepCaption", "sap-icon://doc-attachment"),
                this._buildStep("BL", "mt01BlStepTitle", "mt01BlStepCaption", "sap-icon://shipping-status"),
                this._buildStep("EC", "mt01EcStepTitle", "mt01EcStepCaption", "sap-icon://batch-payments"),
                this._buildStep("IG", "mt01IgStepTitle", "mt01IgStepCaption", "sap-icon://journey-change")
            ];
            oModel.setProperty("/steps", aSteps);
        },

        _buildStep: function (sKey, sTitleKey, sCaptionKey, sIcon) {
            return {
                key: sKey,
                title: this._oBundle.getText(sTitleKey),
                caption: this._oBundle.getText(sCaptionKey),
                icon: sIcon,
                statusKey: "idle",
                statusText: this._oBundle.getText("mt01StatusIdle"),
                statusState: "None",
                detailText: this._oBundle.getText("mt01StepPending")
            };
        },

        onExcelSelected: function (oEvent) {
            const aFiles = oEvent.getParameter("files") || [];
            const oFile = aFiles[0];

            if (!oFile) {
                this._resetUploadState();
                return;
            }

            // if (!/\.xls(x|m)$/i.test(oFile.name)) {
            //     MessageBox.warning(this._oBundle.getText("MSG_EXCEL_FILE"));
            //     this._resetUploadState();
            //     return;
            // }

            const fMaxBytes = MAX_FILE_SIZE_MB * 1024 * 1024;
            if (oFile.size > fMaxBytes) {
                MessageBox.warning(this._oBundle.getText("mt01FileTooLarge", [MAX_FILE_SIZE_MB]));
                this._resetUploadState();
                return;
            }

            this._oCurrentFile = oFile;
            const oModel = this.getView().getModel("mtView");

            oModel.setProperty("/upload/fileName", oFile.name);
            oModel.setProperty("/upload/displayName", oFile.name);
            oModel.setProperty("/upload/statusState", "Information");
            oModel.setProperty("/upload/statusText", "");
            oModel.setProperty("/upload/isReady", false);
            oModel.setProperty("/upload/rowCount", 0);

            this._parseExcelFile(oFile)
                .then(function (oResult) {
                    this._onExcelParsed(oResult);
                }.bind(this))
                .catch(function (oError) {
                    this._handleExcelError(oError);
                }.bind(this));
        },

        _parseExcelFile: function (oFile) {
            return new Promise(function (resolve, reject) {
                const oReader = new FileReader();

                oReader.onload = function (oEvent) {
                    try {
                        const sData = oEvent.target.result;
                        if (!window.XLSX || typeof window.XLSX.read !== "function") {
                            reject(new Error("XLSX_MISSING"));
                            return;
                        }
                        const workbook = window.XLSX.read(sData, { type: "binary" });
                        const oSheet = workbook.Sheets.REQ;

                        if (!oSheet) {
                            reject(new Error("REQ_MISSING"));
                            return;
                        }

                        const aRows = window.XLSX.utils.sheet_to_json(oSheet, {
                            header: 1,
                            defval: "",
                            blankrows: false
                        });

                        if (!aRows || aRows.length < 5) {
                            reject(new Error("REQ_EMPTY"));
                            return;
                        }

                        const aHeaderRow = aRows[1] || [];
                        const aHeaders = aHeaderRow.map(function (sCell) {
                            return (sCell || "").toString().trim();
                        });

                        const aEffectiveHeaders = aHeaders
                            .map(function (sHeader, iIndex) {
                                return {
                                    key: sHeader,
                                    index: iIndex
                                };
                            })
                            .filter(function (oHeader) {
                                return !!oHeader.key;
                            });

                        const aDataRows = aRows.slice(4);
                        const aParsedRows = aDataRows
                            .map(function (aRow) {
                                const oEntry = {};
                                aEffectiveHeaders.forEach(function (oHeader) {
                                    oEntry[oHeader.key] = (aRow[oHeader.index] !== undefined && aRow[oHeader.index] !== null)
                                        ? aRow[oHeader.index]
                                        : "";
                                });
                                return oEntry;
                            })
                            .filter(function (oEntry) {
                                return Object.values(oEntry).some(function (v) {
                                    return v !== "" && v !== null && v !== undefined;
                                });
                            });

                        const aLabelRow = aRows[3] || [];
                        const aRequiredHeader = [];
                        const aRequiredItem = [];
                        const oLabels = {};

                        aEffectiveHeaders.forEach(function (oHeader) {
                            const sUpper = (oHeader.key || "").toUpperCase();
                            const sRawLabel = (aLabelRow[oHeader.index] || "").toString().trim();
                            const bRequired = /\*+$/.test(sRawLabel);
                            const sCleanLabel = sRawLabel.replace(/\*+$/, "").trim() || oHeader.key;

                            if (HEADER_FIELD_MAP[sUpper]) {
                                const sField = HEADER_FIELD_MAP[sUpper];
                                oLabels[sField] = sCleanLabel;
                                if (bRequired) {
                                    aRequiredHeader.push(sField);
                                }
                            } else if (ITEM_FIELD_MAP[sUpper]) {
                                const sField = ITEM_FIELD_MAP[sUpper];
                                oLabels[sField] = sCleanLabel;
                                if (bRequired) {
                                    aRequiredItem.push(sField);
                                }
                            }
                        });

                        resolve({
                            headers: aEffectiveHeaders.map(function (oHeader) {
                                return oHeader.key;
                            }),
                            rows: aParsedRows,
                            requiredHeader: aRequiredHeader,
                            requiredItem: aRequiredItem,
                            labels: oLabels
                        });
                    } catch (oParseError) {
                        reject(oParseError);
                    }
                };

                oReader.onerror = function () {
                    reject(oReader.error || new Error("READ_FAIL"));
                };

                oReader.readAsBinaryString(oFile);
            });
        },

        _onExcelParsed: function (oResult) {
            const oModel = this.getView().getModel("mtView");
            const iRowCount = oResult.rows.length;

            this._requiredHeaderFields = new Set(oResult.requiredHeader || []);
            this._requiredItemFields = new Set(oResult.requiredItem || []);
            this._fieldLabels = oResult.labels || {};

            oModel.setProperty("/rows", oResult.rows);
            oModel.setProperty("/upload/rowCount", iRowCount);
            oModel.setProperty("/upload/isReady", iRowCount > 0);
            oModel.setProperty("/upload/statusState", iRowCount > 0 ? "Success" : "Warning");
            oModel.setProperty("/upload/statusText", iRowCount > 0 ? "" : this._oBundle.getText("mt01ReqNoData"));
            oModel.setProperty("/activity", []);
            this._resetProgressState();

            this._updateStepStatus("REQ", {
                statusKey: iRowCount > 0 ? "ready" : "idle",
                statusText: iRowCount > 0
                    ? this._oBundle.getText("mt01StepReady")
                    : this._oBundle.getText("mt01StatusIdle"),
                statusState: iRowCount > 0 ? "Information" : "None",
                detailText: iRowCount > 0
                    ? this._oBundle.getText("mt01DownloadTemplateInfo")
                    : this._oBundle.getText("mt01StepPending")
            });

            if (iRowCount === 0) {
                MessageBox.information(this._oBundle.getText("mt01ReqNoData"));
            }

            this._rebuildPreviewTable(oResult.headers);

            if (iRowCount > 0) {
                MessageToast.show(this._oBundle.getText("mt01StepReady"), {
                    duration: 2000
                });
            }
        },

        _handleExcelError: function (oError) {
            let sMessageKey = "mt01ParseError";

            if (oError && oError.message === "REQ_MISSING") {
                sMessageKey = "mt01ReqSheetMissing";
            } else if (oError && oError.message === "REQ_EMPTY") {
                sMessageKey = "mt01ReqNoData";
            }

            MessageBox.error(this._oBundle.getText(sMessageKey));
            this._resetUploadState();
        },

        _normalizeRows: function (aRows) {
            const that = this;
            return aRows.map(function (oRow, index) {
                const oHeader = {};
                const oItem = {};

                Object.keys(oRow || {}).forEach(function (sKey) {
                    const sUpper = (sKey || "").toUpperCase();
                    const vValue = oRow[sKey];

                    if (HEADER_FIELD_MAP[sUpper]) {
                        oHeader[HEADER_FIELD_MAP[sUpper]] = vValue;
                    } else if (ITEM_FIELD_MAP[sUpper]) {
                        oItem[ITEM_FIELD_MAP[sUpper]] = vValue;
                    }
                });

                const sGroupKey = that._toGroupKey(oHeader, index);
                const oKeyFields = {
                    Reqyr: that._asString(oHeader.Reqyr),
                    Reqno: that._asString(oHeader.Reqno),
                    Reqmu: that._asString(oHeader.Reqmu)
                };

                return {
                    index: index,
                    groupKey: sGroupKey,
                    header: oHeader,
                    item: oItem,
                    keyFields: oKeyFields,
                    original: oRow
                };
            });
        },

        _toGroupKey: function (oHeader, index) {
            const sCont1 = this._asString(oHeader && oHeader.Cont1);
            if (sCont1) {
                return sCont1;
            }

            const sReqyr = this._asString(oHeader && oHeader.Reqyr);
            const sReqno = this._asString(oHeader && oHeader.Reqno);
            const sReqmu = this._asString(oHeader && oHeader.Reqmu);

            const aKeys = [sReqyr, sReqno, sReqmu].filter(Boolean);
            if (aKeys.length) {
                return aKeys.join("|");
            }

            const sSignature = this._buildHeaderSignature(oHeader);
            if (sSignature) {
                return sSignature;
            }

            return "ROW_" + index;
        },

        _preparePayloadGroups: function (aNormalizedRows) {
            const mGroups = new Map();

            aNormalizedRows.forEach(function (oRowData) {
                if (!mGroups.has(oRowData.groupKey)) {
                    mGroups.set(oRowData.groupKey, {
                        key: oRowData.groupKey,
                        header: Object.assign({}, oRowData.header),
                        items: [],
                        keyFields: oRowData.keyFields,
                        sourceRows: []
                    });
                }

                const oGroup = mGroups.get(oRowData.groupKey);
                Object.keys(oRowData.header || {}).forEach(function (sProp) {
                    if (oGroup.header[sProp] === undefined || oGroup.header[sProp] === "") {
                        oGroup.header[sProp] = oRowData.header[sProp];
                    }
                });

                if (Object.keys(oRowData.item || {}).length) {
                    oGroup.items.push(oRowData.item);
                }

                oGroup.sourceRows.push(oRowData);
            });

            return Array.from(mGroups.values());
        },

        _buildHeaderPayload: function (oHeaderSource) {
            const that = this;
            const oPayload = {};
            const aMissing = [];
            const oLabels = this._fieldLabels || {};
            const oSource = oHeaderSource || {};
            const aHandled = new Set();
            const oRequired = this._requiredHeaderFields || new Set();

            oRequired.forEach(function (sField) {
                const vValue = that._coerceHeaderField(sField, oSource[sField]);
                if (vValue !== undefined && vValue !== null && vValue !== "") {
                    oPayload[sField] = vValue;
                    aHandled.add(sField);
                } else {
                    aMissing.push(oLabels[sField] || sField);
                }
            });

            Object.keys(oSource).forEach(function (sProp) {
                if (HEADER_READ_ONLY.has(sProp) || aHandled.has(sProp)) {
                    return;
                }
                const vRaw = oSource[sProp];
                const vValue = that._coerceHeaderField(sProp, vRaw);
                if (vValue !== undefined && vValue !== null && vValue !== "") {
                    oPayload[sProp] = vValue;
                }
            });

            return { payload: oPayload, missing: aMissing };
        },

        _buildItemPayload: function (oItemSource, oHeaderPayload, sParentUuid, iIndex, sHeaderCurrency) {
            const that = this;
            if (!oItemSource) {
                return { payload: null, missing: [] };
            }
            const oPayload = {};
            const aMissing = [];
            const oLabels = this._fieldLabels || {};
            const oSource = oItemSource || {};
            const aHandled = new Set();
            const oRequired = this._requiredItemFields || new Set();

            oRequired.forEach(function (sField) {
                const vValue = that._coerceItemField(sField, oSource[sField]);
                if (vValue !== undefined && vValue !== null && vValue !== "") {
                    oPayload[sField] = vValue;
                    aHandled.add(sField);
                } else {
                    aMissing.push(oLabels[sField] || sField);
                }
            });

            Object.keys(oSource).forEach(function (sProp) {
                if (ITEM_READ_ONLY.has(sProp) || aHandled.has(sProp)) {
                    return;
                }
                const vValue = that._coerceItemField(sProp, oSource[sProp]);
                if (vValue !== undefined && vValue !== null && vValue !== "") {
                    oPayload[sProp] = vValue;
                }
            });

            if (oHeaderPayload.Reqyr && oPayload.Reqyr === undefined) {
                oPayload.Reqyr = oHeaderPayload.Reqyr;
            }
            if (oHeaderPayload.Reqno && oPayload.Reqno === undefined) {
                oPayload.Reqno = oHeaderPayload.Reqno;
            }
            if (sHeaderCurrency && (oPayload.Waers === undefined || oPayload.Waers === "")) {
                oPayload.Waers = sHeaderCurrency;
            }
            if (sParentUuid) {
                oPayload.ParentUUID = sParentUuid;
            }
            if (oPayload.Itmno === undefined && iIndex !== undefined) {
                oPayload.Itmno = (iIndex + 1).toString();
            }

            return { payload: Object.keys(oPayload).length ? oPayload : null, missing: aMissing };
        },

        _coerceHeaderField: function (sField, vValue) {
            return this._coerceValue(sField, vValue, HEADER_FORCE_STRING, HEADER_NUMERIC_FIELDS, HEADER_DATE_FIELDS);
        },

        _coerceItemField: function (sField, vValue) {
            return this._coerceValue(sField, vValue, ITEM_FORCE_STRING, ITEM_NUMERIC_FIELDS, ITEM_DATE_FIELDS);
        },

        _coerceValue: function (sField, vValue, oForceStringSet, oNumericSet, oDateSet) {
            if (vValue === null || vValue === undefined || vValue === "") {
                return undefined;
            }

            if (oForceStringSet.has(sField)) {
                return this._asString(vValue);
            }

            if (oDateSet.has(sField)) {
                return this._coerceDate(vValue);
            }

            if (typeof vValue === "number") {
                if (oNumericSet.has(sField)) {
                    return this._roundNumericValue(sField, vValue);
                }
                return this._asString(vValue);
            }

            if (vValue instanceof Date) {
                return vValue;
            }

            if (typeof vValue === "boolean") {
                return vValue;
            }

            if (typeof vValue === "string") {
                const sTrimmed = vValue.trim();
                if (sTrimmed === "") {
                    return undefined;
                }
                if (oNumericSet.has(sField)) {
                    const sNormalizedNumber = sTrimmed.replace(/,/g, "");
                    if (!isNaN(sNormalizedNumber)) {
                        const nValue = Number(sNormalizedNumber);
                        return this._roundNumericValue(sField, nValue);
                    }
                }
                if (oDateSet.has(sField)) {
                    return this._coerceDate(sTrimmed);
                }
                return sTrimmed;
            }

            return vValue;
        },

        _roundNumericValue: function (sField, nValue) {
            if (!Number.isFinite(nValue)) {
                return undefined;
            }

            const iDecimals = NUMERIC_DECIMAL_PLACES[sField];
            if (iDecimals !== undefined) {
                return nValue.toFixed(iDecimals);
            }

            return nValue.toString();
        },

        _escapeHtml: function (vValue) {
            if (vValue === null || vValue === undefined) {
                return "";
            }

            return String(vValue)
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;")
                .replace(/'/g, "&#39;");
        },

        _formatMissingFieldsMessage: function (aFields, sScope) {
            if (!aFields || !aFields.length) {
                return "";
            }
            const sList = aFields.join(", ");
            if (sScope === "item") {
                return this._oBundle.getText("mt01MissingItemFields", [sList]);
            }
            return this._oBundle.getText("mt01MissingHeaderFields", [sList]);
        },

        _coerceDate: function (vValue) {
            if (vValue instanceof Date) {
                return vValue;
            }
            if (typeof vValue === "number") {
                const oDate = new Date(Math.round((vValue - 25569) * 86400 * 1000));
                return isNaN(oDate.getTime()) ? undefined : oDate;
            }
            if (typeof vValue === "string") {
                const sTrimmed = vValue.trim();
                if (!sTrimmed) {
                    return undefined;
                }
                const oDate = new Date(sTrimmed);
                return isNaN(oDate.getTime()) ? undefined : oDate;
            }
            return undefined;
        },

        _asString: function (vValue) {
            if (vValue === null || vValue === undefined) {
                return "";
            }
            if (typeof vValue === "string") {
                return vValue.trim();
            }
            if (typeof vValue === "number") {
                return String(vValue);
            }
            if (vValue instanceof Date) {
                return vValue.toISOString();
            }
            return String(vValue);
        },

        _rebuildPreviewTable: function (aHeaders) {
            if (!this._oTable) {
                return;
            }

            this._oTable.removeAllColumns();

            const aColumns = Array.isArray(aHeaders) ? aHeaders : [];
            const oTable = this._oTable;
            const that = this;

            aColumns.forEach(function (sKey) {
                const sLabel = that._fieldLabels[sKey] || (that._oBundle.hasText(sKey) ? that._oBundle.getText(sKey) : sKey);
                const oColumn = new TableColumn({
                    label: new Label({ text: sLabel }),
                    template: new Text({ text: "{mtView>" + sKey + "}" })
                });
                oTable.addColumn(oColumn);
            });

            this._currentPreviewHeaders = aColumns.slice();

            oTable.unbindRows();
            oTable.bindRows("mtView>/rows");
        },

        onOpenPreviewWindow: function () {
            const oModel = this.getView().getModel("mtView");
            const aRows = oModel.getProperty("/rows") || [];

            if (!aRows.length) {
                MessageToast.show(this._oBundle.getText("mt01PreviewWindowNoData"));
                return;
            }

            const aNormalized = this._normalizeRows(aRows);
            const aGroups = this._preparePayloadGroups(aNormalized);

            const aHeaders = (this._currentPreviewHeaders && this._currentPreviewHeaders.length)
                ? this._currentPreviewHeaders
                : Object.keys(aRows[0]);

            const oWindow = window.open("", "_blank");
            if (!oWindow) {
                MessageBox.warning(this._oBundle.getText("mt01PreviewWindowBlocked"));
                return;
            }

            const oLabelsByField = this._fieldLabels || {};
            const oLabelsByOriginalKey = {};
            aHeaders.forEach(function (sKey) {
                const sUpper = (sKey || "").toUpperCase();
                const sMapped = HEADER_FIELD_MAP[sUpper] || ITEM_FIELD_MAP[sUpper];
                oLabelsByOriginalKey[sKey] = oLabelsByField[sMapped] || sKey;
            });

            const aHeaderSummaryFields = ["Cont1", "Reqyr", "Reqno", "Reqmu", "Lifnr", "Bukrs", "Ekorg", "Ekgrp", "Waers"];
            const sTitle = this._oBundle.getText("mt01PreviewWindowTitle");

            const sSectionsHtml = aGroups.map(function (oGroup, index) {
                const oHeader = oGroup.header || {};
                const sGroupTitle = oHeader.Cont1 || oGroup.key || (index + 1);

                const aSummaryRows = aHeaderSummaryFields
                    .filter(function (sField) {
                        return oHeader[sField] !== undefined && oHeader[sField] !== null && String(oHeader[sField]).trim() !== "";
                    })
                    .map(function (sField) {
                        const sLabel = oLabelsByField[sField] || sField;
                        return "<tr><th>" + this._escapeHtml(sLabel) + "</th><td>" + this._escapeHtml(oHeader[sField]) + "</td></tr>";
                    }, this)
                    .join("");

                const sHeaderTableHtml = aSummaryRows ? "<table class='mt-header-table'>" + aSummaryRows + "</table>" : "";

                const sItemsHeaderHtml = aHeaders.map(function (sKey) {
                    return "<th>" + this._escapeHtml(oLabelsByOriginalKey[sKey] || sKey) + "</th>";
                }, this).join("");

                const sItemsBodyHtml = (oGroup.sourceRows || []).map(function (oRowData) {
                    const oOriginal = (oRowData && oRowData.original) || {};
                    const sCells = aHeaders.map(function (sKey) {
                        const vValue = oOriginal[sKey];
                        return "<td>" + this._escapeHtml(vValue === undefined ? "" : vValue) + "</td>";
                    }, this).join("");
                    return "<tr>" + sCells + "</tr>";
                }, this).join("");

                return "<section class='mt-preview-section'><h3>" + this._escapeHtml(String(sGroupTitle)) + "</h3>"
                    + sHeaderTableHtml
                    + "<table class='mt-item-table'><thead><tr>" + sItemsHeaderHtml + "</tr></thead><tbody>" + sItemsBodyHtml + "</tbody></table></section>";
            }, this).join("");

            const sStyles = "body{font-family:Arial,Helvetica,sans-serif;margin:16px;}h2{margin-bottom:12px;}section.mt-preview-section{margin-bottom:32px;}section.mt-preview-section h3{margin:16px 0 8px;font-size:16px;}table{border-collapse:collapse;font-size:13px;}table.mt-header-table{margin-bottom:12px;}table.mt-header-table th{width:160px;text-align:left;background:#f4f4f4;}th,td{border:1px solid #d0d0d0;padding:4px 8px;white-space:nowrap;}thead{background:#f2f2f2;}";
            const sHtml = "<!DOCTYPE html><html><head><meta charset='UTF-8'><title>" + this._escapeHtml(sTitle) + "</title><style>" + sStyles + "</style></head><body><h2>" + this._escapeHtml(sTitle) + "</h2>" + sSectionsHtml + "</body></html>";
            oWindow.document.open();
            oWindow.document.write(sHtml);
            oWindow.document.close();
        },

        onProcessContracts: function () {
            const oModel = this.getView().getModel("mtView");
            const iRowCount = oModel.getProperty("/rows").length;

            if (!iRowCount) {
                MessageBox.information(this._oBundle.getText("mt01ReqNoData"));
                return;
            }

            MessageBox.confirm(
                this._oBundle.getText("mt01ConfirmProcess", [iRowCount]),
                {
                    emphasizedAction: MessageBox.Action.OK,
                    onClose: function (sAction) {
                        if (sAction === MessageBox.Action.OK) {
                            this._executeContractCreation();
                        }
                    }.bind(this)
                }
            );
        },

        _executeContractCreation: async function () {
            const oViewModel = this.getView().getModel("mtView");
            const aRows = oViewModel.getProperty("/rows") || [];
            const aNormalizedRows = this._normalizeRows(aRows);
            const aGroups = this._preparePayloadGroups(aNormalizedRows);

            if (!aGroups.length) {
                MessageBox.information(this._oBundle.getText("mt01ReqNoData"));
                return;
            }

            const iTotalUnits = aGroups.reduce(function (acc, group) {
                return acc + 1 + (group.items ? group.items.length : 0);
            }, 0) || 1;
            let iProcessedUnits = 0;

            const oHeaderModel = this.getOwnerComponent().getModel(SERVICE_NAME);
            const oItemModel = this.getOwnerComponent().getModel(ITEM_SERVICE_NAME);
            const bItemModelAvailable = !!oItemModel;

            this._resetProgressState();
            this._updateStepStatus("REQ", {
                statusKey: "running",
                statusText: this._oBundle.getText("mt01StepRunning"),
                statusState: "Warning",
                detailText: this._oBundle.getText("mt01Processing")
            });

            let iHeaderSuccess = 0;
            let iHeaderFail = 0;
            let iHeaderPartial = 0;
            const aActivities = [];

            const fnUpdateProgress = function (sState) {
                iProcessedUnits += 1;
                const iPercent = Math.min(100, Math.round((iProcessedUnits / iTotalUnits) * 100));
                this._setProgress(iPercent, sState);
            }.bind(this);

            for (let i = 0; i < aGroups.length; i += 1) {
                const oGroup = aGroups[i];
                const oHeaderBuild = this._buildHeaderPayload(oGroup.header);
                if (oHeaderBuild.missing && oHeaderBuild.missing.length) {
                    throw new Error(this._formatMissingFieldsMessage(oHeaderBuild.missing, "header"));
                }
                const oHeaderPayload = oHeaderBuild.payload;
                const sReqno = oHeaderPayload.Reqno || "";
                const sActivityTitle = this._oBundle.getText("mt01ReqStepTitle") + (sReqno ? " - " + sReqno : "");
                let bHeaderSucceeded = false;

                try {
                    const aHeaderMandatory = [];
                    if (!oHeaderPayload.Reqyr) {
                        aHeaderMandatory.push(this._fieldLabels.Reqyr || "Reqyr");
                    }
                    // if (!oHeaderPayload.Reqno) {
                    //     aHeaderMandatory.push(this._fieldLabels.Reqno || "Reqno");
                    // }
                    if (aHeaderMandatory.length) {
                        throw new Error(this._formatMissingFieldsMessage(aHeaderMandatory, "header"));
                    }

                    const oHeaderCreated = await this._createEntity(oHeaderModel, CONTRACT_ENTITY, oHeaderPayload);
                    bHeaderSucceeded = true;
                    fnUpdateProgress("Success");

                    const sParentUuid = oHeaderCreated && oHeaderCreated.Uuid;
                    let oItemResult = { success: 0, failed: 0 };
                    if (Array.isArray(oGroup.items) && oGroup.items.length) {
                        if (bItemModelAvailable) {
                            oItemResult = await this._createContractItems(
                                oItemModel,
                                sParentUuid,
                                oHeaderPayload,
                                oGroup.items,
                                fnUpdateProgress,
                                aActivities,
                                sReqno
                            );
                        } else {
                            // mark units as processed even though items were skipped
                            oGroup.items.forEach(function () {
                                fnUpdateProgress("Warning");
                            });
                            oItemResult = { success: 0, failed: oGroup.items.length };
                            aActivities.unshift({
                                title: sActivityTitle,
                                description: "Item service model (asim02Service) is not configured. Item creation skipped.",
                                status: this._oBundle.getText("mt01ActivityFailure"),
                                state: "Warning"
                            });
                        }
                    }

                    if (oItemResult.failed > 0) {
                        iHeaderPartial += 1;
                        aActivities.unshift({
                            title: sActivityTitle,
                            description: this._oBundle.getText("mt01ProcessPartial", [oItemResult.success, oItemResult.failed]),
                            status: this._oBundle.getText("mt01ActivityFailure"),
                            state: "Warning"
                        });
                    } else {
                        iHeaderSuccess += 1;
                        aActivities.unshift({
                            title: sActivityTitle,
                            description: this._oBundle.getText("mt01ProcessCompleted", [1, 0]),
                            status: this._oBundle.getText("mt01ActivitySuccess"),
                            state: "Success"
                        });
                    }
                } catch (oError) {
                    const sError = this._extractODataError(oError);
                    iHeaderFail += bHeaderSucceeded ? 0 : 1;
                    aActivities.unshift({
                        title: sActivityTitle,
                        description: sError,
                        status: this._oBundle.getText("mt01ActivityFailure"),
                        state: bHeaderSucceeded ? "Warning" : "Error"
                    });
                    fnUpdateProgress(bHeaderSucceeded ? "Warning" : "Error");
                    if (!bHeaderSucceeded && Array.isArray(oGroup.items) && oGroup.items.length) {
                        oGroup.items.forEach(function () {
                            fnUpdateProgress("Error");
                        });
                    }
                }

                oViewModel.setProperty("/activity", aActivities.slice());
            }

            const bAllSuccess = iHeaderSuccess === aGroups.length && iHeaderPartial === 0 && iHeaderFail === 0;
            const bAllFail = iHeaderFail === aGroups.length;

            if (bAllSuccess) {
                this._setProgress(100, "Success");
                this._updateStepStatus("REQ", {
                    statusKey: "success",
                    statusText: this._oBundle.getText("mt01StepSuccess"),
                    statusState: "Success",
                    detailText: this._oBundle.getText("mt01ProcessCompleted", [iHeaderSuccess, 0])
                });
                MessageToast.show(this._oBundle.getText("mt01ProcessCompleted", [iHeaderSuccess, 0]));
            } else if (bAllFail) {
                this._setProgress(100, "Error");
                this._updateStepStatus("REQ", {
                    statusKey: "error",
                    statusText: this._oBundle.getText("mt01StepError"),
                    statusState: "Error",
                    detailText: this._oBundle.getText("mt01ProcessFailed")
                });
                MessageBox.error(this._oBundle.getText("mt01ProcessFailed"));
            } else {
                this._setProgress(100, "Warning");
                this._updateStepStatus("REQ", {
                    statusKey: "warning",
                    statusText: this._oBundle.getText("mt01StepSuccess"),
                    statusState: "Warning",
                    detailText: this._oBundle.getText("mt01ProcessPartial", [iHeaderSuccess, iHeaderFail + iHeaderPartial])
                });
                MessageBox.warning(this._oBundle.getText("mt01ProcessPartial", [iHeaderSuccess, iHeaderFail + iHeaderPartial]));
            }
        },

        _createContractItems: async function (oItemModel, sParentUuid, oHeaderPayload, aItems, fnProgress, aActivities, sReqno) {
            if (!Array.isArray(aItems) || !aItems.length) {
                return { success: 0, failed: 0 };
            }

            let iSuccess = 0;
            let iFailed = 0;

            for (let i = 0; i < aItems.length; i += 1) {
                const oItemBuild = this._buildItemPayload(aItems[i], oHeaderPayload, sParentUuid, i, oHeaderPayload.Waers);
                if (oItemBuild.missing && oItemBuild.missing.length) {
                    throw new Error(this._formatMissingFieldsMessage(oItemBuild.missing, "item"));
                }

                const oPayload = oItemBuild.payload;
                if (!oPayload) {
                    fnProgress("Warning");
                    continue;
                }

                try {
                    await this._createEntity(oItemModel, ITEM_ENTITY, oPayload);
                    iSuccess += 1;
                    fnProgress("Success");
                } catch (oError) {
                    iFailed += 1;
                    fnProgress("Warning");
                    aActivities.unshift({
                        title: this._oBundle.getText("mt01ReqStepTitle") + (sReqno ? " - " + sReqno : "") + " / Item",
                        description: this._extractODataError(oError),
                        status: this._oBundle.getText("mt01ActivityFailure"),
                        state: "Warning"
                    });
                }
            }

            return { success: iSuccess, failed: iFailed };
        },

        _createEntity: function (oModel, sEntitySet, oPayload) {
            return new Promise(function (resolve, reject) {
                oModel.create(sEntitySet, oPayload, {
                    success: function (oData) {
                        resolve(oData || {});
                    },
                    error: reject
                });
            });
        },

        _extractODataError: function (oError) {
            try {
                const oResponse = oError && oError.responseText ? JSON.parse(oError.responseText) : null;
                return oResponse && oResponse.error && oResponse.error.message
                    ? oResponse.error.message.value
                    : oError.message || "Unknown error";
            } catch (e) {
                return oError && oError.message ? oError.message : "Unknown error";
            }
        },

        _setProgress: function (iValue, sState) {
            const oModel = this.getView().getModel("mtView");
            const sDisplay = iValue + "%";
            oModel.setProperty("/progress/value", iValue);
            oModel.setProperty("/progress/display", sDisplay);
            oModel.setProperty("/progress/state", sState || "None");
        },

        _resetProgressState: function () {
            const oModel = this.getView().getModel("mtView");
            oModel.setProperty("/progress/value", 0);
            oModel.setProperty("/progress/display", "0%");
            oModel.setProperty("/progress/state", "None");
        },

        _updateStepStatus: function (sKey, oUpdates) {
            const oModel = this.getView().getModel("mtView");
            const aSteps = oModel.getProperty("/steps") || [];
            const iIndex = aSteps.findIndex(function (oStep) {
                return oStep.key === sKey;
            });

            if (iIndex === -1) {
                return;
            }

            const oStep = Object.assign({}, aSteps[iIndex], oUpdates);
            aSteps.splice(iIndex, 1, oStep);
            oModel.setProperty("/steps", aSteps);
        },

        onResetWorkflow: function () {
            MessageBox.confirm(this._oBundle.getText("mt01ResetConfirm"), {
                onClose: function (sAction) {
                    if (sAction === MessageBox.Action.OK) {
                        this._performReset();
                    }
                }.bind(this)
            });
        },

        _performReset: function () {
            const oInitial = this._createInitialState();
            const oViewModel = this.getView().getModel("mtView");

            oViewModel.setData(oInitial);
            this._initializeSteps();
            this._resetProgressState();
            this._clearPreviewTable();
            this._requiredHeaderFields = new Set();
            this._requiredItemFields = new Set();
            this._fieldLabels = {};
            this._currentPreviewHeaders = [];

            if (this._oUploader) {
                this._oUploader.setValue("");
            }

            this._oCurrentFile = null;
        },

        _clearPreviewTable: function () {
            if (this._oTable) {
                this._oTable.removeAllColumns();
                this._oTable.unbindRows();
            }
            this._currentPreviewHeaders = [];
        },

        _resetUploadState: function () {
            const oModel = this.getView().getModel("mtView");
            oModel.setProperty("/upload/fileName", "");
            oModel.setProperty("/upload/displayName", this._oBundle.getText("mt01NoData"));
            oModel.setProperty("/upload/isReady", false);
            oModel.setProperty("/upload/statusState", "None");
            oModel.setProperty("/upload/statusText", "");
            oModel.setProperty("/upload/rowCount", 0);
            oModel.setProperty("/rows", []);
            oModel.setProperty("/activity", []);
            this._initializeSteps();
            this._resetProgressState();
            this._clearPreviewTable();
            this._requiredHeaderFields = new Set();
            this._requiredItemFields = new Set();
            this._fieldLabels = {};
            this._currentPreviewHeaders = [];
        },

        onDownloadTemplate: function () {
            MessageBox.information(this._oBundle.getText("mt01DownloadTemplateInfo"));
        }
    });
});



