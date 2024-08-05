sap.ui.define([
    "asim/controller/BaseController",
    'sap/ui/model/json/JSONModel'

],
    /**
     * @param {typeof sap.ui.core.mvc.Controller} Controller
     */
    function (BaseController,JSONModel) {
        "use strict";

        return BaseController.extend("asim.controller.Main", {
            onInit: function () {

                var oImgModel = new JSONModel({
                    imagePath: sap.ui.require.toUrl("asim/model/asim_banner.jpg")
                });
                this.getView().setModel(oImgModel, "img");
            }

           

         
         
        });
    });
