sap.ui.define(
    [
        "asim/controller/BaseController",
        'sap/ui/model/json/JSONModel',
        "sap/ui/core/IconPool",
        "sap/ui/model/Filter",
        "sap/ui/model/Sorter",
        "sap/m/MessageToast"
    ],
    function(BaseController,JSONModel,IconPool,Filter,Sorter,Message) {
      "use strict";
  
      var oRoleData;

      return BaseController.extend("asim.controller.App", {
        onInit() {
          this.getDocCount();
          var oViewModel,
          fnSetAppNotBusy,
          iOriginalBusyDelay = this.getView().getBusyIndicatorDelay();
  
          oViewModel = new JSONModel({
              busy : true,
              delay : 0,
              layout : "OneColumn",
              previousLayout : "",
              actionButtonsInfo : {
                  midColumn : {
                      fullScreen : false
                  }
              }
          });
          this.setModel(oViewModel, "appView");
  
          fnSetAppNotBusy = function() {
              oViewModel.setProperty("/busy", false);
              oViewModel.setProperty("/delay", iOriginalBusyDelay);
          };
  
          // since then() has no "reject"-path attach to the MetadataFailed-Event to disable the busy indicator in case of an error
          this.getOwnerComponent().getModel().metadataLoaded().then(fnSetAppNotBusy);
          this.getOwnerComponent().getModel().attachMetadataFailed(fnSetAppNotBusy);
  
          // apply content density mode to root view
          // this.getView().addStyleClass(this.getOwnerComponent().getContentDensityClass());

          var b = [];
          var c = {};
          //Fiori Theme font family and URI
          var t = {
              fontFamily: "SAP-icons-TNT",
              fontURI: sap.ui.require.toUrl("sap/tnt/themes/base/fonts/")
          };
          //Registering to the icon pool
          IconPool.registerFont(t);
          b.push(IconPool.fontLoaded("SAP-icons-TNT"));
          c["SAP-icons-TNT"] = t;
          //SAP Business Suite Theme font family and URI
          var B = {
              fontFamily: "BusinessSuiteInAppSymbols",
              fontURI: sap.ui.require.toUrl("sap/ushell/themes/base/fonts/")
          };
          //Registering to the icon pool
          IconPool.registerFont(B);
          b.push(IconPool.fontLoaded("BusinessSuiteInAppSymbols"));
          c["BusinessSuiteInAppSymbols"] = B;

      
          var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
          oRouter.getRoute("IM01").attachMatched(this._onRouteMatched, this);

          this._onRoleRead();
          
        },
    
        _onRoleRead: function () {
          var self = this;
          var oOdataModel = self.getOwnerComponent().getModel("roleManage");
          var sUserId = sap.ushell.Container.getUser().getId();
          var sUserEmail = sap.ushell.Container.getUser().getEmail();
          var sUserNm = sap.ushell.Container.getUser().getFullName();
          var aFilter = [];
          aFilter.push(new Filter("Userid", "EQ", sUserId));
          var sSorter = [];
          sSorter.push(new Sorter("Roletype", true));//false > desc, true > asc
  
          oOdataModel.read("/YI_ASIM0012C", {
            filters: aFilter,
            sorters: sSorter,
            success: function (oResults) {
              oRoleData = oResults.results;
            },
          });
  
        },

        _onRouteMatched : function (oEvent) {
          this.getDocCount();
            // 타겟 이름 가져오기
         
        
  
        },

        onFilterSelect: function (oEvent) {
          var Success = sap.ui.core.IconColor.Positive;
          var Default = sap.ui.core.IconColor.Default;
          var roleCnt = 0;
          var sRoleBukrs = [], sRoleEkorg = [];
          var sRoleType = "N", sRoleButton = "N", sRoleBukrsStr = "N", sRoleEkorgStr = "N";
          
          // 선택한 key
          var sKey = oEvent.getParameter("key");

          if(!oRoleData){
            this._onRoleRead();
          }

          oRoleData.forEach((item) => {
            if (!sRoleBukrs.includes(item.Bukrs)) {
              sRoleBukrs.push(item.Bukrs);
            }
            if (!sRoleEkorg.includes(item.Ekorg)) {
              sRoleEkorg.push(item.Ekorg);
            }
            if(sKey.indexOf(item.Roleid) === 0){
              roleCnt++;
              sRoleType = item.Roletype;
              if(item.Hiddenid){
                sRoleButton = item.Hiddenid;
              }
            }
          });

          sRoleBukrs.forEach((item,idx) => {
            if(idx === 0){
              sRoleBukrsStr = item
            }else{
              sRoleBukrsStr = sRoleBukrsStr+"|"+item;
            }
          });

          sRoleEkorg.forEach((item,idx) => {
            if(idx === 0){
              sRoleEkorgStr = item
            }else{
              sRoleEkorgStr = sRoleEkorgStr+"|"+item;
            }
          });

          if(sKey === "RouteMain"){
          } else if (roleCnt === 0 || sRoleType === "N") {
            Message.show("해당 매뉴에 대한 권한이 없습니다.");
            return;
          }
        
          // 선택한 아이템
          var oItem = oEvent.getParameters().item;
        
          // 선택한 아이템의 iconColor를 Success로 설정
          if (oItem instanceof sap.m.IconTabFilter) {
            oItem.setProperty('iconColor', Success);
          }
        
          // 부모의 모든 아이템을 가져옴
          var aAllItems = oItem.getParent().getItems();
        
          // IconTabFilter 요소만 필터링
          var aFilteredItems = aAllItems.filter(function(item) {
            return item instanceof sap.m.IconTabFilter;
          });
        
          // 필터링된 배열을 순회하면서 iconColor를 Default로 설정
          aFilteredItems.forEach(function(oOtherItem) {
            if (oOtherItem.getKey() !== sKey) {
              oOtherItem.setProperty('iconColor', Default);
            }
          });
        
          var oStorage = jQuery.sap.storage(jQuery.sap.storage.Type.session);
          oStorage.put("sRoleType", sRoleType);
          oStorage.put("sRoleButton", sRoleButton);
          oStorage.put("sRoleBukrs", sRoleBukrsStr);
          oStorage.put("sRoleEkorg", sRoleEkorgStr);
                   
          // 라우팅
          this.getRouter().navTo(sKey);
        },

        getDocCount: function () {
          var aModels = ["asim01Service", "BL01PopupService", "IV02PopupService", "EC01PopupService", "CC01PopupService", "IG01PopupService"];
          var aEntitySets = ["/YI_ASIM0010N", "/YI_ASIM0031N", "/YI_ASIM0052N", "/YI_ASIM0191N", "/YI_ASIM0071N", "/YI_ASIM0091N"];
          var aCounts = { CountIM: 0, CountBL: 0, CountIV: 0, CountEC: 0, CountCC:0, CountIG:0 };

          // var aModels = ["asim01Service", "asim03Service","asim05Service","asim07Service","asim09Service","asim150Service","asim190Service"];
          // var aEntitySets = ["/YI_ASIM0010N", "/YI_ASIM0030N","/YI_ASIM0050N","/YI_ASIM0070N","/YI_ASIM0090N","/YI_ASIM0150N","/YI_ASIM0190N"];
          // var aCounts = { CountIM: 0, CountBL: 0, CountIV: 0, CountIC: 0, CountIG: 0, CountMG:0, CountEC:0 };


          var aPromises = [];
        
          aModels.forEach((Model, index) => {
            var oModel = this.getOwnerComponent().getModel(Model);
            var sEntitySet = aEntitySets[index];
        
            // 각 모델에 대한 Promise 생성
            var oPromise = new Promise((resolve, reject) => {
              oModel.read(sEntitySet, {
                success: function (aResults) {
                  var oCount = aResults.results ? aResults.results.length : 0;
                  resolve({ index, oCount });
                },
                error: function (oError) {
                  reject(oError);
                }
              });
            });
        
            aPromises.push(oPromise);
          });
        
          // 모든 Promise가 완료되면 결과를 aCounts에 저장
          Promise.all(aPromises).then((aResolvedCounts) => {
            aResolvedCounts.forEach(({ index, oCount }) => {
              if (index === 0) {
                aCounts.CountIM = oCount;
              } else if (index === 1) {
                aCounts.CountBL = oCount;
              } else if (index === 2) {
                aCounts.CountIV = oCount;
              } else if (index === 3) {
                aCounts.CountEC = oCount;
              } else if (index === 4) {
                aCounts.CountCC = oCount;
              } else if (index === 5) {
                aCounts.CountIG = oCount;
              } 
            });
        
            // console.log("All counts: ", aCounts);
        
            // aCounts를 사용하여 새 모델을 생성하고 뷰에 설정
            var oCountModel = new JSONModel();
            oCountModel.setData(aCounts);
            this.getView().setModel(oCountModel, "countModel");
            oCountModel.refresh();
        
          }).catch((oError) => {
            console.log("Error occurred while reading: ", oError);
          });
        }
        
        
        
      
      });
    }
  );
  