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
		"sap/ui/export/Spreadsheet",  // 추가
		"sap/ui/export/library"       // 추가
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
		MenuItem,
		Spreadsheet,
		exportLibrary
	) {
		"use strict";
		var EdmType = exportLibrary.EdmType;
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
				this.onInitSmartTableModel(sBindModel_hDs, sBindModel_hEn.split("|")[0]);

				var oRouter = this.getRouter();
				oRouter.attachRouteMatched(this._onRouteMatched, this);
			},

			_onRouteMatched: function (oEvent) {
				// this._roleCheck();
			},

			onPressLog: function () {
				this.logViewOpenDialog();
			},

			onDialogClose: function (oEvent) {
				oEvent.getSource().getParent().close();
			},

			onInitTable: function (oEvent) {
				var oTable = oEvent.getSource().getTable()
				oTable.setNumberOfExpandedLevels(3)
			},
			/**
			 * Excel Export - 데이터를 직접 추출하는 방식
			 */
			onExcelExport: function () {
				var oSmartTable = this.byId("smartTable");
				var oTable = oSmartTable.getTable();

				if (!oTable) {
					MessageToast.show("테이블을 찾을 수 없습니다.");
					return;
				}

				// 테이블 바인딩에서 데이터 가져오기
				this._extractAndExportData(oTable);
			},

			/**
			 * 데이터 추출 및 Export 실행
			 */
			_extractAndExportData: function (oTable) {
				var oBinding = oTable.getBinding("rows");

				if (!oBinding) {
					MessageToast.show("데이터가 없습니다.");
					return;
				}

				// 모든 데이터 컨텍스트 가져오기
				var iLength = oBinding.getLength();
				var aContexts = oBinding.getContexts(0, iLength);

				// 데이터 배열 생성
				var aExportData = [];
				var oGroupTotals = {};
				var oGrandTotal = {};

				// 각 행의 데이터 처리
				aContexts.forEach(function (oContext, index) {
					var oData = oContext.getObject();
					var oExportRow = {};

					// 모든 필드 복사
					for (var sKey in oData) {
						if (oData.hasOwnProperty(sKey) && !sKey.startsWith("__")) {
							oExportRow[sKey] = oData[sKey];
						}
					}

					// 계층 레벨 정보 추가 (AnalyticalTable의 경우)
					var oNodeState = oTable.getNodeState ? oTable.getNodeState(oContext) : null;
					if (oNodeState) {
						oExportRow.__hierarchyLevel = oNodeState.level || 0;
						oExportRow.__expanded = oNodeState.expanded || false;
						oExportRow.__isTotal = oNodeState.isTotal || false;
					}

					aExportData.push(oExportRow);

					// 그룹별 소계 계산
					this._calculateSubtotals(oData, oGroupTotals, oGrandTotal);

				}.bind(this));

				// Export 설정 생성 (데이터 포함)
				var oExportSettings = this._createExportSettingsWithData(oTable, aExportData);

				// Export 실행
				this._executeExport(oExportSettings);
			},

			/**
			 * 데이터를 포함한 Export 설정 생성
			 */
			_createExportSettingsWithData: function (oTable, aData) {
				var aColumns = this._createDetailedColumnConfig(oTable);

				return {
					workbook: {
						columns: aColumns,
						hierarchyLevel: true,
						context: {
							sheetName: "수입원가현황",
							application: "ASIM System",
							version: "1.0.0",
							title: "수입원가현황",
							modifiedBy: "Export User",
							metaSheetName: "정보"
						}
					},
					// dataSource를 직접 데이터 배열로 설정
					dataSource: aData,
					fileName: "수입원가현황_" + new Date().toISOString().slice(0, 10).replace(/-/g, '') + ".xlsx",
					worker: false  // 직접 데이터 사용시 worker false
				};
			},

			/**
			 * 상세 컬럼 설정 생성
			 */
			_createDetailedColumnConfig: function (oTable) {
				var aColumns = [];
				var oColumns = oTable.getColumns();

				// 미리 정의된 필드 매핑 (실제 엔티티 필드명에 맞게 수정)
				var oFieldMapping = {
					"Reqmu": { label: "관리번호", type: EdmType.String, hierarchyLevel: 0 },
					"Ebeln": { label: "구매문서번호", type: EdmType.String, hierarchyLevel: 1 },
					"Ebelp": { label: "구매문서품목", type: EdmType.String, hierarchyLevel: 2 },
					"Lifnr": { label: "공급업체", type: EdmType.String },
					"Matnr": { label: "자재번호", type: EdmType.String },
					"Maktx": { label: "자재내역", type: EdmType.String },
					"Menge": { label: "수량", type: EdmType.Number, scale: 3, delimiter: true },
					"Meins": { label: "단위", type: EdmType.String },
					"Netpr": { label: "단가", type: EdmType.Number, scale: 2, delimiter: true },
					"Netwr": { label: "금액", type: EdmType.Number, scale: 2, delimiter: true },
					"Waers": { label: "통화", type: EdmType.String },
					"Bedat": { label: "구매일자", type: EdmType.Date },
					"Bldat": { label: "B/L일자", type: EdmType.Date },
					"Zfbdt": { label: "결제일", type: EdmType.Date }
				};

				oColumns.forEach(function (oColumn) {
					if (!oColumn.getVisible()) return;

					var oTemplate = oColumn.getTemplate();
					var sProperty = "";
					var oLabel = oColumn.getLabel();
					var sLabel = oLabel ? oLabel.getText() : "";

					// 속성 가져오기
					if (oTemplate) {
						if (oTemplate.getBinding("text")) {
							sProperty = oTemplate.getBinding("text").getPath();
						} else if (oTemplate.getBinding("value")) {
							sProperty = oTemplate.getBinding("value").getPath();
						}
					}

					if (!sProperty) {
						sProperty = oColumn.getSortProperty() || oColumn.getFilterProperty() || "";
					}

					// 매핑된 설정 사용 또는 기본 설정
					var oConfig = oFieldMapping[sProperty] || {};

					var oColumnConfig = {
						label: oConfig.label || sLabel || sProperty,
						property: sProperty,
						type: oConfig.type || EdmType.String,
						width: parseInt(oColumn.getWidth()) / 7 || 15,
						textAlign: oColumn.getHAlign() || "Begin"
					};

					// 추가 속성 설정
					if (oConfig.hierarchyLevel !== undefined) {
						oColumnConfig.hierarchyLevel = oConfig.hierarchyLevel;
					}
					if (oConfig.scale !== undefined) {
						oColumnConfig.scale = oConfig.scale;
					}
					if (oConfig.delimiter !== undefined) {
						oColumnConfig.delimiter = oConfig.delimiter;
					}

					aColumns.push(oColumnConfig);
				});

				return aColumns;
			},

			/**
			 * Export 실행
			 */
			_executeExport: function (oSettings) {
				var oSheet = new Spreadsheet(oSettings);

				oSheet.build()
					.then(function () {
						MessageToast.show("Excel 내보내기가 완료되었습니다.");
					})
					.catch(function (oError) {
						MessageToast.show("내보내기 실패: " + oError.message);
						console.error("Export Error Details:", oError);
					})
					.finally(function () {
						oSheet.destroy();
					});
			},

			/**
			 * 소계 계산
			 */
			_calculateSubtotals: function (oData, oGroupTotals, oGrandTotal) {
				// 그룹 키 생성
				var sGroupKey = oData.Reqmu + "_" + oData.Ebeln;

				if (!oGroupTotals[sGroupKey]) {
					oGroupTotals[sGroupKey] = {
						count: 0,
						totalAmount: 0,
						totalQuantity: 0
					};
				}

				// 숫자 필드 합계
				if (oData.Netwr) {
					oGroupTotals[sGroupKey].totalAmount += parseFloat(oData.Netwr) || 0;
					oGrandTotal.totalAmount = (oGrandTotal.totalAmount || 0) + (parseFloat(oData.Netwr) || 0);
				}

				if (oData.Menge) {
					oGroupTotals[sGroupKey].totalQuantity += parseFloat(oData.Menge) || 0;
					oGrandTotal.totalQuantity = (oGrandTotal.totalQuantity || 0) + (parseFloat(oData.Menge) || 0);
				}

				oGroupTotals[sGroupKey].count++;
			},


		});
	}
);
