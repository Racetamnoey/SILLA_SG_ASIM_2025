sap.ui.define([
	"sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel"
], function(
	Controller,
    JSONModel
) {
	"use strict";

	return Controller.extend("asim.controller.CM.CM03", {

        onInit: function() {
            var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
            oRouter.getRoute("CM03").attachPatternMatched(this.onRoutePatternMatched, this);
        },

        onRoutePatternMatched: function(oEvent) {
            this.getView().setBusy(true);
            this.getView().setModel(null);
            var _this = this;
            var oArgs = oEvent.getParameter("arguments");
            var decodedPath = decodeURIComponent(oArgs.sPath);
            
            // 정규식으로 엔터티와 GUID 값을 확인
            var regex = /^\/YI_ASIM0000N\(guid'(.+?)'\)$/;
            var match = decodedPath.match(regex);

            var oModel = this._loadModel("codeManage");
            var oSmartForm = this.getView().byId("CODE");
            var oPageController = this.getView().byId("ObjectPageLayout")

            if (match) {
                _this._bindElement(decodedPath);
                // 여기에 로직을 추가합니다.
            } else if (oArgs.sPath === "new")  {
               
                oSmartForm.setEditable(true);
                oPageController.setShowFooter(true);
                oModel.resetChanges();
                if (oModel) {
                    this._setModel(oModel);
                    var oContext = oModel.createEntry("/YI_ASIM0000N", {
                        properties: {}
                    });
                    this.getView().setBindingContext(oContext);
                } else {
                    console.error("Could not set model because loading failed");
                }
            } else {
                // page for exisiting odata codeManage model existing record update using smartform
                var oModel = this._loadModel("codeManage");
                if (oModel) {
                    this._setModel(oModel);
                } else {
                    console.error("Could not set model because loading failed");
                }
            } 

           console.log(this.getView().getModel()); 
           this.getView().setBusy(false);
        },

        _bindElement: function (sPath) {
            var oView = this.getView();
            var oSmartForm = this.getView().byId("CODE");
            oSmartForm.setEditable(true);
            //set createMode false
            this.getView().setModel(null);
            var oModel = this.getOwnerComponent().getModel("codeManage");
            this.getView().setModel(oModel);
            oView.bindElement({
              path: sPath,
              events: {
                dataRequested: function () {
                  oView.setBusy(true);
                },
                dataReceived: function () {
                  oView.setBusy(false);
                },
              },
            });

          },

        _setModel: function(oModel) {
            var oView = this.getView();
            oView.setModel(oModel);
        },

        _loadModel: function(gModel) {
            try {
                var oModel = this.getOwnerComponent().getModel(gModel);
                if (!oModel) {
                    throw new Error("Model " + gModel + " not found");
                }
                return oModel;
            } catch (error) {
                console.error("Error loading model:", error);
                return null;
            }
        },

        onSave: function(oEvent) {
            var oView = this.getView();
            var oModel = oView.getModel();
            var that = this;  // 'this'의 참조를 저장합니다.
        
            // 로딩 표시를 시작합니다.
            oView.setBusy(true);
        
            // 유효성 검사를 비동기로 수행합니다.
            this._checkValidation().then(function(isValid) {
                if (isValid) {
                    // 유효성 검사에 실패하면 로딩 표시를 해제하고 함수를 종료합니다.
                    oView.setBusy(false);
                    return;
                }
        
                // 유효성 검사에 성공하면 변경 사항을 제출합니다.
                var oParameters = {
                    success: function(oData, oResponse) {
                        console.info("success", oData);
                        // 로딩 표시를 해제합니다.
                        oView.setBusy(false);
                        // 모델의 변경 사항을 초기화합니다.
                        oModel.resetChanges();
                        // 뷰를 조회 모드로 변경합니다.
                        that._changeViewMode();
                    },
                    error: function(oError) {
                        console.error("error", oError);
                        // 로딩 표시를 해제합니다.
                        oView.setBusy(false);
                    }
                };
                
                oModel.submitChanges(oParameters);
            });
        },

        onCancel: function () {
            var oConfirmDialog = new sap.m.Dialog({
              title: "취소",
              type: "Message",
              state: "Warning",
              content: new sap.m.Text({
                text: "수정 중인 정보가 저장되지 않았습니다. 그래도 페이지를 떠나시겠습니까?",
              }),
              beginButton: new sap.m.Button({
                text: "확인",
                press: async () => {
                  // Set the view to busy mode
                  this.getView().setBusy(true);
                  this.getOwnerComponent().getRouter().navTo("CM01");
    
                  // Close the dialog and set the view back to non-busy mode
                  oConfirmDialog.close();
                  this.getView().setBusy(false);
                },
              }),
              endButton: new sap.m.Button({
                text: "취소",
                press: () => oConfirmDialog.close(),
              }),
              afterClose: () => oConfirmDialog.destroy(),
            });
            oConfirmDialog.open();
          },
        
        
        
        
        _changeViewMode: function() {
            this.getView().setBusy(true);
            var oView = this.getView();
            var oSmartForm = oView.byId("CODE");
            var oPageController = oView.byId("ObjectPageLayout")
            oPageController.setShowFooter(false)
            oSmartForm.setEditable(false);
            this.getView().setBusy(false);
        },

        _checkValidation: function() {
            //check smartform validation
            var oSmartForm = this.getView().byId("CODE");
            //get result use .then() 
            return oSmartForm.check().then(function(bResult) {
                if (bResult.length === 0) {
                    return false;
                } else {
                    return true;
                }
            });



            
        },
	});
});