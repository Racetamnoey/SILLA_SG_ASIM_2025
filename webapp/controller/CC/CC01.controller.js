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
	"sap/m/MenuItem"
], function(
	BaseController, JSONModel, Filter, Sorter, FilterOperator, GroupHeaderListItem, Device, Fragment, Token, MessageBox, MessageToast, MenuItem
) {
	"use strict";

	/* 상세화면 변수세팅 */
	var sPreView = "통관문서"
		, sDetalView = "CC01"
		, sBindModel_hDs = "asim07Service"
		, sBindModel_iDs = "asim08Service"
		, sBindModel_hEn = "YI_ASIM0070N|YI_ASIM0082N"
		, sBindModel_iEn = "YI_ASIM0080N"
		, sEditMode
		//참조 생성 모델
		, sBindModel_rDs = "CC01PopupService",
		//참조 문서 구분자
		checkRowFv;

	return BaseController.extend("asim.controller.CC.CC01", {


		onInit: function () {

                /**
                * 공통 : 업무영역별 smartTable을 사용하기 위한 model 선언
                * view 에서 entitySet 변경 필요
                */
				sBindModel_hEn.split("|")[0]
				this.onInitSmartTableModel(sBindModel_hDs, sBindModel_hEn.split("|")[0]);

				var oRouter = this.getRouter();
                oRouter.attachRouteMatched(this._onRouteMatched, this);
		},

		_onRouteMatched: function (oEvent) {
			var self = this,
			oView = this.getView(),
			oTable =  oView.byId("smartTable");
			oTable.getModel().refresh(true);
			this._roleCheck();
		},

		onPressItem: function (oEvent) {
			var sPath = oEvent.getParameters().row.getBindingContext().getPath();
			sPath = encodeURIComponent(sPath);
			sEditMode = "update";
			this.onPressDetail(
				sPath,
				sPreView,
				sDetalView,
				sBindModel_hDs,
				sBindModel_iDs,
				sBindModel_hEn,
				sBindModel_iEn,
				sEditMode,
				sBindModel_rDs
			);
		},

		onPressCell: function (oEvent) {
			var sPath = oEvent.getParameter("rowBindingContext").sPath;
			sPath = encodeURIComponent(sPath);
			sEditMode = "update";
			this.onPressDetail(sPath,sPreView,sDetalView,sBindModel_hDs,sBindModel_iDs,sBindModel_hEn,sBindModel_iEn,sEditMode,sBindModel_rDs);
		},

		onPressLog: function () {
			this.logViewOpenDialog();
		},

		onPressCreate: function (oEvent, oParam) {
			this.createAndOpenDialog("asim.view.CC.Fragments.CC01Popup", "CC01PopupService");

		},
		onCreate: function (oEvent, oParam) {
			//참조 생성을 통해서 넘어온 경우 === 파라미터 값을 통해 구분 
			if (checkRowFv === "BL") {
				oParam = "CC01";
			} else {
				oParam = "CC02",
				sDetalView = "CC02";
			}
			
			//선택한 문서가 BL 문서인 경우
			if (oParam === "CC01") {
				var sPath = this.selectedPaths;
				sEditMode = "create";
				var sPathString = JSON.stringify(sPath);
				sPathString = encodeURIComponent(sPathString);
				this.onPressDetail(sPathString, sPreView, sDetalView, sBindModel_hDs, sBindModel_iDs, sBindModel_hEn, sBindModel_iEn, sEditMode, sBindModel_rDs);
				return;
			//선택한 문서가 EC 문서인 경우
			} else if (oParam === "CC02"){
				var sPath = this.selectedPaths;
				sEditMode = "create";
				var sPathString = JSON.stringify(sPath);
				sPathString = encodeURIComponent(sPathString);
				this.onPressDetail(sPathString, sPreView, sDetalView, sBindModel_hDs, sBindModel_iDs, sBindModel_hEn, sBindModel_iEn, sEditMode, sBindModel_rDs);
				return;
			}
		},
		onDialogClose: function (oEvent) {
			oEvent.getSource().getParent().close();
		},

		selectedPaths: "",

		//09.13 이연성 팝업 신규 버전 추가
		onTableItemSelectionChange: function (oEvent) {
			var oSmartTable, oTable, oButton, aSelectedItems;
			oButton = this.getView().byId("CC01PopupBtn");
			oSmartTable = this.byId("CC01PopupST");
			oTable = oSmartTable.getTable();
			aSelectedItems = oTable.getSelectedItems();

			// 선택된 아이템들의 sPath를 모읍니다.
			var aSelectedPaths = aSelectedItems.map(function (oItem) {
				return oItem.getBindingContext().getPath();
			});

			// '|' 로 구분하여 문자열로 만듭니다.
			this.selectedPaths = aSelectedPaths.join("|");

			console.log("Selected Paths:", this.selectedPaths);

			// Uuid 값들을 추출합니다.
			var aSelectedUuids = aSelectedPaths.map(function (sPath) {
				var match = sPath.match(/guid'(.+?)'/);
				return match ? match[1] : null;
			});

			// 관리 번호 + 참조 문서 기준
			var checkRow = oEvent.getSource().getSelectedItems();
			//참조 문서
			checkRowFv = checkRow[0].mAggregations.cells[0].mProperties.text;
			//관리 번호
			var checkRowFv2 = checkRow[0].mAggregations.cells[1].mProperties.text;
			var bAllRefSame = checkRow.every(function (item) {
				return item.mAggregations.cells[0].mProperties.text  === checkRowFv;
			});
			var bAllDocNumSame = checkRow.every(function (item) {
			  return item.mAggregations.cells[1].mProperties.text === checkRowFv2;
			});

			if (!bAllRefSame) {
				oButton.setEnabled(false);
				MessageBox.warning("참조 문서 유형이 다릅니다. 동일한 참조 문서 유형을 선택해 주세요.");
				oTable.removeSelections();
				this.selectedPaths = ""; // 선택된 경로를 초기화합니다.
			} else if (!bAllDocNumSame) {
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
			this.onPressDetail(sPathString,"부대비관리","EX03","asim13Service","asim14Service","YI_ASIM0130N|YI_ASIM0141N","YI_ASIM0140N","create","asim07Service");
	
		  },
		  onSearch: function (oEvent, oTableId) {
			this.onSmartSearch(oEvent);
		  },
		

	});


});