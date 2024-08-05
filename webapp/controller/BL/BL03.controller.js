sap.ui.define([
	"asim/controller/BaseController",
    "sap/ui/core/UIComponent",
    'sap/ui/core/Fragment',
	"sap/ui/model/json/JSONModel",
	"sap/ui/table/RowAction",
	"sap/ui/table/RowActionItem",
	"sap/ui/table/RowSettings",
    "sap/ui/model/Filter",
	"sap/m/MessageToast",
	"sap/m/MessageBox"
], function(BaseController,
            UIComponent,
            Fragment,
            JSONModel,
            RowAction,
            RowActionItem,
            RowSettings,
            Filter,
            MessageToast,
            MessageBox) {
	"use strict";

	return BaseController.extend("asim.controller.BL.BL03", {

		oContext: null,

		onInit: function() {

			var oView = this.getView();
			var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
			oRouter.getRoute("BL03").attachMatched(this._onRouteMatched, this);
			this._setModel(oView);

		},
		_setModel: function(oView) {
			//BL01PopupService
		},
		_getNumTest : function (oView) {

			var aFilter = [];
			aFilter.push(new Filter("Process", "EQ", "BL"));

			var oGLIdeModel = this.getOwnerComponent().getModel("getNumTest");
			this._getODataRead(oGLIdeModel, "/ZC_JY_GETEST", aFilter).done(function(aGetData){
				
				console.log(aGetData);

			}.bind(this)).fail(function(){
				MessageBox.information("Read Fail");
			}).always(function(){
				oPage.setBusy(false);
			});

		},
		_onRouteMatched : function (oEvent) {
			var oArgs = oEvent.getParameter("arguments");
			var sPath = decodeURIComponent(oArgs.sPath);
			// var oRef =  JSON.stringify(oArgs.oRef);
		
			// this._bindElement(sPathList);
			this._testBinding(sPathList);
		},
		
		_testBinding : function (sPathList) {
			var oView = this.getView();
			// 가져온 데이터
			var newEntryProps = Object.fromEntries(sPathList);
			
			// OData 모델을 가져옵니다.
			var oModel = this.getOwnerComponent().getModel("asim03Service"); // 여기에 실제 OData 모델 이름을 사용합니다.
			this.getView().setModel(oModel);
			// 신규 엔트리를 생성합니다.
			oView.unbindElement();
			this.oContext = oModel.createEntry("/YI_ASIM0030N", {
				properties: newEntryProps,
				success: function() {
					console.log("Entry created successfully");
				},
				error: function() {
					console.log("Error creating entry");
				}
			});
			oView.setBindingContext(this.oContext);
			oView.setBusy(false);
			
			Promise.all([
				this._matchForm("BJIF", "BJIF", "Section1", false),
				this._matchForm("IMIF", "IMIF", "Section2", false),
				this._matchForm("GSIF", "GSIF", "Section3", false),
				this._matchForm("BBIF", "BBIF", "Section4", false),
				this._matchForm("BLIF", "BLIF", "Section5", false)
			]).then(function() {
				oModel.refresh(true);
			});

  
		},
		

		_bindElement : function (getPath) {
			var oView = this.getView();
			var oPage = oView.byId("BLPage");
			var blFrag = this.getView().byId("Section5");
			var oBlModel = oView.getModel("BL01PopupService");
			var isEditable = false;
			var aFilter = [];
			var sPath = [];
			var oModel = oView.getModel();

			if (getPath.indexOf('&NEW') != -1)
				isEditable = true;
			

			if (isEditable) {

				sPath = getPath.split('&NEW')[0].split("&");

				for (var i = 0; i < sPath.length; i++){
					var Path = sPath[i].split("'");
					
					if (i == 0) // 임시
					aFilter.push(new Filter("Uuid", "EQ", Path[1], Path[3]));

				}
			} else {
				var Path = getPath.split("'");
				aFilter.push(new Filter("Uuid", "EQ", Path[1]));
			}

			this._getODataRead(oBlModel, "/YI_ASIM0031N", aFilter).done(function(aGetData){
				
				var oModel2 = new sap.ui.model.json.JSONModel();
				oModel2.setData(aGetData);
				oView.setModel(oModel2);

				// debugger;

				oView.bindElement({
					path : "/" + sPath[0],
					events : {
						dataRequested: function () {
							oView.setBusy(true);
						},
						dataReceived: function () {
							oView.setBusy(false);
						}
					}
				});
				
				// 
				// console.log(oView.getModel());

				// oView.setBindingContext(this.oContext);

				//oPage.unbindElement();

				// this.oContext = oBlModel.createEntry("/" + sPath[0], {
				// 	properties: aGetData[0],
				// 	success: function() {
				// 		console.log("Entry created successfully");
				// 	},
				// 	error: function() {
				// 		console.log("Error creating entry");
				// 	}
				// });
				
				oPage.setBindingContext(this.oContext);
				oPage.setBusy(false);
				oView.setBusy(false);

				var that = this;
			
				Promise.all([
					this._matchForm("BJIF", "BJIF", "Section1", false),
					this._matchForm("IMIF", "IMIF", "Section2", false),
					this._matchForm("GSIF", "GSIF", "Section3", false),
					this._matchForm("BBIF", "BBIF", "Section4", false),
					this._matchForm("BLIF", "BLIF", "Section5", isEditable),
					//this._matchForm("BLIT", "BLIT", "Section6", isEditable)
				]).then(function() {
					oModel.refresh(true);
					oBlModel.refresh(true);
					that.toggleEditMode();
				});

			}.bind(this)).fail(function(){
				MessageBox.information("Read Fail");
			}).always(function(){
				oPage.setBusy(false);
			});

			
		},
		
		_matchForm: function(fragmentName, fragmentId, sectionId, isEditable) {
			var that = this;
		
			if (!this.fragmentsMap) {
				this.fragmentsMap = new Map();
			}
		
			var fragmentPromise = this.fragmentsMap.has(fragmentId)
				? Promise.resolve(this.fragmentsMap.get(fragmentId))
				: sap.ui.core.Fragment.load({
					id: fragmentId,
					name: "asim.view.CommonFragments." + fragmentName,
					controller: this
				}).then(function(oFragment) {
					that.fragmentsMap.set(fragmentId, oFragment);
					return oFragment;
				});
		
			return fragmentPromise.then(function(oFragment) {
				that.getView().byId(sectionId).addBlock(oFragment);
				oFragment.setEditable(isEditable);
				return oFragment;
			});
		},
		
		toggleEditMode : function () {
			var oModel = this.getView().getModel(); // Get instance of the model connected to the OData service
			var aSmartForms = ["BJIF", "IMIF", "GSIF", "BBIF", "BLIF"]; // Array of SmartForm IDs
			var aDateFields = ["Reqdt", "Acdat","Oedat","Pedat","Pdate","Sdate","Edate",];
			// this._matchForm("BJIF", "BJIF", "Section1", false),
			// 			this._matchForm("IMIF", "IMIF", "Section2", false),
			// 			this._matchForm("GSIF", "GSIF", "Section3", false),
			// 			this._matchForm("BBIF", "BBIF", "Section4", false),
			
			var cnt = 0;

			aSmartForms.forEach(function (sFormId) {

				cnt += 1;

				var oSmartForm = sap.ui.core.Fragment.byId(sFormId, sFormId, "Section" + cnt);
				var oSmartFields = oSmartForm.getSmartFields();

				for (var i = 0; i < oSmartFields.length; i++) {
					var oField = oSmartFields[i];
					var sFullFieldName = oField.getId(); // Get ID of smartfield
					var sFieldName = sFullFieldName.split("--").pop(); // Get actual field name
					//var oFieldValue = oField.getValue(); // Get current value of smartfield
					var oFieldValue = oModel.getData()[0][sFieldName];

					//  // check if the field is a date field
					//  if (aDateFields.includes(sFieldName)) {		
					// 		oFieldValue = this.convertStringToDate(oFieldValue);
					// }

					// if (aDateFields.includes(sFieldName)) {
					// 	// If the field value is a string, convert it to a date object
					
					// 		var aParts = oFieldValue.split(". ");
					// 		oFieldValue = new Date(aParts[0], aParts[1] - 1, aParts[2]);
						
					// }
		
					// Set property of the context
					oModel.setProperty(sFieldName, oFieldValue, this.oContext);
				}
			}.bind(this));

			debugger;

			// var oParameters = {
			// 	success: function(oData, oResponse) {
			// 		console.info("success",oData);
			// 	},
			// 	error: function(oError) {
			// 		console.error("error",oError);
			// 	}
			// };
			// oModel.submitChanges(oParameters);
		
			// oModel.submitChanges({
			// 	success: function() {
			// 		sap.m.MessageToast.show("Data saved successfully.");
			// 	},
			// 	error: function() {
			// 		sap.m.MessageToast.show("Error occurred while saving data.");
			// 	}
			// });
		}
		
	});
});
