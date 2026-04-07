sap.ui.define(
	[
	  "asim/controller/BaseController",
	  "sap/ui/model/odata/v2/ODataModel",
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
	  "asim/controller/MessageBoxUtil",
	  "sap/ui/model/xml/XMLModel"

	],
	function (
	  BaseController,
	  ODataModel,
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
	  MessageBoxUtil,
	  XMLModel
	) {
	  "use strict";
  
	  /* 상세화면 변수세팅 */
	  var sPreView = "부대비관리"
	  , sDetalView = "EX01"
	  , sBindModel_hDs = "asim13Service"
	  , sBindModel_iDs = "asim14Service"
	  , sBindModel_hEn = "YI_ASIM0130N|YI_ASIM0141N"
	  , sBindModel_iEn = "YI_ASIM0140N"
	  , sEditMode
		//참조 생성 모델
	  , sBindModel_rDs = 'EX00PopupService';
		
  
	  return BaseController.extend("asim.controller.EX.EX01", {
			onInit: function () {
				/**
				 * 공통 : 업무영역별 smartTable을 사용하기 위한 model 선언
				 * view 에서 entitySet 변경 필요
				 */
				sBindModel_hEn.split("|")[0]
				this.onInitSmartTableModel(sBindModel_hDs,sBindModel_hEn.split("|")[0]);

				// 반제 재설정 스탠다드 APP ODATA
				var sClearingDocServiceUrl = "/sap/opu/odata/sap/FIN_CLRG_RSET_SRV/";
				var oModel = new ODataModel(sClearingDocServiceUrl, {
					json: true,
					loadMetadataAsync: true
				});
	
				// 모델을 뷰에 설정
				this.getView().setModel(oModel, "clearingAPI");

				// 반제 재설정 스탠다드 APP ODATA
				// var stest = "/sap/opu/odata/sap/YY1_TAXREPORT/";
				// var oTest = new ODataModel(stest, {
				// 	json: true,
				// 	loadMetadataAsync: true
				// });

				// oTest.read('/A_PurchaseOrder', {
				// 	success : function (e) {
				// 		console.log(e)
				// 	},
				// 	error : function (e) {
				// 		console.log(e)
				// 	},
				// })

				// this.sendSOAPRequest();
		
				var oRouter = this.getRouter();
				oRouter.attachRouteMatched(this._onRouteMatched, this);
		},


		_onRouteMatched: function (oEvent) {
			var self = this,
			oView = self.getView(),
			oTable =  oView.byId("smartTable");
			oTable.getModel().refresh(true);
			oTable.setEnableAutoBinding(true);
			this._roleCheck();
		},
  
		onSearch: function (oEvent, oTableId) {
		//   this.onSmartSearch(oEvent);
		},
  
		setRowFeegb: function (oEvent) {
		  var sRowIndex = oEvent.getParameters().rowIndex;
		  var sRowData = this.getView().byId("smartTable")._getRowBinding().aLastContextData[sRowIndex];
		  eval(`sRowData = ${sRowData}`);
		  
		  if(sRowData.Feegb === "A"){
			sDetalView = "EX01";
		  }else if(sRowData.Feegb === "B"){
			sDetalView = "EX02";
	  	  }else if(sRowData.Feegb === "C"){
			sDetalView = "EX03";
		  }else if(sRowData.Feegb === "D"){
			sDetalView = "EX04";
		  } 
		},

		onPressCell: function (oEvent) {

			var sRowIndex = oEvent.getParameters().rowIndex;
			var sRowData = this.getView().byId("smartTable")._getRowBinding().aLastContextData[sRowIndex];
			eval(`sRowData = ${sRowData}`);
			if(sRowData){
				var sFeegb = sRowData.Feegb;
				
				if(sFeegb === "A"){
					sDetalView = "EX01";
				}else if(sFeegb === "B"){
					sDetalView = "EX02";
				}else if(sFeegb === "C"){
					sDetalView = "EX03";
				}else if(sFeegb === "D"){
					sDetalView = "EX04";
				} 

				var sPath = oEvent.getParameter("rowBindingContext").sPath;
				sPath = encodeURIComponent(sPath);
				sEditMode = "update";
				this.onPressDetail(sPath,sPreView,sDetalView,sBindModel_hDs,sBindModel_iDs,sBindModel_hEn,sBindModel_iEn,sEditMode,sBindModel_rDs);
			}
		},

		onPressLog: function () {
			this.logViewOpenDialog();
		},

		onPressItem: function (oEvent) {

		  var sFeegb = oEvent.getParameter('row').getBindingContext().getObject().Feegb;

		  if(sFeegb === "A"){
			sDetalView = "EX01";
		  }else if(sFeegb === "B"){
			sDetalView = "EX02";
			}else if(sFeegb === "C"){
			sDetalView = "EX03";
		  }else if(sFeegb === "D"){
			sDetalView = "EX04";
		  } 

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
		onPressCreate: function () {
          
			var oView = this.getView(),
				oButton = oView.byId("createDocBtn");

			if (!this._oMenuFragment) {
				this._oMenuFragment = Fragment.load({
					id: oView.getId(),
					name: "asim.view.EX.Fragments.EX01Menu",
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

		onPressExcelCreate: function (){
			//route 
			this.getOwnerComponent().getRouter().navTo("EX02");

		},
		
		popupCreate : function(pram) {
			sDetalView = "EX"+pram;
			this.createAndOpenDialog("asim.view.EX.Fragments.EX"+pram+"Popup", sBindModel_rDs);
			console.log("참조생성 모델 ===",sBindModel_rDs)
		},

		onCreate: function (oEvent, oParam) {
			var sPath = this.selectedPaths;
			sEditMode = "create";
			sDetalView = oParam;
			var sPathString = JSON.stringify(sPath);
			sPathString = encodeURIComponent(sPathString);
			this.onPressDetail(sPathString,sPreView,sDetalView,sBindModel_hDs,sBindModel_iDs,sBindModel_hEn,sBindModel_iEn,sEditMode,sBindModel_rDs);

		},

		_buttonAction: function(param){
			var sMsg;
			var self = this;

			if(param === "postBtn"){//pressSave
				sMsg = "전기처리 하시겠습니까?";
			} else if ( param === 'postUndoBtn'){
				sMsg = "전기 취소 하시겠습니까?"
			}

			MessageBox.confirm(sMsg, {
			actions: ["확인", sap.m.MessageBox.Action.CANCEL],
			styleClass: "sapUiSizeCompact",
			onClose: function(sAction) {
				if(sAction === "확인"){
					if(param === "postBtn"){
						self.onPressPost();
					} else if (param === "postUndoBtn"){
						self.onPressUndo();
					}
				}
			}.bind(self)
			});
		},
			
		
		onPressPost: function () {
			var self = this;
			var oTable = this.byId("smartTable").getTable(),
                aSelectedIndices = oTable.getSelectedIndices();

			if(aSelectedIndices.length === 0){
				sap.m.MessageToast.show("선택된 데이터가 없습니다.");
				return;
			}
			var sParam = "";
			var sUuid = [];
			var aSelectedRowData = [];
			var trueFalse1 = false;
			var trueFalse2 = false;
			var trueFalse3 = false;

			for (var i = 0; i < aSelectedIndices.length; i++) {
				var oContext = oTable.getContextByIndex(aSelectedIndices[i]);
				var oRow = oContext.getObject();
				var sReqmu = oRow.Reqmu;
				if(sParam !== sReqmu && sParam !== ""){
					trueFalse1 = true;
				}
				sParam = sReqmu;
				var sPath = "/" + oRow.__metadata.id.split("/")[oRow.__metadata.id.split("/").length - 1];
				sPath = sPath.split("'")[1];
				sUuid[i] = sPath;
				aSelectedRowData.push({
					Reqmu: oRow.Reqmu,
					Zcdnot: oRow.Zcdnot
				});
				if(oRow.Postgb){
					trueFalse2 = true;
				}
				if(oRow.Rqche){
					trueFalse3 = true;
				}
			}

			if(trueFalse1){
				MessageBoxUtil.showError("동일한 관리번호만 다중선택이 가능합니다.");
				return;
			}
			if(trueFalse2){
				MessageBoxUtil.showError("이미 전기처리된 문서가 있습니다.");
				return;
			}
			if(trueFalse3){
				MessageBoxUtil.showError("수입마감이 완료된 계약건은 처리가 불가합니다.");
				return;
			}
			/* 
			for (var i = 0; i < sUuid.length; i++) {
				this.onCallFunction(sUuid[i]);   
			}
			*/
			var oUserDetArray = [];
			var oModel = this.getOwnerComponent().getModel(sBindModel_hDs);

			for (var i = 0; i < sUuid.length; i++) {
				oUserDetArray.push({
					"Uuid": sUuid[i]
				});
				//this.onCallFunction(sUuid[i]);   
			}

			//Set deferred groups and create Function Imports
			oModel.setDeferredGroups(["batchFunctionImport"]);
			for (i = 0; i < oUserDetArray.length; i++) {
				oModel.callFunction("/post_action", {
					method: "POST",
					batchGroupId: "batchFunctionImport",
					urlParameters: oUserDetArray[i],
					changeSetId: i
				});
			}

			//Submitting the function import batch call
			oModel.submitChanges({
				batchGroupId: "batchFunctionImport", //Same as the batch group id used previously
				success: function (oData) {
				   console.log("성공");
				   var rtMsg = "";
				   var isError = false; // 오류 여부를 확인하기 위한 플래그
	
				   for (i = 0; i < oUserDetArray.length; i++) {
					var sRowData = aSelectedRowData[i];
					//   eval(`sRowData = ${sRowData}`);   
					  var sPostData;
					  var sStatusCode;
	
					  //성공
					  if(oData.__batchResponses[i].__changeResponses){
						 //sStatusCode = oData.__batchResponses[i].__changeResponses[0].statusCode;
						 var oResponse = oData.__batchResponses[i];
						 var oChangeResponse = oResponse.__changeResponses[0]; // 첫 번째 응답 사용
						 var sSapMessage = oChangeResponse.headers["sap-message"];
						 var oSapMessage = sSapMessage ? JSON.parse(sSapMessage) : null;
				   
						 if (oSapMessage && oSapMessage.severity === "error") {
							isError = true;
							rtMsg += `[ ${sRowData.Reqmu} / ${sRowData.Zcdnot} ] : ${oSapMessage.message} (실패).`;
						 } else {
							rtMsg += `[ ${sRowData.Reqmu} / ${sRowData.Zcdnot} ] 에 대한 전기처리를 완료하였습니다.`;
						 }
	
						 if(rtMsg !== ""){
							rtMsg += "\n\n";
						 }
						 // rtMsg = rtMsg+"[ "+sRowData.Reqmu+" / "+sRowData.Zcdnot+" ] 에 대한 전기처리를 완료하였습니다.";
					  }
					  
					  //실패
					  if(oData.__batchResponses[i].response){
						 //sStatusCode = oData.__batchResponses[i].response.statusCode;
						 var sPostData = oData.__batchResponses[i].response.body;
						 eval(`sPostData = ${sPostData}`);
						 var sMessage = sPostData.error.message.value
						 if(rtMsg !== ""){
							rtMsg += "\n\n";
						 }
						 rtMsg = rtMsg+"[ "+sRowData.Reqmu+" / "+sRowData.Zcdnot+" ] : "+ sMessage+".";
					  }
				   }
				   var oTable =  self.getView().byId("smartTable");
				   oTable.getModel().refresh()
				   
	
				   MessageBox.information(rtMsg);
	
				}.bind(this),
				error: function (oError) {
				   console.log("실패");
				   MessageBox.warning("전기처리에 실패하였습니다.");
				}
			 });
		  },


		onPressUndo: function (pClearing) {
			var self = this;
			var oTable = this.byId("smartTable").getTable(),
                aSelectedIndices = oTable.getSelectedIndices();

			if(aSelectedIndices.length === 0){
				sap.m.MessageToast.show("선택된 데이터가 없습니다.");
				return;
			}
			var sParam = "";
			var sUuid = [];
			var trueFalse1 = false;
			var trueFalse2 = false;
			var trueFalse3 = false;
			var trueFalse4 = false;
			var trueFalse5 = false;

			for (var i = 0; i < aSelectedIndices.length; i++) {
				var oContext = oTable.getContextByIndex(aSelectedIndices[i]);
				var oRow = oContext.getObject();
				var sReqmu = oRow.Reqmu;
				if(sParam !== sReqmu && sParam !== ""){
					trueFalse1 = true;
				}
				sParam = sReqmu;
				var sPath = "/" + oRow.__metadata.id.split("/")[oRow.__metadata.id.split("/").length - 1];
				sPath = sPath.split("'")[1];
				sUuid[i] = sPath;
				if(!oRow.Postgb){
					trueFalse2 = true;
				}
				if(!oRow.BelnrAp && oRow.Augbl){
					trueFalse3 = true;
				}
				//반제 재설정이 완료된 상태라면  trueFlase4번은 검사하지않음
				if(!pClearing){
					if(oRow.BelnrAp && oRow.Augbl){
						trueFalse4 = true;
					}
				}
				if(oRow.Rqche){
					trueFalse5 = true;
				}
				
			}

			if(trueFalse1){
				MessageBoxUtil.showError("동일한 관리번호만 다중선택이 가능합니다.");
				return;
			}
			if(trueFalse2){
				MessageBoxUtil.showError("이미 전기 취소된 문서가 있습니다.");
				return;
			}
			if(trueFalse3){
				MessageBoxUtil.showError("지급반제된 내역이 존재합니다. 지급반제 재설정 후 전기취소 바랍니다.");
				return;
			}
			if(trueFalse4){
				MessageBoxUtil.showConfirm("선급전환 반제된 내역이 존재합니다. 반제 재설정 후 전기취소 하시겠습니까?",  function(confirm) {
					if (confirm) {
						self._Clearing(oRow);
					}
				})
				return;
			}
			if(trueFalse5){
				MessageBoxUtil.showError("수입마감이 완료된 계약건은 처리가 불가합니다.");
				return;
			}
			/* 
			for (var i = 0; i < sUuid.length; i++) {
				this.onCallFunction(sUuid[i]);   
			}
			*/
			var oUserDetArray = [];
			var oModel = this.getOwnerComponent().getModel(sBindModel_hDs);

			for (var i = 0; i < sUuid.length; i++) {
				oUserDetArray.push({
					"Uuid": sUuid[i]
				});
				//this.onCallFunction(sUuid[i]);   
			}
			this.getView().setBusy(true);
			//Set deferred groups and create Function Imports
			oModel.setDeferredGroups(["batchFunctionImport"]);
			for (i = 0; i < oUserDetArray.length; i++) {
				oModel.callFunction("/cancel_invoice", {
					method: "POST",
					batchGroupId: "batchFunctionImport",
					urlParameters: oUserDetArray[i],
					changeSetId: i
				});
			}

			//Submitting the function import batch call
			oModel.submitChanges({
				batchGroupId: "batchFunctionImport", //Same as the batch group id used previously
				success: function (oData) {
					console.log("성공");
					var rtMsg = "";

					for (i = 0; i < oUserDetArray.length; i++) {
						var sRowData = this.getView().byId("smartTable").getTable().getBinding('rows').getAllCurrentContexts()[aSelectedIndices[i]].getObject()
						// eval(`sRowData = ${sRowData}`);	
						var sPostData;
						var sStatusCode;

						//성공
						if(oData.__batchResponses[i].__changeResponses){
							var sapMessageString = oData.__batchResponses[i].__changeResponses[0].headers['sap-message'];
							if(sapMessageString){
								// JSON 문자열을 객체로 파싱
								var sapMessage = JSON.parse(sapMessageString);
								// message 필드에서 유니코드 이스케이프 시퀀스를 디코딩
								var decodedMessage = JSON.parse('"' + sapMessage.message + '"');
						
								if(rtMsg != ""){
									rtMsg += "\n\n";
								}
								rtMsg += "[ " + sRowData.Reqmu + " / " + sRowData.Zcdnot + " ] 에 대한 전기 취소를 완료하였으나 오류가 발생하였습니다.\n";
								rtMsg += "• " + decodedMessage;
							} else {
								if(rtMsg != ""){
									rtMsg += "\n\n";
								}
								rtMsg += "[ "+sRowData.Reqmu+" / "+sRowData.Zcdnot+" ] 에 대한 전기 취소를 완료하였습니다.";
							}
						}
						
						//실패
						if(oData.__batchResponses[i].response){
							//sStatusCode = oData.__batchResponses[i].response.statusCode;
							var sPostData = oData.__batchResponses[i].response.body;
							eval(`sPostData = ${sPostData}`);
							var sMessage = sPostData.error.message.value
							if(rtMsg !== ""){
								rtMsg += "\n";
							}
							rtMsg = rtMsg+"[ "+sRowData.Reqmu+" / "+sRowData.Zcdnot+" ] : "+ sMessage+".";
						} 
					}
					var oTable =  self.getView().byId("smartTable");
					oTable.getModel().refresh()
					MessageBox.information(rtMsg);
					this.getView().setBusy(false);
				}.bind(this),
				error: function (oError) {
					console.log("실패", oError);
					MessageBox.warning("전기 취소에 실패하였습니다.");
					self.getView().setBusy(false);
				}
			});
		},

		onCallFunction : function (sParam) {
			
			var oParam = {};

			oParam.Uuid = sParam;

			var oModel = this.getOwnerComponent().getModel(sBindModel_hDs);
                 
			oModel.metadataLoaded().then(function () {
				
				oModel.callFunction("/post_action", {
					method: "POST",
					urlParameters: oParam,
					success: function(oData, oResponse) {
						console.log(oData);
					},
					error: function(oError) {
						console.log(oError);
					}
				});	
			})

		},

		onDialogClose : function (oEvent) {
		  oEvent.getSource().getParent().close();
		},
  
		selectedPaths: "",
  
		//09.13 이연성 팝업 신규 버전 추가
		onTableItemSelectionChange : function (oEvent) {
			var oSmartTable, oTable, oButton, aSelectedItems;
			oButton = this.getView().byId("EX01PopupBtn");
			oSmartTable = this.byId("EX01PopupST");

			if(oButton === undefined){
				oButton = this.getView().byId("EX02PopupBtn");
				oSmartTable = this.byId("EX02PopupST");
			}  
			
			if (oButton === undefined){
				oButton = this.getView().byId("EX03PopupBtn");
				oSmartTable = this.byId("EX03PopupST");
			}

			if (oButton === undefined){
				oButton = this.getView().byId("EX04PopupBtn");
				oSmartTable = this.byId("EX04PopupST");
			}
			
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

			// bl 번호기준 
			var checkRow = oEvent.getSource().getSelectedItems();
			if(checkRow.length > 0){
				var checkRowFv = checkRow[0].mAggregations.cells[1].mProperties.text;
				var bAllUuidsSame = checkRow.every(function (item) {
			  return item.mAggregations.cells[1].mProperties.text === checkRowFv;
			});
				if (!bAllUuidsSame) {
					// 분기처리: Uuid 값이 다른 항목이 선택되었습니다.
					oButton.setEnabled(false);
					MessageBox.warning("참조 문서의 통관 번호가 다릅니다. 동일한 통관 번호를 참조 선택해 주세요.");
					oTable.removeSelections();
					this.selectedPaths = ""; // 선택된 경로를 초기화합니다.
				} else if (this.selectedPaths.length === 0) {
					oButton.setEnabled(false);
				} else {
					oButton.setEnabled(true);
				}
			} else {
				oButton.setEnabled(false);
			}
			
		},
		onSearch: function (oEvent, oTableId) {
			// this.onSmartSearch(oEvent, oTableId);
		},

		_reset: function() {
           
        },

		_Clearing : async function (oRow) {
			var self = this;
			var oClearAPI = this.getView().getModel('clearingAPI');
			var sClearingJournalEntry = oRow.Augbl; 
			var sCompanyCode = oRow.Bukrs;
			var sDocFisicalYears = oRow.Feeyr;
			
			var p = {
                method: "POST",
                urlParameters: {
                    ClearingAccountingDocument: sClearingJournalEntry,
                    CompanyCode: sCompanyCode,
                    ClearingDocFiscalYear: sDocFisicalYears,
                    DeactivateOpenCorrespondence: false
                },
                success: function(e){
					console.log(e)
					self.onPressUndo(true);
				},
                error: function(e){
					console.log(e)
					var parsedResponse = JSON.parse(e.responseText);
					var errorMessage = parsedResponse.error.message.value;

					console.log("Error Message: " + errorMessage);
					MessageBox.warning("반제 재설정 과정에서 오류가 발생하였습니다. 오류 내용: " + errorMessage);
				}
            };
            oClearAPI.callFunction("/Reset", p);
			
		}
		
	  });
	}
  );
  
