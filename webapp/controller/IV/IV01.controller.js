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
], function (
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
	var sPreView = "IV관리"
		, sDetalView = "IV01"
		, sBindModel_hDs = "asim05Service"
		, sBindModel_iDs = "asim06Service"
		, sBindModel_hEn = "YI_ASIM0050N|YI_ASIM0061N"
		, sBindModel_iEn = "YI_ASIM0060N"
		, sEditMode
		//참조 생성 모델
		, sBindModel_rDs ;

	return BaseController.extend("asim.controller.IV.IV01", {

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
			// this._roleCheck();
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
			sBindModel_rDs = "IV01PopupService";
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
		onPressCreate: function () {
			var oView = this.getView(),
				oButton = oView.byId("createDocBtn");

			if (!this._oMenuFragment) {
				this._oMenuFragment = Fragment.load({
					id: oView.getId(),
					name: "asim.view.IV.Fragments.IV01Menu",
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
		popupCreate : function(pram) {
			this.createAndOpenDialog("asim.view.IV.Fragments.IV"+pram+"Popup", "IV"+pram+"PopupService");
			sBindModel_rDs = "IV"+pram+"PopupService";
			console.log("참조생성 모델 ===",sBindModel_rDs)
		},
		onPressRefund: function () {
			this.selectedRefundPaths = "";
			this.createAndOpenDialog("asim.view.IG.Fragments.IG01RefundPopup", "asim05Service");
		},

		onRefundTableSelectionChange: function (oEvent) {
			var oSmartTable = this.byId("IG01RefundST"),
				oButton = this.getView().byId("IG01RefundBtn");

			if (!oSmartTable) {
				return;
			}

			var oTable = oSmartTable.getTable(),
				aSelectedItems = oTable && oTable.getSelectedItems ? oTable.getSelectedItems() : [];

			this.selectedRefundPaths = aSelectedItems.length ? aSelectedItems[0].getBindingContext().getPath() : "";

			if (oButton) {
				oButton.setEnabled(!!this.selectedRefundPaths);
			}
		},
		
		onCreate: function (oEvent, oParam) {
			//참조 생성을 통해서 넘어온 경우 === 파라미터 값을 통해 구분 / IV는 참조생성의 경우가 여러건
			if (oParam === "IV01") { //B/L 참조
				var sPath = this.selectedPaths;
				sEditMode = "create";
				var sPathString = JSON.stringify(sPath);
				sPathString = encodeURIComponent(sPathString);
				this.onPressDetail(sPathString, sPreView, sDetalView, sBindModel_hDs, sBindModel_iDs, sBindModel_hEn, sBindModel_iEn, sEditMode, sBindModel_rDs);
				return;
			} else if (oParam === "IV02") { //수입계약참조
				var sPath = this.selectedPaths;
				sDetalView = oParam;
				sEditMode = "create";
				var sPathString = JSON.stringify(sPath);
				sPathString = encodeURIComponent(sPathString);
				this.onPressDetail(sPathString, sPreView, sDetalView, sBindModel_hDs, sBindModel_iDs, sBindModel_hEn, sBindModel_iEn, sEditMode, sBindModel_rDs);
				return;
			} else if (oParam === "IV03") { //환급
				var sRefundPath = this.selectedRefundPaths;
				sBindModel_hEn = "YI_ASIM0050N|YI_ASIM0061N"
				if (!sRefundPath) {
					MessageBox.warning("환급 참조 인보이스를 선택해 주세요.");
					return;
				}
				sEditMode = "create";
				var sRefundPathString = JSON.stringify(sRefundPath);
				sRefundPathString = encodeURIComponent(sRefundPathString);
				this.onPressDetail(sRefundPathString, sPreView, sDetalView, sBindModel_hDs, sBindModel_iDs, sBindModel_hEn, sBindModel_iEn, sEditMode, "asim05Service");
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
			oButton = this.getView().byId("IV01PopupBtn");
			oSmartTable = this.byId("IV01PopupST");
			if(oButton === undefined){
				oButton = this.getView().byId("IV02PopupBtn");
				oSmartTable = this.byId("IV02PopupST");
			}
			oTable = oSmartTable.getTable();
			aSelectedItems = oTable.getSelectedItems();

			// 선택된 아이템들 필요 정보를 모읍니다.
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

			// bl 번호기준 
			var checkRow = oEvent.getSource().getSelectedItems();
			var checkRowFv = checkRow[0].mAggregations.cells[1].mProperties.text;
			var bAllUuidsSame = checkRow.every(function (item) {
			  return item.mAggregations.cells[1].mProperties.text === checkRowFv;
			});

			if (!bAllUuidsSame) {
				// 분기처리: Uuid 값이 다른 항목이 선택되었습니다.
				oButton.setEnabled(false);
				MessageBox.warning("참조 문서의 B/L 번호가 다릅니다. 동일한 B/L 번호를 참조 선택해 주세요.");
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