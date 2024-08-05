sap.ui.define(
    [
        "sap/ui/core/mvc/Controller",
        'sap/ui/model/json/JSONModel',
        "sap/m/MessageBox"
    ],
    function(Controller, JSONModel,MessageBox) {
      "use strict";
      return Controller.extend("asim.controller.CM.CM01", {
        onInit : function () {
            this.o = this.getOwnerComponent();
            this.v = this.getView();

            var oModel = this._loadModel("codeManage");
            if (oModel) {
                this._setModel(oModel);
            } else {
                console.error("Could not set model because loading failed");
            }
            
        },


        onPressEdit: function() {
            var oTable = this.byId("innerTable");
            var aSelectedRows = oTable.getSelectedIndices();
        
            if (aSelectedRows.length > 1) {
                MessageBox.warning("한 건의 데이터만 클릭해주세요.");
            } else if (aSelectedRows.length === 1) {
                var oPath = oTable.getContextByIndex(aSelectedRows[0]).getPath();
                this.onNavHead(oPath);
            } else {
                MessageBox.warning("수정할 데이터를 선택해주세요.");
            }
        },

        onNavHead: function (oParam) {
            this.getOwnerComponent().getRouter().navTo("CM03", {
                "sPath": encodeURIComponent(oParam)
            });
        },
        
        
        _loadModel: function (gModel) {
            try {
                var oModel = this.o.getModel(gModel);
                if (!oModel) {
                    throw new Error("Model " + gModel + " not found");
                }
                this.v.setModel(oModel, "codeManage");
                console.log(oModel);
                return oModel;
            } catch (error) {
                console.error("Error loading model:", error);
                return null;
            }
        },
        
        _setModel : function (oModel) {
            var oFilter, oTable;
            oFilter = this.v.byId("smartFilterBar");
            oTable = this.v.byId("smartTable")

            oFilter.setModel(oModel);
            oTable.setModel(oModel);
        },

        onPressCreate: function (oEvent) {
            //navigation to CM02 (detail page)
            this.o.getRouter().navTo("CM03", {
                sPath : "new"
            });
            
        },

       onPressDelete: function(oEvent) {
            var oTable = this.v.byId("innerTable");
            var aSelectedRows = oTable.getSelectedIndices();
            var oModel = this.v.getModel("codeManage");
            var oData = oModel.getData();
            var i, oPath, oObject, oKey, oFilter, oFilterArray;
            
            //ask for confirmation use MessageBox
            MessageBox.confirm("선택한 행을 삭제하시겠습니까?", {
                title: "삭제",
                actions: [sap.m.MessageBox.Action.YES, sap.m.MessageBox.Action.NO],
                onClose: function(oAction) {
                    if (oAction === sap.m.MessageBox.Action.YES) {
                        //delete the selected row(s)
                        if (aSelectedRows.length === 0) {
                            sap.m.MessageToast.show("행을 선택해주세요.");
                        } else {
                            var fnDeleteRow = function(iIndex) {
                                oPath = oTable.getContextByIndex(iIndex).getPath();
                                oObject = oModel.getProperty(oPath);
                                oKey = oObject.CODE;
                                oFilter = new sap.ui.model.Filter("CODE", sap.ui.model.FilterOperator.EQ, oKey);
                                oFilterArray = [oFilter];
                    
                                oModel.remove(oPath, {
                                    success: function() {
                                        sap.m.MessageToast.show("Data deleted successfully for key: " + oKey);
                                    },
                                    error: function() {
                                        MessageBox.Error("Data could not be deleted for key: " + oKey);
                                    },
                                    filters: oFilterArray
                                });
                            };
                    
                            for (i = 0; i < aSelectedRows.length; i++) {
                                fnDeleteRow(aSelectedRows[i]);
                            }
                    
                            oModel.refresh();
                        }
                    }   else {
                        sap.m.MessageToast.show("Delete cancelled");

                    }
                }
            });            
        },
        onPressItem: function (oEvent) {
            var sPath = oEvent.getParameters().row.getBindingContext().getPath()
            this.getOwnerComponent().getRouter().navTo("CM02", {
                "sPath": encodeURIComponent(sPath)
            });
        },
        


      });
    }
  );
  