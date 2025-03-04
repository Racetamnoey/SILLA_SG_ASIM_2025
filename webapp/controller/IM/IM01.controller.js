sap.ui.define([
    "asim/controller/BaseController",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/model/Sorter",
    "sap/ui/model/FilterOperator",
    "sap/m/GroupHeaderListItem",
    "sap/ui/Device",
    "sap/ui/core/Fragment",
    "sap/m/Token",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
	"sap/m/MenuItem",
    "sap/ui/unified/FileUploader",
    "sap/m/Text",
    "sap/m/Button"

],
    /**
     * @param {typeof sap.ui.core.mvc.Controller} Controller
     */
    function (BaseController, JSONModel, Filter, Sorter, FilterOperator, GroupHeaderListItem, Device, Fragment, Token, MessageBox, MessageToast, MenuItem,FileUploader, Text, Button) {
        "use strict";

        /* 상세화면 변수세팅 */
        var sPreView = "수입계약"
        , sDetalView = "IM01"
        , sBindModel_hDs = "asim01Service"
        , sBindModel_iDs = "asim02Service"
        , sBindModel_hEn = "YI_ASIM0010N|YI_ASIM0021N"
        , sBindModel_iEn = "YI_ASIM0020N"
        , sEditMode
        , sBindModel_rDs = "asim01Service";

        return BaseController.extend("asim.controller.IM.IM01", {


            /* =========================================================== */
            /* 라이프 사이클 메소드                                         */
            /* =========================================================== */
    
            /**
             * Called when the list controller is instantiated. It sets up the event handling for the list/detail communication and other lifecycle tasks.
             * @public
             */


            onInit: function () {
                var self = this;
                /**
                * 공통 : 업무영역별 smartTable을 사용하기 위한 model 선언
                * view 에서 entitySet 변경 필요
                */
                sBindModel_hEn.split("|")[0];
                this.onInitSmartTableModel(sBindModel_hDs,sBindModel_hEn.split("|")[0]);

                var oRouter = this.getRouter();
                oRouter.attachRouteMatched(this._onRouteMatched, this);
            },

            _onRouteMatched: function (oEvent) {
                var self = this,
                oView = self.getView(),
                oTable =  oView.byId("smartTable");
                oTable.getModel().refresh(true);
                this._roleCheck();
            },

            onSearch: function (oEvent, oTableId) {
                this.onSmartSearch(oEvent, oTableId);
            },

            onPressItem: function (oEvent) {
                var sPath = oEvent.getParameters().row.getBindingContext().getPath();
                var oObject = oEvent.getParameters().row.getBindingContext().getObject();
                sPath = encodeURIComponent(sPath);
                sEditMode = "update";
                if(oObject.ChkVbeln === 'X'){
                    sDetalView = "IM03";
                } else if (oObject.ChkEbeln === 'X'){
                    sDetalView = "IM04";
                } else {
                    sDetalView = "IM01";
                }
                this.onPressDetail(sPath,sPreView,sDetalView,sBindModel_hDs,sBindModel_iDs,sBindModel_hEn,sBindModel_iEn,sEditMode,sBindModel_rDs);
            },

            onPressCell: function (oEvent) {
                var sPath = oEvent.getParameter("rowBindingContext").sPath;
                var oObject = oEvent.getParameter("rowBindingContext").getObject();
                sPath = encodeURIComponent(sPath);
                sEditMode = "update";
                if(oObject.ChkVbeln === 'X'){
                    sDetalView = "IM03";
                } else if (oObject.ChkEbeln === 'X'){
                    sDetalView = "IM04";
                } else {
                    sDetalView = "IM01";
                }
                this.onPressDetail(sPath,sPreView,sDetalView,sBindModel_hDs,sBindModel_iDs,sBindModel_hEn,sBindModel_iEn,sEditMode,sBindModel_rDs);
            },
            
            onPressLog: function () {
                this.logViewOpenDialog();
            },
            
            onPressCreate: function () {
          
				var oView = this.getView(),
					oButton = oView.byId("createDocBtn");

				if (!this._oMenuFragment) {
					this._oMenuFragment = Fragment.load({
						id: oView.getId(),
						name: "asim.view.IM.Fragments.IM01Menu",
						controller: this
					}).then(function(oMenu) {
						oMenu.openBy(oButton);
						this._oMenuFragment = oMenu;
						return this._oMenuFragment;
					}.bind(this));
				} else {
					this._oMenuFragment.openBy(oButton);
				}
			},

            onCreate : function (oEvent, oParam) {
                 //참조 생성을 통해서 넘어온 경우 === 파라미터 값을 통해 구분 /
                if (oParam === "IM") {
                    var sPath = this.selectedPaths;
                    sEditMode = "create";
                    sDetalView = "IM02";
                    var sPathString = JSON.stringify(sPath);
                    sPathString = encodeURIComponent(sPathString);
                    this.onPressDetail(sPathString,sPreView,sDetalView,sBindModel_hDs,sBindModel_iDs,sBindModel_hEn,sBindModel_iEn,sEditMode,sBindModel_rDs);
                    return;
                    
                }
                if (oParam === "PO") {
                    var sPath = this.selectedPaths;
                    sEditMode = "create";
                    sDetalView = "IM04";
                    var sPathString = JSON.stringify(sPath);
                    sPathString = encodeURIComponent(sPathString);
                    this.onPressDetail(sPathString,sPreView,sDetalView,sBindModel_hDs,sBindModel_iDs,sBindModel_hEn,sBindModel_iEn,sEditMode,sBindModel_rDs);
                    return;
                    
                }
                if (oParam === "PR") {
                    var sPath = this.selectedPaths;
                    sEditMode = "create";
                    sDetalView = "IM03";
                    var sPathString = JSON.stringify(sPath);
                    sPathString = encodeURIComponent(sPathString);
                    this.onPressDetail(sPathString,sPreView,sDetalView,sBindModel_hDs,sBindModel_iDs,sBindModel_hEn,sBindModel_iEn,sEditMode,sBindModel_rDs);
                    return;
                    
                }
                var sPath = "new";
                sEditMode = "create";
                sDetalView = "IM01";
                this.onPressDetail(sPath,sPreView,sDetalView,sBindModel_hDs,sBindModel_iDs,sBindModel_hEn,sBindModel_iEn,sEditMode,sBindModel_rDs);
                
            },
            onCreateDefault : function () {
                var oUndefined = undefined;
                var ofragmentPath = "asim.view.IM.Fragments.IM01VH"
                // 다이얼로그를 생성합니다
                var oDialog = sap.ui.xmlfragment(this.getView().getId(), ofragmentPath, this);
                var oContext
                // 다이얼로그가 열릴 때 실행되는 이벤트 핸들러를 추가합니다
                oDialog.attachAfterOpen(function() {
                    // menifest에서 API 모델을 가져옵니다
                    var oApiModel = this.getOwnerComponent().getModel();
            
                    // 스마트 테이블과 필터에 모델을 바인딩합니다
                    oDialog.setModel(oApiModel);
                    var oForm = oDialog.getContent()[0];
                    var oModel = this.getOwnerComponent().getModel();
                    oForm.setModel(oModel);

                    oModel.resetChanges();
                    oForm.unbindElement();
                    oContext = oModel.createEntry("/YI_ASIM0010N", {
                      success: function () {
                        console.log("Entry created successfully");
                      },
                      error: function () {
                        console.log("Error creating entry");
                      },
                    });
                    oForm.setBindingContext(oContext);
                    oForm.setBusy(false);
                }.bind(this));
            
                // 다이얼로그가 닫힐 때 실행되는 이벤트 핸들러를 추가합니다
                oDialog.attachAfterClose(function() {
                    oDialog.destroy();
                }.bind(this));
            
                // 다이얼로그를 화면에 표시합니다
                oDialog.open();
            },
            
            
            onCreateIM : async function () {
                var oUndefined = undefined;
                await this.createAndOpenDialog("asim.view.CommonFragments.IMVH", oUndefined);
       
            },


            onCreatePR : function () {
                this.createAndOpenDialog("asim.view.CommonFragments.PRVH", "IM01PopupService");
            },

            onCreatePO : async function () {
                var self = this;
                self.createAndOpenDialog("asim.view.CommonFragments.POVH", "IM02PopupService");
            },

            onDialogClose : function (oEvent) {
                oEvent.getSource().getParent().close();
            },

            onFieldChange: function (oEvent) {
                var oButton = this.getView().byId("IM01VHButton");
                var oBukrs, oEkorg;
                var oBukrsText = this.byId("BukrsText");
                var oEkorgText = this.byId("EkorgText");
            
                var sValue = oEvent.getParameter("value");
                var oSmartField = oEvent.getSource();
                var sFieldPath = oSmartField.getBindingInfo("value").parts[0].path;
                var oMessageText 
                // OData 모델 가져오기
                var oModel = this.getView().getModel();
            
                oSmartField.setBusy(true);

                oBukrs = oBukrsText.getValue();
                oEkorg = oEkorgText.getValue();
            
                // console.log("회사 코드", oBukrs, "구매 조직", oEkorg);
            
                var aFilters = [];
                var bFilters = [];
            
                if (sFieldPath === "Bukrs") {
                    oMessageText = "회사코드";
                    aFilters.push(new sap.ui.model.Filter("Bukrs", sap.ui.model.FilterOperator.EQ, sValue));
                } else if (sFieldPath === "Ekorg") {
                    oMessageText = "구매조직";
                    bFilters.push(new sap.ui.model.Filter("Ekorg", sap.ui.model.FilterOperator.EQ, sValue));
                }
            
                // Bukrs 데이터 조회
                oModel.read("/ZASIMV_BUKRS", {
                    filters: aFilters,
                    success: function (oData) {
                        if (oData.results.length === 0) {
                            oSmartField.setValueState("Error");
                            oSmartField.setValueStateText(`입력한 ${oMessageText}은(는) 유효하지 않습니다.`);
                            oButton.setEnabled(false);
                            oSmartField.setBusy(false);
                        } else {
                            oSmartField.setValueState("Success");
                            if (oBukrs && oBukrs !== "") {
                                localStorage.setItem("Bukrs", oBukrs);
                                oButton.setEnabled(true);
                                oSmartField.setBusy(false);
                            } else {
                                localStorage.removeItem("Bukrs");
                                oButton.setEnabled(false);
                                oSmartField.setBusy(false);
                            }
                        }
                    },
                    error: function (oError) {
                        oButton.setEnabled(false);
                        oSmartField.setBusy(false);
                    }
                });

                // Ekorg 데이터 조회
                oModel.read("/ZASIMV_EKORG", {
                    filters: bFilters,
                    success: function (oData) {
                        if (oData.results.length === 0) {
                            oSmartField.setValueState("Error");
                            oSmartField.setValueStateText(`입력한 ${oMessageText}은(는) 유효하지 않습니다.`);
                            oButton.setEnabled(false);
                            oSmartField.setBusy(false);
                        } else {
                            oSmartField.setValueState("Success");
                            if (oEkorg && oEkorg !== "") {
                                localStorage.setItem("Ekorg", oEkorg);
                                oButton.setEnabled(true);
                                oSmartField.setBusy(false);
                            } else {
                                localStorage.removeItem("Ekorg");
                                oButton.setEnabled(false);
                                oSmartField.setBusy(false);
                            }
                        }
                    },
                    error: function (oError) {
                        oButton.setEnabled(false);
                        oSmartField.setBusy(false);
                    }
                });

            },
            

            onFieldError : function () {
                var oButton = this.getView().byId("IM01VHButton");
                oButton.setEnabled(false);
            },

            selectedPaths: "",

            onTableIMVHItemPress: function () {
                var oSmartTable = this.byId("IMVHST");
                var oTable = oSmartTable.getTable();
                var oSelectedItem = oTable.getSelectedItems();
                var oButton = this.getView().byId("IMVHbutton");
            
                var aSelectedPaths = [];
            
                // oSelectedItem가 배열인지 확인
                if (Array.isArray(oSelectedItem)) {
                    // 배열인 경우
                    aSelectedPaths = oSelectedItem.map(function(oItem) {
                        return oItem.getBindingContext().getPath();
                    });
                } else if (oSelectedItem) {
                    // 배열이 아닌 경우 (단건 선택)
                    aSelectedPaths = [oSelectedItem.getBindingContext().getPath()];
                }
            
                // '|' 로 구분하여 문자열로 만듭니다.
                this.selectedPaths = aSelectedPaths.join("|");
            
                // console.log("Selected Paths:", this.selectedPaths);
            
                // Uuid 값들을 추출합니다.
                var aSelectedUuids = aSelectedPaths.map(function (sPath) {
                    var match = sPath.match(/guid'(.+?)'/);
                    return match ? match[1] : null;
                });
            
                var bAllUuidsSame = true;
            
                if (aSelectedUuids.length > 1) {
                    // 첫 번째 Uuid 값으로 모든 Uuid 값을 확인합니다.
                    var sFirstUuid = aSelectedUuids[0];
                    bAllUuidsSame = aSelectedUuids.every(function (sUuid) {
                        return sUuid === sFirstUuid;
                    });
                }
            
                if (!bAllUuidsSame) {
                    // 분기처리: Uuid 값이 다른 항목이 선택되었습니다.
                    oButton.setEnabled(false);
                    MessageBox.warning("참조 문서의 관리 번호가 다릅니다. 동일한 관리 번호를 참조 선택해 주세요.");
                    oTable.removeSelections();
                    this.selectedPaths = ""; // 선택된 경로를 초기화합니다.
                } else if (this.selectedPaths.length === 0) {
                    oButton.setEnabled(false);
                } else {
                    oButton.setEnabled(true);
                }
            },
            
              
                
            
            onPressDelete: function(oEvent) {
                this.v = this.getView()
                var oTable = this.v.byId("innerTable");
                var aSelectedRows = oTable.getSelectedIndices();
                var oModel = this.v.getModel("asim01Service");
                var oData = oModel.getData();
                var i, oPath, oObject, oKey, oFilter, oFilterArray;
            
                if (aSelectedRows.length === 0) {
                    sap.m.MessageToast.show("Please select a row");
                } else {
                    var fnDeleteRow = function(iIndex) {
                        oPath = oTable.getContextByIndex(iIndex).getPath();
                        oObject = oModel.getProperty(oPath);
                        oKey = oObject.Uuid;
                        oFilter = new sap.ui.model.Filter("Uuid", sap.ui.model.FilterOperator.EQ, oKey);
                        oFilterArray = [oFilter];
            
                        oModel.remove(oPath, {
                            success: function() {
                                sap.m.MessageToast.show("Data deleted for key: " + oKey);
                            },
                            error: function() {
                                sap.m.MessageToast.show("Data deletion failed for key: " + oKey);
                            },
                            filters: oFilterArray
                        });
                    };
            
                    for (i = 0; i < aSelectedRows.length; i++) {
                        fnDeleteRow(aSelectedRows[i]);
                    }
            
                    oModel.refresh();
                }
            },

            onPOitemPress: function () {

                
            },

            onPressMultiCreate : function () {
                //route IM03
                var oRouter = this.getRouter();
                oRouter.navTo("IM03");
                
            },

            // onPressMultiCreate : function () {
            //     var oView = this.getView();
            //     var oModel = oView.getModel("asim01Service");

            //     if (!this._pMultiDialog) {
            //         this._pMultiDialog = Fragment.load({
            //             id: "IM01Multi",
            //             name: "asim.view.IM.Fragments.IM01Multi",
            //             controller: this
            //         }).then(function(aControls) {
            //             this._oFileUploader = aControls[0];  // 파일 업로더 저장
            //             var oDialog = aControls[1];          // 다이얼로그 저장
            
            //             oView.addDependent(this._oFileUploader);
            //             oDialog.attachAfterOpen(this.onMultiCreateDialogAfterOpen, this);
            //             oView.addDependent(oDialog);
            
            //             var oHeaderContext = oModel.createEntry("/YI_ASIM_IM_MULTI", {});
            //             oDialog.setBindingContext(oHeaderContext);
            //             return oDialog;
            //         }.bind(this));
            //     }
            //     this._pMultiDialog.then(function(oDialog){
            //         oDialog.open();
            //     });
            
            // },

            // onMultiCreateDialogAfterOpen : function (oEvent) {
            //     var oSmartForm = sap.ui.core.Fragment.byId("IM01Multi", "BJIF");
            //     if (oSmartForm) {
            //         oSmartForm.attachBrowserEvent("click", this._onSmartFormClick.bind(this));
            //     } else {
            //         jQuery.sap.log.warning("SmartForm 'BJIF'를 찾을 수 없습니다.");
            //     }
            //     this._oWizard = this.byId("CreateMultiImportWizard");
            //     this._iSelectedStepIndex = 0;
            //     this._oSelectedStep = this._oWizard.getSteps()[this._iSelectedStepIndex];

            //     // this.handleButtonsVisibility();
            // },

            // _onSmartFormClick: function(oEvent) {
            //     if (this._oFileUploader) {
            //         // 파일 업로더의 DOM 영역에서 input[type="file"] 요소를 찾습니다.
            //         var $fileInput = this._oFileUploader.$().find("input[type='file']");
            //         if ($fileInput && $fileInput.length > 0) {
            //             $fileInput.click();
            //         } else {
            //             jQuery.sap.log.warning("FileUploader의 파일 입력 요소를 찾을 수 없습니다.");
            //         }
            //     } else {
            //         jQuery.sap.log.warning("FileUploader 컨트롤이 저장되어 있지 않습니다.");
            //     }
            // },
            

            onPressEX : function () {
                var self = this,
                    oView = this.getView(),
                    oTable =  oView.byId("innerTable");
        
                //선택한 행 정보 가져오기
                var aSelectedItems = oTable.getSelectedIndices();
                var aSelectedPaths = [];
        
                aSelectedItems.forEach(function(iIndex) {
                    var oContext = oTable.getContextByIndex(iIndex);
                    
                    if (oContext) {
                        aSelectedPaths.push(oContext.getPath());
                    }
                });
                console.log(aSelectedPaths);
        
                var sPath = aSelectedPaths[0];
                var sPathString = JSON.stringify(sPath);
                sPathString = encodeURIComponent(sPathString);
                //this.onPressDetail(sPathString,sPreView,sDetalView,sBindModel_hDs,sBindModel_iDs,sBindModel_hEn,sBindModel_iEn,sEditMode,sBindModel_rDs);
                this.onPressDetail(sPathString,"부대비관리","EX01","asim13Service","asim14Service","YI_ASIM0130N|YI_ASIM0141N","YI_ASIM0140N","create","asim01Service");
        
            },
            onTableItemSelectionChange : function (oEvent) {
                var oSmartTable, oTable, oButton, aSelectedItems;
                oButton = this.getView().byId("POVHBtn");
                oSmartTable = this.byId("POVHST");

                oTable = oSmartTable.getTable();
                aSelectedItems = oTable.getSelectedItems();
                
                // 선택된 아이템들의 sPath를 모읍니다.
                var aSelectedPaths = aSelectedItems.map(function (oItem) {
                    return oItem.getBindingContext().getPath();
                });

                // '|' 로 구분하여 문자열로 만듭니다.
                this.selectedPaths = aSelectedPaths.join("|");

                console.log("Selected Paths:", this.selectedPaths);

                var checkRow = oEvent.getSource().getSelectedItems();
                var checkRowFv = checkRow[0].mAggregations.cells[0].mProperties.text;
                var bAllUuidsSame = checkRow.every(function (item) {
                return item.mAggregations.cells[0].mProperties.text === checkRowFv;
                });

                if (!bAllUuidsSame) {
                    // 분기처리: Uuid 값이 다른 항목이 선택되었습니다.
                    oButton.setEnabled(false);
                    MessageBox.warning("참조 문서의 구매 오더 번호가 다릅니다. 동일한 구매 오더 번호를 참조 선택해 주세요.");
                    oTable.removeSelections();
                    this.selectedPaths = ""; // 선택된 경로를 초기화합니다.
                } else if (this.selectedPaths.length === 0) {
                    oButton.setEnabled(false);
                } else {
                    oButton.setEnabled(true);
                }

            },

            //구매계약 버전
            onTableItemSelectionChangePR : function (oEvent) {
                var oSmartTable, oTable, oButton, aSelectedItems;
                oButton = this.getView().byId("PRVHBtn");
                oSmartTable = this.byId("PRVHST");

                oTable = oSmartTable.getTable();
                aSelectedItems = oTable.getSelectedItems();
                
                // 선택된 아이템들의 sPath를 모읍니다.
                var aSelectedPaths = aSelectedItems.map(function (oItem) {
                    return oItem.getBindingContext().getPath();
                });

                // '|' 로 구분하여 문자열로 만듭니다.
                this.selectedPaths = aSelectedPaths.join("|");

                console.log("Selected Paths:", this.selectedPaths);

                var checkRow = oEvent.getSource().getSelectedItems();
                var checkRowFv = checkRow[0].mAggregations.cells[3].mProperties.text;
                var bAllUuidsSame = checkRow.every(function (item) {
                return item.mAggregations.cells[3].mProperties.text === checkRowFv;
                });

                if (!bAllUuidsSame) {
                    // 분기처리: Uuid 값이 다른 항목이 선택되었습니다.
                    oButton.setEnabled(false);
                    MessageBox.warning("참조 문서의 공급 업체가 다릅니다. 동일한 공급 업체를 참조 선택해 주세요.");
                    oTable.removeSelections();
                    this.selectedPaths = ""; // 선택된 경로를 초기화합니다.
                } else if (this.selectedPaths.length === 0) {
                    oButton.setEnabled(false);
                } else {
                    oButton.setEnabled(true);
                }

            }
        



        });
    });
