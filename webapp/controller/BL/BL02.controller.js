sap.ui.define([
	"sap/ui/core/mvc/Controller"
], function(
	Controller
) {
	"use strict";

	return Controller.extend("asim.controller.BL.BL02", {

		onInit: function () {
              
		},
		onPressCreate: function (oEvent) {
			var sPath = oEvent.getParameters().row.getBindingContext().getPath();

            this.getOwnerComponent().getRouter().navTo("BL03", {
                "sPath": encodeURIComponent(sPath + "&NEW")
            });
		},
        onPressCreateBtn : function(oEvent) {
            
            var oTable = this.byId("smartTable").getTable(),
                gettingAllRows = oTable.getRows(),
                oSelIndices = oTable.getSelectedIndices();
            
            if (oSelIndices.length < 1) {
                // 선택 필수
                return;
            }

            // 다중 row 선택 시 관리번호가 똑같은지 확인
            var Reqmu = gettingAllRows[oSelIndices[0]].getBindingContext().getObject().Reqmu,
                sPath = "";
            
            for(var i of oSelIndices){
                // 다르면 생성되면 안 됨
                 if (Reqmu != gettingAllRows[i].getBindingContext().getObject().Reqmu)
                     return;
            }

            var sPaths = gettingAllRows[oSelIndices[0]].getBindingContext().getObject().__metadata.id;
            sPath = "/" + sPaths.split("/")[sPaths.split("/").length - 1];

            this.getOwnerComponent().getRouter().navTo("BL03", {
                "sPath": encodeURIComponent(sPath + "&NEW")
            });
        }
	});
});