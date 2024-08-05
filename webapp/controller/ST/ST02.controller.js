sap.ui.define([
	'sap/ui/core/mvc/Controller',
	'sap/ui/model/odata/v2/ODataModel'
], function(Controller, ODataModel) {
	"use strict";

	return Controller.extend("asim.controller.ST.ST02", {

		onInit: function() {
		
			var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
			oRouter.getRoute("ST02").attachMatched(this._onRouteMatched, this);

			
		},

		_onRouteMatched : function (oEvent) {
			var oArgs, sPath;
			oArgs = oEvent.getParameter("arguments");
			sPath = oArgs.sPath;

			sPath = decodeURIComponent(sPath)
		
			this._bindElement(sPath);
			this._matchForm()
		},

		_bindElement : function (sPath) {
			var oView;
			
			oView = this.getView();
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
			
		},

		_matchForm : function () {

			var that = this;
			sap.ui.core.Fragment.load({
				name: "asim.view.CommonFragments.Test",
				controller: this
			}).then(function(oFragment) {
				// oFragment is the loaded fragment
				// Attach it to a certain view element, e.g., a block
				that.getView().byId("FisrtSection").addBlock(oFragment);
			});
			
		}
		
	});
});
