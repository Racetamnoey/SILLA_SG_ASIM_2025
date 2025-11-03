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
    const HEADER_ROW_INDEX = 1;
    const LABEL_ROW_INDEX = 3;
    const DATA_START_ROW_INDEX = 4;

    const DOCUMENT_DEFINITIONS = Object.freeze({
        IM: {
            key: "IM",
            sheetNames: ["REQ"],
            stepTitleKey: "mt01ReqStepTitle",
            stepCaptionKey: "mt01ReqStepCaption",
            icon: "sap-icon://doc-attachment",
            defaultPreview: true,
            header: { service: "asim01Service", entity: "/YI_ASIM0010N" },
            item: { service: "asim02Service", entity: "/YI_ASIM0020N" },
            grouping: [["Cont1"], ["Reqyr", "Reqno", "Reqmu"]]
        },
        BL: {
            key: "BL",
            sheetNames: ["BL"],
            stepTitleKey: "mt01BlStepTitle",
            stepCaptionKey: "mt01BlStepCaption",
            icon: "sap-icon://shipping-status",
            header: { service: "asim03Service", entity: "/YI_ASIM0030N" },
            item: { service: "asim04Service", entity: "/YI_ASIM0040N" },
            grouping: [["Blino", "Bliyr"], ["Blino"], ["Cont1"], ["Reqyr", "Reqno", "Reqmu"]]
        },
        IV: {
            key: "IV",
            sheetNames: ["IV"],
            stepTitleKey: "mt01IvStepTitle",
            stepCaptionKey: "mt01IvStepCaption",
            icon: "sap-icon://receipt",
            header: { service: "asim05Service", entity: "/YI_ASIM0050N" },
            item: { service: "asim06Service", entity: "/YI_ASIM0060N" },
            grouping: [["Invno", "Ivlif"], ["Invno"], ["Bleno"], ["Reqyr", "Reqno", "Reqmu"]]
        },
        ECC: {
            key: "ECC",
            sheetNames: ["ECC"],
            stepTitleKey: "mt01EcStepTitle",
            stepCaptionKey: "mt01EcStepCaption",
            icon: "sap-icon://batch-payments",
            header: { service: "asim19Service", entity: "/YI_ASIM0190N" },
            item: { service: "asim20Service", entity: "/YI_ASIM0200N" },
            grouping: [["Eccno", "Eccyr"], ["Eccno"], ["Cont1"], ["Reqyr", "Reqno", "Reqmu"]]
        },
        CC: {
            key: "CC",
            sheetNames: ["CC"],
            stepTitleKey: "mt01CcStepTitle",
            stepCaptionKey: "mt01CcStepCaption",
            icon: "sap-icon://form",
            header: { service: "asim07Service", entity: "/YI_ASIM0070N" },
            item: { service: "asim08Service", entity: "/YI_ASIM0080N" },
            grouping: [["Cclno", "Cclyr"], ["Cclno"], ["Cont1"], ["Reqyr", "Reqno", "Reqmu"]]
        },
        IG: {
            key: "IG",
            sheetNames: ["GR"],
            stepTitleKey: "mt01IgStepTitle",
            stepCaptionKey: "mt01IgStepCaption",
            icon: "sap-icon://journey-change",
            header: { service: "asim09Service", entity: "/YI_ASIM0090N" },
            item: { service: "asim10Service", entity: "/YI_ASIM0100N" },
            grouping: [["BelnrGr", "Gryr"], ["BelnrGr"], ["Cont1"], ["Reqyr", "Reqno", "Reqmu"]]
        }
    });

    function cloneConfig(definition) {
        const oClone = Object.assign({}, definition);
        if (Array.isArray(definition.sheetNames)) {
            oClone.sheetNames = definition.sheetNames.slice();
        }
        if (Array.isArray(definition.grouping)) {
            oClone.grouping = definition.grouping.map(function (aGroup) {
                return Array.isArray(aGroup) ? aGroup.slice() : [];
            });
        }
        if (definition.header) {
            oClone.header = Object.assign({}, definition.header);
        }
        if (definition.item) {
            oClone.item = Object.assign({}, definition.item);
        }
        return oClone;
    }

    function parseScale(vScale) {
        if (vScale === undefined || vScale === null) {
            return null;
        }
        const sScale = String(vScale).trim();
        if (sScale === "" || sScale.toLowerCase() === "variable") {
            return null;
        }
        const nValue = Number(sScale);
        return Number.isFinite(nValue) ? nValue : null;
    }

    function normalizeStringValue(vValue) {
        if (vValue === null || vValue === undefined) {
            return "";
        }
        if (typeof vValue === "string") {
            return vValue.trim();
        }
        if (vValue instanceof Date) {
            return vValue.toISOString();
        }
        return String(vValue);
    }

    return BaseController.extend("asim.controller.MT.MT01", {
        onInit: function () {
            this._oBundle = this.getResourceBundle();
            this._oTable = this.byId("mtPreviewTable");
            this._oUploader = this.byId("mtExcelUploader");
            this._documentConfigs = this._createDocumentConfigs();
            this._docRuntime = {};
            this._metadataPromises = {};

            const oModel = new JSONModel(this._createInitialState());
            oModel.setSizeLimit(20000);
            this.getView().setModel(oModel, "mtView");
            this._initializeSteps();

            this._pendingMetadata = this._loadAllMetadata().catch(function (oError) {
                /* eslint-disable no-console */
                console.error("Failed to load document metadata", oError);
                /* eslint-enable no-console */
            });
        },

        _createDocumentConfigs: function () {
            const mCloned = {};
            Object.keys(DOCUMENT_DEFINITIONS).forEach(function (sKey) {
                mCloned[sKey] = cloneConfig(DOCUMENT_DEFINITIONS[sKey]);
            });
            return mCloned;
        },

        _getDefaultPreviewDocKey: function () {
            const aPreferred = Object.values(this._documentConfigs || {}).filter(function (def) {
                return def.defaultPreview;
            });
            if (aPreferred.length > 0) {
                return aPreferred[0].key;
            }
            const aKeys = Object.keys(this._documentConfigs || {});
            return aKeys.length ? aKeys[0] : "IM";
        },

        _createInitialState: function () {
            const oDocuments = {};
            Object.keys(this._documentConfigs || {}).forEach(function (sKey) {
                oDocuments[sKey] = {
                    available: false,
                    sheetFound: false,
                    rowCount: 0,
                    sheetName: "",
                    statusKey: "idle",
                    statusText: this._oBundle ? this._oBundle.getText("mt01StatusIdle") : "",
                    statusState: "None",
                    detailText: this._oBundle ? this._oBundle.getText("mt01StepPending") : "",
                    buttonEnabled: false
                };
            }, this);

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
                documents: oDocuments,
                preview: {
                    docKey: this._getDefaultPreviewDocKey(),
                    headers: [],
                    rows: []
                },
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
            const aSteps = Object.keys(this._documentConfigs || {}).map(function (sKey) {
                const oDef = this._documentConfigs[sKey];
                const sTitle = this._oBundle.getText(oDef.stepTitleKey);
                return {
                    key: oDef.key,
                    title: sTitle,
                    caption: this._oBundle.getText(oDef.stepCaptionKey),
                    icon: oDef.icon,
                    statusKey: "idle",
                    statusText: this._oBundle.getText("mt01StatusIdle"),
                    statusState: "None",
                    detailText: this._oBundle.getText("mt01StepPending"),
                    rowCount: 0,
                    actionEnabled: false,
                    hasData: false,
                    actionLabel: sTitle,
                    segmentText: oDef.key
                };
            }.bind(this));
            oModel.setProperty("/steps", aSteps);
        },

        _loadAllMetadata: function () {
            const aPromises = Object.keys(this._documentConfigs || {}).map(function (sKey) {
                return this._loadDocumentMetadata(sKey);
            }, this);
            return Promise.all(aPromises);
        },

        _loadDocumentMetadata: function (sDocKey) {
            if (!sDocKey || !this._documentConfigs[sDocKey]) {
                return Promise.resolve(null);
            }
            if (this._metadataPromises[sDocKey]) {
                return this._metadataPromises[sDocKey];
            }
            const oDefinition = this._documentConfigs[sDocKey];
            const aPromises = [];

            aPromises.push(this._loadEntityMetadata(oDefinition.header));
            aPromises.push(this._loadEntityMetadata(oDefinition.item));

            this._metadataPromises[sDocKey] = Promise.all(aPromises).then(function (aMetadata) {
                oDefinition.metadata = {
                    header: aMetadata[0] || null,
                    item: aMetadata[1] || null
                };
                return oDefinition.metadata;
            });
            return this._metadataPromises[sDocKey];
        },

        _loadEntityMetadata: function (oEntityConfig) {
            if (!oEntityConfig || !oEntityConfig.service || !oEntityConfig.entity) {
                return Promise.resolve(null);
            }
            try {
                const sEntitySet = String(oEntityConfig.entity).replace(/^\//, "");
                const oModel = this.getOwnerComponent().getModel(oEntityConfig.service);
                if (!oModel || typeof oModel.getMetaModel !== "function") {
                    return Promise.resolve(null);
                }
                const oMetaModel = oModel.getMetaModel();
                return oMetaModel.loaded().then(function () {
                    const oEntitySet = oMetaModel.getODataEntitySet(sEntitySet);
                    if (!oEntitySet) {
                        return null;
                    }
                    const oEntityType = oMetaModel.getODataEntityType(oEntitySet.entityType);
                    return this._analyzeEntityType(oEntityType);
                }.bind(this));
            } catch (oError) {
                return Promise.resolve(null);
            }
        },

        _analyzeEntityType: function (oEntityType) {
            if (!oEntityType) {
                return null;
            }
            const aKeys = [];
            const mByName = Object.create(null);
            const mByUpper = Object.create(null);

            if (oEntityType.key && Array.isArray(oEntityType.key.propertyRef)) {
                oEntityType.key.propertyRef.forEach(function (oRef) {
                    if (oRef && oRef.name) {
                        aKeys.push(oRef.name);
                    }
                });
            }

            (oEntityType.property || []).forEach(function (oProperty) {
                if (!oProperty || !oProperty.name) {
                    return;
                }
                const sSemantics = typeof oProperty["sap:semantics"] === "string" ? oProperty["sap:semantics"].toLowerCase() : null;
                const oInfo = {
                    name: oProperty.name,
                    type: oProperty.type || "Edm.String",
                    maxLength: oProperty.maxLength ? Number(oProperty.maxLength) : null,
                    precision: oProperty.precision ? Number(oProperty.precision) : null,
                    scale: parseScale(oProperty.scale),
                    creatable: oProperty["sap:creatable"] !== "false",
                    updatable: oProperty["sap:updatable"] !== "false",
                    unit: oProperty["sap:unit"] || null,
                    semantics: sSemantics,
                    unitSemantics: null
                };
                oInfo.readOnly = oInfo.creatable === false || oInfo.updatable === false || oInfo.name === "Uuid";

                mByName[oInfo.name] = oInfo;
                mByUpper[oInfo.name.toUpperCase()] = oInfo;
            });

            Object.keys(mByName).forEach(function (sName) {
                const oInfo = mByName[sName];
                if (!oInfo.unit) {
                    return;
                }
                const oUnitInfo = mByName[oInfo.unit];
                if (oUnitInfo && oUnitInfo.semantics) {
                    oInfo.unitSemantics = oUnitInfo.semantics;
                }
            });

            return {
                keys: aKeys,
                byName: mByName,
                byUpper: mByUpper
            };
        },

        onExcelSelected: function (oEvent) {
            const aFiles = oEvent.getParameter("files") || [];
            const oFile = aFiles[0];

            if (!oFile) {
                this._resetUploadState();
                return;
            }

            const fMaxBytes = MAX_FILE_SIZE_MB * 1024 * 1024;
            if (oFile.size > fMaxBytes) {
                MessageBox.warning(this._oBundle.getText("mt01FileTooLarge", [MAX_FILE_SIZE_MB]));
                this._resetUploadState();
                return;
            }

            const oModel = this.getView().getModel("mtView");
            oModel.setProperty("/upload/fileName", oFile.name);
            oModel.setProperty("/upload/displayName", oFile.name);
            oModel.setProperty("/upload/statusState", "Information");
            oModel.setProperty("/upload/statusText", "");
            oModel.setProperty("/upload/isReady", false);
            oModel.setProperty("/upload/rowCount", 0);

            this._oCurrentFile = oFile;

            Promise.resolve(this._pendingMetadata)
                .then(function () {
                    return this._parseExcelFile(oFile);
                }.bind(this))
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
                        if (!window.XLSX || typeof window.XLSX.read !== "function") {
                            reject(new Error("XLSX_MISSING"));
                            return;
                        }
                        const sData = oEvent.target.result;
                        const oWorkbook = window.XLSX.read(sData, { type: "binary" });
                        const oExtracted = this._extractDocumentsFromWorkbook(oWorkbook);
                        resolve(oExtracted);
                    } catch (oParseError) {
                        reject(oParseError);
                    }
                }.bind(this);
                oReader.onerror = function () {
                    reject(oReader.error || new Error("READ_FAIL"));
                };
                oReader.readAsBinaryString(oFile);
            }.bind(this));
        },

        _extractDocumentsFromWorkbook: function (oWorkbook) {
            const oResult = {
                documents: {},
                documentsInfo: {},
                totalRows: 0
            };

            Object.keys(this._documentConfigs || {}).forEach(function (sDocKey) {
                const oDefinition = this._documentConfigs[sDocKey];
                const oParsed = this._parseDocumentSheet(oWorkbook, oDefinition);
                oResult.documentsInfo[sDocKey] = {
                    sheetFound: !!(oParsed && oParsed.sheetFound),
                    sheetName: oParsed && oParsed.sheetName ? oParsed.sheetName : ""
                };
                if (oParsed) {
                    oResult.documents[sDocKey] = oParsed;
                    oResult.totalRows += oParsed.rowCount;
                }
            }.bind(this));

            return oResult;
        },

        _parseDocumentSheet: function (oWorkbook, oDefinition) {
            if (!oWorkbook || !oDefinition) {
                return null;
            }

            const aSheetNames = Array.isArray(oDefinition.sheetNames) ? oDefinition.sheetNames : [];
            const sSheetName = aSheetNames.find(function (sName) {
                return !!oWorkbook.Sheets[sName];
            });

            if (!sSheetName) {
                return null;
            }

            const oSheet = oWorkbook.Sheets[sSheetName];
            const aRows = window.XLSX.utils.sheet_to_json(oSheet, {
                header: 1,
                defval: "",
                blankrows: false
            });

            if (!Array.isArray(aRows) || aRows.length <= DATA_START_ROW_INDEX) {
                return {
                    docKey: oDefinition.key,
                    sheetFound: true,
                    sheetName: sSheetName,
                    previewHeaders: [],
                    previewRows: [],
                    normalizedRows: [],
                    requiredHeader: [],
                    requiredItem: [],
                    labels: {},
                    rowCount: 0
                };
            }

            const aHeaderRow = aRows[HEADER_ROW_INDEX] || [];
            const aLabelRow = aRows[LABEL_ROW_INDEX] || [];
            const oLabelsByColumnKey = {};

            const aEffectiveHeaders = aHeaderRow.map(function (sCell, iIndex) {
                const sKey = (sCell || "").toString().trim();
                return {
                    key: sKey,
                    index: iIndex
                };
            }).filter(function (oHeader) {
                return !!oHeader.key;
            });

            const oMetadata = oDefinition.metadata || {};
            const oHeaderMeta = oMetadata.header || { byUpper: Object.create(null) };
            const oItemMeta = oMetadata.item || { byUpper: Object.create(null) };

            const aColumnMappings = aEffectiveHeaders.map(function (oHeader) {
                const sUpper = oHeader.key.toUpperCase();
                const oHeaderInfo = oHeaderMeta.byUpper && oHeaderMeta.byUpper[sUpper];
                const oItemInfo = oItemMeta.byUpper && oItemMeta.byUpper[sUpper];

                if (oHeaderInfo) {
                    return Object.assign({ scope: "header" }, oHeader, { property: oHeaderInfo });
                }
                if (oItemInfo) {
                    return Object.assign({ scope: "item" }, oHeader, { property: oItemInfo });
                }
                return Object.assign({ scope: "unknown", property: null }, oHeader);
            });

            const aRequiredHeader = [];
            const aRequiredItem = [];
            const oLabels = {};

            aColumnMappings.forEach(function (oColumn) {
                const sLabelRaw = (aLabelRow[oColumn.index] || "").toString().trim();
                const bRequired = /\*+$/.test(sLabelRaw);
                const sCleanLabel = sLabelRaw.replace(/\*+$/, "").trim();
                const sColumnLabel = sCleanLabel || oColumn.key;
                oColumn.label = sColumnLabel;
                oColumn.required = bRequired;
                if (oColumn.property && oColumn.property.name) {
                    oColumn.propertyName = oColumn.property.name;
                }
                if (oColumn.key) {
                    oLabelsByColumnKey[oColumn.key] = sColumnLabel;
                }

                if (oColumn.scope === "header" && oColumn.property) {
                    oLabels[oColumn.property.name] = sColumnLabel;
                    if (bRequired) {
                        aRequiredHeader.push(oColumn.property.name);
                    }
                } else if (oColumn.scope === "item" && oColumn.property) {
                    oLabels[oColumn.property.name] = sColumnLabel;
                    if (bRequired) {
                        aRequiredItem.push(oColumn.property.name);
                    }
                }
            });

            const aDataRows = aRows.slice(DATA_START_ROW_INDEX);
            const aPreviewRows = [];
            const aNormalizedRows = [];

            aDataRows.forEach(function (aRow, iIndex) {
                const oHeader = {};
                const oItem = {};
                const oOriginal = {};

                aColumnMappings.forEach(function (oColumn) {
                    const vValue = aRow[oColumn.index];
                    if (vValue === undefined || vValue === null || vValue === "") {
                        return;
                    }
                    oOriginal[oColumn.key] = vValue;
                    if (oColumn.scope === "header" && oColumn.property) {
                        const vConverted = this._convertValue(vValue, oColumn.property);
                        if (vConverted !== undefined) {
                            oHeader[oColumn.property.name] = vConverted;
                        }
                    } else if (oColumn.scope === "item" && oColumn.property) {
                        const vConverted = this._convertValue(vValue, oColumn.property);
                        if (vConverted !== undefined) {
                            oItem[oColumn.property.name] = vConverted;
                        }
                    }
                }.bind(this));

                const bHasHeaderValues = Object.keys(oHeader).length > 0;
                const bHasItemValues = Object.keys(oItem).length > 0;
                if (!bHasHeaderValues && !bHasItemValues) {
                    return;
                }

                const sGroupKey = this._computeGroupKey(oDefinition, oHeader, iIndex);

                aNormalizedRows.push({
                    index: iIndex,
                    header: oHeader,
                    item: oItem,
                    groupKey: sGroupKey,
                    original: oOriginal
                });
                aPreviewRows.push(oOriginal);
            }, this);

            let aMissingRequired = [];
            if (aRequiredHeader.length || aRequiredItem.length) {
                const fnHasValue = function (vValue) {
                    if (vValue === undefined || vValue === null) {
                        return false;
                    }
                    if (typeof vValue === "string") {
                        return vValue.trim() !== "";
                    }
                    if (vValue instanceof Date) {
                        return !isNaN(vValue.getTime());
                    }
                    return true;
                };

                const fnBuildGroupDescriptor = function (oGroup) {
                    const oHeader = (oGroup && oGroup.header) || {};
                    const aSourceRows = Array.isArray(oGroup && oGroup.sourceRows) ? oGroup.sourceRows : [];
                    const iRowNumber = aSourceRows.length ? DATA_START_ROW_INDEX + (aSourceRows[0].index || 0) + 1 : null;
                    const aSummary = [];
                    Object.keys(oHeader).forEach(function (sProp) {
                        if (aSummary.length >= 2) {
                            return;
                        }
                        const vValue = oHeader[sProp];
                        if (!fnHasValue(vValue)) {
                            return;
                        }
                        const sLabel = oLabels[sProp] || sProp;
                        aSummary.push(sLabel + ": " + normalizeStringValue(vValue));
                    });
                    let sBase = sSheetName || oDefinition.key || "Sheet";
                    if (iRowNumber !== null) {
                        sBase += " " + iRowNumber + "행";
                    }
                    if (aSummary.length) {
                        sBase += " (" + aSummary.join(", ") + ")";
                    }
                    return sBase;
                };

                const fnBuildRowDescriptor = function (oRow, oGroup) {
                    const oOriginal = (oRow && oRow.original) || {};
                    const iRowIndex = oRow && typeof oRow.index === "number" ? oRow.index : 0;
                    const iRowNumber = DATA_START_ROW_INDEX + iRowIndex + 1;
                    let sBase = (sSheetName || oDefinition.key || "Sheet") + " " + iRowNumber + "행";
                    const aSummary = [];
                    Object.keys(oOriginal).forEach(function (sKey) {
                        if (aSummary.length >= 2) {
                            return;
                        }
                        const vValue = oOriginal[sKey];
                        if (!fnHasValue(vValue)) {
                            return;
                        }
                        const sLabel = oLabelsByColumnKey[sKey] || sKey;
                        aSummary.push(sLabel + ": " + normalizeStringValue(vValue));
                    });
                    if (aSummary.length) {
                        sBase += " (" + aSummary.join(", ") + ")";
                    } else if (oGroup) {
                        const sGroupDescriptor = fnBuildGroupDescriptor(oGroup);
                        if (sGroupDescriptor && sGroupDescriptor !== sBase) {
                            sBase += " - " + sGroupDescriptor;
                        }
                    }
                    return sBase;
                };

                const aGroupsForValidation = this._preparePayloadGroups(oDefinition.key, aNormalizedRows) || [];
                aMissingRequired = [];

                aGroupsForValidation.forEach(function (oGroup) {
                    if (aRequiredHeader.length) {
                        const aMissingHeaderFields = [];
                        aRequiredHeader.forEach(function (sField) {
                            const vHeaderValue = oGroup && oGroup.header ? oGroup.header[sField] : undefined;
                            if (!fnHasValue(vHeaderValue)) {
                                aMissingHeaderFields.push(oLabels[sField] || sField);
                            }
                        });
                        if (aMissingHeaderFields.length) {
                            aMissingRequired.push({
                                type: "header",
                                descriptor: fnBuildGroupDescriptor(oGroup),
                                fields: aMissingHeaderFields
                            });
                        }
                    }

                    if (aRequiredItem.length) {
                        (oGroup.sourceRows || []).forEach(function (oRow) {
                            const aMissingItemFields = [];
                            aRequiredItem.forEach(function (sField) {
                                const vItemValue = oRow && oRow.item ? oRow.item[sField] : undefined;
                                if (!fnHasValue(vItemValue)) {
                                    aMissingItemFields.push(oLabels[sField] || sField);
                                }
                            });
                            if (aMissingItemFields.length) {
                                aMissingRequired.push({
                                    type: "item",
                                    descriptor: fnBuildRowDescriptor(oRow, oGroup),
                                    rowNumber: DATA_START_ROW_INDEX + (oRow && typeof oRow.index === "number" ? oRow.index : 0) + 1,
                                    fields: aMissingItemFields
                                });
                            }
                        });
                    }
                });
            }

            return {
                docKey: oDefinition.key,
                sheetFound: true,
                sheetName: sSheetName,
                previewHeaders: aColumnMappings.map(function (oColumn) {
                    return {
                        key: oColumn.key,
                        label: oColumn.label || oColumn.key,
                        scope: oColumn.scope || null,
                        propertyName: oColumn.property ? oColumn.property.name : null,
                        propertyType: oColumn.property ? oColumn.property.type : null
                    };
                }),
                previewRows: aPreviewRows,
                normalizedRows: aNormalizedRows,
                requiredHeader: aRequiredHeader,
                requiredItem: aRequiredItem,
                labels: oLabels,
                missingRequired: aMissingRequired,
                rowCount: aNormalizedRows.length
            };
        },

        _computeGroupKey: function (oDefinition, oHeader, iIndex) {
            const aGrouping = Array.isArray(oDefinition.grouping) ? oDefinition.grouping : [];

            for (let i = 0; i < aGrouping.length; i += 1) {
                const aFields = aGrouping[i];
                if (!Array.isArray(aFields) || !aFields.length) {
                    continue;
                }
                const aValues = aFields.map(function (sField) {
                    return normalizeStringValue(oHeader[sField]);
                }).filter(function (sValue) {
                    return sValue !== "";
                });
                if (aValues.length) {
                    return aValues.join("|");
                }
            }

            const sSignature = this._buildHeaderSignature(oHeader);
            if (sSignature) {
                return sSignature;
            }

            return (oDefinition.key || "DOC") + "_ROW_" + (iIndex + 1);
        },

        _buildHeaderSignature: function (oHeader) {
            if (!oHeader || typeof oHeader !== "object") {
                return "";
            }
            const aKeys = Object.keys(oHeader).filter(function (sKey) {
                const vValue = oHeader[sKey];
                return vValue !== undefined && vValue !== null && String(vValue).trim() !== "";
            }).sort();
            if (!aKeys.length) {
                return "";
            }
            return aKeys.map(function (sKey) {
                return sKey + "=" + normalizeStringValue(oHeader[sKey]);
            }).join(";");
        },

        _isNumericType: function (sType) {
            if (!sType || typeof sType !== "string") {
                return false;
            }
            return sType.startsWith("Edm.Int") || sType === "Edm.Decimal" || sType === "Edm.Double" || sType === "Edm.Single";
        },

        _convertValue: function (vValue, oPropertyInfo) {
            if (vValue === undefined || vValue === null || vValue === "") {
                return undefined;
            }
            if (!oPropertyInfo) {
                return vValue;
            }
            const sType = oPropertyInfo.type || "Edm.String";

            if (sType === "Edm.String") {
                return normalizeStringValue(vValue);
            }

            if (sType === "Edm.Boolean") {
                return this._coerceBoolean(vValue);
            }

            if (sType === "Edm.Date" || sType === "Edm.DateTime" || sType === "Edm.DateTimeOffset") {
                return this._coerceDate(vValue);
            }

            if (this._isNumericType(sType)) {
                return this._coerceNumeric(vValue, oPropertyInfo);
            }

            if (vValue instanceof Date) {
                return vValue;
            }

            return vValue;
        },

        _normalizePayloadValue: function (sProperty, vValue, oProperties) {
            if (!oProperties || !sProperty) {
                return vValue;
            }
            const oPropertyInfo = oProperties[sProperty];
            if (!oPropertyInfo || !this._isNumericType(oPropertyInfo.type)) {
                return vValue;
            }
            const vNumeric = this._coerceNumeric(vValue, oPropertyInfo);
            return vNumeric === undefined ? vValue : vNumeric;
        },

        _coerceBoolean: function (vValue) {
            if (typeof vValue === "boolean") {
                return vValue;
            }
            if (typeof vValue === "number") {
                return vValue !== 0;
            }
            const sValue = String(vValue).trim().toLowerCase();
            if (!sValue) {
                return undefined;
            }
            if (["x", "y", "true", "1"].includes(sValue)) {
                return true;
            }
            if (["n", "false", "0"].includes(sValue)) {
                return false;
            }
            return undefined;
        },

        _coerceNumeric: function (vValue, oPropertyInfo) {
            function hasMoreThanTwoFractionDigits(vInput) {
                const sInput = typeof vInput === "string" ? vInput : String(vInput);
                const aParts = sInput.split(".");
                if (aParts.length < 2) {
                    return false;
                }
                const sFraction = aParts[1].replace(/0+$/, "");
                return sFraction.length > 2;
            }
            function roundToTwoDecimals(nInput) {
                const nRounded = Math.round((nInput + Number.EPSILON) * 100) / 100;
                return nRounded.toFixed(2);
            }
            const sPropertyName = oPropertyInfo && oPropertyInfo.name ? String(oPropertyInfo.name).toUpperCase() : "";
            const nScale = oPropertyInfo && typeof oPropertyInfo.scale === "number" && oPropertyInfo.scale >= 0 ? oPropertyInfo.scale : null;
            if (vValue === undefined || vValue === null || vValue === "") {
                return undefined;
            }
            if (sPropertyName === "BBRATE") {
                if (typeof vValue === "string") {
                    return vValue.replace(/,/g, "").trim();
                }
                return String(vValue);
            }
            const sSemantics = oPropertyInfo && typeof oPropertyInfo.semantics === "string" ? oPropertyInfo.semantics : "";
            const sUnitSemantics = oPropertyInfo && typeof oPropertyInfo.unitSemantics === "string" ? oPropertyInfo.unitSemantics : "";
            const bCurrencySemantic = [sSemantics, sUnitSemantics].some(function (sValue) {
                return typeof sValue === "string" && sValue.indexOf("currency") !== -1;
            });
            const bHeuristicCurrency = !bCurrencySemantic && typeof sPropertyName === "string" && /NETWR|NETPR|AMT|AMOUNT|PRICE|TOTAL|VALUE|NETAMT|NETVAL|BRUT|GROSS|CONTRACT/.test(sPropertyName);

            let nValue;
            let bRequiresTwoDecimalRounding = false;
            if (typeof vValue === "number") {
                nValue = vValue;
                bRequiresTwoDecimalRounding = hasMoreThanTwoFractionDigits(nValue);
            } else if (typeof vValue === "string") {
                const sNormalized = vValue.replace(/,/g, "").trim();
                if (!sNormalized) {
                    return undefined;
                }
                nValue = Number(sNormalized);
                bRequiresTwoDecimalRounding = hasMoreThanTwoFractionDigits(sNormalized);
            } else {
                nValue = Number(vValue);
                bRequiresTwoDecimalRounding = hasMoreThanTwoFractionDigits(nValue);
            }
            if (!Number.isFinite(nValue)) {
                return undefined;
            }
            bRequiresTwoDecimalRounding = bRequiresTwoDecimalRounding || hasMoreThanTwoFractionDigits(nValue);

            const bForceTwoDecimals = bCurrencySemantic || bHeuristicCurrency;
            if (bForceTwoDecimals) {
                return roundToTwoDecimals(nValue);
            }
            if (bRequiresTwoDecimalRounding) {
                return roundToTwoDecimals(nValue);
            }
            if (typeof nScale === "number" && nScale >= 0) {
                return nValue.toFixed(nScale);
            }
            return String(nValue);
        },

        _onExcelParsed: function (oResult) {
            const oModel = this.getView().getModel("mtView");
            this._docRuntime = {};

            const oDocumentsSummary = oModel.getProperty("/documents") || {};
            Object.keys(oDocumentsSummary).forEach(function (sKey) {
                oDocumentsSummary[sKey] = Object.assign({}, oDocumentsSummary[sKey], {
                    available: false,
                    sheetFound: false,
                    rowCount: 0,
                    sheetName: "",
                    statusKey: "idle",
                    statusText: this._oBundle.getText("mt01StatusIdle"),
                    statusState: "None",
                    detailText: this._oBundle.getText("mt01StepPending"),
                    buttonEnabled: false
                });
            }, this);
            oModel.setProperty("/documents", oDocumentsSummary);

            const aSteps = oModel.getProperty("/steps") || [];
            aSteps.forEach(function (oStep) {
                oStep.statusKey = "idle";
                oStep.statusText = this._oBundle.getText("mt01StatusIdle");
                oStep.statusState = "None";
                oStep.detailText = this._oBundle.getText("mt01StepPending");
                oStep.rowCount = 0;
            }, this);
            oModel.setProperty("/steps", aSteps);

            let bAnyAvailable = false;
            let sPreviewKey = null;
            const aValidationActivities = [];

            Object.keys(this._documentConfigs || {}).forEach(function (sDocKey) {
                const oDefinition = this._documentConfigs[sDocKey];
                const oParsed = oResult.documents[sDocKey];
                const oInfo = oResult.documentsInfo[sDocKey] || { sheetFound: false, sheetName: "" };
                const bSheetFound = !!oInfo.sheetFound;
                const sSheetName = oInfo.sheetName || "";

                if (oParsed) {
                    this._docRuntime[sDocKey] = {
                        definition: oDefinition,
                        metadata: oDefinition.metadata || {},
                        normalizedRows: oParsed.normalizedRows || [],
                        requiredHeader: new Set(oParsed.requiredHeader || []),
                        requiredItem: new Set(oParsed.requiredItem || []),
                        labels: oParsed.labels || {},
                        previewHeaders: oParsed.previewHeaders || [],
                        previewRows: oParsed.previewRows || [],
                        sheetName: sSheetName,
                        missingRequired: oParsed.missingRequired || []
                    };
                    const sDocLabel = this._getDocumentLabel(sDocKey);
                    const sSheetLabel = sSheetName || sDocLabel;
                    const bHasData = oParsed.rowCount > 0;
                    const sDetailReady = sSheetLabel + " (" + oParsed.rowCount + "건)";
                    const sDetailEmpty = sSheetLabel + " 데이터가 없습니다.";
                    const iMissingRequired = Array.isArray(oParsed.missingRequired) ? oParsed.missingRequired.length : 0;
                    const bHasMissingRequired = iMissingRequired > 0;
                    const bDocumentReady = bHasData && !bHasMissingRequired;

                    let sStatusKey = bHasData ? "ready" : "empty";
                    let sStatusState = bHasData ? "Information" : "Warning";
                    let sStatusText = bHasData ? this._oBundle.getText("mt01StepReady") : this._oBundle.getText("mt01StepPending");
                    let sDetailText = bHasData ? sDetailReady : sDetailEmpty;
                    let bActionEnabled = bDocumentReady;

                    if (bHasMissingRequired) {
                        sStatusKey = "invalid";
                        sStatusState = "Error";
                        sStatusText = this._oBundle.getText("mt01MissingRequiredStatus");
                        sDetailText = this._oBundle.getText("mt01MissingRequiredDetail", [iMissingRequired]);
                        const oFirstIssue = oParsed.missingRequired && oParsed.missingRequired[0];
                        if (oFirstIssue && oFirstIssue.descriptor) {
                            const sFields = Array.isArray(oFirstIssue.fields) ? oFirstIssue.fields.join(", ") : "";
                            const sIssueSummary = sFields ? oFirstIssue.descriptor + " - " + sFields : oFirstIssue.descriptor;
                            sDetailText += " (" + sIssueSummary + ")";
                        }
                        bActionEnabled = false;
                    }

                    this._applyDocumentStatus(sDocKey, {
                        sheetFound: true,
                        sheetName: sSheetName,
                        rowCount: oParsed.rowCount,
                        available: bHasData,
                        hasMissingRequired: bHasMissingRequired,
                        statusKey: sStatusKey,
                        statusState: sStatusState,
                        statusText: sStatusText,
                        detailText: sDetailText,
                        buttonEnabled: bActionEnabled
                    });

                    if (bHasMissingRequired) {
                        (oParsed.missingRequired || []).forEach(function (oIssue) {
                            const sIssueTypeText = oIssue && oIssue.type === "header"
                                ? this._oBundle.getText("mt01MissingHeaderTitle")
                                : this._oBundle.getText("mt01MissingItemTitle");
                            const sFields = Array.isArray(oIssue && oIssue.fields) ? oIssue.fields.join(", ") : "";
                            const sDescriptor = oIssue && oIssue.descriptor ? oIssue.descriptor : sSheetLabel;
                            aValidationActivities.push({
                                title: sDocLabel + " - " + sIssueTypeText,
                                description: sDescriptor,
                                status: sFields,
                                state: "Error"
                            });
                        }, this);
                    }

                    if (oParsed.rowCount > 0) {
                        bAnyAvailable = true;
                        if (!sPreviewKey) {
                            sPreviewKey = sDocKey;
                        }
                    }
                } else {
                    this._docRuntime[sDocKey] = {
                        definition: oDefinition,
                        metadata: oDefinition.metadata || {},
                        normalizedRows: [],
                        requiredHeader: new Set(),
                        requiredItem: new Set(),
                        labels: {},
                        previewHeaders: [],
                        previewRows: [],
                        sheetName: "",
                        missingRequired: []
                    };
                    this._applyDocumentStatus(sDocKey, {
                        sheetFound: bSheetFound,
                        sheetName: sSheetName,
                        rowCount: 0,
                        available: false,
                        hasMissingRequired: false,
                        statusKey: bSheetFound ? "empty" : "missing",
                        statusState: bSheetFound ? "Warning" : "None",
                        statusText: bSheetFound
                            ? this._oBundle.getText("mt01StepPending")
                            : this._oBundle.getText("mt01StatusIdle"),
                        detailText: bSheetFound
                            ? (sSheetName ? sSheetName + " 데이터가 없습니다." : "데이터가 없습니다.")
                            : "예상 시트: " + this._formatSheetNames(oDefinition.sheetNames),
                        buttonEnabled: false
                    });
                }
            }, this);

            const sFinalPreviewKey = sPreviewKey || this._getDefaultPreviewDocKey();
            this._applyPreviewDoc(sFinalPreviewKey);

            oModel.setProperty("/upload/rowCount", oResult.totalRows || 0);
            const bHasValidationIssues = aValidationActivities.length > 0;
            const bReadyForCreation = bAnyAvailable && !bHasValidationIssues;
            oModel.setProperty("/upload/isReady", bReadyForCreation);
            if (bHasValidationIssues) {
                oModel.setProperty("/upload/statusState", "Warning");
                oModel.setProperty("/upload/statusText", this._oBundle.getText("mt01MissingRequiredSummary", [aValidationActivities.length]));
            } else {
                oModel.setProperty("/upload/statusState", bReadyForCreation ? "Success" : "Warning");
                oModel.setProperty("/upload/statusText", bReadyForCreation
                    ? this._buildUploadSummary()
                    : "생성 가능한 문서가 없습니다.");
            }
            oModel.setProperty("/activity", aValidationActivities);
            this._resetProgressState();

            if (bHasValidationIssues) {
                MessageBox.warning(this._oBundle.getText("mt01MissingRequiredWarning"));
            } else if (bAnyAvailable) {
                MessageToast.show("엑셀 데이터가 준비되었습니다.", {
                    duration: 2000
                });
            } else {
                MessageBox.information("생성 가능한 문서가 없습니다.");
            }
        },

        _applyDocumentStatus: function (sDocKey, oStatus) {
            const oModel = this.getView().getModel("mtView");
            const oDocuments = oModel.getProperty("/documents") || {};
            const oExisting = oDocuments[sDocKey] || {};
            oDocuments[sDocKey] = Object.assign({}, oExisting, oStatus);
            oModel.setProperty("/documents", oDocuments);

            const oDefinition = this._documentConfigs[sDocKey] || {};
            const sActionLabel = this._oBundle.getText(oDefinition.stepTitleKey);
            const sSegmentText = oDefinition.key || sDocKey;

            this._updateStepStatus(sDocKey, {
                statusKey: oStatus.statusKey,
                statusText: oStatus.statusText,
                statusState: oStatus.statusState,
                detailText: oStatus.detailText,
                rowCount: oStatus.rowCount,
                actionEnabled: !!oStatus.buttonEnabled,
                hasData: !!oStatus.available,
                actionLabel: sActionLabel,
                segmentText: sSegmentText,
                sheetName: oStatus.sheetName || ""
            });
        },

        _formatSheetNames: function (aSheetNames) {
            if (!Array.isArray(aSheetNames) || !aSheetNames.length) {
                return "-";
            }
            return aSheetNames.join(", ");
        },

        _applyPreviewDoc: function (sDocKey) {
            const oModel = this.getView().getModel("mtView");
            const oRuntime = this._docRuntime[sDocKey];
            oModel.setProperty("/preview/docKey", sDocKey);

            if (!oRuntime || !(oRuntime.previewHeaders || []).length) {
                oModel.setProperty("/preview/headers", []);
                oModel.setProperty("/preview/rows", []);
                this._clearPreviewTable();
                return;
            }

            oModel.setProperty("/preview/headers", oRuntime.previewHeaders);
            oModel.setProperty("/preview/rows", oRuntime.previewRows);
            this._rebuildPreviewTable(oRuntime.previewHeaders);
        },

        onPreviewDocSelect: function (oEvent) {
            const sDocKey = oEvent.getParameter("key") || oEvent.getSource().getSelectedKey();
            if (!sDocKey) {
                return;
            }
            this._applyPreviewDoc(sDocKey);
        },

        _buildUploadSummary: function () {
            const oModel = this.getView().getModel("mtView");
            const oDocuments = oModel.getProperty("/documents") || {};
            const aSummaries = [];
            Object.keys(oDocuments).forEach(function (sDocKey) {
                const oDoc = oDocuments[sDocKey];
                if (oDoc && oDoc.available && !oDoc.hasMissingRequired) {
                    const sName = this._getDocumentLabel(sDocKey);
                    aSummaries.push(sName + " (" + oDoc.rowCount + "건)");
                }
            }, this);
            if (!aSummaries.length) {
                return "";
            }
            return "생성 가능 문서: " + aSummaries.join(", ");
        },

        _getDocumentLabel: function (sDocKey) {
            const oDefinition = this._documentConfigs[sDocKey];
            if (!oDefinition) {
                return sDocKey;
            }
            return this._oBundle.getText(oDefinition.stepTitleKey);
        },

        _handleExcelError: function (oError) {
            let sMessage = this._oBundle.getText("mt01ParseError");
            if (oError && oError.message === "XLSX_MISSING") {
                sMessage = "엑셀 라이브러리를 사용할 수 없습니다.";
            } else if (oError && oError.message === "READ_FAIL") {
                sMessage = "업로드한 파일을 읽을 수 없습니다.";
            }
            MessageBox.error(sMessage);
            this._resetUploadState();
        },

        onProcessDocument: function (oEvent) {
            const oSource = oEvent && typeof oEvent.getSource === "function" ? oEvent.getSource() : null;
            let sDocKey = oSource && typeof oSource.data === "function" ? oSource.data("docKey") : null;

            if (!sDocKey && oSource && typeof oSource.getBindingContext === "function") {
                const oCtx = oSource.getBindingContext("mtView") || oSource.getBindingContext();
                if (oCtx && typeof oCtx.getProperty === "function") {
                    sDocKey = oCtx.getProperty("key");
                }
            }

            if (!sDocKey) {
                return;
            }
            this._processDocumentByKey(sDocKey);
        },

        _processDocumentByKey: function (sDocKey) {
            const oRuntime = this._docRuntime[sDocKey];
            if (!oRuntime || !(oRuntime.normalizedRows || []).length) {
                MessageBox.information(this._getDocumentLabel(sDocKey) + " 생성에 사용할 데이터가 없습니다.");
                return;
            }

            const aGroups = this._preparePayloadGroups(sDocKey, oRuntime.normalizedRows);
            if (!aGroups.length) {
                MessageBox.information(this._getDocumentLabel(sDocKey) + " 생성에 사용할 데이터가 없습니다.");
                return;
            }

            const sDocName = this._getDocumentLabel(sDocKey);
            const sConfirmText = sDocName + " " + aGroups.length + "건을 생성하시겠습니까?";
            MessageBox.confirm(
                sConfirmText,
                {
                    emphasizedAction: MessageBox.Action.OK,
                    onClose: function (sAction) {
                        if (sAction === MessageBox.Action.OK) {
                            this._executeDocumentCreation(sDocKey, aGroups);
                        }
                    }.bind(this)
                }
            );
        },

        _preparePayloadGroups: function (sDocKey, aNormalizedRows) {
            if (!Array.isArray(aNormalizedRows) || !aNormalizedRows.length) {
                return [];
            }
            const mGroups = new Map();

            aNormalizedRows.forEach(function (oRow) {
                const sGroupKey = oRow.groupKey || (sDocKey + "_ROW_" + oRow.index);
                if (!mGroups.has(sGroupKey)) {
                    mGroups.set(sGroupKey, {
                        key: sGroupKey,
                        header: Object.assign({}, oRow.header),
                        items: [],
                        sourceRows: []
                    });
                }
                const oGroup = mGroups.get(sGroupKey);
                Object.keys(oRow.header || {}).forEach(function (sProp) {
                    if (oGroup.header[sProp] === undefined || oGroup.header[sProp] === null || oGroup.header[sProp] === "") {
                        oGroup.header[sProp] = oRow.header[sProp];
                    }
                });
                if (oRow.item && Object.keys(oRow.item).length) {
                    oGroup.items.push(Object.assign({}, oRow.item));
                }
                oGroup.sourceRows.push(oRow);
            });

            return Array.from(mGroups.values());
        },

        _executeDocumentCreation: async function (sDocKey, aGroups) {
            const oRuntime = this._docRuntime[sDocKey];
            if (!oRuntime) {
                MessageBox.error("실행 정보가 존재하지 않습니다. (" + sDocKey + ")");
                return;
            }

            const oDefinition = oRuntime.definition || {};
            const oHeaderModel = oDefinition.header && oDefinition.header.service
                ? this.getOwnerComponent().getModel(oDefinition.header.service)
                : null;
            const oItemModel = oDefinition.item && oDefinition.item.service
                ? this.getOwnerComponent().getModel(oDefinition.item.service)
                : null;

            if (!oHeaderModel) {
                MessageBox.error(this._getDocumentLabel(sDocKey) + " 헤더 서비스를 사용할 수 없습니다.");
                return;
            }

            const sDocName = this._getDocumentLabel(sDocKey);
            this._resetProgressState();
            this._updateStepStatus(sDocKey, {
                statusKey: "running",
                statusText: this._oBundle.getText("mt01StepRunning"),
                statusState: "Warning",
                detailText: sDocName + " 생성 중입니다..."
            });

            const oViewModel = this.getView().getModel("mtView");
            const aActivities = [];
            oViewModel.setProperty("/activity", aActivities);

            const iTotalUnits = aGroups.reduce(function (acc, oGroup) {
                return acc + 1 + (Array.isArray(oGroup.items) ? oGroup.items.length : 0);
            }, 0) || 1;
            let iProcessedUnits = 0;
            let iHeaderSuccess = 0;
            let iHeaderFail = 0;
            let iHeaderPartial = 0;

            const fnUpdateProgress = function (sState) {
                iProcessedUnits += 1;
                const iPercent = Math.min(100, Math.round((iProcessedUnits / iTotalUnits) * 100));
                this._setProgress(iPercent, sState);
            }.bind(this);

            for (let i = 0; i < aGroups.length; i += 1) {
                const oGroup = aGroups[i];
                const oHeaderBuild = this._buildHeaderPayload(sDocKey, oGroup.header);
                const sActivityTitle = sDocName + " #" + (i + 1);
                let bHeaderCreated = false;
                let oHeaderResponse;

                try {
                    if (oHeaderBuild.missing.length) {
                        throw new Error(this._oBundle.getText("mt01MissingHeaderFields", [oHeaderBuild.missing.join(", ")]));
                    }

                    oHeaderResponse = await this._createEntity(oHeaderModel, oDefinition.header.entity, oHeaderBuild.payload);
                    bHeaderCreated = true;
                    fnUpdateProgress("Success");

                    let oItemSummary = { success: 0, failed: 0 };
                    if (oItemModel && Array.isArray(oGroup.items) && oGroup.items.length) {
                        oItemSummary = await this._createDocumentItems(
                            sDocKey,
                            oItemModel,
                            oDefinition.item.entity,
                            oHeaderResponse,
                            oGroup.items,
                            fnUpdateProgress,
                            aActivities
                        );
                    } else if (Array.isArray(oGroup.items) && oGroup.items.length) {
                        oGroup.items.forEach(function () {
                            fnUpdateProgress("Warning");
                        });
                        oItemSummary.failed = oGroup.items.length;
                        aActivities.unshift({
                            title: sActivityTitle,
                            description: sDocName + " 품목 생성이 건너뛰어졌습니다. (서비스 미설정)",
                            status: this._oBundle.getText("mt01ActivityFailure"),
                            state: "Warning"
                        });
                    }

                    if (oItemSummary.failed > 0) {
                        iHeaderPartial += 1;
                        aActivities.unshift({
                            title: sActivityTitle,
                            description: sDocName + " 생성 결과 - 성공 " + oItemSummary.success + ", 실패 " + oItemSummary.failed,
                            status: this._oBundle.getText("mt01ActivityFailure"),
                            state: "Warning"
                        });
                    } else {
                        iHeaderSuccess += 1;
                        aActivities.unshift({
                            title: sActivityTitle,
                            description: sDocName + " 생성 완료",
                            status: this._oBundle.getText("mt01ActivitySuccess"),
                            state: "Success"
                        });
                    }
                } catch (oError) {
                    iHeaderFail += 1;
                    const sError = this._extractODataError(oError);
                    aActivities.unshift({
                        title: sActivityTitle,
                        description: sError,
                        status: this._oBundle.getText("mt01ActivityFailure"),
                        state: bHeaderCreated ? "Warning" : "Error"
                    });
                    fnUpdateProgress(bHeaderCreated ? "Warning" : "Error");
                    if (!bHeaderCreated && Array.isArray(oGroup.items)) {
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
                const sSummary = sDocName + " 생성이 완료되었습니다. (성공 " + iHeaderSuccess + " / 실패 0)";
                this._setProgress(100, "Success");
                this._applyDocumentStatus(sDocKey, {
                    statusKey: "success",
                    statusText: this._oBundle.getText("mt01StepSuccess"),
                    statusState: "Success",
                    detailText: sSummary,
                    buttonEnabled: true,
                    available: true,
                    sheetFound: true,
                    rowCount: aGroups.length
                });
                MessageToast.show(sSummary);
            } else if (bAllFail) {
                const sSummary = sDocName + " 생성에 실패했습니다.";
                this._setProgress(100, "Error");
                this._applyDocumentStatus(sDocKey, {
                    statusKey: "error",
                    statusText: this._oBundle.getText("mt01StepError"),
                    statusState: "Error",
                    detailText: sSummary,
                    buttonEnabled: true,
                    available: true,
                    sheetFound: true,
                    rowCount: aGroups.length
                });
                MessageBox.error(sSummary);
            } else {
                const iTotalFailed = iHeaderFail + iHeaderPartial;
                const sSummary = sDocName + " 생성 결과 - 성공 " + iHeaderSuccess + ", 실패 " + iTotalFailed;
                this._setProgress(100, "Warning");
                this._applyDocumentStatus(sDocKey, {
                    statusKey: "warning",
                    statusText: "주의",
                    statusState: "Warning",
                    detailText: sSummary,
                    buttonEnabled: true,
                    available: true,
                    sheetFound: true,
                    rowCount: aGroups.length
                });
                MessageBox.warning(sSummary);
            }
        },

        _buildHeaderPayload: function (sDocKey, oHeaderSource) {
            const oRuntime = this._docRuntime[sDocKey];
            const oMeta = oRuntime && oRuntime.metadata && oRuntime.metadata.header;
            const oProperties = oMeta && oMeta.byName ? oMeta.byName : {};
            const aMissing = [];
            const oPayload = {};

            const oLabels = oRuntime ? (oRuntime.labels || {}) : {};
            const oRequired = oRuntime ? oRuntime.requiredHeader : new Set();

            oRequired.forEach(function (sField) {
                const vValue = oHeaderSource ? oHeaderSource[sField] : undefined;
                if (vValue !== undefined && vValue !== null && String(vValue).trim() !== "") {
                    oPayload[sField] = this._normalizePayloadValue(sField, vValue, oProperties);
                } else {
                    aMissing.push(oLabels[sField] || sField);
                }
            }, this);

            Object.keys(oHeaderSource || {}).forEach(function (sProp) {
                if (oPayload[sProp] !== undefined) {
                    return;
                }
                const oPropertyInfo = oProperties[sProp];
                if (oPropertyInfo && oPropertyInfo.readOnly) {
                    return;
                }
                const vValue = oHeaderSource[sProp];
                if (vValue !== undefined && vValue !== null && String(vValue).trim() !== "") {
                    oPayload[sProp] = this._normalizePayloadValue(sProp, vValue, oProperties);
                }
            }, this);

            return {
                payload: oPayload,
                missing: aMissing
            };
        },

        _createDocumentItems: async function (sDocKey, oItemModel, sEntityPath, oHeaderResponse, aItems, fnProgress, aActivities) {
            if (!Array.isArray(aItems) || !aItems.length) {
                return { success: 0, failed: 0 };
            }
            const oRuntime = this._docRuntime[sDocKey];
            const oMeta = oRuntime && oRuntime.metadata && oRuntime.metadata.item;
            const oProperties = oMeta && oMeta.byName ? oMeta.byName : {};
            const oLabels = oRuntime ? (oRuntime.labels || {}) : {};
            const oRequired = oRuntime ? oRuntime.requiredItem : new Set();
            let iSuccess = 0;
            let iFailed = 0;
            const aCreatePayloads = [];

            for (let i = 0; i < aItems.length; i += 1) {
                const oItemSource = aItems[i];
                const oPayload = {};
                const aMissing = [];

                oRequired.forEach(function (sField) {
                    const vValue = oItemSource ? oItemSource[sField] : undefined;
                    if (vValue !== undefined && vValue !== null && String(vValue).trim() !== "") {
                        oPayload[sField] = this._normalizePayloadValue(sField, vValue, oProperties);
                    } else {
                        aMissing.push(oLabels[sField] || sField);
                    }
                }, this);

                Object.keys(oItemSource || {}).forEach(function (sProp) {
                    if (oPayload[sProp] !== undefined) {
                        return;
                    }
                    const oPropertyInfo = oProperties[sProp];
                    if (oPropertyInfo && oPropertyInfo.readOnly) {
                        return;
                    }
                    const vValue = oItemSource[sProp];
                    if (vValue !== undefined && vValue !== null && String(vValue).trim() !== "") {
                        oPayload[sProp] = this._normalizePayloadValue(sProp, vValue, oProperties);
                    }
                }, this);

                if (aMissing.length) {
                    throw new Error(this._oBundle.getText("mt01MissingItemFields", [aMissing.join(", ")]));
                }

                Object.keys(oHeaderResponse || {}).forEach(function (sProp) {
                    const vHeaderValue = oHeaderResponse[sProp];
                    if (sProp === "Uuid" && oProperties.ParentUUID) {
                        // Preserve item Uuid values by linking header Uuid via ParentUUID instead
                        if (oPayload.ParentUUID === undefined && vHeaderValue !== undefined && vHeaderValue !== null && String(vHeaderValue).trim() !== "") {
                            oPayload.ParentUUID = vHeaderValue;
                        }
                        return;
                    }
                    if (oPayload[sProp] === undefined && oProperties[sProp]) {
                        oPayload[sProp] = vHeaderValue;
                    }
                });

                const sItemIndex = String(i).padStart(3, "0");
                oPayload.ItemIndex = this._normalizePayloadValue("ItemIndex", sItemIndex, oProperties);

                aCreatePayloads.push(oPayload);
            }

            if (!aCreatePayloads.length) {
                return { success: 0, failed: 0 };
            }

            let bBatchAttempted = false;
            let bBatchSupported = true;

            try {
                await this._createItemsInBatch(oItemModel, sEntityPath, aCreatePayloads);
                bBatchAttempted = true;
                iSuccess = aCreatePayloads.length;
                aCreatePayloads.forEach(function () {
                    fnProgress("Success");
                });
            } catch (oError) {
                if (oError && oError.message === "BATCH_NOT_SUPPORTED") {
                    bBatchSupported = false;
                } else {
                    const sError = this._extractODataError(oError);
                    iFailed = aCreatePayloads.length;
                    aCreatePayloads.forEach(function () {
                        fnProgress("Warning");
                    });
                    aActivities.unshift({
                        title: this._getDocumentLabel(sDocKey) + " Item",
                        description: sError,
                        status: this._oBundle.getText("mt01ActivityFailure"),
                        state: "Warning"
                    });
                    return { success: iSuccess, failed: iFailed };
                }
            }

            if (!bBatchAttempted || !bBatchSupported) {
                iSuccess = 0;
                iFailed = 0;
                for (let i = 0; i < aCreatePayloads.length; i += 1) {
                    try {
                        await this._createEntity(oItemModel, sEntityPath, aCreatePayloads[i]);
                        iSuccess += 1;
                        fnProgress("Success");
                    } catch (oError) {
                        iFailed += 1;
                        fnProgress("Warning");
                        aActivities.unshift({
                            title: this._getDocumentLabel(sDocKey) + " Item",
                            description: this._extractODataError(oError),
                            status: this._oBundle.getText("mt01ActivityFailure"),
                            state: "Warning"
                        });
                    }
                }
            }

            return { success: iSuccess, failed: iFailed };
        },

        _createItemsInBatch: function (oModel, sEntitySet, aPayloads) {
            if (!oModel || !Array.isArray(aPayloads) || !aPayloads.length) {
                return Promise.resolve({});
            }

            if (typeof oModel.create !== "function"
                || typeof oModel.submitChanges !== "function"
                || typeof oModel.setDeferredGroups !== "function") {
                return Promise.reject(new Error("BATCH_NOT_SUPPORTED"));
            }

            const sNormalizedSet = typeof sEntitySet === "string" && sEntitySet.charAt(0) === "/" ? sEntitySet : "/" + sEntitySet;
            const sGroupId = "mtDocItems_" + Date.now();
            const sChangeSetId = sGroupId + "_changeset";
            const aOriginalDeferredGroups = typeof oModel.getDeferredGroups === "function" ? oModel.getDeferredGroups().slice() : [];
            const aDeferredGroups = aOriginalDeferredGroups.indexOf(sGroupId) === -1 ? aOriginalDeferredGroups.concat([sGroupId]) : aOriginalDeferredGroups.slice();
            const bOriginalUseBatch = typeof oModel.setUseBatch === "function" ? oModel.bUseBatch : undefined;

            if (typeof oModel.setUseBatch === "function") {
                oModel.setUseBatch(true);
            }
            oModel.setDeferredGroups(aDeferredGroups);

            try {
                aPayloads.forEach(function (oPayload) {
                    oModel.create(sNormalizedSet, oPayload, {
                        groupId: sGroupId,
                        changeSetId: sChangeSetId
                    });
                });

                return new Promise(function (resolve, reject) {
                    oModel.submitChanges({
                        groupId: sGroupId,
                        success: function (oData) {
                            const oResult = oData || {};
                            const aBatchResponses = Array.isArray(oResult.__batchResponses) ? oResult.__batchResponses : null;

                            function parseStatus(vStatus) {
                                const nParsed = Number(vStatus);
                                return Number.isFinite(nParsed) ? nParsed : NaN;
                            }

                            let oErrorInfo = null;

                            if (aBatchResponses && aBatchResponses.length) {
                                aBatchResponses.some(function (oBatchResponse) {
                                    if (!oBatchResponse) {
                                        return false;
                                    }

                                    const fnRecordError = function (oSource, oFallbackMessage) {
                                        if (!oSource) {
                                            return false;
                                        }
                                        const nStatus = parseStatus(oSource.statusCode || oSource.status);
                                        if (Number.isFinite(nStatus) && nStatus >= 400) {
                                            const sMessage = oSource.message || oFallbackMessage || oSource.statusText || "Batch request failed";
                                            const sBody = oSource.responseText || (oSource.response && oSource.response.body) || oSource.body;
                                            oErrorInfo = {
                                                message: sMessage,
                                                responseText: sBody,
                                                statusCode: nStatus
                                            };
                                            return true;
                                        }
                                        return false;
                                    };

                                    if (fnRecordError(oBatchResponse.response, oBatchResponse.message)) {
                                        return true;
                                    }

                                    if (Array.isArray(oBatchResponse.__changeResponses)) {
                                        const bChangeError = oBatchResponse.__changeResponses.some(function (oChangeResponse) {
                                            return fnRecordError(oChangeResponse, oChangeResponse && oChangeResponse.statusText);
                                        });
                                        if (bChangeError) {
                                            return true;
                                        }
                                    }

                                    if (fnRecordError(oBatchResponse, oBatchResponse.message)) {
                                        return true;
                                    }

                                    return false;
                                });
                            }

                            if (oErrorInfo) {
                                const oBatchError = new Error(oErrorInfo.message || "Batch request failed");
                                if (oErrorInfo.responseText !== undefined) {
                                    oBatchError.responseText = oErrorInfo.responseText;
                                }
                                if (oErrorInfo.statusCode !== undefined) {
                                    oBatchError.statusCode = oErrorInfo.statusCode;
                                }
                                reject(oBatchError);
                                return;
                            }

                            resolve(oResult);
                        },
                        error: function (oError) {
                            reject(oError);
                        }
                    });
                }).catch(function (oError) {
                    if (typeof oModel.resetChanges === "function") {
                        try {
                            oModel.resetChanges([sGroupId], true);
                        } catch (oResetError) {
                            /* no-op */
                        }
                    }
                    throw oError;
                });
            } finally {
                if (typeof oModel.setDeferredGroups === "function") {
                    oModel.setDeferredGroups(aOriginalDeferredGroups);
                }
                if (typeof oModel.setUseBatch === "function" && bOriginalUseBatch !== undefined) {
                    oModel.setUseBatch(bOriginalUseBatch);
                }
            }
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
                if (oResponse && oResponse.error && oResponse.error.message) {
                    return oResponse.error.message.value;
                }
                return oError && oError.message ? oError.message : "Unknown error";
            } catch (oParseError) {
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

        _clearPreviewTable: function () {
            if (this._oTable) {
                this._oTable.removeAllColumns();
                this._oTable.unbindRows();
            }
        },

        _rebuildPreviewTable: function (aHeaders) {
            if (!this._oTable) {
                return;
            }
            this._oTable.removeAllColumns();
            const aColumns = Array.isArray(aHeaders) ? aHeaders : [];
            const oTable = this._oTable;
            const that = this;

            aColumns.forEach(function (vHeader) {
                const oHeader = typeof vHeader === "string" ? { key: vHeader, label: vHeader } : (vHeader || {});
                const vKey = oHeader && oHeader.key;
                if (vKey === undefined || vKey === null || vKey === "") {
                    return;
                }
                const sHeaderKey = String(vKey);
                const sHeaderLabel = oHeader.label || sHeaderKey;
                const oColumn = new TableColumn({
                    label: new Label({ text: sHeaderLabel }),
                    template: new Text({
                        text: "{mtView>" + that._escapeBindingPath(sHeaderKey) + "}"
                    })
                });
                oTable.addColumn(oColumn);
            });

            oTable.bindRows({
                path: "mtView>/preview/rows"
            });
        },

        _escapeBindingPath: function (sPath) {
            return sPath.replace(/([:\\{}])/g, "\\$1");
        },

        onOpenPreviewWindow: function () {
            const oModel = this.getView().getModel("mtView");
            const sDocKey = oModel.getProperty("/preview/docKey");
            const oRuntime = this._docRuntime[sDocKey];
            if (!oRuntime || !(oRuntime.previewRows || []).length) {
                MessageBox.information(this._oBundle.getText("mt01PreviewWindowNoData"));
                return;
            }

            const oLabelsByField = oRuntime.labels || {};
            const aHeaderDescriptors = (oRuntime.previewHeaders || []).map(function (vHeader) {
                if (typeof vHeader === "string") {
                    return {
                        key: vHeader,
                        label: oLabelsByField[vHeader] || vHeader,
                        scope: null,
                        propertyName: null,
                        propertyType: null
                    };
                }
                if (!vHeader || vHeader.key === undefined || vHeader.key === null || vHeader.key === "") {
                    return null;
                }
                const sKey = String(vHeader.key);
                return {
                    key: sKey,
                    label: vHeader.label || oLabelsByField[sKey] || sKey,
                    scope: vHeader.scope || null,
                    propertyName: vHeader.propertyName || null,
                    propertyType: vHeader.propertyType || null
                };
            }).filter(function (oHeader) {
                return !!oHeader;
            });
            const aGroups = this._preparePayloadGroups(sDocKey, oRuntime.normalizedRows || []);
            const sDocName = this._getDocumentLabel(sDocKey);

            const oWindow = window.open("", "_blank");
            if (!oWindow) {
                MessageBox.warning(this._oBundle.getText("mt01PreviewWindowBlocked"));
                return;
            }

            const sBaseTitle = this._oBundle.getText("mt01PreviewWindowTitle");
            const sTitle = sBaseTitle + " - " + sDocName;
            const sSectionsHtml = aGroups.map(function (oGroup, index) {
                const oHeader = oGroup.header || {};
                const sGroupTitle = oHeader.Cont1 || oHeader.Bleno || oHeader.Reqno || (index + 1);
                const aSummaryFields = Object.keys(oHeader).slice(0, 12);

                const sSummaryRows = aSummaryFields.map(function (sField) {
                    const sLabel = oLabelsByField[sField] || sField;
                    return "<tr><th>" + this._escapeHtml(sLabel) + "</th><td>" + this._escapeHtml(normalizeStringValue(oHeader[sField])) + "</td></tr>";
                }, this).join("");

                const sHeaderTableHtml = sSummaryRows ? "<table class='mt-header-table'>" + sSummaryRows + "</table>" : "";

                const sItemsHeaderHtml = aHeaderDescriptors.map(function (oHeader) {
                    return "<th>" + this._escapeHtml(oHeader.label || oHeader.key) + "</th>";
                }, this).join("");

                const sItemsBodyHtml = (oGroup.sourceRows || []).map(function (oRowData) {
                    const oOriginal = (oRowData && oRowData.original) || {};
                    const oHeaderValues = (oRowData && oRowData.header) || {};
                    const oItemValues = (oRowData && oRowData.item) || {};
                    const sCells = aHeaderDescriptors.map(function (oHeader) {
                        let vValue;
                        if (oHeader.propertyName) {
                            if (oHeader.scope === "header") {
                                vValue = oHeaderValues[oHeader.propertyName];
                            } else if (oHeader.scope === "item") {
                                vValue = oItemValues[oHeader.propertyName];
                            } else {
                                vValue = oHeaderValues[oHeader.propertyName];
                                if (vValue === undefined) {
                                    vValue = oItemValues[oHeader.propertyName];
                                }
                            }
                        }
                        if (vValue === undefined) {
                            vValue = oOriginal[oHeader.key];
                        }
                        const sCellText = vValue === undefined || vValue === null ? "" : normalizeStringValue(vValue);
                        return "<td>" + this._escapeHtml(sCellText) + "</td>";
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

        _escapeHtml: function (sValue) {
            return String(sValue === undefined || sValue === null ? "" : sValue)
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;")
                .replace(/'/g, "&#39;");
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
            this._docRuntime = {};

            if (this._oUploader) {
                this._oUploader.setValue("");
            }

            this._oCurrentFile = null;
        },

        _resetUploadState: function () {
            const oModel = this.getView().getModel("mtView");
            oModel.setData(this._createInitialState());
            this._initializeSteps();
            this._resetProgressState();
            this._clearPreviewTable();
            this._docRuntime = {};

            if (this._oUploader) {
                this._oUploader.setValue("");
            }
        },

        _coerceDate: function (vValue) {
            function hasTimeComponent(oDate) {
                return oDate.getHours() !== 0 || oDate.getMinutes() !== 0 || oDate.getSeconds() !== 0 || oDate.getMilliseconds() !== 0;
            }

            function ensureDate(oDate, bHasTime) {
                if (!(oDate instanceof Date) || isNaN(oDate.getTime())) {
                    return undefined;
                }
                const oResult = new Date(oDate.getTime());
                if (!bHasTime) {
                    oResult.setHours(12, 0, 0, 0);
                }
                return oResult;
            }

            if (vValue instanceof Date) {
                return ensureDate(vValue, hasTimeComponent(vValue));
            }

            if (typeof vValue === "number") {
                if (!Number.isFinite(vValue)) {
                    return undefined;
                }
                const nExcelSerial = vValue;
                const nMilliseconds = Math.round((nExcelSerial - 25569) * 86400 * 1000);
                const oDate = new Date(nMilliseconds);
                return ensureDate(oDate, false);
            }

            if (typeof vValue === "string") {
                const sTrimmed = vValue.trim();
                if (!sTrimmed) {
                    return undefined;
                }

                const oDateOnlyMatch = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(sTrimmed);
                if (oDateOnlyMatch) {
                    const nYear = Number(oDateOnlyMatch[1]);
                    const nMonth = Number(oDateOnlyMatch[2]) - 1;
                    const nDay = Number(oDateOnlyMatch[3]);
                    const oDate = new Date(Date.UTC(nYear, nMonth, nDay));
                    return ensureDate(oDate, false);
                }

                const oDate = new Date(sTrimmed);
                return ensureDate(oDate, hasTimeComponent(oDate));
            }

            return undefined;
        },

        onDownloadTemplate: function () {
            MessageBox.information(this._oBundle.getText("mt01DownloadTemplateInfo"));
        }
    });
});
