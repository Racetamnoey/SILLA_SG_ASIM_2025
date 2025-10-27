sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/routing/History",
    "sap/ui/model/Filter",
	"sap/m/MessageToast",
	"sap/ui/model/Sorter",
	"sap/ui/model/json/JSONModel",
	"sap/m/MessageBox",
], function (Controller, History, Filter, MessageToast, Sorter, JSONModel,MessageBoxMessageBox) {
    "use strict";

    return Controller.extend("asim.controller.BaseController", {
        /**
         * Convenience method for accessing the router in every controller of the application.
         * @public
         * @returns {sap.ui.core.routing.Router} the router for this component
         */
        getRouter : function () {
            return this.getOwnerComponent().getRouter();
        },

        /**
         * Convenience method for getting the view model by name in every controller of the application.
         * @public
         * @param {string} sName the model name
         * @returns {sap.ui.model.Model} the model instance
         */
        getModel : function (sName) {
            return this.getView().getModel(sName);
        },

        /**
         * Convenience method for setting the view model in every controller of the application.
         * @public
         * @param {sap.ui.model.Model} oModel the model instance
         * @param {string} sName the model name
         * @returns {sap.ui.mvc.View} the view instance
         */
        setModel : function (oModel, sName) {
            return this.getView().setModel(oModel, sName);
        },

        /**
         * Convenience method for getting the resource bundle.
         * @public
         * @returns {sap.ui.model.resource.ResourceModel} the resourceModel of the component
         */
        getResourceBundle : function () {
            return this.getOwnerComponent().getModel("i18n").getResourceBundle();
        },

        /**
         * Event handler for navigating back.
         * It there is a history entry we go one step back in the browser history
         * If not, it will replace the current entry of the browser history with the list route.
         * @public
         */
        onNavBack : function() {
            var sPreviousHash = History.getInstance().getPreviousHash();

            if (sPreviousHash !== undefined) {
                // eslint-disable-next-line fiori-custom/sap-no-history-manipulation
                history.go(-1);
            } 
        },

        _getODataRead : function(oModel, readContext, aFilter, oParameters){
			var deferred = $.Deferred();
			var param = {
				ReadContext : readContext || "",
				Parameters : oParameters || null,
				Filter : aFilter || []
			};
			oModel.read(param.ReadContext,{
				urlParameters: param.Parameters,
				filters : param.Filter,
				success : function(oReturn){
					var aResult = oReturn.results;
			    	deferred.resolve(aResult);
				},
				error: function(oError) {
			    	deferred.reject(oError);
					try{
						var oResponseTextData = JSON.parse(oError.responseText);
						MessageToast.show(oResponseTextData.error.message.value);
					}catch(e){
						MessageToast.show(oError.message + "_" + oError.statusCode);
					}
				}
			});
			
			return deferred.promise();
		},
		_getODataDelete: function(oModel, readContext){
			var deferred = $.Deferred();
			
			oModel.remove(readContext,{
				success : function(oReturn){
			    	deferred.resolve(oReturn);
				},
				error: function(oError) {
			    	deferred.reject(oError);
					try{
						var oResponseTextData = JSON.parse(oError.responseText);
						MessageToast.show(oResponseTextData.error.message.value);
					}catch(e){
						MessageToast.show(oError.message + "_" + oError.statusCode);
					}
				}
			});
			
			return deferred.promise();
		},
		_getODataCreate : function(oModel, readContext, oData){
			var deferred = $.Deferred();
			
			oModel.create(readContext, oData,{
				success : function(oReturn){
					var aResult = oReturn.results;
			    	deferred.resolve(oReturn, aResult);
				},
				error: function(oError) {
					deferred.reject(oError);				
				}
			});
			
			return deferred.promise();

        },

		// _getODataUpdate : function(oModel, updateContext, oData){
		// 	var deferred = $.Deferred();
		
		// 	oModel.update(updateContext, oData,{
		// 		merge: true, // This is for PATCH, if you want to use PUT set this to false
		// 		success : function(oReturn){
		// 			deferred.resolve(oReturn);
		// 		},
		// 		error: function(oError) {
		// 			deferred.reject(oError);
		// 			try{
		// 				var oResponseTextData = JSON.parse(oError.responseText);
		// 				MessageToast.show(oResponseTextData.error.message.value);
		// 			}catch(e){
		// 				MessageToast.show(oError.message + "_" + oError.statusCode);
		// 			}
		// 		}
		// 	});
		
		// 	return deferred.promise();
		// },

		_getODataUpdate: function(oModel, updateContext, oData) {
			var deferred = $.Deferred();
		 
			oModel.update(updateContext, oData, {
				merge: true, // This is for PATCH, if you want to use PUT set this to false
				success: function(oReturn) {
					deferred.resolve(oReturn);
				},
				error: function(oError) {
					deferred.reject(oError);
					try {
						var oResponseTextData = JSON.parse(oError.responseText);
						
						// MessageBox로 변경하고 상세 메시지 처리 추가
						if (oResponseTextData.error && 
							oResponseTextData.error.innererror && 
							oResponseTextData.error.innererror.errordetails) {
							
							var errorMessages = oResponseTextData.error.innererror.errordetails
								.map(function(detail) {
									return "• " + detail.message;
								})
								.join("<br>");
							
							sap.m.MessageBox.error("저장 중 오류가 발생하였습니다.", {
								title: "Error",
								id: "errorMessageBox",
								details: "<p>상세 내용:</p><p><strong>" + errorMessages + "</strong></p>",
								contentWidth: "auto",
								onClose: function(oAction) {
								}
							});
						} else {
							// errordetails가 없는 경우 기본 에러 메시지 표시
							sap.m.MessageBox.error("저장 중 오류가 발생하였습니다.", {
								title: "Error",
								id: "errorMessageBox",
								details: "<p>상세 내용:</p><p><strong>• " + oResponseTextData.error.message.value + "</strong></p>",
								contentWidth: "auto",
								onClose: function(oAction) {
								}
							});
						}
					} catch(e) {
						// JSON 파싱 실패 시 기본 에러 메시지 표시
						sap.m.MessageBox.error("저장 중 오류가 발생하였습니다.", {
							title: "Error",
							id: "errorMessageBox",
							details: "<p>상세 내용:</p><p><strong>• " + oError.message + "_" + oError.statusCode + "</strong></p>",
							contentWidth: "auto",
							onClose: function(oAction) {
							}
						});
					}
				}
			});
		 
			return deferred.promise();
		},

		_openSearchDialog: function (pramObj, aFilter, fnPressButton) {
			var dialog = new sap.m.Dialog({
				draggable : true,
				resizable : true,
				title: pramObj.title, 
				contentHeight : "500px",
				content: [
					new sap.m.SearchField({
						liveChange : function(oEvt){
							var aFilters = [],
								sQuery = oEvt.getSource().getValue(),
								oList = dialog.getContent()[1];
							var oFilters = null;
							if (sQuery && sQuery.length > 0) {
								if(pramObj.DescFilterField){
									oFilters = new Filter({
										filters : [
											new Filter(pramObj.TitleFilterField, "Contains", sQuery),
											new Filter(pramObj.DescFilterField, "Contains", sQuery)
										]
									});
								}else{
									oFilters = new Filter(pramObj.TitleFilterField, "Contains", sQuery);
								}
								aFilters.push(oFilters);
							}
				
							// update list binding
							var binding = oList.getBinding("items");
							binding.filter(aFilters);
						}
					}),
					new sap.m.List({
						items : {
							path : pramObj.EntitySet,
							parameters: pramObj.parameters || {},
							filters : aFilter,
							sorter : pramObj.sorters,
							template : new sap.m.StandardListItem({
								type : "Navigation",
								title : pramObj.TitleProperty,
								description : pramObj.DescriptionProperty,
								press : function(e) {
									fnPressButton(e);
									dialog.close();
								}
							})
						}
					})
				],
				endButton: new sap.m.Button({
					text: "{i18n>dialogCloseButtonText}",
					press: function () {
						dialog.close();
					}
				}),
				afterClose: function() {
					dialog.destroy();
				}
			});
			
			this.getView().addDependent(dialog);
			dialog.open();
		},

		navTo: function (oEvent, sName) {
			var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
			//nav to use with parameter
			oRouter.navTo(sName);
			
		},

		_roleCheck: function () {
			var oStorage = jQuery.sap.storage(jQuery.sap.storage.Type.session);
			var sRoleType = oStorage.get("sRoleType");
            var sRoleButton = oStorage.get("sRoleButton");
			var sRoleBukrs = oStorage.get("sRoleBukrs");
			var sRoleEkorg = oStorage.get("sRoleEkorg");

			if(sRoleType){
				if(sRoleButton && sRoleButton.indexOf("|") >= 0){
					var sBtn = sRoleButton.split("|");
					sBtn.forEach((item) => {
						var oButton = this.getView().byId(item);
						oButton.setVisible(false);
					});
				}
			}

			if(sRoleType === null || sRoleButton === null || sRoleBukrs === null || sRoleEkorg === null
			|| sRoleBukrs === "N" || sRoleEkorg === "N"){
				MessageToast.show("권한이 없습니다.");
                this.getRouter().navTo("RouteMain");
			}
			
			/*
			this._oSmartFilterBar = this.byId("smartFilterBar");
			oArgs.sRoleBukrs.split("|").forEach((item) => {
				this._oSmartFilterBar.getControlByKey("Bukrs").setSelectedKeys(item);
				this._oSmartFilterBar.getControlByKey("Bukrs").setValue(item);
			})
			//this._oSmartFilterBar.getControlByKey("Bukrs").setEditable(false);

			oArgs.sRoleEkorg.split("|").forEach((item) => {
				this._oSmartFilterBar.getControlByKey("Ekorg").setSelectedKeys(item);
				this._oSmartFilterBar.getControlByKey("Ekorg").setValue(item);
			})
			//this._oSmartFilterBar.getControlByKey("Ekorg").setEditable(false);


			var aa = "T01";
			aa.split("|").forEach((item) => {
				this._oSmartFilterBar.getControlByKey("Zcdno2").setSelectedKeys(item);
				this._oSmartFilterBar.getControlByKey("Zcdno2").setValue(item);
			})
			//this._oSmartFilterBar.getControlByKey("Zcdno2").setEditable(false);
			*/
		},

		_roleCheckD: function () {
			var oStorage = jQuery.sap.storage(jQuery.sap.storage.Type.session);
			var sRoleType = oStorage.get("sRoleType");
			if(sRoleType === null){
				MessageToast.show("권한이 없습니다.");
				this.getRouter().navTo("RouteMain");
			}

			if(sRoleType !== "M"){
				this.byId("oEditButton").setVisible(false);
			}
		},

		onSmartSearch: function (oEvent, oTableId) {
			var self = this;
			var oFilterBar = oEvent.getSource();
			var sDelFilterList = [];
			var sIndexVal, sFilterKey, sTargetval;
			var sForList = ["Bukrs","Ekorg"];
			var oStorage = jQuery.sap.storage(jQuery.sap.storage.Type.session);
			var sRoleBukrs = oStorage.get("sRoleBukrs");
            var sRoleEkorg = oStorage.get("sRoleEkorg");
			
			for (var i = 0; i < 2; i++) {
				
				// var sfb = self.byId("smartFilterBar").getFilterData();
				var sfb = oEvent.getSource().getFilterData();
				sFilterKey = sForList[i];

				if(sFilterKey === "Bukrs"){
					sIndexVal = sRoleBukrs;
				}else if(sFilterKey === "Ekorg"){
					sIndexVal = sRoleEkorg;
				}

				sTargetval = sIndexVal.split("|");

				//콤보박스 화면 검색조건 읽어오기
				if(sfb[sFilterKey]){
					if(sfb[sFilterKey].items.length > 0){
						var sItems = sfb[sFilterKey].items;
						sItems.forEach((item, idx) => {
							if(sIndexVal.indexOf(item.key) < 0){
								sDelFilterList.push(idx);
							}
						});
						sDelFilterList.sort((a, b) => b - a);
						sDelFilterList.forEach((item) => {
							sItems.splice(item, 1);
						});
					}else if(sfb[sFilterKey].items.value){
						if(sIndexVal.indexOf(sfb[sFilterKey].items.value) < 0){
							sfb[sFilterKey].items.value = null;
						}
					}
					// self.byId("smartFilterBar").setFilterData(sfb, true);
					oEvent.getSource().setFilterData(sfb, true);
				}

				if(!sfb[sFilterKey] || sfb[sFilterKey].items.length === 0){
					var sArray = [], sObject = {};
					sTargetval.forEach((item) => {
						sObject.key = item;
						sObject.text = item;
						sArray.push(sObject);
						sObject = {};
					});
					sfb[sFilterKey] = {items: sArray,ranges: [],value: null}; 
					// self.byId("smartFilterBar").setFilterData(sfb, true);
					oEvent.getSource().setFilterData(sfb, true);
				}
			}
			oTableId = oTableId || 'smartTable';

			// self.byId("smartTable").getTable().setShowOverlay(false);
			self.byId(oTableId).getTable().setShowOverlay(false);
		
		},
		
		//날짜 변환 
		convertStringToDate: function(sDate) {

			var sDatePattern = sap.ui.getCore().getConfiguration().getFormatSettings().getDatePattern("medium");

			if(sDatePattern === undefined){
				sDatePattern = 'yyyy.MM.dd';
			}

			var sType, sDateY,sDateM,sDateD,
			sType1 = sDatePattern.indexOf('.'),
			sType2 = sDatePattern.indexOf('/'),
			sType3 = sDatePattern.indexOf('-');
			
			if(sType1 > 0){
				sDatePattern = sDatePattern.split('.');
				sType = sDate.split('.');
			}else if(sType2 > 0){
				sDatePattern = sDatePattern.split('/');
				sType = sDate.split('/');
			}else if(sType3 > 0){
				sDatePattern = sDatePattern.split('-');
				sType = sDate.split('-');
			}

			sDatePattern.forEach((item, idx) => {
				if(item.indexOf('y') >= 0 || item.indexOf('Y') >= 0){
					sDateY = sType[idx];
				}else if(item.indexOf('m') >= 0 || item.indexOf('M') >= 0){
					sDateM = sType[idx];
				}else if(item.indexOf('d') >= 0 || item.indexOf('D') >= 0){
					sDateD = sType[idx];
				}
			});
			
			var offset = new Date().getTimezoneOffset();
			offset = offset/60*-1;

			var oDate = new Date(sDateY, sDateM-1, sDateD, offset);

			return oDate;

		},

		//날짜 변환 
		convertDateToString: function(sDate,sUserType) {

			var sDatePattern = sap.ui.getCore().getConfiguration().getFormatSettings().getDatePattern("medium");

			if(sDatePattern === undefined){
				sDatePattern = 'yyyy.MM.dd';
			}

			var sType, sDateY,sDateM,sDateD,
			sType1 = sDatePattern.indexOf('.'),
			sType2 = sDatePattern.indexOf('/'),
			sType3 = sDatePattern.indexOf('-');
			
			sDate = sDate.replaceAll(" ","");

			if(sType1 > 0){
				sDatePattern = sDatePattern.split('.');
				sType = sDate.split('.');
			}else if(sType2 > 0){
				sDatePattern = sDatePattern.split('/');
				sType = sDate.split('/');
			}else if(sType3 > 0){
				sDatePattern = sDatePattern.split('-');
				sType = sDate.split('-');
			}

			sDatePattern.forEach((item, idx) => {
				if(item.indexOf('y') >= 0 || item.indexOf('Y') >= 0){
					sDateY = sType[idx];
				}else if(item.indexOf('m') >= 0 || item.indexOf('M') >= 0){
					sDateM = sType[idx];
				}else if(item.indexOf('d') >= 0 || item.indexOf('D') >= 0){
					sDateD = sType[idx];
				}
			});

			var oDate;

			if(sUserType === "YYYY-MM-DD"){
				oDate = sDateY+"-"+sDateM+"-"+sDateD;
			}else if(sUserType === "YYYY.MM.DD"){
				oDate = sDateY+"."+sDateM+"."+sDateD;
			}else if(sUserType === "YYYY/MM/DD"){
				oDate = sDateY+"/"+sDateM+"/"+sDateD;
			}else if(sUserType === "YYYYMMDD"){
				oDate = sDateY+sDateM+sDateD;
			}

			return oDate;
		},

		//유형 2 다이얼로그 생성
		createAndOpenDialog : function (fragmentPath, modelName) {
			// 다이얼로그를 생성합니다
			this._dialog = sap.ui.xmlfragment(this.getView().getId(), fragmentPath, this);
			
			// 다이얼로그가 열릴 때 실행되는 이벤트 핸들러를 추가합니다
			this._dialog.attachAfterOpen(function() {
				// menifest에서 API 모델을 가져옵니다
				var oApiModel = this.getOwnerComponent().getModel(modelName);
		
				// 스마트 테이블과 필터에 모델을 바인딩합니다
				this._dialog.setModel(oApiModel, modelName);
				var oFilter = this._dialog.getContent()[0]; // 다이얼로그의 0 번째 컨텐트가 스마트 필터
				var oTable = this._dialog.getContent()[1];  // 다이얼로그의 1 번째 컨텐트가 스마트 테이블
				var oModel = this.getOwnerComponent().getModel(modelName);
				oFilter.setModel(oModel);
				oTable.setModel(oModel);
		
			}.bind(this));
		
			// 다이얼로그가 닫힐 때 실행되는 이벤트 핸들러를 추가합니다
			this._dialog.attachAfterClose(function() {
				this._dialog.destroy();
			}.bind(this));
		
			// 다이얼로그를 화면에 표시합니다
			this._dialog.open();
		},

		//유형 2 다이얼로그 생성
		logViewOpenDialog : function () {

			var oTable = this.byId("smartTable").getTable(),
                aSelectedIndices = oTable.getSelectedIndices();

			if(aSelectedIndices.length === 0){
				sap.m.MessageToast.show("선택된 데이터가 없습니다.");
				return;
			}else if(aSelectedIndices.length  > 1){
				sap.m.MessageToast.show("1건만 선택해주세요.");
				return;
			}
			var sParam;

			aSelectedIndices.forEach(function(iIndex) {
				var oContext = oTable.getContextByIndex(iIndex),
				oRow = oContext.getObject();
				sParam = oRow.Reqmu;
			});
			
			// 다이얼로그를 생성합니다
			var fragmentPath = "asim.view.CommonFragments.LOGVIEW";
			this._dialog = sap.ui.xmlfragment(this.getView().getId(), fragmentPath, this);
			var oOdataModel = this.getView().getModel("ImportLog_SRV");
			//var sSorter = new sap.ui.model.Sorter("OrderBy", false);
			var sSorter = [];
        		sSorter.push(new sap.ui.model.Sorter("OrderBy", false));
				sSorter.push(new sap.ui.model.Sorter("DocNo1", false));

			// 다이얼로그가 열릴 때 실행되는 이벤트 핸들러를 추가합니다
			this._dialog.attachAfterOpen(function() {
				// 스마트 테이블과 필터에 모델을 바인딩합니다
				//this._dialog.setModel(oOdataModel);
				var oFilter = this._dialog.getContent()[0];
				oFilter.setModel(oOdataModel);
				oFilter.bindAggregation("rows",{
                    path: "/YI_IM_LOG",
                    filters: [
                        new sap.ui.model.Filter("Reqmu", sap.ui.model.FilterOperator.EQ, sParam)
                    ],
					sorter: sSorter,
					parameters : {
						countMode: 'Inline',
						treeAnnotationProperties : {
							hierarchyLevelFor : 'HierarchyLevel',
							hierarchyNodeFor : 'NodeID',
							hierarchyParentNodeFor : 'ParentNodeID',
							hierarchyDrillStateFor : 'DrillState'
						},
						numberOfExpandedLevels : 6
					}
					} 
				)



			}.bind(this));
		
			// 다이얼로그가 닫힐 때 실행되는 이벤트 핸들러를 추가합니다
			this._dialog.attachAfterClose(function() {
				this._dialog.destroy();
			}.bind(this));
		
			// 다이얼로그를 화면에 표시합니다
			this._dialog.open();
		},

		onInitSmartTableModel: function(sModel,sModelHeard) {

			/**
            * 공통 : 업무영역별 smartTable을 사용하기 위한 model 선언
			* view 에서 entitySet 변경 필요
            */
			this.getView().setModel(null);
			this._oModel = this.getOwnerComponent().getModel(sModel);
			this.getView().setModel(this._oModel);
			var sSFB = this.getView().byId("smartFilterBar");
			var sST = this.getView().byId("smartTable");

			if(sModelHeard){
				if(sSFB !== undefined){	
					sSFB.setEntitySet(sModelHeard);
				}
				if(sST !== undefined){
					sST.setEntitySet(sModelHeard);
				}
			}
			
			// this._oSmartFilterBar  = this.byId("smartFilterBar");
			// var smartTable = this.getView().byId("smartTable");
			// this._oSmartFilterBar.setModel(this._oModel);
			// smartTable.setModel(this._oModel);
	
		},
		
		_setViewControlModel: function (bParam) {
			var oModel = new JSONModel({
			  createMode: bParam,
			});
			this.getView().setModel(oModel, "listView");
		  },

		onPressDetail: function (sPath,sPreView,sDetalView,sBindModel_hDs,sBindModel_iDs,sBindModel_hEn,sBindModel_iEn,sEditMode,sBindModel_rDs) {
			this.getOwnerComponent().getRouter().navTo("MV00", {
				"sPath": sPath, /* insert : new, update : sPath */
				"sPreView" : sPreView, /* 현재화면 VIEW ID */
				"sDetalView" : sDetalView, /* 이동화면 VIEW ID */
				"sBindModel_hDs" : sBindModel_hDs,
				"sBindModel_iDs" : sBindModel_iDs,
				"sBindModel_hEn" : sBindModel_hEn,
				"sBindModel_iEn" : sBindModel_iEn,
				"sEditMode" : sEditMode, /* sEditMode */
				"sBindModel_rDs" : sBindModel_rDs  /* 참조생성 모델 */
			});
			this.getView().setBusy(false);
		},

		_setRouter: function (sRoute) {
			var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
			oRouter.getRoute(sRoute).attachMatched(this._onRouteMatched, this);
		},
		
		_RouteDetail: function(sPath,sPreView,sDetalView,sBindModel_hDs,sBindModel_iDs,sBindModel_hEn,sBindModel_iEn,sEditMode,sBindModel_rDs) {
			var oModel = this.getView().getModel();
    		// this.getView().setBusy(true);
			oModel.read(sPath, {
				success : function(oResults, oData) {
					// console.log(oResults, oData);
					sPath = encodeURIComponent(sPath);
					sEditMode = "update";
					if (oResults.CreatedType && oResults.CreatedType.trim() !== "") {
						sDetalView = oResults.CreatedType;    // 값이 있을 때만 덮어쓰기
					} 
					this.onPressDetail(sPath,sPreView,sDetalView,sBindModel_hDs,sBindModel_iDs,sBindModel_hEn,sBindModel_iEn,sEditMode,sBindModel_rDs);
				}.bind(this), function(oError) {
					console.error(oError);
				}});
		},

    });

});