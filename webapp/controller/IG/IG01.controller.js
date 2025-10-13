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
	"sap/ui/model/odata/type/Decimal",
	"sap/m/MenuItem"
], function(
	BaseController, JSONModel, Filter, Sorter, FilterOperator, GroupHeaderListItem, Device, Fragment, Token, MessageBox, MessageToast, DecimalType, MenuItem
) {
	"use strict";

	/* 상세화면 변수세팅 */
	var sPreView = "수입입고"
	, sDetalView = "IG01"
	, sBindModel_hDs = "asim09Service"
	, sBindModel_iDs = "asim10Service"
	, sBindModel_hEn = "YI_ASIM0090N|YI_ASIM0101N"
	, sBindModel_iEn = "YI_ASIM0100N"
	, sEditMode
	//참조 생성 모델
	, sBindModel_rDs = "IG01PopupService";

	return BaseController.extend("asim.controller.IG.IG01", {


		onInit: function () {

            /**
            * 공통 : 업무영역별 smartTable을 사용하기 위한 model 선언
			* view 에서 entitySet 변경 필요
            */
			sBindModel_hEn.split("|")[0]
			this.onInitSmartTableModel(sBindModel_hDs, sBindModel_hEn.split("|")[0]);

			this._oDeemedVatFilter = null;
			this._oSelectedDeemedVatContext = null;
			this._sDeemedVatMblnr = null;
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
			this.createAndOpenDialog("asim.view.IG.Fragments.IG01Popup", "IG01PopupService");

		},
		onPressRefund: function () {
			this.selectedRefundPaths = "";
			this.createAndOpenDialog("asim.view.IG.Fragments.IG01RefundPopup", "asim09Service");
		},
		onCreate: function (oEvent, oParam) {
			//참조 생성을 통해서 넘어온 경우 === 파라미터 값을 통해 구분 / EC는 참조생성만 존재
			if (oParam === "IG01Popup") {	
				var sPath = this.selectedPaths;
				sEditMode = "create";
				var sPathString = JSON.stringify(sPath);
				sPathString = encodeURIComponent(sPathString);
				this.onPressDetail(sPathString, sPreView, sDetalView, sBindModel_hDs, sBindModel_iDs, sBindModel_hEn, sBindModel_iEn, sEditMode, sBindModel_rDs);
				return;
			} else if (oParam === "IG01RefundPopup") {
				var sRefundPath = this.selectedRefundPaths;
				sBindModel_hEn = "YI_ASIM0090N|YI_ASIM0101N"
				if (!sRefundPath) {
					MessageBox.warning("환급 참조 인보이스를 선택해 주세요.");
					return;
				}
				sEditMode = "create";
				var sRefundPathString = JSON.stringify(sRefundPath);
				sRefundPathString = encodeURIComponent(sRefundPathString);
				this.onPressDetail(sRefundPathString, sPreView, sDetalView, sBindModel_hDs, sBindModel_iDs, sBindModel_hEn, sBindModel_iEn, sEditMode, "asim09Service");
				return;
			}
		},
		onDialogClose: function (oEvent) {
			oEvent.getSource().getParent().close();
		},

		selectedPaths: "",
		selectedRefundPaths: "",

		//09.13 이연성 팝업 신규 버전 추가
		onTableItemSelectionChange: function (oEvent) {
			var oSmartTable, oTable, oButton, aSelectedItems;
			oButton = this.getView().byId("IG01PopupBtn");
			oSmartTable = this.byId("IG01PopupST");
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
			this.onPressDetail(sPathString,"부대비관리","EX04","asim13Service","asim14Service","YI_ASIM0130N|YI_ASIM0141N","YI_ASIM0140N","create","asim09Service");
	
		  },
		
		onPressDeemedVat: async function () {
			var oTable = this.byId("innerTable"),
				aSelectedIndices = oTable.getSelectedIndices(),
				oView = this.getView();

			if (!aSelectedIndices.length) {
				MessageBox.warning("의제매입세 처리를 위한 행을 선택해주세요.");
				return;
			}

			var aSelectedRows = aSelectedIndices.map(function (iIndex) {
				var oContext = oTable.getContextByIndex(iIndex);
				return oContext ? oContext.getObject() : null;
			}).filter(Boolean);

			if (!aSelectedRows.length) {
				MessageBox.warning("선택한 행의 데이터를 읽을 수 없습니다.");
				return;
			}

			var sPrimaryMblnr = this._extractFieldValue(aSelectedRows[0], ["Mblnr", "BelnrGr", "MblnrGr", "Belnr"]);

			if (!sPrimaryMblnr) {
				MessageBox.error("선택한 행에서 입고문서번호(MBLNR)를 확인할 수 없습니다.");
				return;
			}

			var bAllSameMblnr = aSelectedRows.every(function (oRow) {
				return this._extractFieldValue(oRow, ["Mblnr", "BelnrGr", "MblnrGr", "Belnr"]) === sPrimaryMblnr;
			}.bind(this));

			if (!bAllSameMblnr) {
				MessageBox.warning("선택한 행의 입고문서번호(MBLNR)가 모두 동일해야 합니다.");
				return;
			}

			oView.setBusy(true);

			try {
				var aRawResults = await this._readDeemedVatData(sPrimaryMblnr);

				if (!aRawResults.length) {
					MessageBox.error("생성 가능한 의제매입세 정보가 없습니다.");
					return;
				}

				// var bHasIssued = aRawResults.some(function (oRow) {
				// 	return (oRow.Vlgb || "").toUpperCase() === "O";
				// });

				// if (bHasIssued) {
				// 	MessageBox.error("이미 생성된 의제매입세 부대비가 있습니다.");
				// 	return;
				// }

				this._sDeemedVatMblnr = sPrimaryMblnr;
				this._oDeemedVatFilter = new Filter("Mblnr", FilterOperator.EQ, sPrimaryMblnr);
				this._oSelectedDeemedVatContext = null;

				var oDialog = await this._getDeemedVatDialog();
				oDialog.open();

			} catch (oError) {
				this._handleServiceError(oError, "의제매입세 정보를 조회하지 못했습니다.");
			} finally {
				oView.setBusy(false);
			}
		},

		onDeemedVatCreate: async function () {
			if (!this._oSelectedDeemedVatContext) {
				MessageBox.warning("생성할 의제매입세 행을 선택해주세요.");
				return;
			}

			var oRowData = this._oSelectedDeemedVatContext.getObject();

			if (!oRowData) {
				MessageBox.error("선택한 의제매입세 정보를 확인할 수 없습니다.");
				return;
			}

			//파라미터에 맞게 선택한 행 정보 가져오기 
			//<FunctionImport Name="createDeemedVat" ReturnType="cds_ysd_asim0130n.YI_ASIM0130NType" EntitySet="YI_ASIM0130N" m:HttpMethod="POST">
			/* <Parameter Name="Reqmu" Type="Edm.String" Mode="In" MaxLength="10"/>
			<Parameter Name="Mblnr" Type="Edm.String" Mode="In" MaxLength="10"/>
			<Parameter Name="Bleno" Type="Edm.String" Mode="In" MaxLength="10"/>
			<Parameter Name="Decno" Type="Edm.String" Mode="In" MaxLength="10"/>
			<Parameter Name="Waersk" Type="Edm.String" Mode="In" MaxLength="5"/>
			<Parameter Name="Ccamtk" Type="Edm.Decimal" Mode="In" Precision="20" Scale="2"/>
			<Parameter Name="Vlamt" Type="Edm.Decimal" Mode="In" Precision="20" Scale="2"/>
			<Parameter Name="Vlgb" Type="Edm.String" Mode="In" MaxLength="1"/> */

			var sReqmu = oRowData.Reqmu;
			var sMblnr = oRowData.Mblnr;
			var sBleno = oRowData.Bleno;
			var sDecno = oRowData.Decno;
			var sWaersk = oRowData.Waersk;
			var sVlgb = oRowData.Vlgb;
			var nCcamtk = oRowData.Ccamtk;
			var nVlamt = oRowData.Vlamt;
			var sVlgb = oRowData.Vlgb;
			var sVlgb = sVlgb;
			var aParameters = {
				Reqmu: sReqmu,
				Mblnr: sMblnr,
				Bleno: sBleno,
				Decno: sDecno,
				Waersk: sWaersk,
				Ccamtk: nCcamtk,
				Vlamt: nVlamt,
				Vlgb: sVlgb
			};

			console.log(aParameters);	
			

			//의제매입세 액션 호출 odata callFunction
			var oExModel = this.getOwnerComponent().getModel('asim13Service');
			oExModel.callFunction("/createDeemedVat", {
				method: "POST", 
				urlParameters: aParameters,
				success: function (oData) {

				},
				error: function (oError) {
					console.log(oError);
				}
			});
		},

		onDeemedVatDialogAfterOpen: function () {
			var oSmartTable = this.byId("deemedVatSmartTable"),
				oCreateBtn = this.byId("deemedVatCreateBtn");

			if (oCreateBtn) {
				oCreateBtn.setEnabled(false);
			}

			if (!oSmartTable) {
				return;
			}

			var oModel = this.getOwnerComponent().getModel("asim09Service");
			oSmartTable.setModel(oModel);

			var oInnerTable = oSmartTable.getTable();
			if (oInnerTable) {
				oInnerTable.removeSelections();
			}

			oSmartTable.rebindTable();
		},

		onDeemedVatDialogAfterClose: function () {
			this._oDeemedVatFilter = null;
			this._oSelectedDeemedVatContext = null;
			this._sDeemedVatMblnr = null;
		},

		onDeemedVatBeforeRebind: function (oEvent) {
			var oBindingParams = oEvent.getParameter("bindingParams");

			if (!oBindingParams) {
				return;
			}

			oBindingParams.filters = oBindingParams.filters || [];

			if (this._oDeemedVatFilter) {
				oBindingParams.filters.push(this._oDeemedVatFilter);
			}
		},

		onDeemedVatSelectionChange: function (oEvent) {
			var oTable = oEvent.getSource(),
				oSelectedItem = oTable.getSelectedItem();

			this._oSelectedDeemedVatContext = oSelectedItem ? oSelectedItem.getBindingContext() : null;
			this._toggleDeemedVatCreate(!!this._oSelectedDeemedVatContext);
		},

		onDeemedVatUpdateFinished: function (oEvent) {
			var oTable = oEvent.getSource(),
				aItems = oTable.getItems();
		  
			// 1) 생성 가능 여부 판단 (기존 로직 유지)
			if (!aItems.length) {
			  this._toggleDeemedVatCreate(false);
			  MessageBox.error("생성 가능한 의제매입세 정보가 없습니다.");
			  oTable.getParent().close();
			  return;
			}
		  
			// === 헬퍼: 컨트롤에서 대표 바인딩 경로 추출 ===
			function getPrimaryBindingPath(oCtrl) {
			  if (!oCtrl || !oCtrl.getBindingInfo) return null;
			  // UI5에서 값/선택 등에 주로 쓰는 속성 후보
			  var aProps = [
				"value", "text", "selectedKey", "dateValue",
				"selected", "checked", "url", "src", "selectedIndex"
			  ];
			  for (var i = 0; i < aProps.length; i++) {
				var bi = oCtrl.getBindingInfo(aProps[i]);
				if (bi && bi.parts && bi.parts[0] && bi.parts[0].path) {
				  return bi.parts[0].path; // 첫 파트만으로도 충분
				}
			  }
			  return null;
			}
		  
			// === 헬퍼: 편집 가능/불가 적용 (컨트롤 트리 재귀 적용) ===
			function applyEditability(oCtrl, bEditable) {
			  if (!oCtrl) return;
		  
			  // 1) 현재 컨트롤에 적용
			  if (oCtrl.setEditable) oCtrl.setEditable(!!bEditable);
			  if (oCtrl.setEnabled)  oCtrl.setEnabled(!!bEditable);
			  if (!bEditable && oCtrl.setShowValueHelp) oCtrl.setShowValueHelp(false); // valueHelp 차단(옵션)
		  
			  // 2) 하위 Aggregation 모두 순회
			  var mAgg = oCtrl.getMetadata && oCtrl.getMetadata().getAllAggregations && oCtrl.getMetadata().getAllAggregations();
			  if (!mAgg) return;
		  
			  Object.keys(mAgg).forEach(function (sAggName) {
				var v = oCtrl.getAggregation && oCtrl.getAggregation(sAggName);
				if (!v) return;
				if (Array.isArray(v)) {
				  v.forEach(function (child) { applyEditability(child, bEditable); });
				} else if (v instanceof sap.ui.core.Control) {
				  applyEditability(v, bEditable);
				}
			  });
			}
		  
			// 3) 모든 셀 순회: 바인딩 경로가 'Vlamt'인 셀만 편집 가능
			var that = this;
			aItems.forEach(function (oItem) {
			  var oContext = oItem.getBindingContext();
			  var sCurrency = oContext ? (oContext.getProperty("Waersk") || oContext.getProperty("Waers")) : null;
			  var bIsKrw = sCurrency === "KRW";
			  var aCells = oItem.getCells();
			  aCells.forEach(function (oCell) {
				var sPath = getPrimaryBindingPath(oCell);
				var bIsVlamt = (sPath === "Vlamt");
				var bIsCcamtk = (sPath === "Ccamtk");
		  
				if (bIsKrw && (bIsVlamt || bIsCcamtk)) {
				  that._applyKrwAmountFormatting(oCell);
				}
		  
				if (bIsVlamt) {
				  // 오직 Vlamt만 편집 가능
				  applyEditability(oCell, true);
				} else {
				  // 나머지 전부 읽기 전용
				  applyEditability(oCell, false);
				}
			  });
			});
		  
			// 4) 기존 선택/컨텍스트 세팅 유지 (기존 로직)
			var oFirstItem = aItems[0];
			if (oFirstItem) {
			  oTable.setSelectedItem(oFirstItem);
			  this._oSelectedDeemedVatContext = oFirstItem.getBindingContext();
			  this._toggleDeemedVatCreate(true);
			}
		},
		  
		  

		_toggleDeemedVatCreate: function (bEnabled) {
			var oButton = this.byId("deemedVatCreateBtn");
			if (oButton) {
				oButton.setEnabled(!!bEnabled);
			}
		},

		_getDeemedVatDialog: function () {
			if (!this._pDeemedVatDialog) {
				this._pDeemedVatDialog = Fragment.load({
					id: this.getView().getId(),
					name: "asim.view.IG.Fragments.IG01DeemedVatPopup",
					controller: this
				}).then(function (oDialog) {
					this.getView().addDependent(oDialog);
					return oDialog;
				}.bind(this));
			}

			return this._pDeemedVatDialog;
		},

		_readDeemedVatData: function (sMblnr) {
			var oModel = this.getOwnerComponent().getModel("asim09Service");

			if (!oModel) {
				return Promise.reject(new Error("asim09Service 모델을 찾을 수 없습니다."));
			}

			var aFilters = [new Filter("Mblnr", FilterOperator.EQ, sMblnr)];

			return new Promise(function (resolve, reject) {
				oModel.read("/YI_ASIM0103N", {
					filters: aFilters,
					success: function (oData) {
						resolve(oData && oData.results ? oData.results : []);
					},
					error: reject
				});
			});
		},

		_normalizeDeemedVatRows: function (aResults) {
			var that = this;

			return (aResults || []).map(function (oItem) {
				var sReqmu = that._extractFieldValue(oItem, ["Reqmu", "Mngno", "Reqno"]),
					sMblnr = that._extractFieldValue(oItem, ["Mblnr", "BelnrGr", "MblnrGr", "Belnr"]),
					sBlino = that._extractFieldValue(oItem, ["Blino", "Gbno", "Blno"]),
					sDecno = that._extractFieldValue(oItem, ["Decno", "Cclno", "CustomsNo"]),
					sWaers = that._extractFieldValue(oItem, ["Waers", "WaersFees", "Hwaer", "Currency"]),
					nTaxBase = that._coerceNumber(that._extractFieldValue(oItem, [
						"TaxBaseKrw",
						"TaxBase",
						"TotTaxBaseKrw",
						"TotTaxAmount",
						"TotalTaxAmount",
						"TotaxKrw",
						"TotTax"
					])),
					nVatAmt = that._coerceNumber(that._extractFieldValue(oItem, [
						"DeemedVatAmount",
						"VatAmount",
						"Vatamt",
						"VatAmt",
						"Wmwst1Fees",
						"Wmwst1",
						"DeemedVat"
					]));

				return {
					Reqmu: sReqmu || "",
					Mblnr: sMblnr || "",
					Blino: sBlino || "",
					Decno: sDecno || "",
					Waers: sWaers || "",
					TaxBaseKrw: nTaxBase,
					DeemedVatAmount: nVatAmt,
					Vlgb: oItem.Vlgb || "",
					__raw: oItem
				};
			});
		},

		_extractFieldValue: function (oSource, aCandidates) {
			if (!oSource || typeof oSource !== "object") {
				return "";
			}

			for (var i = 0; i < aCandidates.length; i++) {
				var sKey = aCandidates[i];
				if (Object.prototype.hasOwnProperty.call(oSource, sKey) && oSource[sKey] !== undefined && oSource[sKey] !== null && oSource[sKey] !== "") {
					return oSource[sKey];
				}
			}

			return "";
		},

		_coerceNumber: function (vValue) {
			if (vValue === undefined || vValue === null || vValue === "") {
				return 0;
			}

			if (typeof vValue === "number") {
				return vValue;
			}

			var sValue = String(vValue).replace(/[^0-9\-.]/g, ""),
				nParsed = Number(sValue);

			return isNaN(nParsed) ? 0 : nParsed;
		},

		_getKrwAmountType: function () {
			if (!this._oKrwAmountType) {
				this._oKrwAmountType = new DecimalType({
					minFractionDigits: 0,
					maxFractionDigits: 0,
					groupingEnabled: true
				}, {
					scale: 0
				});
			}

			return this._oKrwAmountType;
		},

		_applyKrwAmountFormatting: function (oControl) {
			if (!oControl || typeof oControl.getBinding !== "function") {
				return;
			}

			var oType = this._getKrwAmountType();
			var aProps = ["value", "text", "number"];

			for (var i = 0; i < aProps.length; i++) {
				var sProp = aProps[i];
				var oBinding = oControl.getBinding(sProp);

				if (oBinding && typeof oBinding.setType === "function") {
					if (!oBinding.getType || oBinding.getType() !== oType) {
						oBinding.setType(oType);
					}
					break;
				}
			}

			if (oControl.isA && oControl.isA("sap.ui.comp.smartfield.SmartField")) {
				var aInnerControls = oControl.getInnerControls ? oControl.getInnerControls() : null;
				if (Array.isArray(aInnerControls) && aInnerControls.length) {
					aInnerControls.forEach(function (oInnerControl) {
						this._applyKrwAmountFormatting(oInnerControl);
					}.bind(this));
				}
			}
		},

		_handleServiceError: function (oError, sFallbackMessage) {
			var sMessage = sFallbackMessage;

			try {
				var oResponse = oError && oError.responseText ? JSON.parse(oError.responseText) : null;
				if (oResponse && oResponse.error && oResponse.error.message && oResponse.error.message.value) {
					sMessage = oResponse.error.message.value;
				}
			} catch (e) {
				// ignore parsing error
			}

			MessageBox.error(sMessage);
		},

		  onSearch: function (oEvent, oTableId) {
			this.onSmartSearch(oEvent, oTableId);
		},

	});


});
