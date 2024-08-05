/**
 * eslint-disable @sap/ui5-jsdocs/no-jsdoc
 */

sap.ui.define([
        "sap/ui/core/UIComponent",
        "sap/ui/Device",
        "asim/model/models",
        "sap/ui/core/routing/History",
        "asim/controller/MessageBoxUtil"
    ],
    function (UIComponent, Device, models, History, MessageBoxUtil) {
        "use strict";

        return UIComponent.extend("asim.Component", {
            metadata: {
                manifest: "json"
            },

            /**
             * The component is initialized by UI5 automatically during the startup of the app and calls the init method once.
             * @public
             * @override
             */
            init: async function () {
                // call the base component's init function
                UIComponent.prototype.init.apply(this, arguments);

                // enable routing
                this.getRouter().initialize();

                // set the device model
                this.setModel(models.createDeviceModel(), "device");
                
                var oRouter = this.getRouter();

                // attach event
                oRouter.attachRouteMatched(this._onRouteMatched, this);
            },

            _onRouteMatched: function(oEvent) {
                // Get target name
                var sTargetArg = oEvent.getParameter("arguments"); 
                var sRouteMain = oEvent.getParameter("name")
                  // 여기에서 뒤로 가기 버튼 동작 재정의 로직을 추가
                var oHistory = History.getInstance();
                var sCurrentHash = oHistory._oHashChanger.getCurrentNavigationState().oldHash;
                
                // if (sCurrentHash.includes("create")) {
                //     // "create"가 포함된 경우의 로직
                //     console.log("Hash contains 'create'");
                //     MessageBoxUtil.showConfirm("이 페이지 종료 시 입력 내용 손실됨", function(bConfirmed) {
                //         if (bConfirmed) {
                //             console.log("예 버튼이 클릭되었습니다.");
                //         } else {
                //             return;
                //         }
                //     });
                // } else if (sCurrentHash.includes("update")) {
                //     // "update"가 포함된 경우의 로직
                //     console.log("Hash contains 'update'");
                // } 
                

                function isEmptyObject(obj) {
                    return Object.keys(obj).length === 0 && obj.constructor === Object;
                }
                
                if (sRouteMain === "RouteMain") {
                    var oIconTabBar = this.byId("App--iconTabBar"); 
                    if (oIconTabBar) {
                        oIconTabBar.setVisible(true);
                
                    }
                }
                else if (!isEmptyObject(sTargetArg)) {
                    var oIconTabBar = this.byId("App--iconTabBar"); 
                    if (oIconTabBar) {
                        oIconTabBar.setVisible(false);
                    }
                } else {
                    var oIconTabBar = this.byId("App--iconTabBar");  
                    if (oIconTabBar) {
                        oIconTabBar.setVisible(true);
                    }
                }
            
            }
        });
    }
);