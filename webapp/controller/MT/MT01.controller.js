sap.ui.define([
    "asim/controller/BaseController",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "sap/m/Column",
    "sap/m/Text",
    "sap/m/ColumnListItem",
    "asim/sheetjs/xlsx.full.min"
], function (
    BaseController,
    JSONModel,
    MessageBox,
    MessageToast,
    Column,
    Text,
    ColumnListItem
) {
    "use strict";

    const MAX_FILE_SIZE_MB = 10;
    const SERVICE_NAME = "asim01Service";
    const CONTRACT_ENTITY = "/YI_ASIM0010N";

    return BaseController.extend("asim.controller.MT.MT01", {
        onInit: function () {
            this._oBundle = this.getResourceBundle();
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

                        resolve({
                            headers: aEffectiveHeaders.map(function (oHeader) {
                                return oHeader.key;
                            }),
                            rows: aParsedRows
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

        _rebuildPreviewTable: function (aHeaders) {
            if (!this._oTable) {
                return;
            }

            this._oTable.destroyColumns();

            const aColumns = Array.isArray(aHeaders) ? aHeaders : [];
            const aCells = [];

            aColumns.forEach(function (sKey) {
                const sLabel = this._oBundle.hasText(sKey) ? this._oBundle.getText(sKey) : sKey;
                const oColumn = new Column({
                    header: new Text({ text: sLabel })
                });
                this._oTable.addColumn(oColumn);
                aCells.push(new Text({ text: "{mtView>" + sKey + "}" }));
            }.bind(this));

            const oTemplate = new ColumnListItem({
                cells: aCells
            });

            this._oTable.unbindItems();
            this._oTable.bindItems({
                path: "mtView>/rows",
                template: oTemplate
            });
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
            const iTotal = aRows.length;
            const oODataModel = this.getOwnerComponent().getModel(SERVICE_NAME);

            if (!iTotal) {
                return;
            }

            this._resetProgressState();
            this._updateStepStatus("REQ", {
                statusKey: "running",
                statusText: this._oBundle.getText("mt01StepRunning"),
                statusState: "Warning",
                detailText: this._oBundle.getText("mt01Processing")
            });

            let iSuccess = 0;
            let iFail = 0;
            const aActivities = [];

            for (let i = 0; i < iTotal; i += 1) {
                const oPayload = this._sanitizePayload(aRows[i]);
                const sReqno = oPayload.Reqno || oPayload.REQNO || "";
                try {
                    await this._createODataEntry(oODataModel, oPayload);
                    iSuccess += 1;
                    aActivities.unshift({
                        title: this._oBundle.getText("mt01ReqStepTitle") + (sReqno ? " - " + sReqno : ""),
                        description: JSON.stringify(oPayload),
                        status: this._oBundle.getText("mt01ActivitySuccess"),
                        state: "Success"
                    });
                } catch (oError) {
                    iFail += 1;
                    const sError = this._extractODataError(oError);
                    aActivities.unshift({
                        title: this._oBundle.getText("mt01ReqStepTitle") + (sReqno ? " - " + sReqno : ""),
                        description: sError,
                        status: this._oBundle.getText("mt01ActivityFailure"),
                        state: "Error"
                    });
                }

                const iProgress = Math.round(((i + 1) / iTotal) * 100);
                this._setProgress(iProgress, iFail ? "Warning" : "Success");
                oViewModel.setProperty("/activity", aActivities);
            }

            const bAllSuccess = iSuccess === iTotal;
            const bAllFail = iFail === iTotal;

            if (bAllSuccess) {
                this._setProgress(100, "Success");
                this._updateStepStatus("REQ", {
                    statusKey: "success",
                    statusText: this._oBundle.getText("mt01StepSuccess"),
                    statusState: "Success",
                    detailText: this._oBundle.getText("mt01ProcessCompleted", [iSuccess, iFail])
                });
                MessageToast.show(this._oBundle.getText("mt01ProcessCompleted", [iSuccess, iFail]));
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
                    detailText: this._oBundle.getText("mt01ProcessPartial", [iSuccess, iFail])
                });
                MessageBox.warning(this._oBundle.getText("mt01ProcessPartial", [iSuccess, iFail]));
            }
        },

        _sanitizePayload: function (oEntry) {
            const oPayload = {};

            Object.keys(oEntry || {}).forEach(function (sKey) {
                const vValue = oEntry[sKey];
                if (vValue !== "" && vValue !== null && vValue !== undefined) {
                    oPayload[sKey] = vValue;
                }
            });

            return oPayload;
        },

        _createODataEntry: function (oModel, oPayload) {
            return new Promise(function (resolve, reject) {
                oModel.create(CONTRACT_ENTITY, oPayload, {
                    success: resolve,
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

            if (this._oUploader) {
                this._oUploader.setValue("");
            }

            this._oCurrentFile = null;
        },

        _clearPreviewTable: function () {
            if (this._oTable) {
                this._oTable.destroyColumns();
                this._oTable.unbindItems();
            }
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
        },

        onDownloadTemplate: function () {
            MessageBox.information(this._oBundle.getText("mt01DownloadTemplateInfo"));
        }
    });
});
