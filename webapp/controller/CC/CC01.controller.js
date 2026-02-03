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

				this._bDeemedVatCreating = false;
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

			var sPrimaryCclno = this._extractFieldValue(aSelectedRows[0], ["Cclno", "BelnrGr", "MblnrGr", "Belnr"]);

			if (!sPrimaryCclno) {
				MessageBox.error("선택한 행에서 통관문서번호를 확인할 수 없습니다.");
				return;
			}

			var bAllSameCclno = aSelectedRows.every(function (oRow) {
				return this._extractFieldValue(oRow, ["Cclno", "BelnrGr", "MblnrGr", "Belnr"]) === sPrimaryCclno;
			}.bind(this));

			if (!bAllSameCclno) {
				MessageBox.warning("선택한 행의 통관문서번호가 모두 동일해야 합니다.");
				return;
			}

			oView.setBusy(true);

			try {
				var aRawResults = await this._readDeemedVatData(sPrimaryCclno);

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

				this._sDeemedVatCclno = sPrimaryCclno;
				this._oDeemedVatFilter = new Filter("Cclno", FilterOperator.EQ, sPrimaryCclno);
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

			if (this._bDeemedVatCreating) {
				MessageBox.warning("의제매입세 생성 요청을 처리중입니다. 잠시만 기다려 주세요.");
				return;
			}

			//금액 비교 내부함수
			function validateData(data) {
			var RmwwrFees = parseFloat(data.RmwwrFees);
			var RmwwrFeesa = parseFloat(data.RmwwrFeesa);
			var Wmwst1Fees = parseFloat(data.Wmwst1Fees);
			var Wmwst1Feesa = parseFloat(data.Wmwst1Feesa);

			if (RmwwrFees > RmwwrFeesa) {
				return { valid: false, message: "선급전환공급가액이 선급공급가액을 초과합니다" };
			}
			if (Wmwst1Fees > Wmwst1Feesa) {
				return { valid: false, message: "선급전환세액이 선금세액을 초과합니다." };
			}
				return { valid: true, message: "선급전환문서를 생성하시겠습니까?" };
			};

		

			var self = this;
			var oSmartTable = sap.ui.core.Fragment.byId(
			this.getView().getId(),
			"deemedVatSmartTable"
		);
			var oTable = oSmartTable.getTable();
			var oIndices = oTable.getSelectedIndices();
			var aValidObjects = [];
			var bAllValid = true;
			var sErrorMessage = "";
		
			// 선택된 모든 행에 대해 유효성 검사 수행
			for (var i = 0; i < oIndices.length; i++) {
				var oObject = oTable.getRows()[oIndices[i]].getBindingContext().getObject();
				var validationResult = validateData(oObject);
				if (!validationResult.valid) {
					// 하나라도 유효하지 않은 경우
					bAllValid = false;
					sErrorMessage = validationResult.message;
					break;
				} else {
					aValidObjects.push(oObject);
				}
			}
		

			var oRowData = aValidObjects[0];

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
			var sCclno = oRowData.Cclno;
			var sBleno = oRowData.Bleno;
			var sDecno = oRowData.Decno;
			var sWaersk = oRowData.Waersk;
			var sVlgb = oRowData.Vlgb;
			var nCcamtk = oRowData.Ccamtk;
			var nVlamt = oRowData.Vlamt;
			var sVlgb = oRowData.Vlgb;
			var sBupla = oRowData.Bupla;
			var sVlgb = sVlgb;
			var aParameters = {
				Reqmu: sReqmu,
				Cclno: sCclno,
				Bleno: sBleno,
				Decno: sDecno,
				Waersk: sWaersk,
				Ccamtk: nCcamtk,
				Vlamt: nVlamt,
				Vlgb: sVlgb,
				Bupla: sBupla
			};

			console.log(aParameters);	
			
			//다이얼로그 BUSY TRUE
			var oDialog = sap.ui.getCore().byId('application-IM-MAIN-component---CC01--deemedVatDialog');
			if (!oDialog) {
				MessageBox.error("의제매입세 생성 팝업을 찾을 수 없습니다.");
				return;
			}

			this._bDeemedVatCreating = true;
			oDialog.setBusy(true);

			//의제매입세 액션 호출 odata callFunction
			var oExModel = this.getOwnerComponent().getModel('asim13Service');
			try {
				oExModel.callFunction("/createDeemedVat", {
					method: "POST", 
					urlParameters: aParameters,
					success: function (oData) {
						//생성이 완료되면 생성완료 메시지 및 생성 완료된 부대비번호 표시
						self._bDeemedVatCreating = false;
						oDialog.setBusy(false);
						MessageBox.information("의제매입세 생성이 완료되었습니다. 부대비번호: " + oData.Feeno, {
							onClose: function () {
								oDialog.close();
							}
						});
					},
					error: function (oError) {
						console.log(oError);
						self._bDeemedVatCreating = false;
						oDialog.setBusy(false);
						MessageBox.error("의제매입세 생성에 실패하였습니다.");
					}
				});
			} catch (oError) {
				self._bDeemedVatCreating = false;
				oDialog.setBusy(false);
				MessageBox.error("의제매입세 생성 요청을 처리하지 못했습니다.");
				console.error(oError);
			}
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

			var oModel = this.getOwnerComponent().getModel("asim07Service");
			oSmartTable.setModel(oModel);

			var oInnerTable = oSmartTable.getTable();
			if (oInnerTable) {
				// oInnerTable.removeSelections();
			}

			oSmartTable.rebindTable();
		},

		onDeemedVatDialogAfterClose: function () {
			this._oDeemedVatFilter = null;
			this._oSelectedDeemedVatContext = null;
			this._sDeemedVatCclno = null;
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

		onDeemedVatSelectionChange: function (e) {
			var check = false; 
	
			if (e.getSource().getSelectedIndices().length > 0) {
				check = true; 
			}

			//부대비 생성여부가 O 인 경우에는 버튼 비활성화
			// 테이블은 UI 테이블
			var oTable = e.getSource()
			//e 이벤트 파라미터를 통해 선택한 행 데이터만 가져오기
			var aItems = e.getSource().getSelectedIndices(); //행 인덱스
			// 선택한 행들의 인덱스를 for문을 돌며 값 체크
			for (var i = 0; i < aItems.length; i++) {
				var oItem = oTable.getContextByIndex(aItems[i]);
				if (oItem.getObject().Vlgb === "O") {
					check = false;
					break;
				} 
			}
			console.log(check);
			this._toggleDeemedVatCreate(check);
		},

		// onDeemedVatUpdateFinished: function (oEvent) {
		// 	var oTable = oEvent.getSource(),
		// 		aItems = oTable.getItems();
		  
		// 	// 1) 생성 가능 여부 판단 (기존 로직 유지)
		// 	if (!aItems.length) {
		// 	  this._toggleDeemedVatCreate(false);
		// 	  MessageBox.error("생성 가능한 의제매입세 정보가 없습니다.");
		// 	  oTable.getParent().close();
		// 	  return;
		// 	}
		  
		// 	// === 헬퍼: 컨트롤에서 대표 바인딩 경로 추출 ===
		// 	function getPrimaryBindingPath(oCtrl) {
		// 	  if (!oCtrl || !oCtrl.getBindingInfo) return null;
		// 	  // UI5에서 값/선택 등에 주로 쓰는 속성 후보
		// 	  var aProps = [
		// 		"value", "text", "selectedKey", "dateValue",
		// 		"selected", "checked", "url", "src", "selectedIndex"
		// 	  ];
		// 	  for (var i = 0; i < aProps.length; i++) {
		// 		var bi = oCtrl.getBindingInfo(aProps[i]);
		// 		if (bi && bi.parts && bi.parts[0] && bi.parts[0].path) {
		// 		  return bi.parts[0].path; // 첫 파트만으로도 충분
		// 		}
		// 	  }
		// 	  return null;
		// 	}
		  
		// 	// === 헬퍼: 편집 가능/불가 적용 (컨트롤 트리 재귀 적용) ===
		// 	function applyEditability(oCtrl, bEditable) {
		// 	  if (!oCtrl) return;
		  
		// 	  // 1) 현재 컨트롤에 적용
		// 	  if (oCtrl.setEditable) oCtrl.setEditable(!!bEditable);
		// 	  if (oCtrl.setEnabled)  oCtrl.setEnabled(!!bEditable);
		// 	  if (!bEditable && oCtrl.setShowValueHelp) oCtrl.setShowValueHelp(false); // valueHelp 차단(옵션)
		  
		// 	  // 2) 하위 Aggregation 모두 순회
		// 	  var mAgg = oCtrl.getMetadata && oCtrl.getMetadata().getAllAggregations && oCtrl.getMetadata().getAllAggregations();
		// 	  if (!mAgg) return;
		  
		// 	  Object.keys(mAgg).forEach(function (sAggName) {
		// 		var v = oCtrl.getAggregation && oCtrl.getAggregation(sAggName);
		// 		if (!v) return;
		// 		if (Array.isArray(v)) {
		// 		  v.forEach(function (child) { applyEditability(child, bEditable); });
		// 		} else if (v instanceof sap.ui.core.Control) {
		// 		  applyEditability(v, bEditable);
		// 		}
		// 	  });
		// 	}
		  
		// 	// 3) 모든 셀 순회: 바인딩 경로가 'Vlamt'인 셀만 편집 가능
		// 	var that = this;
		// 	aItems.forEach(function (oItem) {
		// 	  var oContext = oItem.getBindingContext();
		// 	  var sCurrency = oContext ? (oContext.getProperty("Waersk") || oContext.getProperty("Waers")) : null;
		// 	  var bIsKrw = sCurrency === "KRW";
		// 	  var aCells = oItem.getCells();
		// 	  aCells.forEach(function (oCell) {
		// 		var sPath = getPrimaryBindingPath(oCell);
		// 		var bIsVlamt = (sPath === "Vlamt");
		// 		var bIsCcamtk = (sPath === "Ccamtk");
		  
		// 		if (bIsKrw && (bIsVlamt || bIsCcamtk)) {
		// 		  that._applyKrwAmountFormatting(oCell);
		// 		}
		  
		// 		if (bIsVlamt) {
		// 		  // 오직 Vlamt만 편집 가능
		// 		  applyEditability(oCell, true);
		// 		} else {
		// 		  // 나머지 전부 읽기 전용
		// 		  applyEditability(oCell, false);
		// 		}
		// 	  });
		// 	});
		  
		// 	// 4) 기존 선택/컨텍스트 세팅 유지 (기존 로직)
		// 	var oFirstItem = aItems[0];
		// 	if (oFirstItem) {
		// 	  oTable.setSelectedItem(oFirstItem);
		// 	  this._oSelectedDeemedVatContext = oFirstItem.getBindingContext();
		// 	  this._toggleDeemedVatCreate(true);
		// 	}
		// },
		  
		  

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

		_readDeemedVatData: function (sCclno) {
			var oModel = this.getOwnerComponent().getModel("asim07Service");

			if (!oModel) {
				return Promise.reject(new Error("asim07Service 모델을 찾을 수 없습니다."));
			}

			var aFilters = [new Filter("Cclno", FilterOperator.EQ, sCclno)];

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
					sCclno = that._extractFieldValue(oItem, ["Cclno", "BelnrGr", "MblnrGr", "Belnr"]),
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
					Cclno: sCclno || "",
					Blino: sBlino || "",
					Decno: sDecno || "",
					Waers: sWaers || "",
					TaxBaseKrw: nTaxBase,
					DeemedVatAmount: nVatAmt,
					Vlgb: oItem.Vlgb || "",
					Bupla: "",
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

		onPreConvSmartTableInit: function (oEvent) {
			var self = this;
			var oModel = self.getOwnerComponent().getModel("asim07Service");
			// var oModel = self.getView().getModel('to_Item');
			var oTable = oEvent.getSource().getTable();
			var aColumns = oTable.getColumns();
			oTable.setModel(oModel);
			var aFieldsToCheck = [ "Vlamt", "Bupla" ]
			aColumns.forEach(function(oColumn) {
			  var oTemplate = oColumn.getTemplate();
			  if (oTemplate instanceof sap.ui.comp.smartfield.SmartField) {
				var sPath = oTemplate.data().configdata.configdata.path
				if (aFieldsToCheck.includes(sPath)) {
				  oTemplate.setEditable(true);
				  oTemplate.setContextEditable(true);
				}
			  }
			});
		  
	
			oTable.attachRowsUpdated(this.onRowsUpdated, this);
		},

		onRowsUpdated: function(oEvent) {
			var oTable = oEvent.getSource();
			var aFieldsToCheck = ["Vlamt", "Bupla"];
	
			var aRows = oTable.getRows();
	
			aRows.forEach(function (oRow) {
			  oRow.getCells().forEach(function (oCell) {
				var sAriaLabel = oCell.getAriaLabelledBy();
				var matches = /-(\w+)$/.exec(sAriaLabel);
				if (matches && aFieldsToCheck.includes(matches[1])) {
				  var oInputControl;
				  if (!oCell.getEditable()) {
					oCell.setEditable(true);
					oCell.setContextEditable(true);
				  }
				}
			  });
			});
		   
			var aColumns = oTable.getColumns();
			aColumns.forEach(function(oColumn) {
			  var oTemplate = oColumn.getTemplate();
			  if (oTemplate instanceof sap.ui.comp.smartfield.SmartField) {
				var sPath = oTemplate.getBindingPath('value');
				if (aFieldsToCheck.includes(sPath)) {
				  oTemplate.setEditable(true);
				  oTemplate.setContextEditable(true);
				}
			  }
			});
		},

		

		// 신라SG 과세표준전표 2026.01.22
		// 과표전이 없는 통관 문서는 입고 문서 생성 불가

		//과세표준전표 메뉴
		// onPressMenu: function() {
		// 	var oView = this.getView(),
		// 	oButton = oView.byId("createTaxBaseDocBtn");

		// 	if (!this._oMenuFragment) {
		// 		this._oMenuFragment = Fragment.load({
		// 			id: oView.getId(),
		// 			name: "asim.view.CC.Fragments.CC01Menu",
		// 			controller: this
		// 		}).then(function(oMenu) {
		// 			oMenu.openBy(oButton);
		// 			this._oMenuFragment = oMenu;
		// 			return this._oMenuFragment;
		// 		}.bind(this));
		// 	} else {
		// 		this._oMenuFragment.openBy(oButton);
		// 	}
		// },

		// onPressCancelTaxBaseDoc: function (params) {
		// 	var oSmartTable = this.byId("smartTable");
        //     var oTable = oSmartTable.getTable();
        //     var aSelectedIndices = oTable.getSelectedIndices();
		// 	var oView = this.getView();

        //     if (aSelectedIndices.length === 0) {
        //         MessageBox.warning("과세표준전표를 취소할 문서를 선택해주세요.");
        //         return;
        //     }
        //     if (aSelectedIndices.length > 1) {
        //         MessageBox.warning("과세표준전표는 다중 선택이 불가능합니다.");
        //         return;
        //     }

        //     var iSelectedIndex = aSelectedIndices[0];
        //     var oContext = oTable.getContextByIndex(iSelectedIndex);

        //     if (!oContext) {
        //         MessageBox.error("선택된 데이터의 정보를 읽을 수 없습니다.");
        //         return;
        //     }

		// 	var oData = oContext.getObject();
        //     var sUuid = oData.Uuid; // UUID 값 추출

		// 	MessageBox.confirm("과세표준전표를 취소하시겠습니까?", {
        //         title: "확인",
        //         actions: [MessageBox.Action.OK, MessageBox.Action.CANCEL],
        //         emphasizedAction: MessageBox.Action.OK,
        //         onClose: function (sAction) {
        //             if (sAction === MessageBox.Action.OK) {
        //                 this._callCancelTaxBaseDocAction(sUuid, oSmartTable);
        //             }
        //         }.bind(this)
        //     });
		// },


		// onPressOpenTaxBaseDialog: function (sPath, sKey) {
        //     var oSmartTable = this.byId("smartTable");
        //     var oTable = oSmartTable.getTable();
        //     var aSelectedIndices = oTable.getSelectedIndices();
		// 	var oView = this.getView();

        //     if (aSelectedIndices.length === 0) {
        //         MessageBox.warning("과세표준전표를 생성할 문서를 선택해주세요.");
        //         return;
        //     }
        //     if (aSelectedIndices.length > 1) {
        //         MessageBox.warning("과세표준전표는 다중 선택이 불가능합니다.");
        //         return;
        //     }

        //     var iSelectedIndex = aSelectedIndices[0];
        //     var oContext = oTable.getContextByIndex(iSelectedIndex);

        //     if (!oContext) {
        //         MessageBox.error("선택된 데이터의 정보를 읽을 수 없습니다.");
        //         return;
        //     }

        //     var oData = oContext.getObject();
        //     var sUuid = oData.Uuid; // UUID 값 추출
		// 	var oModel = this.getOwnerComponent().getModel('asim05Service');
        //     var oFragmentPath = "asim.view.CC.Fragments.CC01TaxBasePopup";
        //     var oDialog = sap.ui.xmlfragment(this.getView().getId(), oFragmentPath, this);
			
		// 	oView.addDependent(oDialog);
		// 	oDialog.setModel(oModel);
            
        //     var oTempContext = oModel.createEntry("/YI_ASIM0050N", {
		// 		properties: { Bupla: "" }
		// 	});
            
		// 	oDialog.setBindingContext(oTempContext);

        //     var oAdjustButton = sap.ui.core.Fragment.byId(this.getView().getId(), "CC01TaxBasePopupButton");
        //     var oDatePicker   = sap.ui.core.Fragment.byId(this.getView().getId(), "BudatPicker");
        //     var oSmartBupla   = sap.ui.core.Fragment.byId(this.getView().getId(), "SmartBupla"); // XML에 정의한 ID
            
        //     oAdjustButton.setEnabled(false); // 초기 비활성화

        //     var fnCheckValidation = function() {
        //         var sDateVal = oDatePicker.getDateValue();
        //         var sBuplaVal = oTempContext.getProperty("Bupla"); // 스마트 필드 값은 컨텍스트에서 조회

        //         // 둘 다 값이 존재해야 버튼 활성화
        //         if (sDateVal && sBuplaVal) {
        //             oAdjustButton.setEnabled(true);
        //         } else {
        //             oAdjustButton.setEnabled(false);
        //         }
        //     };

        //     // 날짜 변경 시 체크
        //     oDatePicker.attachChange(function(oEvent) {
        //         fnCheckValidation();
        //     });

        //     // 스마트 필드 변경 시 체크 (엔터 혹은 포커스 아웃 시 발생)
        //     oSmartBupla.attachChange(function(oEvent) {
        //         fnCheckValidation(); 
        //     });

        //     oAdjustButton.attachPress(function() {
        //         // 날짜 포맷팅
        //         var dateString = oDatePicker.getDateValue();
        //         var oDateFormat = sap.ui.core.format.DateFormat.getDateInstance({ pattern: "yyyy-MM-dd" }); // 패턴 명시 권장
        //         var selectedDate = oDateFormat.format(dateString);
                
        //         // 사업장 값 가져오기
        //         var sSelectedBupla = oTempContext.getProperty("Bupla");

        //         this.onPressCreateTaxBaseDoc(sUuid, sSelectedBupla, selectedDate);
                
        //         oDialog.close();
        //     }.bind(this));


        //     oDialog.attachAfterClose(function() {
        //         if (oTempContext) {
        //             oModel.deleteCreatedEntry(oTempContext);
        //         }
        //         oDialog.destroy();
        //     }.bind(this));

        //     oDialog.open();
        // },

        // onDialogClose: function (oEvent) {
        //     oEvent.getSource().getParent().close();
        //     this.getView().setBusy(false);
        // },


		// onPressCreateTaxBaseDoc: function (sUuid, sSelectedBupla, selectedDate) {
        //     MessageBox.confirm("과세표준전표를 생성하시겠습니까?", {
        //         title: "확인",
        //         actions: [MessageBox.Action.OK, MessageBox.Action.CANCEL],
        //         emphasizedAction: MessageBox.Action.OK,
        //         onClose: function (sAction) {
        //             if (sAction === MessageBox.Action.OK) {
        //                 this._callCreateTaxBaseDocAction(sUuid, sSelectedBupla, selectedDate);
        //             }
        //         }.bind(this)
        //     });
        // },

        // /**
        //  * Function Import 호출 (비공개 헬퍼 함수)
        //  */
        // _callCreateTaxBaseDocAction: function (sUuid, sBupla, sDate) {
		// 	var oSmartTable = this.byId("smartTable");
        //     var oModel = this.getOwnerComponent().getModel("asim07Service");
        //     var that = this; 

        //     this.getView().setBusy(true);

        //     oModel.callFunction("/CreateTaxBaseDocument", {
        //         method: "POST",
        //         urlParameters: {
        //             "Uuid": sUuid,
		// 			"Budat": sDate,
		// 			"Bupla": sBupla
        //         },
        //         success: function (oData, response) {
        //             that.getView().setBusy(false);

        //             var sSuccessMsg = "과세표준전표가 성공적으로 생성되었습니다."; // 기본값

        //             // 'sap-message' 헤더 확인
        //             if (response.headers["sap-message"]) {
        //                 try {
        //                     // 헤더는 JSON String 형태이므로 파싱 필요
        //                     var oMsgData = JSON.parse(response.headers["sap-message"]);
                            
        //                     // 백엔드에서 new_message_with_text로 보낸 텍스트 가져오기
        //                     if (oMsgData.message) {
        //                         sSuccessMsg = oMsgData.message;
        //                     }
        //                 } catch (e) {
        //                     console.error("SAP 메시지 파싱 에러", e);
        //                 }
        //             }

        //             // 백엔드 메시지로 MessageBox 출력
        //             MessageBox.success(sSuccessMsg);

        //             if (oSmartTable) {
        //                 oSmartTable.rebindTable();
        //             }
        //         },
        //         error: function (oError) {
        //             that.getView().setBusy(false);

        //             var sMsg = "전표 생성 중 오류가 발생했습니다.";
        //             try {
        //                 // 에러 응답 파싱
        //                 var oErrResponse = JSON.parse(oError.responseText);
                        
        //                 // OData V2 에러 구조에서 메시지 추출
        //                 if (oErrResponse.error && oErrResponse.error.message) {
        //                     sMsg = oErrResponse.error.message.value;
        //                 }
        //             } catch (e) {
        //                 console.error("SAP 메시지 파싱 에러", e);
        //             }
                    
        //             MessageBox.error(sMsg);
        //         }
        //     });
        // },


		// // 과세표준전표 취소
		// _callCancelTaxBaseDocAction : function (sUuid, oSmartTable) {
        //     var oModel = this.getOwnerComponent().getModel("asim07Service");
        //     var that = this; 

        //     this.getView().setBusy(true);

        //     oModel.callFunction("/CancelTaxBaseDocument", {
        //         method: "POST",
        //         urlParameters: {
        //             "Uuid": sUuid
        //         },
        //         success: function (oData, response) {
        //             that.getView().setBusy(false);

        //             var sSuccessMsg = "과세표준전표가 성공적으로 취소되었습니다."; // 기본값

        //             // 'sap-message' 헤더 확인
        //             if (response.headers["sap-message"]) {
        //                 try {
        //                     // 헤더는 JSON String 형태이므로 파싱 필요
        //                     var oMsgData = JSON.parse(response.headers["sap-message"]);
                            
        //                     // 백엔드에서 new_message_with_text로 보낸 텍스트 가져오기
        //                     if (oMsgData.message) {
        //                         sSuccessMsg = oMsgData.message;
        //                     }
        //                 } catch (e) {
        //                     console.error("SAP 메시지 파싱 에러", e);
        //                 }
        //             }

        //             // 백엔드 메시지로 MessageBox 출력
        //             MessageBox.success(sSuccessMsg);

        //             if (oSmartTable) {
        //                 oSmartTable.rebindTable();
        //             }
        //         },
        //         error: function (oError) {
        //             that.getView().setBusy(false);

        //             var sMsg = "전표 취소 중 오류가 발생했습니다.";
        //             try {
        //                 // 에러 응답 파싱
        //                 var oErrResponse = JSON.parse(oError.responseText);
                        
        //                 // OData V2 에러 구조에서 메시지 추출
        //                 if (oErrResponse.error && oErrResponse.error.message) {
        //                     sMsg = oErrResponse.error.message.value;
        //                 }
        //             } catch (e) {
        //                 console.error("SAP 메시지 파싱 에러", e);
        //             }
                    
        //             MessageBox.error(sMsg);
        //         }
        //     });

		// },





		onSearch: function (oEvent, oTableId) {
			this.onSmartSearch(oEvent, oTableId);
		},
		

	});


});

