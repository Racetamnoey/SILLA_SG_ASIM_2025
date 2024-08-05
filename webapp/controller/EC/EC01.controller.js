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
	var sPreView = "통관예정"
	, sDetalView = "EC01"
	, sBindModel_hDs = "asim19Service"
	, sBindModel_iDs = "asim20Service"
	, sBindModel_hEn = "YI_ASIM0190N|YI_ASIM0201N"
	, sBindModel_iEn = "YI_ASIM0200N"
	, sEditMode
	//참조 생성 모델
	, sBindModel_rDs = "EC01PopupService";

	return BaseController.extend("asim.controller.EC.EC01", {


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
			oView = self.getView(),
			oTable =  oView.byId("smartTable");
			oTable.getModel().refresh(true);
			this._roleCheck();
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

		onPressCreate: function (oEvent, oParam) {
			this.createAndOpenDialog("asim.view.EC.Fragments.EC01Popup", "EC01PopupService");

		},
		onCreate: function (oEvent, oParam) {
			//참조 생성을 통해서 넘어온 경우 === 파라미터 값을 통해 구분 / EC는 참조생성만 존재
			if (oParam === "EC") {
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
			oButton = this.getView().byId("EC01PopupBtn");
			oSmartTable = this.byId("EC01PopupST");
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

			// 첫 번째 Uuid 값으로 모든 Uuid 값을 확인합니다.
			/*
			var sFirstUuid = aSelectedUuids[0];
			var bAllUuidsSame = aSelectedUuids.every(function (sUuid) {
				return sUuid === sFirstUuid;
			});
			*/

			// 관리 번호기준 
			var checkRow = oEvent.getSource().getSelectedItems();
			var checkRowFv = checkRow[0].mAggregations.cells[0].mProperties.text;
			var bAllUuidsSame = checkRow.every(function (item) {
			  return item.mAggregations.cells[0].mProperties.text === checkRowFv;
			});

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
		onSearch: function (oEvent, oTableId) {
			this.onSmartSearch(oEvent, oTableId);
		},

	});


});
