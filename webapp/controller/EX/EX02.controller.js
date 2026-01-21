sap.ui.define([
    "asim/controller/BaseController",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/odata/v2/ODataModel",
    "sap/ui/model/resource/ResourceModel",
    "sap/ui/export/Spreadsheet",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/ui/model/Sorter",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/core/Fragment",
    "asim/model/DataManager",
    "sap/m/Button",
    "sap/m/Dialog",
    "asim/sheetjs/jszip",
    "asim/sheetjs/xlsx.full.min"
], function(
    BaseController,
	JSONModel,
	ODataModel,
	ResourceModel,
	Spreadsheet,
	MessageToast,
	MessageBox,
	Sorter,
	Filter,
	FilterOperator,
	Fragment,
	DataManager,
	Button,
	Dialog,
	jszip,
	XlsxFullmin
) {
    "use strict";
    var _vFlg = true;
    var _vCnt;
    var _oModelMain;
    var _oDataList = {};
    var _oLayout;
    var _oTable;
    var _oViewTableModel;
    var _i18n;

    return BaseController.extend("asim.controller.EX.EX02", {

        onInit: function() {
            var self = this;
            var oView = self.getView();
            var oRouter = this.getRouter();
            this.setInitPage(oView)            
            oRouter.attachRouteMatched(this._onRouteMatched, this);
        },

        _onRouteMatched: function(oEvent) {
            this.dataManager = new DataManager();
            // this.getView().byId("iTable").unbindRows(true);
            // this.updateView();
            var oTable = this.getView().byId("iTable");
            var oModel = new sap.ui.model.json.JSONModel();
            this.resetTable();

        },

        onAfterRendering(){
            var oTable = this.getView().byId("iTable");
            var oModel = new sap.ui.model.json.JSONModel();
            
            // 빈 데이터로 초기화
            oModel.setData({ tableData: [] });
            
            // 모델을 테이블에 설정
            oTable.setModel(oModel);
            oTable.getModel().refresh(true);
        },

        setInitPage: function(oView){
             //i18n
             _i18n = this.getOwnerComponent().getModel('i18n').getResourceBundle();               
                    
             //view.xml table id
             _oTable = oView.byId("iTable");
             
             //view.xml table row path model
             _oViewTableModel = this._createJSONModel(oView,"oEX");
             _oViewTableModel.setProperty("/", []);
             
             //view.xml Page layout
             _oLayout = this._createJSONModel(oView,"oLayout");
             _oLayout.setData({
                 "tableCnt": 0,
                 "uploaderVisible": true,
                 "exportVisible": true,
                 "excelUploadSave": true
             });

             //main model
             _oModelMain = this._setCustomModel(_oDataList, oView, "oMODELMAIN", "/sap/opu/odata/sap/YUI_ASIM0130N_O2/", "/YI_ASIM_EX_MULTI", "ODataModel");

             //value help list
             //참조문서구분
             var oFEEGB = this._setCustomModel(_oDataList, oView, "oFEEGB", "/sap/opu/odata/sap/YUI_ASIM0130N_O2/", "/ZASIMV_FEEGB", "JSONModel");
             //부대비항목
             var oZCDNO = this._setCustomModel(_oDataList, oView, "oZCDNO", "/sap/opu/odata/sap/YUI_ASIM0130N_O2/", "/ZASIMV_ZCDNO", "JSONModel");
             //지급조건
             var oZTERMFEES = this._setCustomModel(_oDataList, oView, "oZTERMFEES", "/sap/opu/odata/sap/YUI_ASIM0130N_O2/", "/ZASIMV_ZTERMFEES", "JSONModel");
             //지급방법
             var oZLSCH = this._setCustomModel(_oDataList, oView, "oZLSCH", "/sap/opu/odata/sap/YUI_ASIM0130N_O2/", "/ZASIMV_ZLSCH", "JSONModel");
             //세금코드
             var oMWSKZ = this._setCustomModel(_oDataList, oView, "oMWSKZ", "/sap/opu/odata/sap/YUI_ASIM0130N_O2/", "/ZASIMV_MWSKZ", "JSONModel");
             //사업장
             var oBUPLA = this._setCustomModel(_oDataList, oView, "oBUPLA", "/sap/opu/odata/sap/YUI_ASIM0130N_O2/", "/ZASIMV_BUPLA", "JSONModel");
             
             //코드성 데이터 Read 
            
             $.when(     
                 this._getODataModelRead(_oDataList["oFEEGB"],null,null)
             ).done(function(oResults){
                oFEEGB.setProperty("/", oResults);
             });

              
            $.when(     
                this._getODataModelRead(_oDataList["oZTERMFEES"],null,null)
            ).done(function(oResults){
                oZTERMFEES.setProperty("/", oResults);
            });

             
            $.when(     
                this._getODataModelRead(_oDataList["oZLSCH"],null,null)
            ).done(function(oResults){
                oZLSCH.setProperty("/", oResults);
            });

            $.when(     
                this._getODataModelRead(_oDataList["oMWSKZ"],null,null)
            ).done(function(oResults){
                oMWSKZ.setProperty("/", oResults);
            });

            $.when(     
                this._getODataModelRead(_oDataList["oBUPLA"],null,null)
            ).done(function(oResults){
                oBUPLA.setProperty("/", oResults);
            });

             $.when(     
                 this._getODataModelRead(_oDataList["oZCDNO"],null,null)
             ).done(function(oResults){
                oZCDNO.setSizeLimit(10000);
                oZCDNO.setProperty("/", oResults);
             });

        },

        resetTable: function() {
            _oViewTableModel.setData([]);
            _oTable.getBinding("rows").refresh(true);
            _oLayout.setProperty("/tableCnt", 0);
            _oLayout.setProperty("/excelUploadSave", false);
            this.byId("iFileUploader").setValue("");
            _oTable.setBusy(false);
            _oTable.setFirstVisibleRow(0);
        },

        onSearch: function(oEvent) {
            const aFilters = [];
            const sQuery = oEvent.getParameter("query");

            if (sQuery && sQuery.length > 0) {
                aFilters.push(new Filter("MANAGEMENT_NUMBER", FilterOperator.Contains, sQuery));
            }

            const oTable = this.byId("iTable");
            const oBinding = oTable.getBinding("rows");
            oBinding.filter(aFilters, "Application");
        },

        onValueHelpRequested: function(oEvent, sInputId) {
            const oView = this.getView();
            if (!this._pValueHelpDialog) {
                this._pValueHelpDialog = Fragment.load({
                    id: oView.getId(),
                    name: "project2.view.ValueHelpDialog",
                    controller: this
                }).then(function(oDialog) {
                    oView.addDependent(oDialog);
                    return oDialog;
                });
            }
            this._pValueHelpDialog.then(function(oDialog) {
                oDialog.open();
            });
        },

        onValueHelpClose: function(oEvent) {
            const oSelectedItem = oEvent.getParameter("selectedItem");
            if (oSelectedItem) {
                const sInputId = this._sInputId;
                const oInput = this.byId(sInputId);
                oInput.setValue(oSelectedItem.getTitle());
            }
        },

        onCodeListCheck: function(oEvent, sField, sFieldText) {
            const sValue = oEvent.getParameter("value");
            if (!sValue) {
                oEvent.getSource().setValueState("Error");
                this.showMessage(this.getResourceBundle().getText("valueStateError"));
            } else {
                oEvent.getSource().setValueState("None");
            }
        },

        onPressSave: function() {
            var self = this,
            oFileUploader = self.getView().byId("iFileUploader");
            var oTableCnt = _oLayout.getProperty("/tableCnt");
            if(oTableCnt > 0){
                MessageBox.confirm(_i18n.getText("MSG_CHECK_SAVE"), {
                    actions: ["확인", sap.m.MessageBox.Action.CANCEL],
                    styleClass: "sapUiSizeCompact",
                    onClose: function(sAction) {
                        if(sAction === "확인"){
                            _oTable.setBusy(true);
                            self.createMultiEx();
                        }
                    }.bind(this)
                });
            } else {
                MessageToast.show(_i18n.getText("MSG_EXCEL_FILE"), { width: "30em", at: "center" });
            }

        },

        excelTempletDown: function() {
            var aCols, oSettings, oDataSample, oDataTemp;
            oDataTemp = [];
            aCols = this.excelColumnTempConfig();
        
            oDataSample = {};
            oDataSample.MANAGEMENT_NUMBER = "2024000473";
            oDataSample.SUBJECT_ITEM = "02";
            oDataSample.REFERENCE_TYPE = "A";
            oDataSample.REFERENCE_DOCUMENT = "1000000473";
            oDataSample.INVOICE_ISSUER = "1000030 ";
            oDataSample.SUPPLIER = "";
            oDataSample.ENTRY_DATE = "";
            oDataSample.PAYMENT_TERMS = "";
            oDataSample.PAYMENT_METHOD = "";
            oDataSample.ACCOUNT_DATE = "";
            oDataSample.TAX_CODE = "";
            oDataSample.BUSINESS_PLACE = "";
            oDataSample.TOTAL_AMOUNT = "";
            oDataSample.VAT_AMOUNT = "";
            oDataSample.HEADER_TEXT = "";
            oDataTemp.push(oDataSample);
        
            oSettings = {
                workbook: { columns: aCols },
                dataSource: oDataTemp
            };
        
            var oSheet = new Spreadsheet(oSettings);
            oSheet.build();
        },
        

        excelColumnTempConfig: function() {
            return [
                { label: _i18n.getText("MANAGEMENT_NUMBER"), property: "MANAGEMENT_NUMBER" },
                { label: _i18n.getText("SUBJECT_ITEM"), property: "SUBJECT_ITEM" },
                { label: _i18n.getText("REFERENCE_TYPE"), property: "REFERENCE_TYPE" },
                { label: _i18n.getText("REFERENCE_DOCUMENT"), property: "REFERENCE_DOCUMENT" },
                { label: _i18n.getText("INVOICE_ISSUER"), property: "INVOICE_ISSUER" },
                { label: _i18n.getText("SUPPLIER"), property: "SUPPLIER" },
                { label: _i18n.getText("ENTRY_DATE"), property: "ENTRY_DATE" },
                { label: _i18n.getText("PAYMENT_TERMS"), property: "PAYMENT_TERMS" },
                { label: _i18n.getText("PAYMENT_METHOD"), property: "PAYMENT_METHOD" },
                { label: _i18n.getText("ACCOUNT_DATE"), property: "ACCOUNT_DATE" },
                { label: _i18n.getText("TAX_CODE"), property: "TAX_CODE" },
                { label: _i18n.getText("BUSINESS_PLACE"), property: "BUSINESS_PLACE" },
                { label: _i18n.getText("TOTAL_AMOUNT"), property: "TOTAL_AMOUNT" },
                { label: _i18n.getText("VAT_AMOUNT"), property: "VAT_AMOUNT" },
                { label: _i18n.getText("HEADER_TEXT"), property: "HEADER_TEXT" }
            ];
        },

        excelHandleUploadPress: function() {
            var self = this,
            oFileUploader = self.byId("iFileUploader");
            
        if(!oFileUploader.getShortenValue()) {
            return MessageToast.show(_i18n.getText("MSG_EXCEL_FILE"), { width: "30em", at: "center" });
        }else{
            _vFlg = true;
        }

        MessageBox.confirm(_i18n.getText("MSG_CHECK_EXCEL"), {
            actions: ["Confirm", sap.m.MessageBox.Action.CANCEL],
            styleClass: "sapUiSizeCompact",
            onClose: function(sAction) {
                if(sAction === "Confirm"){
                    _oTable.setBusy(true);
                    oFileUploader.upload();
                }
            }.bind(this)
        });
        },

        excelHandleUploadComplete: function(oEvent) {
            var oFileForm = oEvent.getSource().getDomRef();
            var $oFileInput = $(oFileForm).find("input[type='file']");
            this.excelUpload($oFileInput[0]);
        },

        excelImport: function() {
            // Implement Excel import functionality
        },

        excelExport: function() {
            var self = this,
                oView = this.getView(),
                aColumns = oView.byId("iTable").getColumns(),
                aColumnConfig = [],
                sTitle = _i18n.getText("EXPORT_TITLE");
            
            aColumns.forEach(function(col) {
                var sProperty = col.getTemplate().getBindingPath("text") || col.getTemplate().getBindingPath("value") || "USEYN";
                var sText = col.getLabel() ? col.getLabel().getText() : col.getMultiLabels()[0].getText().trim();
                
                if (col.getVisible()) {
                    aColumnConfig.push({ label: sText, property: sProperty });
                }
            });

            var oRowBinding = oView.byId("iTable").getBinding("rows"),
                oModel = oRowBinding.getModel(),
                sPath = oRowBinding.getPath(),
                aModelData = oModel.getProperty(sPath);

            if (!aModelData || !aModelData.length) return;

            aModelData.forEach(function(item) {
                item.USEYN = item.USEYN ? "X" : "";
            });

            var oSettings = {
                workbook: { columns: aColumnConfig },
                dataSource: aModelData,
                fileName: sTitle + ".xlsx"
            };

            var oSheet = new Spreadsheet(oSettings);
            oSheet.build().finally(function() {
                oSheet.destroy();
            });
        },

        excelUpload: function(fileUpload) {
            var self = this;
            if (typeof FileReader === "undefined") {
                MessageToast.show(_i18n.getText("MSG_EXCEL_ERROR"));
                return;
            }
        
            if (!fileUpload || !fileUpload.files || fileUpload.files.length === 0) {
                MessageToast.show(_i18n.getText("MSG_NO_FILE_SELECTED"));
                return;
            }
        
            var file = fileUpload.files[0];
            if (!(file instanceof Blob)) {
                MessageToast.show(_i18n.getText("MSG_INVALID_FILE"));
                return;
            }
        
            var reader = new FileReader();
        
            reader.onerror = function(error) {
                console.error('FileReader error:', error);
                MessageToast.show(_i18n.getText("MSG_FILE_READ_ERROR"));
            };
        
            if (reader.readAsBinaryString) {
                reader.onload = function(e) {
                    self.excelProcess(e.target.result);
                };
                reader.readAsBinaryString(file);
            } else {
                reader.onload = function(e) {
                    var data = "";
                    var bytes = new Uint8Array(e.target.result);
                    for (var i = 0; i < bytes.byteLength; i++) {
                        data += String.fromCharCode(bytes[i]);
                    }
                    self.excelProcess(data);
                };
                reader.readAsArrayBuffer(file);
            }
        },

        excelProcess: function(data) {
            var _this = this;
            var workbook = XLSX.read(data, { type: 'binary' });
            var firstSheet = workbook.SheetNames[0];
            var excelRows = XLSX.utils.sheet_to_row_object_array(workbook.Sheets[firstSheet]),
                aCols = this.excelColumnConfig(),
                aUploadData = [];
            var invalidRows = [];
        
            excelRows.forEach(function(item, rowIndex) {
                var exData = {};
                var vUSEYN = false;
                var invalidFields = [];
        
                aCols.forEach(function(col) {
                    var label = col.label,
                        tempPath = col.property;
                    exData[tempPath] = item[label];
                });
        
                if (item[_i18n.getText("USEYN")] === "X" || item[_i18n.getText("USEYN")] === "x") {
                    vUSEYN = true;
                }
        
                exData.MANAGEMENT_NUMBER = item[_i18n.getText("MANAGEMENT_NUMBER")];
                exData.SUBJECT_ITEM = item[_i18n.getText("SUBJECT_ITEM")];
                exData.REFERENCE_TYPE = item[_i18n.getText("REFERENCE_TYPE")];
                exData.REFERENCE_DOCUMENT = item[_i18n.getText("REFERENCE_DOCUMENT")];
                exData.INVOICE_ISSUER = item[_i18n.getText("INVOICE_ISSUER")];
                exData.SUPPLIER = item[_i18n.getText("SUPPLIER")];
                exData.ENTRY_DATE = item[_i18n.getText("ENTRY_DATE")] || 0;
                exData.PAYMENT_TERMS = item[_i18n.getText("PAYMENT_TERMS")];
                exData.PAYMENT_METHOD = item[_i18n.getText("PAYMENT_METHOD")] || '';
                exData.ACCOUNT_DATE = item[_i18n.getText("ACCOUNT_DATE")] || 0;
                exData.TAX_CODE = item[_i18n.getText("TAX_CODE")] || '';
                exData.BUSINESS_PLACE = item[_i18n.getText("BUSINESS_PLACE")] || '';
                exData.TOTAL_AMOUNT = item[_i18n.getText("TOTAL_AMOUNT")] || '';
                exData.VAT_AMOUNT = item[_i18n.getText("VAT_AMOUNT")] || 0;
                exData.HEADER_TEXT = item[_i18n.getText("HEADER_TEXT")] || '';
                exData.USEYN = vUSEYN;
                exData.editRow = true;
        
                // 유효성 검사
                if (!exData.MANAGEMENT_NUMBER) {
                    invalidFields.push(_i18n.getText("MANAGEMENT_NUMBER"));
                }
                if (!exData.SUBJECT_ITEM) {
                    invalidFields.push(_i18n.getText("SUBJECT_ITEM"));
                }
                if (!exData.REFERENCE_TYPE) {
                    invalidFields.push(_i18n.getText("REFERENCE_TYPE"));
                }
                if (!exData.BUSINESS_PLACE) {
                    invalidFields.push(_i18n.getText("BUSINESS_PLACE"));
                }
                if (!exData.REFERENCE_DOCUMENT) {
                    invalidFields.push(_i18n.getText("REFERENCE_DOCUMENT"));
                }
        
                if (invalidFields.length > 0) {
                    invalidRows.push(`행 ${rowIndex + 1}: ${invalidFields.join(", ")}`);
                } else {
                    aUploadData.push(exData);
                }
            });
        
            // 유효성 실패한 행이 있는 경우 메시지 박스로 출력
            if (invalidRows.length > 0) {
                sap.m.MessageBox.error("다음 행의 데이터가 유효하지 않습니다:\n" + invalidRows.join("\n"));
                _oTable.setBusy(false);
                return;
            }
        
            _oLayout.setProperty("/tableCnt", aUploadData.length);
            _oLayout.setProperty("/excelUploadSave", true);
            _oViewTableModel.setProperty("/", aUploadData);
        
            this.byId("iFileUploader").setValue("");
            _oTable.setBusy(false);
            this.excelImport();
            if (!_vFlg) {
                return MessageToast.show(errText);
            }
        },
        

        excelColumnConfig: function() {
            var oView = this.getView(),
                aColumns = oView.byId("iTable").getColumns(),
                aColumnConfig = aColumns.map(function(oCol) {
                    if (oCol.getVisible()) {
                        var sLabel = $.trim(oCol.getLabel().getText()),
                            oBindingInfo = this.excelBindingInfo(oCol),
                            sPath = oBindingInfo ? oBindingInfo.parts[0].path : "USEYN";
                        return {
                            label: sLabel,
                            property: sPath
                        };
                    }
                }.bind(this));
            return aColumnConfig;
        },

        excelBindingInfo: function(col) {
            var colTemp = col.getTemplate();
            if (colTemp.getText) {
                return colTemp.getBindingInfo("text");
            } else if (colTemp.getValue) {
                return colTemp.getBindingInfo("value");
            }
            return null;
        },

        _createJSONModel : function(oView, oModelName){
            oView.setModel(new JSONModel(), oModelName);
            return oView.getModel(oModelName);
        },

         _createODataModel : function(oView, oModel, oModelName){
            oView.setModel(new ODataModel(oModel), oModelName);
            return oView.getModel(oModelName);
        },


        _setCustomModel : function(_oDataList, oView, oModelName, oModel, oEntitySet, vModelDiv){
            _oDataList[oModelName] = {
                "oModelName": oModelName,
                "oModel": oModel,
                "oEntitySet": oEntitySet
          };

          switch(vModelDiv){
            case "ODataModel":
                return this._createODataModel(oView, oModel, oModelName);
                break;	
            case "JSONModel":
                return this._createJSONModel(oView, oModelName);
                break;	    
            case "null":
                return null;
                break;	
            }
        },

        _getODataModelRead : function(oModel, aFilter, aParameters, aSort){
            var deferred = $.Deferred();
            var odataModel = new ODataModel(oModel.oModel),
                self = this;
            var param = {
                ReadContext : oModel.oEntitySet || "",
                Parameters : aParameters || null,
                Filter : aFilter || [],
                Sorter : aSort || []
            };
            odataModel.read(param.ReadContext,{
                urlParameters: param.Parameters,
                filters : param.Filter,
                sorters : param.Sorter,
                success : function(oReturn){
                    var aResult = oReturn.results;
                    
                    if(oModel.oModelName) {
                        self[oModel.oModelName] = aResult;
                    }
                    
                    deferred.resolve(aResult);
                },
                error: function(oError) {
                    deferred.reject(oError);
                    if(oError.responseText){
                        var oResponseTextData = JSON.parse(oError.responseText);
                        MessageToast.show(oResponseTextData.error.message.value);
                    }else{
                        MessageToast.show(oError.statusText);	
                    }
                }
            });
          
          return deferred.promise();
        },


        createMultiEx() {
            var self = this;
            var oTable = this.getView().byId("iTable");
            var oBinding = oTable.getBinding('rows');
            var aContexts = oBinding.getContexts();
            var oModel = this.getView().getModel('asim13Service');
            
            function formatDate(date) {
                if (!date) {
                    return null;
                }

                var parsedDate = null;

                if (date instanceof Date && !isNaN(date.getTime())) {
                    parsedDate = date;
                } else if (typeof date === "number" && !isNaN(date)) {
                    // Excel serial number 기준: 1899-12-30
                    parsedDate = new Date(Date.UTC(1899, 11, 30 + Number(date)));
                } else {
                    var dateStr = date.toString().trim();
                    if (!dateStr) {
                        return null;
                    }

                    if (/^\d{8}$/.test(dateStr)) {
                        dateStr = dateStr.replace(/(\d{4})(\d{2})(\d{2})/, "$1-$2-$3");
                    } else {
                        dateStr = dateStr
                            .replace(/[./]/g, "-")
                            .replace(/\s+/g, "");
                    }

                    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
                        parsedDate = new Date(dateStr);
                    } else {
                        var parts = dateStr.split("-");
                        if (parts.length === 3) {
                            var year = parts[0];
                            var month = parts[1];
                            var day = parts[2];
                            var isoCandidate = [
                                year.padStart(4, "0"),
                                month.padStart(2, "0"),
                                day.padStart(2, "0")
                            ].join("-");
                            parsedDate = new Date(isoCandidate);
                        }
                    }
                }

                if (parsedDate && !isNaN(parsedDate.getTime())) {
                    return parsedDate.toISOString().split("T")[0];
                }

                return null;
            }
            
            // 순차 처리를 위한 함수
            function processSequentially(contexts, index, results) {
                return new Promise(function(resolve, reject) {
                    if (index >= contexts.length) {
                        // 모든 처리 완료
                        resolve(results);
                        return;
                    }
                    
                    var oRowData = contexts[index].getObject();
                    var urlParameters = {
                        Reqmu: oRowData.MANAGEMENT_NUMBER,
                        Zcdno: oRowData.SUBJECT_ITEM,
                        Feegb: oRowData.REFERENCE_TYPE,
                        Gbno: oRowData.REFERENCE_DOCUMENT,
                        LifreFees: oRowData.INVOICE_ISSUER,
                        BudatFees: formatDate(oRowData.ENTRY_DATE),
                        ZtermFees: oRowData.PAYMENT_TERMS,
                        Zlsch: oRowData.PAYMENT_METHOD,
                        Zfbdt: formatDate(oRowData.ACCOUNT_DATE),
                        Mwskz: oRowData.TAX_CODE,
                        Bupla: oRowData.BUSINESS_PLACE,
                        RmwwrFees: oRowData.TOTAL_AMOUNT.toString(),
                        Wmwst1Fees: (oRowData.VAT_AMOUNT || 0).toString(),
                        WaersFees: "KRW",
                        Bktxt: oRowData.HEADER_TEXT
                    };
                    
                    console.log("Processing row " + (index + 1) + " of " + contexts.length);
                    
                    // 개별 Function Import 호출
                    oModel.callFunction("/import_excel_data", {
                        method: "POST",
                        urlParameters: urlParameters,
                        success: function(oData, response) {
                            console.log("Row " + (index + 1) + " processed successfully:", oData);
                            
                            // 결과 저장
                            results.push({
                                index: index,
                                success: true,
                                data: oData,
                                feeno: oData.Feeno
                            });
                            
                            // UI 업데이트
                            if (oData.Feeno) {
                                var oRow = oTable.getRows()[index];
                                if (oRow) {
                                    var oFeenoCell = oRow.getCells().find(function(cell) {
                                        var bindingInfo = cell.getBindingInfo("value");
                                        return bindingInfo && bindingInfo.parts && 
                                               bindingInfo.parts[0].path === "FEENO";
                                    });
                                    if (oFeenoCell) {
                                        oFeenoCell.setValue(oData.Feeno);
                                    }
                                    
                                    // 필드 비활성화
                                    self._disableRowFields(oRow);
                                }
                            }
                            
                            // 다음 행 처리 (500ms 지연)
                            setTimeout(function() {
                                processSequentially(contexts, index + 1, results)
                                    .then(resolve)
                                    .catch(reject);
                            }, 500);
                        },
                        error: function(oError) {
                            console.error("Error processing row " + (index + 1) + ":", oError);
                            
                            // 오류 정보 저장
                            var errorMessage = "알 수 없는 오류";
                            if (oError.responseText) {
                                try {
                                    var errorObj = JSON.parse(oError.responseText);
                                    if (errorObj.error && errorObj.error.message) {
                                        errorMessage = errorObj.error.message.value;
                                    }
                                } catch (e) {
                                    errorMessage = "응답 파싱 오류";
                                }
                            }
                            
                            results.push({
                                index: index,
                                success: false,
                                error: errorMessage
                            });
                            
                            // 다음 행 처리 계속 (오류가 있어도)
                            setTimeout(function() {
                                processSequentially(contexts, index + 1, results)
                                    .then(resolve)
                                    .catch(reject);
                            }, 500);
                        }
                    });
                });
            }
            
            // 순차 처리 시작
            processSequentially(aContexts, 0, [])
                .then(function(results) {
                    // 전체 결과 처리
                    var successCount = results.filter(function(r) { return r.success; }).length;
                    var errorCount = results.filter(function(r) { return !r.success; }).length;
                    var errorMessages = results
                        .filter(function(r) { return !r.success; })
                        .map(function(r) { return "행 " + (r.index + 1) + ": " + r.error; });
                    
                    console.log("All processing completed. Success:", successCount, "Errors:", errorCount);
                    
                    if (errorCount > 0) {
                        var message = "부대비 생성 완료: " + successCount + "건 성공, " + 
                                     errorCount + "건 실패";
                        if (errorMessages.length > 0) {
                            message += "\n\n오류 내역:\n" + errorMessages.join("\n");
                        }
                        MessageBox.warning(message, {
                            title: "부분 성공",
                            onClose: function() {
                                oTable.setBusy(false);
                            }
                        });
                    } else {
                        MessageBox.success('부대비 생성이 완료되었습니다 (' + successCount + '건)', {
                            title: "성공",
                            onClose: function() {
                                oTable.setBusy(false);
                            }
                        });
                    }
                })
                .catch(function(error) {
                    console.error("Sequential processing failed:", error);
                    MessageBox.error("데이터 처리 중 예기치 않은 오류가 발생했습니다: " + error.message, {
                        title: "오류",
                        onClose: function() {
                            oTable.setBusy(false);
                        }
                    });
                });
        },
        
        _disableRowFields: function(oRow) {
            // 수정 가능 필드들을 수정 불가능하게 변경
            oRow.getCells().forEach(function(cell) {
                if (cell.getEditable && cell.setEditable) {
                    cell.setEditable(false);
                }
            });
            
            var fieldsToDisable = ["ZCDNO", "FEEGB", "GBNO", "LIFRE_FEES", "BUDAT_FEES", 
                                  "ZTERM_FEES", "ZLSCH", "MWSKZ", "RMWWR_FEES", "WMWST1_FEES", "BKTXT"];
            fieldsToDisable.forEach(function(fieldName) {
                var oCell = oRow.getCells().find(function(cell) {
                    var bindingInfo = cell.getBindingInfo("value") || 
                                     cell.getBindingInfo("selectedKey") || 
                                     cell.getBindingInfo("dateValue");
                    return bindingInfo && bindingInfo.parts && bindingInfo.parts[0].path === fieldName;
                });
                if (oCell) {
                    if (oCell.setEditable) {
                        oCell.setEditable(false);
                    } else if (oCell.setEnabled) {
                        oCell.setEnabled(false);
                    }
                }
            });
        }
    });
});

