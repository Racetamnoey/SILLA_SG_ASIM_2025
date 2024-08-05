sap.ui.define(
  [
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/odata/v2/ODataModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/model/Sorter",
    "asim/controller/BaseController",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast",
    "sap/ui/core/Fragment"

  ],
  function (Controller,ODataModel,Filter,FilterOperator,Sorter,BaseController,JSONModel,Message,Fragment) {
    "use strict";

    var oDataView,
      sPreView,
      sDetalView,
      sBindModel_hDs,
      sBindModel_iDs,
      sBindModel_hEn,
      sBindModel_hEn2,
      sBindModel_iEn,
      sPath,
      sEditMode,
      sUuid,
      sPathList,
      sCreateUuid;

    return BaseController.extend("asim.controller.ST.MV01", {
      oContext: null,

      onInit: function () {
        this._setRouter("MV01");
      },

      _onRouteMatched: async function (oEvent) {

        var oArgs;
        oArgs = oEvent.getParameter("arguments");
        sPath = oArgs.sPath;
        sPreView = oArgs.sPreView;
        sBindModel_hDs = oArgs.sBindModel_hDs;
        sBindModel_iDs = oArgs.sBindModel_iDs;
        sBindModel_hEn = oArgs.sBindModel_hEn.split("|")[0];
        sBindModel_hEn2 = oArgs.sBindModel_hEn.split("|")[1];
        sBindModel_iEn = oArgs.sBindModel_iEn;
        sEditMode = oArgs.sEditMode;
        sPathList = {};
        var self = this;
        var aFilter = [];
        
        if (sPath.split("'")[1] !== undefined && sEditMode === "update") {
          sUuid = sPath.split("'")[1];
          aFilter.push(new Filter("ParentUUID", "EQ", sUuid));
        }
        
        var oOdataModel = self.getOwnerComponent().getModel(sBindModel_hDs);
        //var oOdataModel = self.getOwnerComponent().getModel(sBindModel_iDs);
        self.getView().setModel(null);
        self.getView().setModel(oOdataModel);
        //self.getView().setModel(oOdataModel, sBindModel_iDs);
        

        aFilter.push(new Filter("ParentUUID", "EQ", sUuid));

        $.when(
        await this._getODataRead(oOdataModel, "/"+sBindModel_iEn, aFilter)
        )
        .done(function(oData){
          
          var oModelData = [];
        var to_Item = new JSONModel();
        

          if (oData && oData.length > 0) {
            var oEmptyData = self._getEmptyDataStructure(oData[0]);
            if (oEmptyData) {
              oModelData.push(oEmptyData);
            }
            to_Item.setData(oModelData);
          }
          to_Item.setData(oModelData);
        
        self.getView().setModel(to_Item, "to_Item111");
  
        });


        

        this._onFieldSetRead();
      },

      _onFieldSetRead: async function () {
        var self = this;

        self.getView().byId("Section1").destroyBlocks();

        await Fragment.load({
          id: "IMIT1",
          name: "asim.view.CommonFragments.IMIT1",
          controller: this,
        }).then(function (oFragment) {
          self.getView().byId("Section1").addBlock(oFragment);
          
        
          });


          self.getView().byId("Section1").setTitle("AAAA");

            var oSmartTable = Fragment.byId("IMIT1","smartTable");
            var oOdataModel = self.getView().getModel(sBindModel_iDs);
            oSmartTable.setModel(null);
            oSmartTable.resetProperty();
            oSmartTable.setEntitySet(sBindModel_iEn);
            oSmartTable.setTableBindingPath("to_Item111>/");
            oSmartTable.setHeader("IMIT1");
            var oFieldall = "Itmno|Matnr|Reqmg|Reqms|Reqmg1|Reqms1|Reqnr|Peinh|Reqwr|Waers|Werks|Remak";
            oFieldall = oFieldall.replaceAll("|", ",");

            oSmartTable.setInitiallyVisibleFields(oFieldall);
            oSmartTable.setRequestAtLeastFields(oFieldall);

            var oSmartTable2 = Fragment.byId("IMIT1","smartTable2");
            var oOdataModel2 = self.getView().getModel(sBindModel_hDs);
            oSmartTable2.setModel(oOdataModel2);
            oSmartTable2.setEntitySet(sBindModel_hEn2);
            oSmartTable2.setTableBindingPath("to_Item");
            oSmartTable2.setHeader("IMIT2");

            oSmartTable2.setInitiallyVisibleFields(oFieldall);
            oSmartTable2.setRequestAtLeastFields(oFieldall);

            if(sEditMode === "create"){
              oSmartTable.setVisible(true);
              oSmartTable2.setVisible(true);
            }

      },

      onPressCreate: function () {
        var oModel = this.getView().getModel("to_Item111");

        // oModel의 존재 여부 확인
        if (!oModel) {
          oModel = new sap.ui.model.json.JSONModel([]); // 새로운 JSONModel을 생성
          this.getView().setModel(oModel, "to_Item111");
        }

        var oData = oModel.getData();

        // 데이터가 없거나 정의되지 않은 경우 빈 배열로 초기화
        if (!oData || !Array.isArray(oData)) {
          oData = [];
        }

        oData.push({});
        oModel.setData(oData);
        Fragment.byId("IMIT1", "smartTable")
          .getTable()
          .setModel(oModel);
      },

      _getEmptyDataStructure: function (data) {
        var oEmptyData = Object.assign({}, data);
        for (var prop in oEmptyData) {
          if (oEmptyData.hasOwnProperty(prop)) {
            if (sUuid === "") {
              oEmptyData[prop] = "";
            }
          }
        }
        return oEmptyData;
      }

    });
  }
);
