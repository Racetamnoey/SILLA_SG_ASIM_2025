sap.ui.define([
	"asim/controller/BaseController",
	'sap/ui/model/odata/v2/ODataModel'
], function(BaseController, ODataModel) {
	"use strict";

	return BaseController.extend("asim.controller.EC.EC03", {

		oContext: null,

		onInit: function() {
		
			var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
			oRouter.getRoute("EC03").attachMatched(this._onRouteMatched, this);

			
			
		},

		_onRouteMatched : function (oEvent) {
			var oArgs = oEvent.getParameter("arguments");
			var sPath = decodeURIComponent(oArgs.sPath);
			// var oRef =  JSON.stringify(oArgs.oRef);

			// console.log(oRef);
		
			this._bindElement(sPath);
			
		},

		_bindElement : function (sPath) {
			var oView = this.getView();
			var oModel = oView.getModel();
			var isEditable = sPath === "new";
			
		
			if (isEditable) {
				oView.unbindElement();
				this.oContext = oModel.createEntry("/YI_ASIM0010N", {
					properties: {},
					success: function() {
						console.log("Entry created successfully");
					},
					error: function() {
						console.log("Error creating entry");
					}
				});
				oView.setBindingContext(this.oContext);
				oView.setBusy(false);
			} else {
				oView.bindElement({
					path : sPath,
					events : {
						dataRequested: function () {
							oView.setBusy(true);
						},
						dataReceived: function () {
							oView.setBusy(false);
						}
					}
				});
			}
		
			Promise.all([
				this._matchForm("BJIF", "BJIF", "Section1", isEditable),
				this._matchForm("IMIF", "IMIF", "Section2", isEditable),
				this._matchForm("BLIF", "BLIF", "Section3", isEditable),
				this._matchForm("ECIF", "ECIF", "Section4", isEditable)
			]).then(function() {
				oModel.refresh(true);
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
			var aSmartForms = ["BJIF", "IMIF", "BLIF", "ECIF"]; // Array of SmartForm IDs
			var aDateFields = ["Reqdt", "Acdat","Oedat","Pedat","Pdate","Sdate","Edate",];
			
		
			aSmartForms.forEach(function (sFormId) {
				var oSmartForm = sap.ui.core.Fragment.byId(sFormId, sFormId, "Form");
				var oSmartFields = oSmartForm.getSmartFields();
		
				for (var i = 0; i < oSmartFields.length; i++) {
					var oField = oSmartFields[i];
					var sFullFieldName = oField.getId(); // Get ID of smartfield
					var sFieldName = sFullFieldName.split("--").pop(); // Get actual field name
					var oFieldValue = oField.getValue(); // Get current value of smartfield

					//  // check if the field is a date field
					//  if (aDateFields.includes(sFieldName)) {		
					// 		oFieldValue = this.convertStringToDate(oFieldValue);
					// }

					if (aDateFields.includes(sFieldName)) {
						// If the field value is a string, convert it to a date object
					
							var aParts = oFieldValue.split(". ");
							oFieldValue = new Date(aParts[0], aParts[1] - 1, aParts[2]);
						
					}
		
					// Set property of the context
					oModel.setProperty(sFieldName, oFieldValue, this.oContext);
				}
			}.bind(this));
		
			oModel.submitChanges({
				success: function() {
					sap.m.MessageToast.show("Data saved successfully.");
				},
				error: function() {
					sap.m.MessageToast.show("Error occurred while saving data.");
				}
			});
		}
		
		
		
		
		

		
		
		
	});
});
