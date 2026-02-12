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
		onTableItemSelectionChange: async function (oEvent) {
			var oSmartTable, oTable, oButton, aSelectedItems;
			var bIsBlReference = false;
			oButton = this.getView().byId("IV01PopupBtn");
			oSmartTable = this.byId("IV01PopupST");
			if (oButton === undefined) {
				oButton = this.getView().byId("IV02PopupBtn");
				oSmartTable = this.byId("IV02PopupST");
				bIsBlReference = true;
			}
			if (!oSmartTable || !oButton) {
				return;
			}
			oTable = oSmartTable.getTable();
			aSelectedItems = oTable.getSelectedItems();

			if (!aSelectedItems.length) {
				this.selectedPaths = "";
				oButton.setEnabled(false);
				return;
			}

			var aSelectedPaths = aSelectedItems.map(function (oItem) {
				return oItem.getBindingContext().getPath();
			});

			this.selectedPaths = aSelectedPaths.join("|");

			var aSelectedUuids = aSelectedPaths.map(function (sPath) {
				var match = sPath.match(/guid'(.+?)'/);
				return match ? match[1] : null;
			});

			// bl 번호기준 
			var checkRow = oEvent.getSource().getSelectedItems();
			var checkRowFv = checkRow[0].mAggregations.cells[1].mProperties.text;
			var bAllUuidsSame = checkRow.every(function (item) {
			  return item.mAggregations.cells[1].mProperties.text === checkRowFv;
			});

			if (!bAllUuidsSame) {
				oButton.setEnabled(false);
				MessageBox.warning("참조 문서의 B/L 번호가 다릅니다. 동일한 B/L 번호를 참조 선택해 주세요.");
				oTable.removeSelections();
				this.selectedPaths = ""; 
				return;
			}

			if (this.selectedPaths.length === 0) {
				oButton.setEnabled(false);
				return;
			}

			if (bIsBlReference) {
				var oFirstRow = aSelectedItems[0].getBindingContext().getObject();
				var sReqmu = oFirstRow ? oFirstRow.Reqmu : "";

				try {
					var oCheckResult = await this._checkAdvanceTransfer(sReqmu);
					if (oCheckResult && oCheckResult.valid === false) {
						oButton.setEnabled(false);
						MessageBox.error(oCheckResult.message || "선급/선급전환 문서 확인 중 오류가 발생했습니다.");
						oTable.removeSelections();
						this.selectedPaths = "";
						return;
					}
				} catch (error) {
					console.error("Advance transfer validation failed:", error);
					oButton.setEnabled(false);
					MessageBox.error("선급/선급전환 문서 확인 중 오류가 발생했습니다.");
					oTable.removeSelections();
					this.selectedPaths = "";
					return;
				}
			}

			oButton.setEnabled(true);
		},

		_checkAdvanceTransfer : async function (pReqmu) {
			if (!pReqmu) {
				return { valid: true };
			}

			var codeFilters = [];
			var oExModel = this.getOwnerComponent().getModel('asim13Service');
			codeFilters.push(new Filter('Reqmu', FilterOperator.EQ, pReqmu));
			codeFilters.push(new Filter('Loekz', FilterOperator.EQ, ''));
			//선급조건 문서는 코드유형4 값이 H 또는 S
			codeFilters.push(new Filter({
				filters: [
					new Filter('Zvalu4', FilterOperator.EQ, 'H'),
					new Filter('Zvalu4', FilterOperator.EQ, 'S')
				],
				and: false
			}));

			var aExInfo = await this.readService(oExModel, '/YI_ASIM0130N', codeFilters);

			if (!Array.isArray(aExInfo) || aExInfo.length === 0) {
				return { valid: true };
			}

			// 선급/선급전환 문서 짝 확인 및 전기 여부 체크
			var mByZcdno = {};
			aExInfo.forEach(function (oItem) {
				if (!oItem || !oItem.Zcdno) {
					return;
				}
				if (!mByZcdno[oItem.Zcdno]) {
					mByZcdno[oItem.Zcdno] = [];
				}
				mByZcdno[oItem.Zcdno].push(oItem);
			});

			var aMissingCodes = [];
			var aUnposted = [];

			aExInfo.forEach(function (oItem) {
				if (!oItem) {
					return;
				}
				var bPosted = (oItem.Postgb === true);
				if (!bPosted) {
					aUnposted.push(oItem);
				}
				if (oItem.Zvalu5) {
					var aPair = mByZcdno[oItem.Zvalu5];
					if (!aPair || aPair.length === 0) {
						aMissingCodes.push(oItem.Zvalu5);
					}
				}
			});

			var aMessages = [];
			if (aMissingCodes.length > 0) {
				var aUniqueMissing = Array.from(new Set(aMissingCodes));
				var mAdvanceCodeText = await this._getAdvanceCodeTextMap();
				var aMissingNames = aUniqueMissing.map(function (sCode) {
					return mAdvanceCodeText[sCode] || sCode;
				});
				aMessages.push("선급/선급전환 문서 중 미생성 건이 존재합니다. 누락 코드: " + aMissingNames.join(", "));
			}
			if (aUnposted.length > 0) {
				aMessages.push("선급/선급전환 문서 중 미전기 건이 존재합니다. 전기 처리 후 진행해주세요.");
			}

			if (aMessages.length > 0) {
				return {
					valid: false,
					message: aMessages.join("\n")
				};
			}

			return { valid: true };
		},

		_getAdvanceCodeTextMap: async function () {
			if (this._advanceCodeTextMap) {
				return this._advanceCodeTextMap;
			}

			if (this._advanceCodeTextMapPromise) {
				return this._advanceCodeTextMapPromise;
			}

			var oCodeModel = this.getOwnerComponent().getModel("codeManage");
			var aCodeFilters = [];
			aCodeFilters.push(new Filter("Zcode", FilterOperator.EQ, "E02.ZCDNO"));
			aCodeFilters.push(new Filter("Zvalu4", FilterOperator.NE, ""));

			this._advanceCodeTextMapPromise = this.readService(oCodeModel, "/YI_ASIM0001N", aCodeFilters)
				.then(function (aCodes) {
					var mCodeMap = {};
					(aCodes || []).forEach(function (oCode) {
						if (!oCode || !oCode.Zcdno) {
							return;
						}
						mCodeMap[oCode.Zcdno] = oCode.Ztext || oCode.Zcdno;
					});
					this._advanceCodeTextMap = mCodeMap;
					return this._advanceCodeTextMap;
				}.bind(this))
				.catch(function () {
					this._advanceCodeTextMap = {};
					return this._advanceCodeTextMap;
				}.bind(this))
				.finally(function () {
					this._advanceCodeTextMapPromise = null;
				}.bind(this));

			return this._advanceCodeTextMapPromise;
		},

		onSearch: function (oEvent, oTableId) {
			this.onSmartSearch(oEvent, oTableId);
		},

		readService: function (service, entity, filters) {
            return new Promise((resolve, reject) => {
                service.read(entity, {
                    filters: filters,
                    success: function (response) {
                        resolve(response.results);
                    },
                    error: function (error) {
                        reject(error);
                    }
                });
            });
        }

	});
});
