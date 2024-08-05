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
    "asim/controller/MessageBoxUtil"

],
    /**
     * @param {typeof sap.ui.core.mvc.Controller} Controller
     */
    function (BaseController,
	JSONModel,
	Filter,
	Sorter,
	FilterOperator,
	GroupHeaderListItem,
	Device,
	Fragment,
	Token,
	MessageBox,
	MessageToast,
	MenuItem,
	MessageBoxUtil,
	navigation) {
        "use strict";

        /* 상세화면 변수세팅 */
        var sPreView = "수입마감"
        , sDetalView = "MG01"
        , sBindModel = "asim15Service"
        , sBindModelHeader = "YC_ASIM0150N"
        , sBindModelItem = ""
        , sEditMode;

        var sMsg, oActions;


        return BaseController.extend("asim.controller.MG.MG01", {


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
                this.onInitSmartTableModel(sBindModel,sBindModelHeader);

                var oRouter = this.getRouter();
                oRouter.attachRouteMatched(this._onRouteMatched, this);
            },

            _onRouteMatched: function (oEvent) {
                var self = this,
                oView = self.getView(),
                oTable =  oView.byId("smartTable"),
                sMsg;
                oTable.getModel().refresh(true);
            },

            onPressAdjust: function (sPath, sKey) {
                var oFragmentPath = "asim.view.MG.Fragments.MG01";
                var oDialog = sap.ui.xmlfragment(this.getView().getId(), oFragmentPath, this);
            
                // "미착조정" 버튼 찾기
                var oAdjustButton = sap.ui.core.Fragment.byId(this.getView().getId(), "MG01Button");
                oAdjustButton.setEnabled(false); // 처음에는 비활성화
            
                // DatePicker의 change 이벤트 핸들러
                var oDatePicker = sap.ui.core.Fragment.byId(this.getView().getId(), "BudatPicker");
                var selectedDate = null;

                oDatePicker.attachChange(function(oEvent) {
                    var dateString = oEvent.getSource().getDateValue();
                    // DateFormat을 사용하여 포맷 변경
                    var oDateFormat = sap.ui.core.format.DateFormat.getDateInstance();
                    selectedDate = oDateFormat.format(dateString); // 이제 포맷된 날짜
                    oAdjustButton.setEnabled(true); // 날짜 선택 시 버튼 활성화
                });
            
                // "미착조정" 버튼에 대한 이벤트 핸들러 설정
                oAdjustButton.attachPress(function() {
                    this._onAdjust(sPath, sKey, selectedDate);
                    oDialog.close();
                }.bind(this));
            
                oDialog.attachAfterClose(function() {
                    oDialog.destroy();
                }.bind(this));
            
                oDialog.open();
            },
            

            onDialogClose : function (oEvent){
                oEvent.getSource().getParent().close();
                this.getView().setBusy(false)
            },

            _getSelectedRowData: function(btn) {
                var oTable = this.byId("smartTable").getTable(),
                    aSelectedIndices = oTable.getSelectedIndices();
            
                if (aSelectedIndices.length === 0) {
                    sap.m.MessageToast.show("선택된 데이터가 없습니다.");
                    return null;
                } else if (aSelectedIndices.length > 1) {
                    sap.m.MessageToast.show("1건만 선택해주세요.");
                    return null;
                }
            
                var oRow = oTable.getContextByIndex(aSelectedIndices[0]).getObject();
                var oConditions = {
                    'Adjust': function(row) {
                        return row.Grirche ? "미착조정이 불가능한 데이터입니다." : null;
                    },
                    'AdjustCancle': function(row) {
                        return !row.Grirche || (!row.Fblnr && row.Fjahr === '0') ? "미착조정 취소가 불가능한 데이터입니다." : null;
                    },
                    'Delivered': function(row) {
                        if (row.Blche) {
                            return "납품완료가 완료된 데이터입니다.";
                        } else if (!row.Grirche) {
                            return "미착조정이 완료되지 않았습니다.";
                        }
                        return null;
                    },
                    'DeliveredCancle': function(row) {
                        return !row.Blche ? "납품완료 취소가 불가능한 데이터입니다." : null;
                    },
                    'Contracted': function(row) {
                        if (row.Rqche) {
                            return "계약완료가 완료된 데이터입니다.";
                        } else if (!row.Grirche) {
                            return "미착조정이 완료되지 않았습니다.";
                        } else if (!row.Blche) {
                            return "납품완료가 완료되지 않았습니다.";
                        }
                        return null;
                    },
                    'ContractedCancle': function(row) {
                        return !row.Rqche ? "계약완료 취소가 불가능한 데이터입니다." : null;
                    },
                };
            
                var iMsg = oConditions[btn] && oConditions[btn](oRow);
                if (iMsg) {
                    MessageBoxUtil.showError(iMsg);
                    return null;
                } 
            
                return oRow;
            },
            

            
            _ButtonControl : function(oEvent, btn) {
                var self, oRow, sPath, sKey;

                self = this;
                oRow = self._getSelectedRowData(btn);
                sPath = "/YC_ASIM0150N";
                sKey = oRow.Reqmu;

                sMsg = {
                    "Adjust": '미착조정',
                    "Delivered": '납품완료',
                    "Contracted": '계약완료',
                    "AdjustCancle": '미착조정취소',
                    "DeliveredCancle": '납품완료취소',
                    "ContractedCancle": '계약완료취소'
                }
                oActions = {
                    "Adjust": self.onPressAdjust,
                    "Delivered": self._onDelivered,
                    "Contracted": self._onContracted,
                    "AdjustCancle": self._onAdjustCancle,
                    "DeliveredCancle": self._onDeliveredCancle,
                    "ContractedCancle": self._onContractedCancle
                };
                
                
                MessageBox.confirm(sMsg[btn] + '을(를) 진행하시겠습니까?', {
                    actions: ["확인", sap.m.MessageBox.Action.CANCEL],
                    styleClass: "sapUiSizeCompact",
                    onClose: async function(sAction) {
                        if (sAction === "확인") {
                            self.getView().setBusy(true);
                            var fnAction = oActions[btn];
                            await fnAction.call(self, sPath, sKey);
                        }
                    }
                });
            },

            _onAdjust: async function (sPath, sKey, selectedDate) {
                var self = this;
                var oModel = self.getView().getModel();
                var oFilter = new sap.ui.model.Filter("Reqmu", sap.ui.model.FilterOperator.EQ, sKey);
                var today = new Date();
                var nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, today.getDate());
                var twoYearsAgo = new Date(today.getFullYear() - 2, today.getMonth(), today.getDate());
                var oDateFormat = sap.ui.core.format.DateFormat.getDateInstance(); 
                today = oDateFormat.format(today);
                nextMonth = oDateFormat.format(nextMonth);
                twoYearsAgo = oDateFormat.format(twoYearsAgo);

                await oModel.read(sPath, {
                    filters: [oFilter],
                    success: function(e) {
                        var oData = e.results[0];
                        var sUrl = `https://my407000.s4hana.cloud.sap/sap/bc/gui/sap/its/webgui?~transaction=*mr11 PA_BUKRS=${oData.Bukrs};PA_BUDAT=${selectedDate};RA_EBELN-LOW=${oData.Ebeln};RA_BEDAT-LOW=${twoYearsAgo};RA_BEDAT-HIGH=${today};PA_STAG=${nextMonth};PA_WEUEB=X;PA_REUEB=X;PA_WEREK=X;PA_BZNKK=X;`;
                        var newTab = window.open(sUrl, '_blank');
                        self.getView().setBusy(true);
                        var checkTabInterval = setInterval(function() {
                            if (newTab.closed) {
                                clearInterval(checkTabInterval);
                                oModel.read(sPath, {
                                    filters: [oFilter],
                                    success: function(e) {
                                        var oData = e.results[0];
                                        if(oData.Grirche){
                                            MessageBoxUtil.showSuccess("미착조정이 완료었습니다.", function() {
                                                self.getView().setBusy(false);
                                            });
                                        } else {
                                            MessageBoxUtil.showError("미착조정이 완료되지 않았습니다.", function() {
                                                self.getView().setBusy(false);
                                            });
                                        }
                                        var oTable =  self.getView().byId("smartTable");
                                        oTable.getModel().refresh()
                                    },
                                })
                            }
                        });
                    },
                })
            },

            _onAdjustCancle : async function (sPath, sKey) {
                var self = this;
                var oModel = self.getView().getModel();
                var oFilter = new sap.ui.model.Filter("Reqmu", sap.ui.model.FilterOperator.EQ, sKey);
                await oModel.read(sPath, {
                    filters: [oFilter],
                    success: function(e) {
                        var oData = e.results[0];
                        var sUrl = `https://my407000.s4hana.cloud.sap/sap/bc/gui/sap/its/webgui?~transaction=*mr11show KBKP-BELNR=${oData.Fblnr};KBKP-GJAHR=${oData.Fjahr};`;
                        var newTab = window.open(sUrl, '_blank');
                        self.getView().setBusy(true);
                        var checkTabInterval = setInterval(function() {
                            if (newTab.closed) {
                                clearInterval(checkTabInterval);
                                var oTable =  self.getView().byId("smartTable");
                                    oTable.getModel().refresh()
                                oModel.read(sPath, {
                                    filters: [oFilter],
                                    success: function(e) {
                                        var oData = e.results[0];
                                        if(!oData.Grirche){
                                            MessageBoxUtil.showSuccess("미착조정 취소가 완료었습니다.", function() {
                                                self.getView().setBusy(false);
                                            });
                                        } else {
                                            MessageBoxUtil.showError("미착조정 취소가 완료되지 않았습니다.", function() {
                                                self.getView().setBusy(false);
                                            });
                                        }
                                        
                                    },
                                }, 500)
        
                            }
                        }, 500);
                    },
                })
            },

            _onDelivered : function (sPath, sKey) {
                var self = this;
                var oModel = self.getOwnerComponent().getModel('asim03Service')
                var oFilter = new sap.ui.model.Filter("Reqmu", sap.ui.model.FilterOperator.EQ, sKey);
                var aArray = {
                    Blche : true
                }
                sPath = "/YI_ASIM0030N"
                    oModel.read(sPath, {
                        filters: [oFilter],
                        success: function(e) {
                            console.log(e);
                            var oData = e.results[0];
                            var updateContext = sPath + "(guid'" + oData.Uuid + "')"
                            self._getODataUpdate(oModel, updateContext, aArray)

                            $.when.apply($, self._getODataUpdate).done(function(aReturn){
                                MessageBoxUtil.showSuccess("납품완료 처리되었습니다.");
                                var oTable =  self.getView().byId("smartTable");
                                oTable.getModel().refresh()
                                self.getView().setBusy(false);
                            }.bind(self));
                        },
                })
            },

            _onDeliveredCancle : function (sPath, sKey) {
                var self = this;
                var oModel = self.getOwnerComponent().getModel('asim03Service')
                var oFilter = new sap.ui.model.Filter("Reqmu", sap.ui.model.FilterOperator.EQ, sKey);
                var aArray = {
                    Blche : false
                }
                sPath = "/YI_ASIM0030N"
                    oModel.read(sPath, {
                        filters: [oFilter],
                        success: function(e) {
                            console.log(e);
                            var oData = e.results[0];
                            var updateContext = sPath + "(guid'" + oData.Uuid + "')"
                            self._getODataUpdate(oModel, updateContext, aArray)

                            $.when.apply($, self._getODataUpdate).done(function(aReturn){
                                MessageBoxUtil.showSuccess("납품완료가 취소되었습니다.");
                                var oTable =  self.getView().byId("smartTable");
                                oTable.getModel().refresh()
                                self.getView().setBusy(false);
                            }.bind(self));
                        },
                })
            },

            _onContracted : function (sPath, sKey) {
                var self = this;
                var oModel = self.getOwnerComponent().getModel('asim01Service')
                var oFilter = new sap.ui.model.Filter("Reqmu", sap.ui.model.FilterOperator.EQ, sKey);
                var aArray = {
                    Rqche : true
                }
                sPath = "/YI_ASIM0010N"
                    oModel.read(sPath, {
                        filters: [oFilter],
                        success: function(e) {
                            console.log(e);
                            var oData = e.results[0];
                            var updateContext = sPath + "(guid'" + oData.Uuid + "')"
                            self._getODataUpdate(oModel, updateContext, aArray)

                            $.when.apply($, self._getODataUpdate).done(function(aReturn){
                                MessageBoxUtil.showSuccess("계약완료 처리되었습니다.");
                                var oTable =  self.getView().byId("smartTable");
                                oTable.getModel().refresh()
                                self.getView().setBusy(false);
                            }.bind(self));
                        },
                })
            },

            _onContractedCancle : function (sPath, sKey) {
                var self = this;
                var oModel = self.getOwnerComponent().getModel('asim01Service')
                var oFilter = new sap.ui.model.Filter("Reqmu", sap.ui.model.FilterOperator.EQ, sKey);
                var aArray = {
                    Rqche : false
                }
                sPath = "/YI_ASIM0010N"
                    oModel.read(sPath, {
                        filters: [oFilter],
                        success: function(e) {
                            console.log(e);
                            var oData = e.results[0];
                            var updateContext = sPath + "(guid'" + oData.Uuid + "')"
                            self._getODataUpdate(oModel, updateContext, aArray)

                            $.when.apply($, self._getODataUpdate).done(function(aReturn){
                                MessageBoxUtil.showSuccess("계약완료가 취소되었습니다.");
                                var oTable =  self.getView().byId("smartTable");
                                oTable.getModel().refresh()
                                self.getView().setBusy(false);
                            }.bind(self));
                        },
                })
            },

            // onPickerChange : function (oEvent) {
            //     var oAdjustButton = sap.ui.core.Fragment.byId(this.getView().getId(), "MG01Button");
            //     if(oEvent.getParameter('value')){
            //         oAdjustButton.setEnabled(true);
            //     }else{
            //         oAdjustButton.setEnabled(false);
            //     }
            // },


            onPressLog: function () {
                this.logViewOpenDialog();
            },

        });
    });
