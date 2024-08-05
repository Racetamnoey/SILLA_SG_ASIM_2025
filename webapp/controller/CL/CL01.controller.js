sap.ui.define(
	[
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
	],
	function (
	  BaseController,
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
	  MenuItem
	) {
	  "use strict";
  
	  /* 상세화면 변수세팅 */
      var sPreView = "수입원가현황"
	  , sDetalView = "CL01"
	  , sBindModel_hDs = "asim90Service"
	  , sBindModel_iDs = "asim100Service"
	  , sBindModel_hEn = "YCUBE_ASIM0900N|YI_ASIM0141N"
	  , sBindModel_iEn = "YI_ASIM0140N"
	  , sEditMode
		//참조 생성 모델
	  , sBindModel_rDs = 'EX00PopupService';
		
  
	  return BaseController.extend("asim.controller.CL.CL01", {
			onInit: function () {
				  /**
				   * 공통 : 업무영역별 smartTable을 사용하기 위한 model 선언
				   * view 에서 entitySet 변경 필요
				   */
				  sBindModel_hEn.split("|")[0]
				  this.onInitSmartTableModel(sBindModel_hDs,sBindModel_hEn.split("|")[0]);
			
		  var oRouter = this.getRouter();
		  oRouter.attachRouteMatched(this._onRouteMatched, this);
		},
  
		_onRouteMatched: function (oEvent) {
			// this._roleCheck();
		},

		onPressLog: function () {
			this.logViewOpenDialog();
		},

		onDialogClose : function (oEvent) {
			oEvent.getSource().getParent().close();
		},

		onInitTable : function (oEvent) {
			var oTable = oEvent.getSource().getTable()
			oTable.setNumberOfExpandedLevels(3)		
		}
  

	  });
	}
  );
  