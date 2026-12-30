sap.ui.define(
  [
    "asim/controller/BaseController",
    "sap/ui/model/odata/v2/ODataModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/model/Sorter",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/ui/core/Fragment",
    "sap/ui/core/format/NumberFormat",
    "asim/controller/FieldValidators",
    "asim/controller/MessageBoxUtil",
    "sap/ui/core/format/DateFormat",
    "sap/ui/core/date/UI5Date",
    "sap/ui/model/type/Currency",
    "sap/ui/export/Spreadsheet",
    "sap/ui/model/odata/v4/ODataModel",
    "asim/sheetjs/jszip",
    "asim/sheetjs/xlsx.full.min"

  ],
  function (BaseController,
	ODataModel,
	Filter,
	FilterOperator,
	Sorter,
	JSONModel,
	MessageToast,
	MessageBox,
	Fragment,
	NumberFormat,
	FieldValidators,
	MessageBoxUtil,
	DateFormat,
  UI5Date,
  Currency,
  Spreadsheet,
  ODataV4Model) {
    "use strict";

    var oDataView,
      sPreView,
      sDetalView,
      sBindModel_hDs,
      sBindModel_iDs,
      sBindModel_hEn,
      sBindModel_hEn2,
      sBindModel_iEn,
      sBindModel_rDs,
      sPath,
      sEditMode,
      sUuid,
      sPathList,
      sCreateUuid,
      sStList,
      oOriginalData,
      oTotalAmount,
      oOriginalTotal,
      sBindModel_iEn_Ref,
      oIvItem,
      oIgItem,
      oExItem,
      oDateFormat = DateFormat.getInstance({pattern: "yyyy-MM-dd"}),
      oPrintDateFormat = DateFormat.getDateInstance({ pattern: "yyyy.MM.dd" }),
      _bindingContext,
      _i18n,
      _vFlg;
    const oCurrencyFormat = NumberFormat.getCurrencyInstance({
        currencyCode: true,
        maxFractionDigits: 2, // 최대 2자리 소수점
        groupingEnabled: true, // 천 단위 구분자 사용
        groupingSeparator: ",", // 천 단위 구분자
        decimalSeparator: "." // 소수점 구분자
    });
    const HEADER_CREATE_GROUP_ID = "mv00HeaderCreateGroup";

    return BaseController.extend("asim.controller.ST.MV00", {
      oContext: null,
      _isAmountDistributed: false, // 금액배분 버튼 클릭 여부를 추적하는 플래그
      
      onInit: function () {
        this._setRouter("MV00");
        this.getView().setModel(new JSONModel({ fields: [] }), "igCopy");

        //onFieldChange 함수 Maximum Call Stack Size Exceeded 오류 방지 (반복 호출시 시간 텀을 둬서 처리) 
        this._ofcMode = 'serial';        // 기본: 직렬 처리
        this._ofcDelayMs = 10000;        // 'serial+delay'일 때 대기(ms)
        this._ofcQueue = Promise.resolve(); // 직렬 큐 체인
        this._headerCreateGroupId = HEADER_CREATE_GROUP_ID;
        this._headerDeferredBackup = null;
      },
      
      _ensureHeaderDeferredGroup: function (oModel) {
        if (!oModel || typeof oModel.setDeferredGroups !== "function") {
          return;
        }
        if (!this._headerDeferredBackup) {
          if (Array.isArray(oModel.aDeferredGroups)) {
            this._headerDeferredBackup = oModel.aDeferredGroups.slice();
          } else if (oModel.mDeferredGroups) {
            this._headerDeferredBackup = Object.keys(oModel.mDeferredGroups);
          } else {
            this._headerDeferredBackup = [];
          }
        }
        var aDeferredGroups = Array.isArray(oModel.aDeferredGroups) ? oModel.aDeferredGroups.slice() : [];
        if (!aDeferredGroups.length && oModel.mDeferredGroups) {
          aDeferredGroups = Object.keys(oModel.mDeferredGroups);
        }
        if (aDeferredGroups.indexOf(this._headerCreateGroupId) === -1) {
          aDeferredGroups.push(this._headerCreateGroupId);
          oModel.setDeferredGroups(aDeferredGroups);
        }
      },

      _restoreHeaderDeferredGroup: function (oModel) {
        if (!oModel || typeof oModel.setDeferredGroups !== "function") {
          return;
        }
        if (this._headerDeferredBackup) {
          oModel.setDeferredGroups(this._headerDeferredBackup);
          this._headerDeferredBackup = null;
        } else if (Array.isArray(oModel.aDeferredGroups)) {
          var aDeferredGroups = oModel.aDeferredGroups.slice();
          var iIndex = aDeferredGroups.indexOf(this._headerCreateGroupId);
          if (iIndex !== -1) {
            aDeferredGroups.splice(iIndex, 1);
            oModel.setDeferredGroups(aDeferredGroups);
          }
        }
      },

      _hasPendingItemSelection: function () {
        if (!Array.isArray(sStList) || !sStList.length) {
          return false;
        }
        return sStList.some(function (sId) {
          var oSmartTable = sap.ui.getCore().byId(sId + "--smartTable_edit");
          if (!oSmartTable || typeof oSmartTable.getTable !== "function") {
            return false;
          }
          var oTable = oSmartTable.getTable();
          return !!(oTable && typeof oTable.getSelectedIndices === "function" && oTable.getSelectedIndices().length);
        });
      },

      _afterHeaderSubmit: function (oReturn, bNoPendingChanges) {
        var oModel = this.getView().getModel();
        if (oModel) {
          this._restoreHeaderDeferredGroup(oModel);
        }

        if (sEditMode === "update") {
          sCreateUuid = sUuid;
        } else {
          var sNewUuid = null;
          if (
            oReturn &&
            oReturn.__batchResponses &&
            oReturn.__batchResponses[0] &&
            oReturn.__batchResponses[0].__changeResponses &&
            oReturn.__batchResponses[0].__changeResponses[0] &&
            oReturn.__batchResponses[0].__changeResponses[0].data
          ) {
            sNewUuid = oReturn.__batchResponses[0].__changeResponses[0].data.Uuid;
          } else {
            var oContext = this.getView().getBindingContext();
            if (oContext) {
              var oObject = oContext.getObject();
              if (oObject && oObject.Uuid) {
                sNewUuid = oObject.Uuid;
              }
            }
          }
          if (sNewUuid) {
            sCreateUuid = sNewUuid;
            sUuid = sNewUuid;
          }
          var oEditButton = this.byId("oEditButton");
          var oDeleteButton = this.byId("oDeleteButton");
          if (oEditButton) {
            oEditButton.setVisible(true);
          }
          if (oDeleteButton) {
            oDeleteButton.setVisible(true);
          }
        }

        this.getOwnerComponent().getModel(sBindModel_hDs).refresh();
        this.onItemRowSave();

        if (sEditMode === "update" && this.aItemsToDelete && this.aItemsToDelete.length > 0) {
          this.onConfirmDelete();
        }

        if (bNoPendingChanges && !this._hasPendingItemSelection() && this.getView().getBusy()) {
          this.getView().setBusy(false);
        }
      },

      _captureHeaderInputValues: function () {
        var oView = this.getView();
        if (!oView) {
          return null;
        }
        var oHeaderContext = oView.getBindingContext();
        if (!oHeaderContext) {
          return null;
        }
        var sHeaderPath = oHeaderContext.getPath();
        var oSnapshot = {};
        var aSmartFields = oView.findAggregatedObjects(true, function (oControl) {
          return oControl instanceof sap.ui.comp.smartfield.SmartField;
        });

        aSmartFields.forEach(function (oSmartField) {
          if (typeof oSmartField.getBindingContext !== "function") {
            return;
          }
          var oContext = oSmartField.getBindingContext();
          if (!oContext || oContext.getPath() !== sHeaderPath) {
            return;
          }
          var oBindingInfo = oSmartField.getBindingInfo && oSmartField.getBindingInfo("value");
          if (!oBindingInfo || !oBindingInfo.binding || typeof oBindingInfo.binding.getPath !== "function") {
            return;
          }
          var sPropertyPath = oBindingInfo.binding.getPath();
          if (!sPropertyPath) {
            return;
          }
          var vValue = oContext.getProperty(sPropertyPath);
          if (vValue !== undefined) {
            oSnapshot[sPropertyPath] = vValue;
          }
        });

        return Object.keys(oSnapshot).length ? oSnapshot : null;
      },

      _restoreHeaderInputValues: function (oSnapshot) {
        if (!oSnapshot) {
          return;
        }
        var oView = this.getView();
        if (!oView) {
          return;
        }
        var oContext = oView.getBindingContext();
        var oModel = oView.getModel();
        if (!oContext || !oModel) {
          return;
        }
        var sContextPath = oContext.getPath();
        Object.keys(oSnapshot).forEach(function (sPropertyPath) {
          var vValue = oSnapshot[sPropertyPath];
          if (vValue !== undefined) {
            oModel.setProperty(sContextPath + "/" + sPropertyPath, vValue);
          }
        });
        if (typeof oModel.checkUpdate === "function") {
          oModel.checkUpdate(true);
        }
      },

      // onTextFieldInit: function(oEvent) {
      //   const oDomRef = oEvent.getSource().getDomRef();
      //   if (oDomRef) {
      //       oDomRef.setAttribute("autocomplete", "on");
      //       oDomRef.setAttribute("name", "my-ui5-input"); // 브라우저가 자동완성 목록을 저장하는 키
      //   }
      // },

      setDetailTitle: async function() {
        function updateTitleControls(titleControl, titleControl2, i18nModel, key, value1, value2) {
          var titleText = i18nModel.getResourceBundle().getText("sPreView");
          if (value1) {
              titleControl.setText(`${titleText} (${value1}/${value2})`);
              titleControl2.setText(`${titleText} (${value1}/${value2})`);
          } else {
              titleControl.setText(`${titleText} (신규)`);
              titleControl2.setText(`${titleText} (신규)`);
          }
        }

        var checkControl = setInterval(function () {
          // Title 컨트롤을 가져옵니다.
          var titleControl = this.byId("headerTitle1");
          var titleControl2 = this.byId("headerTitle3");
          
          //총금액 필드를 가져옵니다.
          var totalAmount_edit,
              totalAmount_view,
              totalAmount_edit = sap.ui.getCore().byId("IMIT--totalAmount"),
              totalAmount_view = sap.ui.getCore().byId("IMIT--totalAmount_view");

          if(titleControl && titleControl2 && totalAmount_edit && totalAmount_view){
            clearInterval(checkControl);
               // 화면 아이디에 따라 Title 컨트롤의 텍스트를 설정합니다.
                var i18nModel = this.getView().getModel("i18n");

                if(sDetalView.indexOf("IM") >= 0){
                    var reqno = _bindingContext.getObject('Reqno');
                    var reqyr = _bindingContext.getObject('Reqyr');
                    updateTitleControls(titleControl, titleControl2, i18nModel, 'IM', reqno, reqyr);
                } 
               
                if (sDetalView.indexOf("BL") >= 0){
                    var blino = _bindingContext.getObject('Blino');
                    var bliyr = _bindingContext.getObject('Bliyr');
                    updateTitleControls(titleControl, titleControl2, i18nModel, 'BL', blino, bliyr);
                    totalAmount_edit.setVisible(false);
                    totalAmount_view.setVisible(false);
                }
               
                if (sDetalView.indexOf("IV") >= 0){
                    var belnr = _bindingContext.getObject('Belnr');
                    updateTitleControls(titleControl, titleControl2, i18nModel, 'IV', belnr, '');
                } 
              
                if (sDetalView.indexOf("EC") >= 0){
                    var eccno = _bindingContext.getObject('Eccno')
                    var eccyr = _bindingContext.getObject('Eccyr')
                    updateTitleControls(titleControl, titleControl2, i18nModel, 'EC', eccno, eccyr);
                    totalAmount_edit.setVisible(false);
                    totalAmount_view.setVisible(false);
                  } 
            
                if(sDetalView.indexOf("CC") >= 0){
                    var cclno = _bindingContext.getObject('Cclno')
                    var cclyr = _bindingContext.getObject('Reqyr')
                    updateTitleControls(titleControl, titleControl2, i18nModel, 'CC', cclno, cclyr);
                    totalAmount_edit.setVisible(false);
                    totalAmount_view.setVisible(false);
                } 
            
                if(sDetalView.indexOf("EX") >= 0){
                  var feeno = _bindingContext.getObject('Feeno')
                  var feeyr = _bindingContext.getObject('Feeyr')
                  updateTitleControls(titleControl, titleControl2, i18nModel, 'EX', feeno, feeyr);
                  totalAmount_edit.setVisible(false);
                  totalAmount_view.setVisible(false);
                } 
            
                if(sDetalView.indexOf("IG") >= 0){
                  var mblnr = _bindingContext.getObject('Mblnr')
                  var mjahr = _bindingContext.getObject('Mjahr')
                  updateTitleControls(titleControl, titleControl2, i18nModel, 'IG', mblnr, mjahr);
                  totalAmount_edit.setVisible(false);
                  totalAmount_view.setVisible(false);
                }
          }
          
        }.bind(this), 100);
      },

      _onRouteMatched: async function (oEvent) {
        this.oCurrency = '';
        this.aItemsToDelete = [];
        this._isAmountDistributed = false; // 새 문서 로드 시 금액배분 플래그 초기화
        var self = this;

        // this._getDialog();
       

        var removeFragment = ['ECIF','IGIF','IVIF','POIF','CCIF','BDIF','BJIF','IMIF','GSIF','BBIF','BLIF','IMIT'];
        removeFragment.forEach((item) => {
          if( Fragment.byId(item,item)){
            Fragment.byId(item,item).removeAggregation();
            Fragment.byId(item,item).removeAllAggregation();
            Fragment.byId(item,item).removeAssociation();
            Fragment.byId(item,item).removeAllAssociation();
            Fragment.byId(item,item).resetProperty();
          }
        });

        for (var i = 1; i <= 7; i++) {
          self.getView().byId("Section" + i).destroyBlocks();
        }

        self.getView().setBusy(true);

        var oArgs;
        oArgs = oEvent.getParameter("arguments");
        sPath = oArgs.sPath;
        sPreView = oArgs.sPreView;
        sDetalView = oArgs.sDetalView;
        sBindModel_hDs = oArgs.sBindModel_hDs;
        sBindModel_iDs = oArgs.sBindModel_iDs;
        sBindModel_hEn = oArgs.sBindModel_hEn.split("|")[0];
        sBindModel_hEn2 = oArgs.sBindModel_hEn.split("|")[1];
        sBindModel_iEn = oArgs.sBindModel_iEn;
        sBindModel_rDs = oArgs.sBindModel_rDs;
        sEditMode = oArgs.sEditMode;
        sStList = [];

        // console.log("sPath>>>"+sPath);
        // console.log("sEditMode>>>"+sEditMode);

        var oOdataModelh = self.getOwnerComponent().getModel(sBindModel_hDs);
        var oOdataModeli = self.getOwnerComponent().getModel(sBindModel_iDs);
        var oRefModel = self.getOwnerComponent().getModel(sBindModel_rDs);
        
        self.getView().setModel(null);
        self.getView().setModel(oOdataModelh);
        self.getView().setModel(oOdataModeli, sBindModel_iDs);
        self.getView().setModel(oRefModel,sBindModel_rDs);
       
        
        var oObjectPage = self.getView().byId("ObjectPageLayout");
        var cleanPath;
        if (sEditMode === "create") {
          self.byId("oEditButton").setVisible(false);
          self.byId("oDeleteButton").setVisible(false);
          self.byId("oPostCancleButton").setVisible(false);
          self.byId("oReProcessButton").setVisible(false);
          oObjectPage.setShowFooter(true);
        } else {
          self.byId("oEditButton").setVisible(true);
          self.byId("oDeleteButton").setVisible(false);
          self.byId("oPostCancleButton").setVisible(false);
          self.byId("oReProcessButton").setVisible(false);
          oObjectPage.setShowFooter(false);
        }

        sPath = decodeURIComponent(sPath);
        // console.log("sPath>>>>>"+sPath);
        await self._sPathListSet(oArgs);
        self._setInitialModel();
        self._onFieldSetRead(sDetalView);
        self._roleCheckD();
        
        // 이연성 i18n 동적 텍스트 모델 컨트롤
        var i18nModel = self.getView().getModel("i18n");
        var oBundle = i18nModel.getResourceBundle();
        // 헤더 텍스트 변경
        oBundle.aPropertyFiles[0].mProperties["sPreView"] = sPreView;
        _i18n = this.getOwnerComponent().getModel('i18n').getResourceBundle();               
        // 모델을 업데이트하여 뷰에 변경 사항을 반영합니다.
        i18nModel.refresh(true);
        
        await this._smartTableSetLoop()
        await this.onBukrsInit();
        await this.onEkorgInit();
        await this.onNetwrInit();
        
        // 화면별 버튼 제어 
        self._buttonControl();
      },

      _smartTableSetLoop : async function(){
        await this.sleep(2000);
        if(oDataView === undefined){
          await this.sleep(1000);
          this._smartTableSetLoop();
          return;
        }
        oDataView.forEach((item) => {
          this._smartTableSet(item);
        });
        this._bindElement();
      },

      sleep: function (ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
      },

      _ensureTotalModel: function () {
        var oTotalModel = this.getView().getModel("totalModel");
        if (!oTotalModel) {
          oTotalModel = new sap.ui.model.json.JSONModel({
            totalAmount: ""
          });
          this.getView().setModel(oTotalModel, "totalModel");
        }
        return oTotalModel;
      },

      _getCurrencyValue: function () {
        if (sDetalView && sDetalView.indexOf("IV") >= 0) {
          var oContext = this.getView && this.getView().getBindingContext ? this.getView().getBindingContext() : null;
          if (oContext && typeof oContext.getProperty === "function") {
            var sIvCurrency = oContext.getProperty("Ivwae") || oContext.getProperty("Waers");
            if (sIvCurrency) {
              return sIvCurrency;
            }
          }
        }

        var oNetwrElement = sap.ui.getCore().byId("BJIF--Netwr-sfDisp");
        var oNetwr = "";

        if (oNetwrElement && typeof oNetwrElement.getValue === "function") {
          oNetwr = oNetwrElement.getValue();
        } else if (oNetwrElement && typeof oNetwrElement.getText === "function") {
          oNetwr = oNetwrElement.getText();
        }

        return oNetwr || "";
      },

      _getFooterTotals: function () {
        var oContext = this.getView && this.getView().getBindingContext ? this.getView().getBindingContext() : null;
        var oObject = oContext && typeof oContext.getObject === "function" ? oContext.getObject() : null;
        var sCurrency = this._getCurrencyValue();
        var vAmount;

        if (sDetalView && sDetalView.indexOf("IV") >= 0) {
          vAmount = oObject && oObject.Ivamt;
          if (!sCurrency && oObject && oObject.Ivwae) {
            sCurrency = oObject.Ivwae;
          }
          var oIvamtElement = sap.ui.getCore().byId("IVIF--Ivamt");
          if ((vAmount === undefined || vAmount === null || vAmount === "") && oIvamtElement) {
            if (typeof oIvamtElement.getValue === "function") {
              vAmount = oIvamtElement.getValue();
            } else if (typeof oIvamtElement.getText === "function") {
              vAmount = oIvamtElement.getText();
            }
          }
        } else {
          var oTotalElement = sap.ui.getCore().byId("BJIF--Netwr");
          if (oTotalElement && typeof oTotalElement.getValue === "function") {
            vAmount = oTotalElement.getValue();
          } else if (oTotalElement && typeof oTotalElement.getText === "function") {
            vAmount = oTotalElement.getText();
          } else if (oObject && oObject.Netwr !== undefined) {
            vAmount = oObject.Netwr;
            if (!sCurrency && oObject.Waers) {
              sCurrency = oObject.Waers;
            }
          }
        }

        if (vAmount === undefined || vAmount === null || vAmount === "") {
          vAmount = 0;
        }

        return {
          amount: vAmount,
          currency: sCurrency
        };
      },

      _updateFooterTotalAmount: function () {
        var oTotalModel = this._ensureTotalModel();
        var oTotals = this._getFooterTotals();
        var sFormattedTotal = this._formatTotalAmount(oTotals.amount, oTotals.currency);
        oTotalModel.setProperty("/totalAmount", sFormattedTotal);
        oTotalModel.refresh();
      },

      _getCurrencyDecimals: function (currency) {
        return ['JPY', 'KRW', 'VND'].includes(currency) ? 0 : 2;
      },

      _formatTotalAmount: function (amount, currency) {
        var sAmount = amount === undefined ? "" : String(amount);
        var numericString = sAmount.replace(/[^0-9.-]/g, '');
        var nAmount = Number(numericString);
        if (isNaN(nAmount)) {
          nAmount = 0;
        }
        var decimals = this._getCurrencyDecimals(currency);
        var formatted = nAmount.toLocaleString(undefined, {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals
        });
        return currency ? formatted + ' ' + currency : formatted;
      },

      // 이연성 0913 _sPathListSet 수정
      // 2024 03 08 BindElement 이전 속성 제거 로직 변경
      _sPathListSet: async function(oArgs) {
        var self = this;
        
        //내부로직 1.속성제거
        function deleteProp(obj) {

          var oModel = self.getView().getModel();
          var oMetadata = oModel.getServiceMetadata();

          var correctEntity = oMetadata.dataServices.schema[0].entityType.find(entity => {
            return entity.name === sBindModel_hEn + 'Type';
          });

          if (correctEntity) {
            var aEssFields = correctEntity.property.map(property => property.name);
            
            Object.keys(obj).forEach((prop) => {
              // aEssFields 배열에 없는 키만 삭제
              if (!aEssFields.includes(prop)) {
                delete obj[prop];
              }
            });
            
          } else {
            console.log("속성 제거용 메타데이터 조회 실패");
          }

        }
        //내부로직 2.날짜타입 변환
        function convertStringToDate(obj) {
            Object.keys(obj).forEach((item) => {
                if (self.dateIsValid(new Date(obj[item])) && obj[item].toDateString().length === 15) {
                    obj[item] = new Date(obj[item]);
                }
            });
        }
    
        if (sPath.split("'")[1] !== undefined && sEditMode === "update") {
          sUuid = sPath.split("'")[1];
          self.byId("oEditButton").setVisible(true);
          self.byId("oDeleteButton").setVisible(false);
        } else {
          sUuid = "";
          if (sPath === "new") {
            sPathList = {};
          } else {
           
            var sPathObj = JSON.parse(sPath);
            sPathList = sPathObj;

            var oModel = this.getView().getModel(sBindModel_rDs);

            try {
              const result = await new Promise((resolve, reject) => {
                  oModel.read(sPathList.split("|")[0], {
                      success: resolve,
                      error: reject
                  });
              });

                sPathList = result;

                deleteProp(sPathList);

                // 헤더 참조 생성 시 초기 데이터 설정
                //신라SG 입고 환급인경우
                if(sBindModel_rDs === "asim05Service"){
                  sPathList.Belnr = '';
                  sPathList.Rfche = 'X';
                }

                // self._masterTableColSet(sPathList);

                // convertStringToDate(sPathList);
  
            } catch (e) {
              console.error(e);
              //B/L 이미 생성 완료된 문서인 경우 오류 메세지 출력과 함께 BACK
              if(sPathList.indexOf("BL">= 0 )){
                if (e.statusCode === "404") {
                  MessageBox.error("이미 B/L 문서가 생성 완료된 참조 문서입니다.", {
                    actions: [sap.m.MessageBox.Action.OK], // "확인" 버튼만 표시
                    styleClass: "sapUiSizeCompact",
                    onClose: function(sAction) {
                      if (sAction === sap.m.MessageBox.Action.OK) {
                        self.getOwnerComponent().getRouter().navTo(sDetalView);
                      }
                    }.bind(self)
                  });                  
                }
              }
            }
          }
          self.getView().setBusy(false);
        }
      },
  
      dateIsValid: function (date) {
          return date instanceof Date && !isNaN(date);
      },

      _parseIgDateOnly: function (vValue) {
        var oMatch;
        var oDate;
        var iYear;
        var iMonth;
        var iDay;
        var sValue;

        if (!vValue) {
          return null;
        }

        if (vValue instanceof Date) {
          if (!this.dateIsValid(vValue)) {
            return null;
          }
          return UI5Date.getInstance(vValue.getFullYear(), vValue.getMonth(), vValue.getDate());
        }

        if (typeof vValue !== "string") {
          return null;
        }

        sValue = vValue.trim();
        if (!sValue) {
          return null;
        }

        oMatch = /^\/Date\((-?\d+)(?:[+-]\d+)?\)\/$/.exec(sValue);
        if (oMatch) {
          oDate = UI5Date.getInstance(parseInt(oMatch[1], 10));
          return this.dateIsValid(oDate) ? UI5Date.getInstance(oDate.getFullYear(), oDate.getMonth(), oDate.getDate()) : null;
        }

        oMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:T.*)?$/.exec(sValue) ||
          /^(\d{4})[./]\s*(\d{1,2})[./]\s*(\d{1,2})\.?$/.exec(sValue) ||
          /^(\d{4})(\d{2})(\d{2})$/.exec(sValue);

        if (!oMatch) {
          return null;
        }

        iYear = parseInt(oMatch[1], 10);
        iMonth = parseInt(oMatch[2], 10);
        iDay = parseInt(oMatch[3], 10);
        oDate = UI5Date.getInstance(iYear, iMonth - 1, iDay);

        if (
          oDate.getFullYear() !== iYear ||
          oDate.getMonth() !== iMonth - 1 ||
          oDate.getDate() !== iDay
        ) {
          return null;
        }

        return oDate;
      },

      _formatIgDateOnly: function (vValue) {
        var oDate = this._parseIgDateOnly(vValue);

        return oDate ? oDateFormat.format(oDate) : "";
      },

      _getIgItemFieldConfig: function (item) {
        if (!item || item.Progid !== "IG01" || item.Viewid !== "IMIT" || item.Viewtp !== "G") {
          return item;
        }

        // 입고 품목의 박스수량 제외 및 최대저장기간 읽기 전용 처리
        var config = Object.assign({}, item);
        ["Fieldall", "Fieldcre", "Fieldupd", "Fieldseq"].forEach(function (key) {
          var fields = (config[key] || "").split("|").filter(function (field) {
            return field && field !== "Box" && (key === "Fieldall" || field !== "Maxlz");
          });
          if (key === "Fieldall") {
            ["Maxlz", "Vfdat"].forEach(function (field) {
              if (fields.indexOf(field) < 0) fields.push(field);
            });
          } else if (key === "Fieldcre" && fields.indexOf("Vfdat") < 0) {
            fields.push("Vfdat");
          }
          config[key] = fields.join("|");
        });
        return config;
      },

      _smartTableSet: async function (item){

        var self = this;
        if (item.Viewtp === "G") {

          var oSmartTable_edit = Fragment.byId(item.Viewid,"smartTable_edit");
          var cSmartTable_edit = Fragment.byId(item.Viewid,"smartTable_edit","Table");

          if(oSmartTable_edit === undefined && cSmartTable_edit === undefined){
            await this.sleep(1000);
            self._smartTableSet(item)
            return;
          }
          if (sPath.startsWith("\"") && sPath.endsWith("\"")) {
              sPath = sPath.substring(1, sPath.length - 1);
          }

          var aItems = sPath.split("|");

          var iCount = aItems.length;

          console.log("Split된 아이템 개수:", iCount);
          console.log(aItems);
          var oOdataModel_edit = self.getOwnerComponent().getModel(sBindModel_iDs);
          if (iCount > 10) {
            oSmartTable_edit.getTable().setVisibleRowCount(iCount);
          }
          oSmartTable_edit.setModel(oOdataModel_edit);
          oSmartTable_edit.setEntitySet(sBindModel_iEn);
          oSmartTable_edit.setTableBindingPath("to_Item>/");
          oSmartTable_edit.setHeader(item.Viewnm);
          
          var oSmartTable_view = Fragment.byId(item.Viewid,"smartTable_view");
          var oOdataModel_view = self.getOwnerComponent().getModel(sBindModel_hDs);
          oSmartTable_view.setModel(oOdataModel_view);
          oSmartTable_view.setEntitySet(sBindModel_hEn2);
          oSmartTable_view.setTableBindingPath("to_Item");
          oSmartTable_view.setHeader(item.Viewnm);

          if (item.Progid === "IG01" && item.Viewid === "IMIT") {
            oSmartTable_edit.setIgnoredFields("Box");
            oSmartTable_view.setIgnoredFields("Box");
          }

          var oFieldall = item.Fieldall;
          oFieldall = oFieldall.replaceAll("|", ",");

          oSmartTable_edit.setInitiallyVisibleFields(oFieldall);
          oSmartTable_edit.setRequestAtLeastFields(oFieldall);

          oSmartTable_view.setInitiallyVisibleFields(oFieldall);
          oSmartTable_view.setRequestAtLeastFields(oFieldall);

          if(sEditMode === "create"){
            oSmartTable_edit.setVisible(true);
            oSmartTable_view.setVisible(false);
          }
          //this._bindElement();
        }

      },
      /**
       * 초기화 및 구성
       */
      _setInitialModel: function () {
        var self = this;
        if (sUuid === "") {
          if(sPath === "new"){
            //신규생성
            self._fetchAndSetEmptyDataStructure();
          }else{
            //참조생성
            self._referenceCreate();
          }
        } else {
          self.getRowData();
        }
      },

      waitForBindingContext : function(view) {
        return new Promise((resolve, reject) => {
          var interval = setInterval(() => {
            var oBindingContext = view.getBindingContext();
            if (oBindingContext) {
              clearInterval(interval);
              resolve(oBindingContext);
            }
          }, 500); // 0.5초 간격으로 체크
        });
      },
      

      _buttonControl : async function() {
        var that = this;
        var _pageControl, _editButton, _deleteButton, _postCancleButton,_reProcessButton, _orderPrintButton, _itemCreate, _itemDelete, _itemCopy, _itemDiv, _object, _chkReq, _chkBlc, _chkPgb, _templateBtn, _iFileUploader, _uploadBtn, _uploadSeparator;
        _pageControl = sap.ui.getCore(); 
        _editButton = this.getView().byId("oEditButton");
        _deleteButton = this.getView().byId("oDeleteButton");
        _postCancleButton = this.getView().byId("oPostCancleButton");
        _reProcessButton = this.getView().byId("oReProcessButton");
        _orderPrintButton = this.getView().byId("oOrderPrintButton");
       

        var checkControls = setInterval(function() {
            var _itemCreate = _pageControl.byId("IMIT--createBtn");
            var _itemDelete = _pageControl.byId("IMIT--deleteBtn");
            var _itemCopy = _pageControl.byId("IMIT--copyBtn");
            var _itemDiv = _pageControl.byId("IMIT--divBtn");
          

            if (_itemCreate && _itemDelete && _itemCopy && _itemDiv) {
                clearInterval(checkControls);
                that.getView().setBusy(true);

              //상세 페이지에 바인딩된 데이터 가져오기 
              that.waitForBindingContext(that.getView()).then((oBindingContext) => {
                var _object = oBindingContext.getObject();
                var _chkReq =  _object.Rqche;
                var _chkBlc = _object.Blche;
                var _chkPgb = _object.Postgb;
                    _uploadSeparator =  _pageControl.byId("IMIT--uploadSeparator");
                    _templateBtn = _pageControl.byId("IMIT--templateBtn");
                    _iFileUploader = _pageControl.byId("IMIT--iFileUploader");
                    _uploadBtn = _pageControl.byId("IMIT--uploadBtn");
                   

                    if(sDetalView === "IM01"){
                      _templateBtn.setVisible(true);
                      _iFileUploader.setVisible(true);
                      _uploadBtn.setVisible(true);
                    }
                    //페이지별 버튼 제어
                    if(sDetalView === "IM03" || sDetalView === "IM04"){
                      _itemCreate.setEnabled(false);
                      _itemDelete.setEnabled(false);
                    }
                    if(sDetalView.indexOf("BL") >= 0){
                      _itemCreate.setEnabled(false);
                      _itemDelete.setEnabled(false);
                    }
            
                    if(sDetalView.indexOf("IV") >= 0){
                      // _editButton.setVisible(true);
                      _itemCreate.setVisible(false);
                      _itemCopy.setVisible(false);
                      if (_itemDelete) {
                        _itemDelete.setVisible(true);
                        _itemDelete.setEnabled(true);
                      }
                      _itemDiv.setVisible(false);
                      //신라SG 입고 환급인경우
                      if(sBindModel_rDs === "asim05Service"){
                        _itemDiv.setVisible(true);
                      }
                    }
            
                    if(sDetalView.indexOf("EC") >= 0){
                      _itemCreate.setVisible(false);
                      _itemDelete.setVisible(false);
                      _itemCopy.setVisible(false);
                      _pageControl.byId("IMIT--totalAmount").setVisible(false);
                    }
            
                    if(sDetalView.indexOf("CC") >= 0){
                      _itemCreate.setVisible(false);
                      _itemDelete.setVisible(false);
                      _itemCopy.setVisible(false);
                      _pageControl.byId("IMIT--totalAmount").setVisible(false);
                    }
            
                    if(sDetalView.indexOf("IG") >= 0){
                      _itemCreate.setVisible(false);
                      _itemDelete.setVisible(false);
                      _itemCopy.setVisible(sEditMode === "create");
                      _itemCopy.setEnabled(sEditMode === "create");
                      // 신라SG 수입 입고 재처리 프로세스 사용 안함 2025-07-24
                      _reProcessButton.setVisible(false);
                      _pageControl.byId("IMIT--totalAmount").setVisible(false);
                    }

                    if (_orderPrintButton) {
                      var oListViewModel = that.getView().getModel("listView");
                      var bCreateMode = oListViewModel && oListViewModel.getProperty("/createMode");
                      var bIsIMDetail = !!(sDetalView && sDetalView.indexOf("IM") >= 0);
                      _orderPrintButton.setVisible(bIsIMDetail && !bCreateMode);
                    }
            
                    if(sDetalView.indexOf("EX") >= 0){
                      _itemCreate.setVisible(false);
                      _itemDelete.setVisible(false);
                      _itemCopy.setVisible(false);
                      _pageControl.byId("IMIT--totalAmount").setVisible(false);
                      _itemDiv.setVisible(true);
                      if(_chkPgb){
                        _editButton.setVisible(false);
                        _postCancleButton.setVisible(true);
                      }
                    }
            
                    //계약 완료 상태시에는 수정 삭제 불가능
                    if(_chkReq){
                      _editButton.setVisible(false);
                    }
            
                    //납품 완료 상태시에는 수정 삭제 불가능
                    if(sDetalView.indexOf("IM") < 0 && _chkBlc){
                      _editButton.setVisible(false);
                    }
            
                    if(_object.ChkFollow){
                      _itemCreate.setVisible(false);
                      _itemDelete.setVisible(false);
                      _itemCopy.setVisible(false);
                      _deleteButton.setVisible(false);
                    }
                    that.getView().setBusy(false); // 처리 완료 후 setBusy 상태 해제
                });
            }
        }, 100); // 100 밀리초마다 체크

        that.getView().setBusy(false);
      },

      getRowData: async function () {
        var self = this;
        var oView = self.getView();
        var oOdataModel = oView.getModel(sBindModel_iDs);
        
        var aFilter = [];
        aFilter.push(new Filter("ParentUUID", "EQ", sUuid));
        
        var sSorter = [];
        sSorter.push(new Sorter("Itmno", false)); // true면 오름차순, false면 내림차순
    
        await oOdataModel.read("/" + sBindModel_iEn, {
            filters: aFilter,
            sorters: sSorter,
            // URL 파라미터 지정
            urlParameters: {
                "$top": "9999"  
            },
            success: self._handleModelReadSuccess.bind(self),
            error: self._handleModelReadError.bind(self),
        });
      },
    

      _fetchAndSetEmptyDataStructure: function () {
        var self = this;
        var sSet = "/" + sBindModel_hEn2;
        self.getView().getModel().read(sSet, {
            success: self._handleModelReadSuccess.bind(self),
            error: self._handleModelReadError.bind(self),
          });
      },

      _referenceCreate: async function () {
        var self = this;
        var oView = self.getView();
        var oOdataModel = oView.getModel(sBindModel_iDs);
        var aFilter = [];
        var aFilterOr = [];
        var aFilterItem = [];
        var sSet;

        //수입계약 참조 item filter setting
        if(sDetalView.indexOf("IM") >= 0){
          if(sDetalView === "IM04"){
            sBindModel_iEn_Ref = "YI_ASIM0022N";
            var sEbeln = sPath.split("'")[1];
            aFilter.push(new Filter("Ebeln", "EQ", sEbeln));
            sSet = sPath.split("|");
            sSet.forEach(function (item) {
              aFilter.push(new Filter("Ebelp", "EQ", item.split("'")[3]));
            });
            await oOdataModel.read("/" + sBindModel_iEn_Ref, {
              filters: aFilter,
              success: self._handleModelReadSuccess.bind(self),
              error: self._handleModelReadError.bind(self),
            });
          } else if (sDetalView === "IM03") {
            sBindModel_iEn_Ref = "YI_ASIM0023N";
            sSet = sPath.split("|");
      
            sSet.forEach(function (item) {
              // item 형식: "'100002','10'"
              var parts = item.split("'");
              var zebeln = parts[1];
              var zebelp = parts[3];
      
              var aFilterAnd = [];
              aFilterAnd.push(new Filter("Zebeln", "EQ", zebeln));
              aFilterAnd.push(new Filter("Zebelp", "EQ", zebelp));
              var oFilterAnd = new Filter({ filters: aFilterAnd, and: true });
              aFilterOr.push(oFilterAnd);
            });
      
            var oFilters = new Filter({ filters: aFilterOr, and: false });
            await oOdataModel.read("/" + sBindModel_iEn_Ref, {
              filters: [oFilters],
              success: self._handleModelReadSuccess.bind(self),
              error: self._handleModelReadError.bind(self),
            });
          } else {
            sSet = sPath.split("'")[1];
            aFilter.push(new Filter("ParentUUID", "EQ", sSet));
            await oOdataModel.read("/" + sBindModel_iEn, {
              filters: aFilter,
              success: self._handleModelReadSuccess.bind(self),
              error: self._handleModelReadError.bind(self),
            });
          }
       

        //BL생성 item filter setting
        }else if(sDetalView.indexOf("BL") >= 0){
          sPathList.Gewei = "KG"
          
          var aFilterOr = [];
          var sSorter = [];
          sSet = sPath.split("|");
          sSet.forEach(function (item) {
            aFilterOr.push(new Filter("Uuid", "EQ", item.split("'")[1]));
          });
          
          var aFilters = new Filter({ filters: aFilterOr, and: false});
          sSorter.push(new Sorter("Itmno", false));
          sBindModel_iEn_Ref = "YI_ASIM0042N";
          
          await oOdataModel.read("/" + sBindModel_iEn_Ref, {
            filters: [aFilters],
            sorters: sSorter,
            urlParameters: {
              "$top": "9999"  
            },
            success: self._handleModelReadSuccess.bind(self),
            error: self._handleModelReadError.bind(self),
          });
          
        //IV생성 item filter setting
        }else if(sDetalView.indexOf("IV") >= 0){

          var aFilterOr = [];
          sSet = sPath.split("|");

          if(sBindModel_rDs === "IV01PopupService" || sBindModel_rDs === "IV02PopupService"){
            sSet.forEach(function (item) {
              aFilterOr.push(new Filter("Uuid", "EQ", item.split("'")[1]));
            });
          } else if(sBindModel_rDs === "asim05Service"){
            sSet.forEach(function (item) {
              aFilterOr.push(new Filter("ParentUUID", "EQ", item.split("'")[1]));
            });
          }

          var aFilters = new Filter({ filters: aFilterOr, and: false});
          
          if(sBindModel_rDs === "IV01PopupService"){
            sBindModel_iEn_Ref = "YI_ASIM0062N";
          }else if(sBindModel_rDs === "IV02PopupService"){
            sBindModel_iEn_Ref = "YI_ASIM0063N";
          }else if(sBindModel_rDs === "asim05Service"){
            sBindModel_iEn_Ref = "YI_ASIM0061N";
          }

          await oOdataModel.read("/" + sBindModel_iEn_Ref, {
            filters: [aFilters],
            urlParameters: {
              "$top": "9999" 
            },
            success: self._handleModelReadSuccess.bind(self),
            error: self._handleModelReadError.bind(self),
          });

        //통관예정생성 item filter setting
        }else if(sDetalView.indexOf("EC") >= 0){

          var aFilterOr = [];
          sSet = sPath.split("|");
          sSet.forEach(function (item) {
            aFilterOr.push(new Filter("Uuid", "EQ", item.split("'")[1]));
          });
          
          var aFilters = new Filter({ filters: aFilterOr, and: false});
          sBindModel_iEn_Ref = "YI_ASIM0202N";

          await oOdataModel.read("/" + sBindModel_iEn_Ref, {
            filters: [aFilters],
            urlParameters: {
              "$top": "9999"  
            },
            success: self._handleModelReadSuccess.bind(self),
            error: self._handleModelReadError.bind(self),
          });

        //통관생성 item filter setting
        }else if(sDetalView.indexOf("CC") >= 0){

          var aFilterOr = [];
          var sRefdiv;
          sSet = sPath.split("|");
          sSet.forEach(function (item) {
            aFilterOr.push(new Filter("Uuid", "EQ", item.split("'")[3]));
            sRefdiv = item.split("'")[1];
          });

          if(sRefdiv === "BL"){
            sBindModel_iEn_Ref = "YI_ASIM0083N";
          }else if(sRefdiv === "EC"){
            sBindModel_iEn_Ref = "YI_ASIM0084N";
          }
          
          var aFilters = new Filter({ filters: aFilterOr, and: false});

          await oOdataModel.read("/" + sBindModel_iEn_Ref, {
            filters: [aFilters],
            urlParameters: {
              "$top": "9999"  
            },
            success: self._handleModelReadSuccess.bind(self),
            error: self._handleModelReadError.bind(self),
          });

        
        //수입입고 생성  item filter setting
        }else if(sDetalView.indexOf("IG") >= 0){

          var aFilterByItem = [];
          var aFilterByParent = [];
          sSet = sPath.split("|");
          sSet.forEach(function (item) {
            var sUuid = item.split("'")[1];
            if (!sUuid) {
              return;
            }

            if (item.indexOf("YI_ASIM0090N") >= 0) {
              aFilterByParent.push(new Filter("ParentUUID", "EQ", sUuid));
            } else {
              aFilterByItem.push(new Filter("Uuid", "EQ", sUuid));
            }
          });

            // sBindModel_iEn_Ref = "YI_ASIM0101N";

          var aFilters = [];

          if(sBindModel_rDs === "IG01PopupService"){
            sBindModel_iEn_Ref = "YI_ASIM0102N";
            if (aFilterByItem.length) {
              aFilters.push(new Filter({ filters: aFilterByItem, and: false}));
            }
            if (aFilterByParent.length) {
              aFilters.push(new Filter({ filters: aFilterByParent, and: false}));
            }
  
            var oFinalFilter = null;
            if (aFilters.length === 1) {
              oFinalFilter = aFilters[0];
            } else if (aFilters.length > 1) {
              oFinalFilter = new Filter({ filters: aFilters, and: false});
            }

            await oOdataModel.read("/" + sBindModel_iEn_Ref, {
              filters: oFinalFilter ? [oFinalFilter] : [],
              urlParameters: {
                "$top": "9999"  
              },
              success: self._handleModelReadSuccess.bind(self),
              error: self._handleModelReadError.bind(self),
            });
          }

          

         

        
        //부대비 생성  item filter setting
      }else if(sDetalView.indexOf("EX") >= 0){

        var aFilterOr = [];
        sSet = sPath.split("|");
        var aFilters;
        var sSorter = [];

        if(sDetalView === "EX01"){
          sBindModel_iEn_Ref = "YI_ASIM0142N";
        }else if(sDetalView === "EX02"){
          sBindModel_iEn_Ref = "YI_ASIM0143N";
        }else if(sDetalView === "EX03"){
          sBindModel_iEn_Ref = "YI_ASIM0144N";
        }else if(sDetalView === "EX04"){
          sBindModel_iEn_Ref = "YI_ASIM0145N";
        } 

        //품목참조
        if(sDetalView.indexOf("EX") >= 0 && sBindModel_rDs === "EX00PopupService"){
          sSet.forEach(function (item) {
            aFilterOr.push(new Filter("Uuid", "EQ", item.split("'")[1]));
          });
          aFilters = new Filter({ filters: aFilterOr, and: false});
          await oOdataModel.read("/" + sBindModel_iEn_Ref, {
            filters: [aFilters],
            urlParameters: {
              "$top": "9999"  
            },
            success: self._handleModelReadSuccess.bind(self),
            error: self._handleModelReadError.bind(self)
          });  
        //해더참조
        }else{
          var sParentUUID = sSet[0].split("'")[1];
          console.log("sParentUUID:"+sParentUUID);
          aFilterOr.push(new Filter("ParentUUID", "EQ", sParentUUID));
          sSorter.push(new Sorter("Feenp", false));
          await oOdataModel.read("/"+sBindModel_iEn_Ref, {
            filters: aFilterOr,
            sorters: sSorter,
            urlParameters: {
              "$top": "9999"  
            },
            success: self._handleModelReadSuccess.bind(self),
            error: self._handleModelReadError.bind(self)
          });
        }
          
      }
      
      
    },

      _handleModelReadSuccess: async function (oData) {
        var self = this;
        var oModelData = [];
        var to_Item = new JSONModel();
        var vTotalAmount = 0;
        await this.sleep(2000);
        if(sDetalView.indexOf("IV") >= 0){
          oIvItem = oData;
          // 선택된 아이템들의 금액 합.
          oIvItem.results.forEach((item, idx) => {
            var vIvwra = Number(item.Ivwra);
            vTotalAmount += vIvwra;
          });

          //헤더 금액 필드에 반영 Rmwwr
          var sBindPath = self.getView().getBindingContext().sDeepPath.split('/')[1];
          self.getView().getModel().oData[sBindPath].Rmwwr = vTotalAmount.toString();
          self.getView().getModel().refresh();
        }

        if(sDetalView.indexOf("IG") >= 0){
          oIgItem = oData;
        }

        if(sDetalView.indexOf("EX") >= 0){
          oExItem = oData;
          // 선택된 아이템들의 금액 합.
          oExItem.results.forEach((item, idx) => {
            var vNetwrFees = Number(item.NetwrFees);
            vTotalAmount += vNetwrFees;
          });

          // 2024/2/6 비활성화
          // 헤더 금액 필드에 반영 Rmwwr
          // var sBindPath = self.getView().getBindingContext().sDeepPath.split('/')[1];
          // var oRmwwrFees = self.getView().getModel().oData[sBindPath].RmwwrFees
          // // self.getView().getModel().oData[sBindPath].RmwwrFees = vTotalAmount.toString();
          // self.getView().getModel().oData[sBindPath].RmwwrFees = oRmwwrFees;
          // self.getView().getModel().refresh();
        }

        //통관 예정 
        if(sDetalView.indexOf("EC") >= 0){
          oData.results.forEach((item) => {
            item.Quacd = 'A'
          })
        }

        // if(sDetalView.indexOf("CC") >= 0){
        //   //헤더 금액 필드에 반영 Rmwwr
        //   var sBindPath = self.getView().getBindingContext().sDeepPath.split('/')[1];
        //   self.getView().getModel().oData[sBindPath].Ccwaek = 'KRW';
        //   self.getView().getModel().refresh();
        // }


        if (sUuid !== "") {
          for (var i = 0; i < oData.results.length; i++) {
            var oEmptyData = self._getEmptyDataStructure(oData.results[i]);
            if (oEmptyData) {
              oModelData.push(oEmptyData);
            }
            to_Item.setData(oModelData);
          }
        } else {
          if (oData.results && oData.results.length > 0) {
            if(sPath === "new"){
              var oEmptyData = self._getEmptyDataStructure(oData.results[0]);
              if (oEmptyData) {
                oModelData.push(oEmptyData);
              }
            }else{
              oData.results.forEach(function (item) {
                item.Uuid = "";
                oModelData.push(item);
              });
            }
          }
          to_Item.setData(oModelData);
        }
        self.getView().setModel(to_Item, "to_Item");
      },

      _onFieldSetRead: function (sPostView) {
        var self = this;
        var oView = self.getView();
        var oOdataModel = oView.getModel("viewManage");
        var aFilter = [];
        aFilter.push(new Filter("Progid", "EQ", sPostView));
        var sSorter = [];
        sSorter.push(new Sorter("Viewtp", true));
        sSorter.push(new Sorter("Viewob", false));

        oOdataModel.read("/YI_ASIM0000C", {
          filters: aFilter,
          sorters: sSorter,
          success: function (oResults) {
            oDataView = oResults.results.map(self._getIgItemFieldConfig.bind(self));
            for (var i = 1; i <= 7; i++) {
              self
                .getView()
                .byId("Section" + i)
                .destroyBlocks();
            }
            var oSR = oDataView.reduce(function (total, item) {
              self._matchForm(item);
              return total;
            }, {});
          },
        });

      },

      _matchForm: async function (item) {
        var self = this;
        var vViewtp = item.Viewtp;

        await Fragment.load({
          id: item.Viewid,
          name: "asim.view.CommonFragments." + item.Viewid,
          controller: self,
        }).then(function (oFragment) {
          // oFragment is the loaded fragment
          // Attach it to a certain view element, e.g., a block
          self.getView().byId("Section" + item.Viewob).addBlock(oFragment);
          self.getView().byId("Section" + item.Viewob + "_title").setTitle(item.Viewnm);

          if (vViewtp === "G") {
            sStList.push(item.Viewid);
          }else if (vViewtp === "B" && sEditMode === "create") {
            self._editModeFieldSetting(item, sEditMode);
          }
        });

        //self._bindElement();
      },
      
        _bindElement: async function (oRestoreSnapshot) {
          var self = this;
          var oView = self.getView();
          var oModel = oView.getModel();
          var isEditable = sEditMode === "create";

        if (isEditable) {
          oModel.resetChanges();
          oView.unbindElement();
          self._ensureHeaderDeferredGroup(oModel);
          self.oContext = oModel.createEntry(sBindModel_hEn, {
            groupId: self._headerCreateGroupId,
            changeSetId: self._headerCreateGroupId,
            properties: sPathList,
            success: function (e) {
              console.log("Entry created successfully", e);
            },
            error: function (e) {
              console.log("Error creating entry");
            },
          });
          oView.setBindingContext(self.oContext);
          oView.setBusy(false);
        } else {
            oModel.resetChanges();
            oView.unbindElement();
            oView.bindElement({
              path: sPath,
              events: {
                dataRequested: function () {
                  oView.setBusy(true);
                },
                dataReceived: function () {
                  oView.setBusy(false);
                },
              },
            });
            oView.setBusy(false);
          }
          await self.waitForBindingContext(self.getView()).then((oBindingContext) => {
            _bindingContext = oBindingContext;
          });
          if (oRestoreSnapshot) {
            self._restoreHeaderInputValues(oRestoreSnapshot);
          }
          self._updateFooterTotalAmount();
          await self.setDetailTitle();
        },

      _editModeFieldSetting: async function (item, sParam) {
        var oSplit_A,
            oSplit_C,
            oSplit_U,
            oSplit_N,
            oSplit_S,
            oFieldList = [];

        var self = this;

        if (sParam === "cancel" || sParam === "save") {
          if (item.Viewtp === "B") {
            var oSmartForm = Fragment.byId(
              item.Viewid,
              item.Viewid,
              "Form"
            );
            var oSmartFields = oSmartForm.getSmartFields();
            oSmartForm.setEditable(false);
            for (var i = 0; i < oSmartFields.length; i++) {
              var oField = oSmartFields[i];
              if (!oField.getUomEditable()) {
                oField.setUomEnabled(true);
              }
            }
            if(sDetalView.indexOf("IM") < 0 && sDetalView.indexOf("EX") < 0 ){
              //구매문서번호 임시 활성화
              sap.ui.getCore().byId("BLIF--Ebeln").setEnabled(true);
              sap.ui.getCore().byId("BLIF--Ebeln").setEditable(false);
            }
          } else if (item.Viewtp === "G") {
            var oSmartTable_edit = Fragment.byId(item.Viewid,"smartTable_edit","Table");
            oSmartTable_edit.setEditable(false);
          }
        } else {
          if (item.Viewid && item.Viewtp === "B") {
            oSplit_A = item.Fieldall.split("|");
            oSplit_C = item.Fieldcre.split("|");
            oSplit_U = item.Fieldupd.split("|");
            oSplit_S = item.Fieldseq.split("|");

            oSplit_A.forEach(function (itemB) {
              if (!oSplit_C.includes(itemB) && sParam === "create") {
                oFieldList.push(itemB);
              }
            });

          var _object;
          await self.waitForBindingContext(self.getView()).then((oBindingContext) => {
            _bindingContext = oBindingContext;
            _object = _bindingContext.getObject();
          });
          var oChkFollow = _object.ChkFollow;
          oSplit_A.forEach(function (itemB) {
            if (!oSplit_U.includes(itemB) && sParam === "update" && !oChkFollow) {
              oFieldList.push(itemB);
            } else if (!oSplit_S.includes(itemB) && sParam === "update" && oChkFollow){
              oFieldList.push(itemB);
            }
          });

            var oSmartForm = Fragment.byId(item.Viewid,item.Viewid,"Form");
            var oSmartFields = oSmartForm.getSmartFields();
            oSmartForm.setEditable(true);

            for (var i = 0; i < oSmartFields.length; i++) {
              var oField = oSmartFields[i];
              var sFullFieldName = oField.getId(); // Get ID of smartfield
              var sFieldName = sFullFieldName.split("--").pop();
              var oInputField = sFullFieldName+"-input";

              // fieldall에 없으면 숨김
              if (!oSplit_A.includes(sFieldName)) {
                oField.setVisible(false);
                console.log("필드 숨김:", sFieldName);
                continue;  // 다음 필드로 넘어감
              }

              oField.setVisible(true);
              
              if (oFieldList.includes(sFieldName)) {
                oField.setEnabled(false);
                oField.setUomEnabled(false);
              }
            }
          }
          if (item.Viewtp === "G") {
            var oSmartTable_edit = Fragment.byId(item.Viewid,"smartTable_edit","Table");
            var oTableData = this.getView().getModel("to_Item").getData();
            var oTableModel = this.getView().getModel("to_Item");
            oSmartTable_edit.setEditable(true);

            oSplit_N = item.Fieldnum.split("|");
            oSplit_N.forEach(function (itemN) {
              oFieldList.push(itemN);
              console.log(oFieldList)
            });
            if(oTableData){
              oTableData.forEach(function(oItem) {
                oSplit_N.forEach(function(sField) {
                    // oItem 객체 내에 sField 필드가 있는지 확인
                    if (oItem.hasOwnProperty(sField)) {
                        let formattedValue = oCurrencyFormat.format(oItem[sField], oItem.Waers).trim();
                        oItem[sField] = formattedValue.replace(/\s+\w+$/, ''); // 공백 뒤의 글자들 제거
                    }
                });
              });
            }
            oTableModel.refresh();
          }
          
        }
      },
      /* 신규 및 수정 버튼 클릭시*/
      toggleEditMode: async function (sParam) {

        var self = this;
        var _pageControl, _editButton, _itemCreate, _itemDelete, _itemCopy, _itemDiv, _postCancleButton,_reProcessButton,_templateBtn,_iFileUploader,_uploadBtn;
        _pageControl = sap.ui.getCore(); 
        _editButton = this.getView().byId("oEditButton");
        _itemCreate = _pageControl.byId("IMIT--createBtn");
        _itemDelete = _pageControl.byId("IMIT--deleteBtn");
        _itemCopy = _pageControl.byId("IMIT--copyBtn");
        _itemDiv = _pageControl.byId("IMIT--divBtn");
        _templateBtn = _pageControl.byId("IMIT--templateBtn");
        _iFileUploader = _pageControl.byId("IMIT--iFileUploader");
        _uploadBtn = _pageControl.byId("IMIT--uploadBtn");
        _postCancleButton = this.getView().byId("oPostCancleButton");
        _reProcessButton = this.getView().byId("oReProcessButton");
        
        await sStList.forEach(async function (sId) {
          
          var oSmartTable_edit = Fragment.byId(sId, "smartTable_edit");
          var oSmartTable_view = Fragment.byId(sId, "smartTable_view");
          var oObjectPage_edit = self.getView().byId("oEditButton")
          var oObjectPage_delete = self.getView().byId("oDeleteButton")
          var oOdataModel = self.getView().getModel("to_Item");
          await oSmartTable_edit.rebindTable();
          var oObjectPage = self.getView().byId("ObjectPageLayout"),
            bCurrentShowFooterState = oObjectPage.getShowFooter();
          if (sParam === "update") {
            if (!bCurrentShowFooterState) {
              if(sDetalView.indexOf("IM") >= 0){
                _uploadBtn.setVisible(false);
                _iFileUploader.setVisible(false);
                _templateBtn.setVisible(false);

            } 

              //IV
              if(sDetalView.indexOf("IV") >= 0){
                  _itemCreate.setEnabled(false);
                  _itemDelete.setEnabled(false);
                  _itemDiv.setVisible(false);
                  oObjectPage.setShowFooter(true);
                  oObjectPage_edit.setVisible(false);
                  oObjectPage_delete.setVisible(true);
                  oSmartTable_edit.setVisible(true);
                  oSmartTable_view.setVisible(false);
                  self.getView().setBusy(false);
                  //신라SG 입고 환급인경우
                  if(sBindModel_rDs === "asim05Service"){
                    _itemDiv.setVisible(true);
                  }
              } 

              oObjectPage.setShowFooter(true);
              oObjectPage_edit.setVisible(false);
              oObjectPage_delete.setVisible(true);
              if (_itemCopy) {
                _itemCopy.setVisible(sDetalView.indexOf("IG") >= 0 && sEditMode === "create");
              }
              oSmartTable_edit.setVisible(true);
              oSmartTable_view.setVisible(false);
              self.getView().setBusy(false);

              if(_bindingContext.getObject('ChkFollow')){
                oObjectPage_delete.setVisible(false);
              }
            } 
          }
  
          if (sParam === "cancel" && bCurrentShowFooterState) {
            oObjectPage.setShowFooter(false);
            oObjectPage_edit.setVisible(true);
            oObjectPage_delete.setVisible(false);
            if (_itemCopy) {
              _itemCopy.setVisible(false);
            }
            _postCancleButton.setVisible(false);
            _reProcessButton.setVisible(false);
            oSmartTable_edit.setVisible(false);
            oSmartTable_view.setVisible(true);
            self.getView().setBusy(false);
          }

          if (sParam === "save" && bCurrentShowFooterState) {
            oObjectPage.setShowFooter(false);
            oObjectPage_edit.setVisible(true);
            oObjectPage_delete.setVisible(false);
            if (_itemCopy) {
              _itemCopy.setVisible(false);
            }
            _postCancleButton.setVisible(false);
            _reProcessButton.setVisible(false);
            oSmartTable_edit.setVisible(false);
            oSmartTable_view.setVisible(true);
            self.getView().setBusy(false);
          }

          if (sParam === "fail" && bCurrentShowFooterState) {
            oObjectPage.setShowFooter(true);
            oObjectPage_edit.setVisible(false);
            oObjectPage_delete.setVisible(false);
            if (_itemCopy) {
              _itemCopy.setVisible(sDetalView.indexOf("IG") >= 0 && sEditMode === "create");
            }
            _postCancleButton.setVisible(false);
            _reProcessButton.setVisible(false);
            oSmartTable_edit.setVisible(true);
            oSmartTable_view.setVisible(false);
            self.getView().setBusy(false);
          }
  
          oDataView.forEach(function (item) {
            self._editModeFieldSetting(item, sParam);
          });
        });
      },

      onPressCreate: function (Viewid) {

        var self = this;
        var oModel = self.getView().getModel("to_Item");

        //수입 계약 발주정보-총금액 화폐 단위 
        var oNetwr = sap.ui.getCore().byId("BJIF--Netwr-sfDisp").getValue();
        // oModel의 존재 여부 확인
        if (!oModel) {
          oModel = new sap.ui.model.json.JSONModel([]); // 새로운 JSONModel을 생성
          self.getView().setModel(oModel, "to_Item");
        }

        var oData = oModel.getData();

        // 데이터가 없거나 정의되지 않은 경우 빈 배열로 초기화
        if (!oData || !Array.isArray(oData)) {
          oData = [];
        }

        //총금액 화폐단위 품목 정보에 매핑
        switch(oNetwr){
          case undefined :
            this.oCurrency = '';
            break;
            default :
            this.oCurrency = oNetwr;
            break;
        }

        if(sDetalView.indexOf("IM") >= 0){
          oData.push({
            Peinh : '1',
            Waers :  this.oCurrency
          });
        }

        if(sDetalView.indexOf("BL") >= 0){
          oData.push({
            Blpnh : '1',
            Waers :  this.oCurrency,
            Zdc1_p : '0',
            Zdc2_p : '1'
            
          });
        }
        oModel.setData(oData);
        // UI5 버전 업데이트 대응 2026.12.30
        // Fragment.byId(Viewid, "smartTable_edit").getTable().setModel(oModel);
        
        self.getView().setBusy(false);

      },

      _ensureIgCopyDialog: function () {
        var that = this;

        if (!this._pIgCopyDialog) {
          this._pIgCopyDialog = this.loadFragment({
            name: "asim.view.ST.Fragments.IGItemCopyDialog"
          }).then(function (oDialog) {
            that._oIgCopyDialog = oDialog;
            that.getView().addDependent(oDialog);
            return oDialog;
          });
        }

        return this._pIgCopyDialog;
      },

      _getIgCopyableFields: function () {
        var oSmartTable = sap.ui.getCore().byId("IMIT--smartTable_edit");
        var oTable = oSmartTable && oSmartTable.getTable && oSmartTable.getTable();
        var oGridConfig = Array.isArray(oDataView) ? oDataView.find(function (oItem) {
          return oItem.Viewtp === "G" && oItem.Viewid === "IMIT";
        }) : null;
        var aEditableFields = oGridConfig && oGridConfig.Fieldcre ? oGridConfig.Fieldcre.split("|") : [];
        var aCopyableFields = [];
        var mSeen = {};

        if (!oTable || typeof oTable.getColumns !== "function") {
          return [];
        }

        oTable.getColumns().forEach(function (oColumn) {
          var oP13nData = oColumn && oColumn.data ? oColumn.data("p13nData") : null;
          var sFieldKey = oP13nData && oP13nData.columnKey;
          var oLabel = oColumn && oColumn.getLabel ? oColumn.getLabel() : null;
          var sLabel = oLabel && oLabel.getText ? oLabel.getText() : sFieldKey;

          if (!sFieldKey || mSeen[sFieldKey]) {
            return;
          }
          if (typeof oColumn.getVisible === "function" && !oColumn.getVisible()) {
            return;
          }
          if (aEditableFields.length && aEditableFields.indexOf(sFieldKey) === -1) {
            return;
          }

          mSeen[sFieldKey] = true;
          aCopyableFields.push({
            key: sFieldKey,
            label: sLabel || sFieldKey
          });
        });

        return aCopyableFields;
      },

      _getIgFirstItemContext: function () {
        var oSmartTable = sap.ui.getCore().byId("IMIT--smartTable_edit");
        var oTable = oSmartTable && oSmartTable.getTable && oSmartTable.getTable();
        var oBinding = oTable && oTable.getBinding && oTable.getBinding("rows");
        var aContexts = oBinding && oBinding.getContexts ? oBinding.getContexts(0, 1) : [];

        return aContexts && aContexts.length ? aContexts[0] : null;
      },

      _getIgCopyLinkedFields: function (aFieldKeys) {
        var mLinkedFields = {
          Matnr: ["Maktx"],
          Werks: ["Werkst"],
          Lgort: ["Lgortt"],
          charc02: ["charc02d"],
          charc03: ["charc03d"],
          charc04: ["charc04d"],
          charc05: ["charc05d"]
        };
        var aExpandedFieldKeys = Array.isArray(aFieldKeys) ? aFieldKeys.slice() : [];

        aFieldKeys.forEach(function (sFieldKey) {
          (mLinkedFields[sFieldKey] || []).forEach(function (sLinkedFieldKey) {
            if (aExpandedFieldKeys.indexOf(sLinkedFieldKey) === -1) {
              aExpandedFieldKeys.push(sLinkedFieldKey);
            }
          });
        });

        return aExpandedFieldKeys;
      },

      _normalizeIgCopyValue: function (sFieldKey, vValue) {
        var aDateFields = ["Hsdat", "Vfdat"];

        if (aDateFields.indexOf(sFieldKey) === -1 || !vValue) {
          return vValue;
        }

        return this._formatIgDateOnly(vValue) || vValue;
      },

      _applyIgShelfLifeDate: function (rowData) {
        var oDateValue;
        var iPeriodDays;

        if (sDetalView.indexOf("IG") < 0 || !rowData) {
          return;
        }

        if (!rowData.Hsdat || rowData.Maxlz === "" || rowData.Maxlz === null || rowData.Maxlz === undefined) {
          rowData.Vfdat = "";
          return;
        }

        oDateValue = this._parseIgDateOnly(rowData.Hsdat);
        if (!oDateValue) {
          rowData.Vfdat = "";
          return;
        }

        iPeriodDays = parseInt(rowData.Maxlz, 10);
        if (isNaN(iPeriodDays)) {
          rowData.Vfdat = "";
          return;
        }

        if (rowData.Mtart === "VERP") {
          oDateValue = UI5Date.getInstance(9999, 11, 31);
        } else {
          oDateValue.setDate(oDateValue.getDate() + iPeriodDays + 1);
        }

        rowData.Vfdat = oDateFormat.format(oDateValue);
      },

      _applyIgShelfLifePeriod: function (rowData) {
        if (sDetalView.indexOf("IG") < 0 || !rowData || !rowData.Vfdat) {
          return "";
        }

        var manufactureDate = this._parseIgDateOnly(rowData.Hsdat);
        var expiryDate = this._parseIgDateOnly(rowData.Vfdat);
        if (!manufactureDate) return "소비기한을 선택하기 전에 제조일을 입력하세요.";
        if (!expiryDate) return "올바른 소비기한을 입력하세요.";

        var expiryText = oDateFormat.format(expiryDate);
        // 포장재의 기존 무기한 소비기한 유지
        if (rowData.Mtart === "VERP" && expiryText === "9999-12-31") return "";

        // 기존 제조일 + 저장기간 + 1일 계산식의 역산 및 일광절약시간 영향 제외
        var manufactureDay = Date.UTC(manufactureDate.getFullYear(), manufactureDate.getMonth(), manufactureDate.getDate());
        var expiryDay = Date.UTC(expiryDate.getFullYear(), expiryDate.getMonth(), expiryDate.getDate());
        var periodDays = Math.round((expiryDay - manufactureDay) / 86400000) - 1;
        if (periodDays < 0 || periodDays > 99999) {
          return "소비기한은 제조일 다음 날부터 최대저장기간 99,999일 이내로 선택하세요.";
        }

        rowData.Vfdat = expiryText;
        rowData.Maxlz = String(periodDays);
        return "";
      },

      onOpenIgCopyDialog: function () {
        var that = this;
        var oCopyModel = this.getView().getModel("igCopy");
        var oItemModel = this.getView().getModel("to_Item");
        var aItems = oItemModel && oItemModel.getData();
        var aCopyableFields = this._getIgCopyableFields();

        if (sDetalView.indexOf("IG") < 0 || sEditMode !== "create") {
          return;
        }

        if (!Array.isArray(aItems) || aItems.length < 2) {
          MessageBox.information("복사할 대상 품목이 2건 이상일 때 사용할 수 있습니다.");
          return;
        }

        if (!aCopyableFields.length) {
          MessageBox.information("복사 가능한 필드가 없습니다.");
          return;
        }

        oCopyModel.setProperty("/fields", aCopyableFields);

        this._ensureIgCopyDialog().then(function (oDialog) {
          var oList = Fragment.byId(that.getView().getId(), "igCopyFieldList");
          if (oList) {
            oList.removeSelections(true);
          }
          oDialog.open();
        });
      },

      onCloseIgCopyDialog: function () {
        var oList = Fragment.byId(this.getView().getId(), "igCopyFieldList");

        if (oList) {
          oList.removeSelections(true);
        }
        if (this._oIgCopyDialog) {
          this._oIgCopyDialog.close();
        }
      },

      onConfirmIgCopyDialog: function () {
        var oList = Fragment.byId(this.getView().getId(), "igCopyFieldList");
        var aSelectedContexts = oList ? oList.getSelectedContexts("igCopy") : [];
        var aFieldKeys = aSelectedContexts.map(function (oContext) {
          return oContext.getProperty("key");
        });
        var aExpandedFieldKeys = this._getIgCopyLinkedFields(aFieldKeys);
        var oItemModel = this.getView().getModel("to_Item");
        var aItems = oItemModel && oItemModel.getData();
        var oSourceContext = this._getIgFirstItemContext();
        var iSourceIndex = 0;
        var oSourceItem = Array.isArray(aItems) && aItems.length ? aItems[0] : null;
        var mSourceValues = {};
        var bShouldRecalculateShelfLife = aFieldKeys.indexOf("Hsdat") >= 0 || aFieldKeys.indexOf("Maxlz") >= 0;
        var bShouldRecalculatePeriod = aFieldKeys.indexOf("Vfdat") >= 0;

        if (!aFieldKeys.length) {
          MessageBox.information("복사할 필드를 선택하세요.");
          return;
        }

        if (!Array.isArray(aItems) || aItems.length < 2) {
          MessageBox.information("복사할 대상 품목이 없습니다.");
          return;
        }

        if (oSourceContext) {
          oSourceItem = oSourceContext.getObject();
          iSourceIndex = parseInt((oSourceContext.getPath() || "/0").replace("/", ""), 10);
          if (isNaN(iSourceIndex)) {
            iSourceIndex = 0;
          }
        }

        aExpandedFieldKeys.forEach(function (sFieldKey) {
          var vSourceValue = oSourceItem && Object.prototype.hasOwnProperty.call(oSourceItem, sFieldKey) ? oSourceItem[sFieldKey] : "";
          mSourceValues[sFieldKey] = this._normalizeIgCopyValue(sFieldKey, vSourceValue);
        }.bind(this));

        var sDateError = "";
        var aUpdatedItems = aItems.map(function (oOriginalItem, iIndex) {
          var oItem = Object.assign({}, oOriginalItem);
          if (iIndex === iSourceIndex) return oItem;

          aExpandedFieldKeys.forEach(function (sFieldKey) {
            oItem[sFieldKey] = mSourceValues[sFieldKey];
          });

          if (bShouldRecalculatePeriod) {
            sDateError = sDateError || this._applyIgShelfLifePeriod(oItem);
          } else if (bShouldRecalculateShelfLife) {
            this._applyIgShelfLifeDate(oItem);
          }
          return oItem;
        }.bind(this));
        if (sDateError) {
          MessageBox.warning(sDateError);
          return;
        }
        aUpdatedItems.forEach(function (oItem, iIndex) {
          Object.assign(aItems[iIndex], oItem);
        });

        oItemModel.refresh(true);
        this.onCloseIgCopyDialog();
        MessageToast.show("첫 번째 품목 기준으로 선택 필드를 일괄 복사했습니다.");
      },

      //헤더 삭제 시 
      onDelete: function () {

        var self = this;
        var oView = self.getView(),
        oOdataModel = oView.getModel(sBindModel_hDs),
        aCallUpdateArr = [],
        odata = {};
        odata.Loekz = "X";
        
        if(sDetalView.indexOf("BL") >= 0){
          var parts = sPath.split("guid'");
          var uuid = parts[1].split("'")[0];
          var oParam = { Uuid : uuid };
          oOdataModel.callFunction('/delete_order', {
            method: "POST",
            urlParameters: oParam,
            success: async function(oData, oResponse) {
              MessageBoxUtil.showMessage("삭제되었습니다.");
              self.getOwnerComponent().getRouter().navTo(sDetalView);
              self.getView().setBusy(false);
            },
            error: function(oError) {
              console.log(oError);
            }
          })
        } else if (sDetalView.indexOf("EX") >= 0 || sDetalView.indexOf("IV") >= 0 ) {
          var parts = sPath.split("guid'");
          var uuid = parts[1].split("'")[0];
          var oParam = { Uuid : uuid };
          oOdataModel.callFunction('/delete_invoice', {
            method: "POST",
            urlParameters: oParam,
            success: async function(oData, oResponse) {
              var oNavAddress = sDetalView.substr(0, 2) + '01';
              MessageBoxUtil.showMessage("삭제되었습니다.");
              self.getOwnerComponent().getRouter().navTo(oNavAddress);
              self.getView().setBusy(false);
            },
            error: function(oError) {
              console.log(oError);
            }
          })
        } else if (sDetalView.indexOf("IM") >= 0 || sDetalView.indexOf("EC") >= 0 || sDetalView.indexOf("CC") >= 0 || sDetalView.indexOf("IG") >= 0) {
          var parts = sPath.split("guid'");
          var uuid = parts[1].split("'")[0];
          var oParam = { Uuid : uuid };
          oOdataModel.callFunction('/delete_contract', {
            method: "POST",
            urlParameters: oParam,
            success: async function(oData, oResponse) {
              self.getView().setBusy(false);
              MessageBoxUtil.showMessage("삭제되었습니다.");
              var oNavAddress = sDetalView.substr(0, 2) + '01';
              self.getOwnerComponent().getRouter().navTo(oNavAddress);
              self.getView().setBusy(false);

            },
            error: function(oError, oResponse) {
              self.getView().setBusy(false);
              
              // 오류 메시지 추출
              var errorMsg = "처리 중 오류가 발생했습니다.";
              
              try {
                if (oError.responseText) {
                  var errorResponse = JSON.parse(oError.responseText);
                  if (errorResponse && errorResponse.error && errorResponse.error.message) {
                    errorMsg = errorResponse.error.message.value || errorMsg;
                  }
                }
              } catch (e) {
                console.error("오류 메시지 파싱 실패:", e);
              }
              
              // 기존 유틸리티를 사용하여 오류 메시지 표시
              MessageBoxUtil.showMessage(errorMsg);
              console.log(oError);
            }
          })
        } else {
          aCallUpdateArr.push(self._getODataUpdate(oOdataModel, "/"+sBindModel_hEn+"(guid'"+ sUuid +"')", odata));
          var aFilter = [];
          var itemUUID = [];
          aFilter.push(new Filter("ParentUUID", "EQ", sUuid));
          var aItemsToDelete = [];
          var aCallDeleteArr = [];
          var oItemModel = oView.getModel(sBindModel_iDs);
          oItemModel.read("/"+ sBindModel_iEn,{
            filters : aFilter,
            success : function(e){
              e.results.forEach(function(itemPath){
                itemUUID.push("/" + sBindModel_iEn + "(guid'" + itemPath.Uuid + "')")
              })
              itemUUID.forEach(function(sPath) {
                aCallDeleteArr.push(self._getODataUpdate(oItemModel, sPath, odata));
              });
              console.log(itemUUID);
            }
          })
          $.when.apply($, aCallUpdateArr).done(function(aReturn){
            $.when.apply($, aCallDeleteArr).done(function(aReturn){
              MessageBoxUtil.showMessage("삭제되었습니다.");
              window.history.go(-1);
              // self.getOwnerComponent().getRouter().navTo(sDetalView);
              self.getView().setBusy(false);
            }.bind(self));
          }.bind(self));
        }

      

      },

      //품목 삭제 버튼 클릭
      onPressDelete: function(Viewid) {
        var self = this,
            oView = self.getView(),
            oModel = oView.getModel("to_Item"),
            oTable = sap.ui.getCore().byId(Viewid+"--smartTable_edit").getTable(),
            aSelectedIndices = oTable.getSelectedIndices(),
            oOdataModel = oView.getModel(sBindModel_iDs),
            aItemsToDelete = [],
            oData = oModel.oData;
    
        // 삭제하려는 항목의 수와 전체 항목의 수를 비교합니다.
        if (aSelectedIndices.length >= oData.length) {
            sap.m.MessageBox.error("최소 한 개의 데이터는 남겨둬야 합니다.");
            
            oView.setBusy(false);
            return;
        }
    
        // 선택한 행의 인덱스를 반대로 정렬 (삭제 시 인덱스 문제 방지)
        aSelectedIndices.sort(function(a, b) {
            return b - a;
        });
    
        // 선택한 인덱스를 순회하며 처리
        aSelectedIndices.forEach(function(iIndex) {
            var oContext = oTable.getContextByIndex(iIndex),
                oRow = oContext.getObject(),
                sPath = oContext.getPath().split("/").pop(); // 해당 항목의 경로를 가져옵니다.
    
            if (oRow.Uuid) {
                // DB에 존재하는 항목일 경우
                aItemsToDelete.push("/" + sBindModel_iEn + "(guid'" + oRow.Uuid + "')");
                var oTotalModel = self._ensureTotalModel();
                var oNetwr = self._getCurrencyValue();
                oOriginalTotal = sap.ui.getCore().byId("BJIF--Netwr").getValue();
                var fUpdatedTotal = Number(String(oOriginalTotal).replace(/[^0-9.-]/g, '')) - Number(String(oRow.Reqwr || 0).replace(/[^0-9.-]/g, ''));
                oTotalModel.setProperty("/totalAmount", self._formatTotalAmount(fUpdatedTotal, oNetwr));
                oTotalModel.refresh();
            }
            // 바인딩 된 데이터에서 항목을 제거 (DB에 존재하든 그렇지 않든 동일한 방식으로 처리)
            oData.splice(sPath, 1);
        });
    
        // 모델에 변경된 데이터를 반영
        oModel.setData(oData);
        oModel.refresh();
        oView.setBusy(false);
        // '확인' 버튼의 이벤트 핸들러에서 `aItemsToDelete` 배열의 항목을 DB에서 삭제
        this.aItemsToDelete = aItemsToDelete;
        this.Viewid = Viewid;
      },

      onPressPostCancle: function (Viewid) {
        var self = this,
            oView = self.getView(),
            oOdataModel = oView.getModel(sBindModel_hDs);
      
        oView.setBusy(true);
      
        // uuid 추출
        var parts = sPath.split("guid'");
        var uuid  = parts[1].split("'")[0];
      
        var oParam = { Uuid: uuid };
      
        // 공통: OData 에러/메시지 파서
        function parseODataError(oError) {
          try {
            if (oError && oError.responseText) {
              var payload = JSON.parse(oError.responseText);
              var msg  = payload?.error?.message?.value || payload?.error?.message || "알 수 없는 오류가 발생했습니다.";
              var dets = payload?.error?.innererror?.errordetails || [];
              var detailsText = dets.map(function (d, idx) {
                var sev = d.severity ? ("[" + d.severity + "] ") : "";
                return (idx + 1) + ". " + sev + (d.message || "");
              }).join("\n");
              return { message: msg, details: detailsText };
            }
          } catch (e) { /* ignore */ }
          return { message: "요청 처리 중 오류가 발생했습니다.", details: "" };
        }
      
        function parseSapMessageHeader(oResponse) {
          try {
            var sSapMsg = oResponse?.headers?.["sap-message"]
                       || (oResponse?.getResponseHeader && oResponse.getResponseHeader("sap-message")); // 일부 런타임
            if (!sSapMsg) return null;
            var obj = JSON.parse(sSapMsg);
            var msg = obj?.message || obj?.value || obj?.msg || "";
            var dets = obj?.details || [];
            var detailsText = dets.map(function (d, idx) {
              var sev = d.severity ? ("[" + d.severity + "] ") : "";
              return (idx + 1) + ". " + sev + (d.message || "");
            }).join("\n");
            return { message: msg, details: detailsText };
          } catch (e) { return null; }
        }
      
        // 공통: 메시지 박스 헬퍼
        function showErrorBox(title, message, details) {
          sap.m.MessageBox.error(title + "\n\n" + (message || ""), {
            styleClass: "sapUiSizeCompact",
            details: details || "",
            actions: [sap.m.MessageBox.Action.CLOSE]
          });
        }
      
        oOdataModel.callFunction("/cancel_invoice", {
          method: "POST",
          urlParameters: oParam,
      
          // 200 OK 케이스 (예: 백엔드가 200+sap-message(error)로 보낼 때 대비)
          success: function (oData, oResponse) {
            oView.setBusy(false);
      
            // 1) sap-message 헤더 우선 확인
            var sapMsg = parseSapMessageHeader(oResponse);
            if (sapMsg && sapMsg.message) {
              // sap-message에 error가 담겨온 경우: 실패로 취급
              showErrorBox("전기 실패", sapMsg.message, sapMsg.details);
              return;
            }
      
            // 2) 액션 결과 DTO 등에서 Invalid 플래그 확인(백엔드 세팅 시)
            var isInvalid = oData?.cancel_invoice?.IsInvalid === true || oData?.IsInvalid === true;
            if (isInvalid) {
              var msg = oData?.cancel_invoice?.Message || oData?.Message || "요청이 유효하지 않습니다.";
              showErrorBox("전기 실패", msg, "");
              return;
            }
      
            // 3) 진짜 성공
            sap.m.MessageBox.show("전기취소되었습니다.", {
              actions: ["확인", sap.m.MessageBox.Action.CANCEL],
              styleClass: "sapUiSizeCompact",
              onClose: function (sAction) {
                if (sAction === "확인") {
                  self.onNavBack();
                }
              }
            });
          },
      
          // 4xx/5xx 케이스 (지금처럼 HTTP 400일 때)
          error: function (oError) {
            oView.setBusy(false);
            var parsed = parseODataError(oError);
            // 예: "No authorization for posting period 009 2025"
            showErrorBox("전기 실패", parsed.message, parsed.details);
            // 필요 시 콘솔 로깅
            // console.error("Cancel Invoice Error:", oError, parsed);
          }
        });
      },
      
    
    
    
      //품목에서 삭제할 아이템이 있으면 삭제 
      onConfirmDelete: function() {
        var self = this,
            oView = self.getView(),
            oOdataModel = oView.getModel(sBindModel_iDs),
            aCallDeleteArr = [];
        if(this.aItemsToDelete.length > 0){

          // `aItemsToDelete` 배열의 항목을 순회하며 DB에서 삭제
          this.aItemsToDelete.forEach(function(sPath) {
            aCallDeleteArr.push(self._getODataDelete(oOdataModel, sPath));
          });
          
          $.when.apply($, aCallDeleteArr).done(function(aReturn) {
            // Message.show("품목이 삭제되었습니다.");
            self.onPressReplace(this.Viewid);
            self.getView().setBusy(false);
            aCallDeleteArr = [];
            this.aItemsToDelete = [];
          }.bind(self));
        };
        self.getView().setBusy(false);
      },

      onInitialise: function (oEvent) {
        var self = this;
        var oModel = self.getOwnerComponent().getModel(sBindModel_iDs);
        var oTable = oEvent.getSource().getTable();
        var aColumns = oTable.getColumns();
        oTable.setModel(oModel);

        aColumns.forEach((column) => {
          var sPath = "to_Item>" + column.data("p13nData").columnKey;
          var sUnitPath = "to_Item>" + column.data("p13nData").unit;
          var displayControl = column.getTemplate().getDisplay();
          var editControl = column.getTemplate().getEdit();
          editControl.bindValue(sPath);

          if (sDetalView === "IG01") {
            var fieldKey = column.data("p13nData").columnKey;
            if (fieldKey === "Box") column.setVisible(false);
            if (fieldKey === "Maxlz") editControl.setEditable(false);
          }

          if (displayControl.getMetadata().getName() === "sap.m.Text") {
          	displayControl.bindText(sPath);
          }
          else if (
          	displayControl.getMetadata().getName() === "sap.m.HBox" ){
            displayControl.getAggregation('items')[0].bindText(sPath)
            displayControl.getAggregation('items')[1].bindText(sUnitPath)
          }  
        });

        //필드 너비 조절 로직
        aColumns.forEach(aColumns => {
          if (aColumns.getLabel().getText() === "자재명") {
              aColumns.setWidth("300px");
          }
        });

        // adjustTableRows(oTable, 500);

        function adjustTableRows(table, dataLength) {
          const minRows = 10;  // 최소 표시 행 수
          // const maxRows = 500; // 최대 표시 행 수
          const newRowCount = Math.max(dataLength, minRows);
          table.setVisibleRowCount(newRowCount);
        }
      },

      //CRUD 처리 시 그리드 데이터 새로고침
      onPressReplace: async function (Viewid) {
        var self = this;
       
        await self.getRowData();
        var oTable_edit = sap.ui.getCore().byId(Viewid+"--smartTable_edit");
        var oTable_view = sap.ui.getCore().byId(Viewid+"--smartTable_view");
        oTable_edit.rebindTable();
        oTable_view.rebindTable();
        self.getView().getModel(sBindModel_hDs).refresh();
        
        //Form 데이터 새로고침
        var oModel = self.getView().getModel();
        var oView = this.getView();
        // findAggregatedObjects를 사용하여 SmartField 컨트롤들을 찾습니다.
        var aSmartForms = oView.findAggregatedObjects(true, function(oControl) {
            return oControl instanceof sap.ui.comp.smartform.SmartForm;
        });
        
        aSmartForms.forEach(function(aSmartForm) {
          // console.log(aSmartForms);
          aSmartForm.getModel().refresh(true);
        });

        //헤더 문서 번호 업데이트
        self.setDetailTitle();

      },

      _handleModelReadError: function () {
        MessageBox.show("oData fetching failed");
      },
      _getEmptyDataStructure: function (data) {
        var oEmptyData = Object.assign({}, data);
        for (var prop in oEmptyData) {
          if (oEmptyData.hasOwnProperty(prop)) {
            if (sUuid === "") {
              oEmptyData[prop] = "";
              oEmptyData.Peinh = "1";
            }
          }
        }
        return oEmptyData;
      },


      //버튼별 메시지
      _buttonAction: function(paramA,paramV){

        var sMsg;
        var self = this;

        if(paramA === "bfSave"){//pressSave
          sMsg = "저장하시겠습니까?";
        }else if(paramA === "bfSave2"){//pressSave
          sMsg = "선택한 품목이 없습니다. 그래도 저장하시겠습니까?";
        }else if(paramA === "bfItemSave"){//onPressCreate
          sMsg = "품목을 생성하시겠습니까?";
        }else if(paramA === "bfDelete"){//onDelete
          sMsg = "삭제하시겠습니까?";
        }else if(paramA === "bfItemDelete"){//onPressDelete
          sMsg = "품목을 삭제하시겠습니까?";
        }else if(paramA === "bfCancel"){//handleCancelBtnPress
          sMsg = "취소하시겠습니까?";
        }else if(paramA === "bfCancel2"){//_prePageMove
          sMsg = "신규 문서 생성을 취소하시겠습니까?";
        }else if(paramA === "bfPostCancle"){//handleCancelPost
          sMsg = "전기를 취소하시겠습니까?";
        }else if(paramA === "bfEdit"){//toggleEditMode
          var iModel = this.getView().getModel("to_Item");
          oOriginalTotal = sap.ui.getCore().byId("BJIF--Netwr").getValue();
          oOriginalData = JSON.parse(JSON.stringify(iModel.getData()));
          sMsg = "수정하시겠습니까?";
        }else if(paramA === "bfReProcess") {//재처리
          sMsg = "선택한 항목을 재처리하시겠습니까?";
        }

        MessageBox.confirm(sMsg, {
          actions: ["확인", sap.m.MessageBox.Action.CANCEL],
          styleClass: "sapUiSizeCompact",
          onClose: function(sAction) {
            if(sAction === "확인"){
              self._MsgReturn(paramA,paramV);
            }
          }.bind(self)
        });
      },

      //버튼별 실행함수
      _MsgReturn: function (paramA,paramV) {
        
        var sVal;
        var self = this;
        if(paramV){
          sVal = paramV.split('|');
        }

        if(! self._Validation(paramA,paramV)){
          return;
        }

        self.getView().setBusy(true);

        if(paramA === "bfSave"){//pressSave
          self.pressSave('O');//param>>item여부
        }else if(paramA === "bfSave2"){//pressSave
          self.pressSave('X');//param>>item여부
        }else if(paramA === "bfItemSave"){//onPressCreate
          self.onPressCreate(sVal[0]);//Viewid
        }else if(paramA === "bfDelete"){//onDelete
          self.onDelete();//Viewid
        }else if(paramA === "bfItemDelete"){//onPressDelete
          self.onPressDelete(sVal[0]);//Viewid
        }else if(paramA === "bfPostCancle"){//onPressPostCancle
          self.onPressPostCancle();
        }else if(paramA === "bfCancel"){//handleCancelBtnPress
          self.handleCancelBtnPress();
        }else if(paramA === "bfCancel2"){//_prePageMove
          self._prePageMove();
        }else if(paramA === "bfEdit"){//toggleEditMode
          self.toggleEditMode(sVal[0]);//bfEdit
        }else if(paramA === "bfReProcess") {//재처리
          self.executeReprocess();
        }

      },

      _prePageMove: function () {
        var self = this;
        self.getOwnerComponent().getRouter().navTo(sDetalView);
        self.getView().setBusy(false);
      },
      

      //벨리데이션체크
      _Validation: function (paramA,paramV) {

        var self = this;
        var sVal;
        if(paramV){
          sVal = paramV.split('|');
        }

        if(paramA === "bfSave"){//pressSave

          var oModel = self.getView().getModel();
          var oTable = sap.ui.getCore().byId("IMIT--smartTable_edit").getTable();
          var aSelectedRows = self._getSelectedRow(oModel, oTable);
          var aSmartForms = oDataView;
          var bErrorFound = false;
          var chkB = false;
          
          for (const item of oDataView) {
            bErrorFound = self._ValidationCheck(item);
            if(bErrorFound || chkB){
              chkB = true;
            }
          }

          if(chkB){
            MessageBoxUtil.showMessage("필수값을 입력하여 주세요.", function() {
                self.getView().setBusy(false);
            });
            return false;
          }
          
          if(sUuid === "" && aSelectedRows.length === 0){
              MessageBoxUtil.showMessage("품목을 선택하여 주세요.", function() {
                  self.getView().setBusy(false);
              });
              return false;
          }
          
          if(sUuid !== "" && aSelectedRows.length === 0){
            this._buttonAction("bfSave2","");
            return false;
          }

          return true;

        }else if(paramA === "bfSave2"){//pressSave

          return true;

        }else if(paramA === "bfItemSave"){//onPressCreate

          return true;

        }else if(paramA === "bfDelete"){//onDelete

          if(sUuid === ""){
            MessageBox.show("해당문서는 저장되지 않았습니다.");
            return false;
          }
          return true;

        }else if(paramA === "bfItemDelete"){//onPressDelete

          var oView = self.getView(),
          oModel = oView.getModel("to_Item"),
          oTable = sap.ui.getCore().byId(sVal[0]+"--smartTable_edit").getTable(),
          aSelectedRows = self._getSelectedRow(oModel, oTable);

          if(!aSelectedRows.length) { 
            MessageBox.show("삭제할 품목을 체크해주세요.");
            return false;
          }
          return true;

        }else if(paramA === "bfCancel"){//handleCancelBtnPress

          if(sEditMode === "create"){
            this._buttonAction("bfCancel2","");
            return false;
          }else{
            return true;
          }

        }else if(paramA === "bfCancel2"){//_prePageMove

            return true;
        
        }else if(paramA === "bfEdit"){//toggleEditMode

          var oObjectPage = self.getView().byId("ObjectPageLayout"),
            bCurrentShowFooterState = oObjectPage.getShowFooter();

          if (sVal[0] === "update") {
            if (bCurrentShowFooterState) {
              MessageBox.show("현재 수정중입니다.");
              return false;
            }
          }
          return true;

        }else if(paramA === "bfReProcess"){//bfReProcess
          return true
        } else if(paramA === "bfPostCancle"){//bfPostCancle
          //Rqche 필드 값 확인
          var oView = self.getView();
          var aSmartFields = oView.findAggregatedObjects(true, function(oControl) {
            return oControl instanceof sap.ui.comp.smartfield.SmartField;
          });
  
          var oRqcheField = aSmartFields.find(function(oField) {
            return oField.getId() === "IMIF--Rqche";
          });
          if(oRqcheField.getValue() === true){
            MessageBox.show("이미 전기처리된 문서입니다.");
            return false;
          }
          return true;
        }


      },

      _ValidationCheck: function(item){
        if (item.Viewtp === "B") {
          var oSmartForm = Fragment.byId(
            item.Viewid,
            item.Viewid,
            "Form"
          );

          try {
            const result = oSmartForm.check().then(function (oReturn) {
              if (oReturn && oReturn.length === 0) {
                return false;
              } else {
                return true;
              }
            })
          } catch (error) {
            console.error("Error checking smart form validation:", error);
            return true;
          }
        }else{
          return false;
        }
      },

      // 재처리 실행 함수
      executeReprocess: function() {
        var self = this;
        var oView = this.getView();
        self.getView().setBusy(true);
        
        // 현재 바인딩된 문서의 헤더 정보 가져오기
        var oBindingContext = oView.getBindingContext();
        if (!oBindingContext) {
            MessageBoxUtil.showMessage("문서 정보를 찾을 수 없습니다.", function() {
                self.getView().setBusy(false);
            });
            return;
        }
        
        // 헤더 정보 가져오기
        var oHeader = oBindingContext.getObject();
        if (!oHeader || !oHeader.Uuid) {
            MessageBoxUtil.showMessage("문서 정보를 찾을 수 없습니다.", function() {
                self.getView().setBusy(false);
            });
            return;
        }
        
        // OData 모델 가져오기
        var oModel = this.getOwnerComponent().getModel('asim09Service');
        var oItemModel = this.getOwnerComponent().getModel('asim10Service');
        
        // 현재 문서의 모든 품목 읽기
        var sPath = oBindingContext.getPath() + "/to_Item";
        
        oModel.read(sPath, {
            success: function(oData) {
                if (!oData || !oData.results || oData.results.length === 0) {
                    MessageBoxUtil.showMessage("재처리할 품목이 없습니다.", function() {
                        self.getView().setBusy(false);
                    });
                    return;
                }
                
                // 재처리가 필요한 품목 필터링
                var aItemsToReprocess = oData.results.filter(function(oItem) {
                    return (oItem.Qmgb === 'Y' && (!oItem.Mblnr1 || oItem.Mblnr1 === '')) || 
                            (oItem.Qmgb === 'N' && oItem.Aufnr && (!oItem.Mblnr1 || oItem.Mblnr1 === '')) ||
                          (oItem.Message1 !== "-" );
                });
                
                if (aItemsToReprocess.length === 0) {
                    MessageBoxUtil.showMessage("재처리가 필요한 품목이 없습니다.", function() {
                        self.getView().setBusy(false);
                    });
                    return;
                }
                
                // 각 항목에 대한 처리를 Promise로 래핑
                var aPromises = aItemsToReprocess.map(function(oItem) {
                    return new Promise(function(resolve, reject) {
                        oItemModel.callFunction("/reprocess", {
                            method: "POST",
                            urlParameters: { 
                                Uuid: oItem.Uuid 
                            },
                            success: function(oData) {
                                resolve({
                                    item: oItem,
                                    success: true,
                                    data: oData
                                });
                            },
                            error: function(oError) {
                                resolve({  // reject 대신 resolve 사용 - 모든 프로세싱 완료 후 실패 항목 확인
                                    item: oItem,
                                    success: false,
                                    error: oError
                                });
                            }
                        });
                    });
                });
                
                // 모든 Promise 병렬 실행
                Promise.all(aPromises).then(function(results) {
                    self.getView().setBusy(false);
                    
                    var successCount = results.filter(function(r) { return r.success; }).length;
                    var errorCount = results.length - successCount;
                    
                    // 실패한 항목들의 오류 메시지 수집
                    var errorMessages = "";
                    if (errorCount > 0) {
                        errorMessages = results
                            .filter(function(r) { return !r.success; })
                            .map(function(r) {
                                var errorMsg = "";
                                try {
                                    if (r.error && r.error.responseText) {
                                        var oErrorResponse = JSON.parse(r.error.responseText);
                                        if (oErrorResponse.error && oErrorResponse.error.message) {
                                            errorMsg = oErrorResponse.error.message.value;
                                        }
                                    }
                                } catch (e) {
                                    errorMsg = r.error ? r.error.statusText || "Unknown error" : "Unknown error";
                                }
                                return "• 품목 " + (r.item.Zeile || "?") + ": " + errorMsg;
                            })
                            .join("\n");
                    }
                    
                    if (errorCount > 0) {
                        MessageBoxUtil.showMessage("재처리 완료: " + successCount + "건 성공, " + 
                                                errorCount + "건 실패\n\n" + errorMessages, function() {
                            self.getView().getModel().refresh();
                        });
                    } else {
                        self.getView().getModel().refresh();
                        sap.m.MessageBox.confirm("재처리가 완료되었습니다 (" + successCount + "건), 후속문서가 생성되지 않았다면 다시 재처리 해주세요", {
                          title: "재처리 확인",
                          actions: ["확인", "재처리"],
                          emphasizedAction: "재처리",
                          onClose: function(sAction) {
                            if (sAction === "재처리") {
                              // 재처리 실행
                              self.getView().getModel().refresh();
                              self.executeReprocess();
                            }
                          }
                        });
                        // MessageBoxUtil.showMessage("재처리가 완료되었습니다 (" + successCount + "건), 후속문서가 생성되지 않았다면 다시 재처리 해주세요", function() {
                        //     self.getView().getModel().refresh();
                        // });
                    }
                }).catch(function(error) {
                    // Promise.all 자체에서 오류 발생 시
                    self.getView().setBusy(false);
                    MessageBoxUtil.showMessage("재처리 과정에서 예기치 않은 오류가 발생했습니다.", function() {
                        console.error("Unexpected error during reprocessing:", error);
                        self.getView().getModel().refresh();
                    });
                });
            },  
            error: function(oError) {
                self.getView().setBusy(false);
                MessageBoxUtil.showMessage("품목 정보를 가져오는 중 오류가 발생했습니다.");
                console.log("Error loading items:", oError);
            }
        });
    },

      //footer save btn
      pressSave: async function (param) {
        var sResponsivePaddingClasses = "sapUiResponsivePadding--header sapUiResponsivePadding--content sapUiResponsivePadding--footer";

        var self = this;
        var oModel = self.getView().getModel();

        // 페이지 또는 뷰의 참조를 가져옵니다.
        var oView = this.getView();
        var oObject = self.getView().getBindingContext().getObject();
        var aSmartFields = oView.findAggregatedObjects(true, function(oControl) {
            return oControl instanceof sap.ui.comp.smartfield.SmartField;
        });

      

        var aErrorFields = []; // 에러 상태의 필드 이름들을 담을 배열

        //계약문서1 Cont1 중복검사 분기처리를 진행
        if( sPreView === "수입계약" && sDetalView !== "IM01" && sEditMode === "create"){
          //Cont1 필드에 한해서만 중복 검사
          var oCont1Field = aSmartFields.find(function(oField) {
              return oField.getId() === "IMIF--Cont1";
          });
      
          if(oCont1Field) {
              var sCont1Value = oCont1Field.getValue();
              var sValueHelpValueKey = "ZASIMV_CONT1";
              var context = {
                oFieldKey : "Cont1",
                oFieldKeyUpper : "CONT1",
                oForm : sap.ui.getCore().byId("IMIF--IMIF"),
                oModel : self.getView().getModel(),
                sValueHelpValue : sCont1Value,
                sValueHelpKey : "YI_ASIM0010N",
                vOriginalValue : '',
                oSmartField : sap.ui.getCore().byId("IMIF--Cont1"),
              }

      

              await FieldValidators[context.oFieldKeyUpper].validate(context, sValueHelpValueKey);
          }

          //Opnum 필드에 한해서만 중복 검사
          var oOpnumField = aSmartFields.find(function(oField) {
              return oField.getId() === "GSIF--Opnum";
          });

          if(oOpnumField) {
              var sOpnumValue = oOpnumField.getValue();
              var sOpnumValueHelpKey = "ZASIMV_CONT1";
              var opnumContext = {
                oFieldKey : "Opnum",
                oFieldKeyUpper : "OPNUM",
                oForm : sap.ui.getCore().byId("GSIF--GSIF"),
                oModel : self.getView().getModel(),
                sValueHelpValue : sOpnumValue,
                sValueHelpKey : "YI_ASIM0010N",
                vOriginalValue : '',
                oSmartField : sap.ui.getCore().byId("GSIF--Opnum"),
              }

              await FieldValidators[opnumContext.oFieldKeyUpper].validate(opnumContext, sOpnumValueHelpKey);
          }
        } 

        //전기여부 체크 오류 처리 내부 함수
        async function checkForUnpostedDocuments(self, sKey, field, service, path) {
          var chkFilter = [new Filter(field, "EQ", sKey)];
          try {
              var oData = await self._getODataRead(service, path, chkFilter);
              return oData.some(item => !item.Postgb);
          } catch (error) {
              console.error("Error reading OData service:", error);
              return false;
          }
        }
      
        if (sEditMode === "create") {
            // var oObject = self.getView().getBindingContext().getObject();
            var oExService = self.getOwnerComponent().getModel('asim13Service');
            var hasUnpostedEntry = false;
        
            // B/L 생성
            if (sDetalView.indexOf("BL") >= 0) {
                hasUnpostedEntry = await checkForUnpostedDocuments(self, oObject.Reqmu, "Reqmu", oExService, '/YI_ASIM0130N');
            } else if (sDetalView.indexOf("CC") >= 0 || sDetalView.indexOf("EC") >= 0) {
                hasUnpostedEntry = await checkForUnpostedDocuments(self, oObject.Bleno, "Bleno", oExService, '/YI_ASIM0130N');
            } else if (sDetalView.indexOf("IG") >= 0) {
                var keys = [
                    { field: "Bleno", value: oObject.Bleno },
                    { field: "Reqno", value: oObject.Reqno },
                    { field: "Cclno", value: oObject.Cclno }
                ];
                for (let key of keys) {
                    hasUnpostedEntry = await checkForUnpostedDocuments(self, key.value, key.field, oExService, '/YI_ASIM0130N');
                    if (hasUnpostedEntry) break;
                }
            }
        
            if (hasUnpostedEntry) {
                aErrorFields.push('참조된 부대비문서 중 미전기 건이 존재합니다. 먼저 부대비 전기처리를 수행해주세요.');
            }
          }

          //부대비 생성시 공금가액 초과분 계산
          //선급지시전환에 해당하는 문서인 경우에만 확인 
          if (sDetalView.indexOf("EX") >= 0){

            var codeServiceModel = self.getOwnerComponent().getModel('codeManage');
            var codeFilters = []
            codeFilters.push(new Filter('Zcode', 'EQ', 'E02.ZCDNO'));
            codeFilters.push(new Filter('Zcdno', 'EQ', oObject.Zcdno));

            var currentCode = await self._getODataRead(codeServiceModel, '/YI_ASIM0001N', codeFilters);
            
          // 부대비 문서(IV)인 경우 금액배분 버튼 클릭 여부 검사
            if(!self._isAmountDistributed){
             aErrorFields.push('부대비 품목 금액배분을 먼저 수행해주세요.');
            }
            console.log(currentCode);
            if(currentCode[0].Zvalu4 === "S"){
              // 선행 부대비 문서 조회
              var preDocCode = currentCode[0].Zvalu5;
              codeFilters = []
              codeFilters.push(new Filter("Reqmu", "EQ", oObject.Reqmu))
              codeFilters.push(new Filter("Zcdno", "EQ", preDocCode))
              codeFilters.push(new Filter("Loekz", "EQ", ''))
              var aPreDoc = await self._getODataRead(oModel, '/YI_ASIM0130N', codeFilters);
              console.log(aPreDoc)


              if(aPreDoc.length > 0){
                //선행 문서의 공급가액
                var totalAmount = parseFloat(aPreDoc[0].IvamtFees);

                //현재 생성중인 문서의 총금액
                var createdDocAmount = parseFloat(oObject.IvamtFees)

                // 차액 계산
                var remainingAmount = totalAmount - createdDocAmount;

                //동일한 관리번호로 기 생성된 선급전환부대비 문서 확인
                codeFilters = []
                codeFilters.push(new Filter("Reqmu", "EQ", oObject.Reqmu))
                codeFilters.push(new Filter("Zcdno", "EQ", oObject.Zcdno))
                codeFilters.push(new Filter("Loekz", "EQ", ''))
                codeFilters.push(new Filter("Uuid", "NE", oObject.Uuid))

                var aSameRefDoc = await self._getODataRead(oModel, '/YI_ASIM0130N', codeFilters);
                
                if(aSameRefDoc.length > 0){
                  var nSameRefFees = 0;
                  aSameRefDoc.forEach(item => {
                    nSameRefFees = nSameRefFees + parseFloat(item.IvamtFees)
                  })
                  remainingAmount = remainingAmount - nSameRefFees;
                }

                if(remainingAmount < 0){
                  aErrorFields.push('공급가액 및 세액이 선급부대비 금액을 초과했습니다.')
                }

              }

                //B/L 참조 생성 해더에 선행 문서가 있는 경우 
                if(oObject.Feegb === 'B'){
                  //선행 수입계약문서의 품목 정보 조회
                  var oImItemModel = self.getOwnerComponent().getModel('asim02Service');
                  var oImItemFilter = [];
                  oImItemFilter.push(new Filter('Reqno', 'EQ', oObject.Reqno))
                  var oImItemData = await self._getODataRead(oImItemModel, '/YI_ASIM0020N',oImItemFilter);
                  console.log(oImItemData)
                  
                  if (oImItemData.every(item => item.Chk === 'X')){
                    if(Number(oObject.IvamtFees) != Number(aPreDoc[0].IvamtFees)){
                      aErrorFields.push('마지막 선급 전환 금액은 선급 잔금과 동일해야합니다.')
                    }
                  }
                }
                
            }
            
          }
      
        // 각 SmartField의 상태를 검사
        aSmartFields.forEach(function(oSmartField) {
            var sValueState = oSmartField.getValueState();

            
            if (sValueState === "Error") {
                var sFieldName = oSmartField.getProperty('valueStateText');
                if (sFieldName !== "") {
                    aErrorFields.push(sFieldName);
                } else {
                  sFieldName = oSmartField._sAnnotationLabel + "은(는) 필수 입력값입니다.";
                  aErrorFields.push(sFieldName);
                }
            }
        });
        
        // 품목 정보 필수값 검사
        var oTableResults = await this._getGridKeyCheck("IMIT");

        var oSmartTable = sap.ui.getCore().byId("IMIT--smartTable_edit") // 스마트 테이블의 ID를 기반으로 참조

        // 스마트 테이블의 내부 테이블
        var oTable = oSmartTable.getTable();

        // findAggregatedObjects를 사용하여 스마트 필드 컨트롤
        var aSmartFields = oTable.findAggregatedObjects(true, function(oControl) {
            return oControl instanceof sap.m.Input || oControl instanceof sap.m.DatePicker;
        });

        // 각 SmartField의 상태를 검사
        await aSmartFields.forEach(function(oSmartField) {
            var sValueState = oSmartField.getValueState();
            
            if (sValueState === "Error") {
                var sFieldName = oSmartField.getProperty('valueStateText');
                if (sFieldName !== "") {
                    aErrorFields.push(sFieldName);
                } else {
                    sFieldName = oSmartField._sAnnotationLabel + "은(는) 필수 입력값입니다.";
                    aErrorFields.push(sFieldName);
                }
            }
        });

        if (sDetalView.indexOf("EX") >= 0) {
          // 선택된 행 데이터 가져오기
          var oItemModel =  self.getView().getModel("to_Item");
          var aSelectedRows = self._getSelectedRow(oItemModel, oTable);
          var aTotalFees = { NetwrFees: 0, WmwstFees: 0 };
        
          // 선택된 행 데이터 처리
          aSelectedRows.forEach(function (rowData) {
            if (rowData) {
              aTotalFees.NetwrFees += parseFloat(rowData.NetwrFees) || 0;
              aTotalFees.WmwstFees += parseFloat(rowData.WmwstFees) || 0;
            }
          });
        
          // 조건 검사
          if (
            aTotalFees.NetwrFees > parseFloat(oObject.RmwwrFees) ||
            aTotalFees.WmwstFees > parseFloat(oObject.Wmwst1Fees)
          ) {
            aErrorFields.push("품목 금액 및 세액이 총 금액을 초과했습니다.");
          }
        }
        
        
        
 
        // 에러 상태의 필드가 있을 경우 메세지 박스를 표시하고 함수를 종료
        if (aErrorFields.length > 0) {
          sap.m.MessageBox.error("저장 중 오류가 발생하였습니다.", {
              title: "Error",
              id: "errorMessageBox",
              details: "<p><strong>상세 내용:</strong></p>" +
                  "<ul>" +
                  aErrorFields.map(function(field) {
                      return "<li>" + field + "</li>";
                  }).join("") +
                  "</ul>",
              contentWidth: "auto",
              styleClass: sResponsivePaddingClasses
          });
          self.getView().setBusy(false);
          return;
      }
  
        await this._masterTableColSet(oModel);

        //신규 생성일시
        if(sEditMode === "create"){
          //신규 생성 진행전 참조 생성을 고려하여 관리번호와 계약번호 초기화
          var oObject = this.getView().getBindingContext().getPath().substring(1);
          var oChangedEntity = oModel.mChangedEntities[oObject];

          if (!oChangedEntity) {
            self._afterHeaderSubmit(null, true);
            return;
          }

          //생성 구분 필드 
          if (!Object.prototype.hasOwnProperty.call(oChangedEntity, "CreatedType")) {
            Object.defineProperty(oChangedEntity, "CreatedType", {
              value: sDetalView
            });
          } else {
            oChangedEntity.CreatedType = sDetalView;
          }

          //수입 계약인경우
          if(sDetalView.indexOf("IM") >= 0){
            oChangedEntity.Reqno = '';
            oChangedEntity.Reqmu = '';
          } 
 
        }

        console.log(oModel)
        if (!oModel.hasPendingChanges()) {
          self._afterHeaderSubmit(null, true);
          return;
        }
        oModel.submitChanges({
          success: function (oReturn) {
            self._afterHeaderSubmit(oReturn, false);
          },
          error: function () {
            self._restoreHeaderDeferredGroup(oModel);
            MessageBox.show("Error occurred while saving data.");
            self.getView().setBusy(false);
          },
        });
        
      },

      _getSelectedRow : function(oModel, oTable) {
        var aSelectedRows = [],
          aSelectedIndex = oTable.getSelectedIndices();
        var oItemModel = this.getView().getModel("to_Item");
        aSelectedRows = aSelectedIndex.map(function(item, idx) {
          var sSelectedPath = oTable.getContextByIndex(item).getPath(),
            oSelectedRow = oItemModel.getProperty(sSelectedPath);
          return oSelectedRow;
        });
        
        return aSelectedRows;
      },

      onItemRowSave: async function () {
        var sResponsivePaddingClasses = "sapUiResponsivePadding--header sapUiResponsivePadding--content sapUiResponsivePadding--footer";

        var self = this,
        oView = self.getView(),
        oModel = oView.getModel("to_Item"),
        bHasAnySelection = false;
        
        sStList.forEach(function (sId) {

          var oTable = sap.ui.getCore().byId(sId+"--smartTable_edit").getTable(),
          aSelectedRows = self._getSelectedRow(oModel, oTable),
          oOdataModel = self.getView().getModel(sBindModel_iDs),
          aCallCreateArr = [],
          aCallUpdateArr = [];

          oOdataModel.setDeferredGroups(["createUpdateBatchGroup"]);


          self.getView().setBusy(true);

          if (aSelectedRows.length > 0) {
            bHasAnySelection = true;

            // 변환해야 할 필드들의 목록
            var aFieldsToConvert = ["Lgort","Werks","Reqmg","Reqwr", "Reqnr", "Blmwr", "Zdc1_n", "Zdc2_n"]; // 여기에 필요한 필드 이름을 추가하거나 제거할 수 있습니다.
        
            aSelectedRows.forEach(async function(idx, i) {
                
                // 수입계약 품목 요청에서 조회용 납품일 제외
                var bImportContract = ["IM01", "IM02", "IM03"].includes(sDetalView);
                var odata = (bImportContract || sDetalView === "IG01") ? Object.assign({}, idx) : idx;
                if (bImportContract) {
                  delete odata.Eindt;
                }
                // 입고 품목 요청에서 조회용 배치특성 처리결과 제외
                if (sDetalView === "IG01") {
                  delete odata.Charcmsg;
                }

               
                  
                // 각 필드에 대해 변환 작업 수행
                aFieldsToConvert.forEach( function(sField) {
                  if (odata[sField]) {
                    // Lgort는 변환 로직에서 제외
                    if (sField !== "Lgort") {
                      if (typeof odata[sField] === "number") {
                        odata[sField] = odata[sField].toString();
                      }
                      odata[sField] = extractNumberFromCurrency(odata[sField]);
                
                      // 쉼표 제거 후 숫자로 변환
                      odata[sField] = parseFloat(odata[sField].replace(/,/g, '')).toString();
                    }
                  }
                });
                // 인덱스 순번 넣기
                odata.ItemIndex = i.toString();

                //신규 생성일시
                if(sEditMode === "create" && sDetalView.indexOf("IM") >= 0){
                  if (odata.Itmno) {
                    odata.Itmno = "";
                  }
                }

                // IM04 구매오더 참조 납품일 변환
                if (sDetalView === "IM04") {

                  //필수 필드가 아니기에 공란일수도있음,
                  ['Eindt'].forEach((prop) => {
                    if(odata[prop]){
                      if(!odata[prop].includes("T")){
                        odata[prop] = odata[prop] + "T00:00:00"
                      }
                  }});
                }

                //B/L 생성 시 납품일 날짜 포맷 설정
                if(sDetalView.indexOf("BL") >= 0 ){

                  //B/L 엑셀 일괄 생성시 숫자값 체크 후 문자열 변환 처리



                  ['Eindt'].forEach((prop) => {
                  if(odata[prop] !== '' && !odata[prop].includes("T")){
                    odata[prop] = odata[prop] + "T00:00:00"
                  }});
                  //필수 필드가 아니기에 공란일수도있음,
                  ['Hsdat'].forEach((prop) => {
                    if(odata[prop]){
                      if(!odata[prop].includes("T")){
                        odata[prop] = odata[prop] + "T00:00:00"
                      }
                  }});
                }

                //통관 예정, 통관 문서 생성 시 유통기한 날짜 포맷 설정
                if(sDetalView.indexOf("EC") >= 0 || sDetalView === "CC02" ){
                  ['Quadt'].forEach((prop) => {
                  if(odata[prop] !== '' && !odata[prop].includes("T")){
                    odata[prop] = odata[prop] + "T00:00:00"
                  }});
                }

                // 신라SG 유통기한 날짜 임시 주석 2025-08-20
                // //입고 문서 생성 시 유통기한 날짜 포맷 설정
                if(sDetalView.indexOf("IG") >= 0 ){
                  ['Vfdat'].forEach((prop) => {
                    if(odata[prop]){
                      if(odata[prop] !== '' && !odata[prop].includes("T")){  
                        odata[prop] = odata[prop] + "T00:00:00"
                      }
                    }
                  });
                  
                  ['Hsdat'].forEach((prop) => {
                    if(odata[prop]){
                      if(odata[prop] !== '' && !odata[prop].includes("T")){
                        odata[prop] = odata[prop] + "T00:00:00"
                      }
                    }
                  });
                }

                 //부대비 생성 시 환율 포맷 설정
                 if(sDetalView.indexOf("EX") >= 0 ){
                  if(odata.Waers === "KRW"){
                    odata.UnitPrice = ((parseFloat(odata.UnitPrice) * 100).toString()).split('.')[0];
                    

                  }
                
                }
        
                if (!odata.Uuid) {
                    if (sCreateUuid) {
                        odata.ParentUUID = sCreateUuid;
                    } else {
                        odata.ParentUUID = oView.getModel(sBindModel_hDs).getData(sPath + "/Uuid");
                    }
                    
                    var odataObj = Object.keys(odata);
                    odataObj.forEach((item) => {
                        if (odata[item] === "" || odata[item] === null || odata[item] == 0) {
                            delete odata[item];
                        }
                    });
                    ['Uuid', '__metadata', 'Delete_mc', 'Update_mc', "Ccwaek", "PurchaseOrderQuantityUnit"].forEach((prop) => {
                        delete odata[prop];
                    });
                    aCallCreateArr.push(self._getODataCreate(oOdataModel, "/" + sBindModel_iEn, odata));
                } else {
                    aCallUpdateArr.push(self._getODataUpdate(oOdataModel, "/" + sBindModel_iEn + "(guid'" + odata.Uuid + "')", odata));
                }
            }.bind(self));
          }
        
          //신규저장시 품목저장 실패의 경우 해더데이터를 삭제한다.
          // if(sEditMode === "create" && sCreateUuid !== "" && aCallCreateArr.length > 0){
          //   $.when.apply($, aCallCreateArr).done(function(aReturn){
          //     if(aReturn !== undefined){
          //       MessageBoxUtil.showMessage("정상적으로 저장되었습니다.", function() {
          //         var vArray = Array.isArray(aReturn);

          //         //2024.3.7 부대비 연속 생성 시 품목 속성이 헤더에 포함되는 오류 해결 방안
                 
          //         //I/V
          //         if(sDetalView.indexOf("IV") >= 0 ){
          //           if (vArray) {
          //             sap.ui.getCore().byId("IVIF--BelnrFi").setValue(aReturn[0].BelnrFi);
          //             sap.ui.getCore().byId("IVIF--Belnr").setValue(aReturn[0].Belnr);
          //           } else {
          //             sap.ui.getCore().byId("IVIF--BelnrFi").setValue(aReturn.BelnrFi);
          //             sap.ui.getCore().byId("IVIF--Belnr").setValue(aReturn.Belnr);
          //           }
          //         }
          //         //B/l
          //         if(sDetalView.indexOf("BL") >= 0){
          //           if (vArray) {
          //             sap.ui.getCore().byId("BLIF--Ebeln").setValue(aReturn[0].Ebeln);
          //           } else {
          //             sap.ui.getCore().byId("BLIF--Ebeln").setValue(aReturn.Ebeln);
          //           }   
          //         }

          //         if(sDetalView.indexOf("IG") >= 0){
          //           if (vArray) {
          //             sap.ui.getCore().byId("IGIF--Mblnr").setValue(aReturn[0].Mblnr);
          //             self.getView().getBindingContext().getObject().Mjahr = aReturn[0].Mjahr
          //           } else {
          //             sap.ui.getCore().byId("IGIF--Mblnr").setValue(aReturn.Mblnr);
          //             self.getView().getBindingContext().getObject().Mjahr = aReturn.Mjahr
          //           }   
          //           // 입고 생성 후 재처리 필요 여부 확인 및 처리
          //           self._checkNeedReprocess(vArray ? aReturn : [aReturn]);
          //         }
          //         self.getView().getModel().refresh();
          //         sEditMode = "update";
          //         self.onPressReplace(sId);
          //         self.getView().setBusy(false);
          //         self.toggleEditMode("save");

          //       });
          //     }
          //   }.bind(self))
          if(sEditMode === "create" && sCreateUuid !== "" && aCallCreateArr.length > 0){
            $.when.apply($, aCallCreateArr).done(function(){
              // 모든 결과를 배열로 변환
              var results = Array.prototype.slice.call(arguments);
              
              // 단건인 경우와 복수 건인 경우를 구분하여 처리
              var processedResults;
              if (!Array.isArray(results[0])) {
                // 단건인 경우 바로 데이터 추출
                processedResults = [results[0]];
              } else {
                // 복수 건인 경우 map으로 처리
                processedResults = results.map(function(result) {
                  return result[0];
                });
              }
              
              // 결과가 하나라도 있으면 처리 진행
              if(processedResults.length > 0){
                MessageBoxUtil.showMessage("정상적으로 저장되었습니다.", function() {
                  
                  //I/V
                  if(sDetalView.indexOf("IV") >= 0 ){
                    sap.ui.getCore().byId("IVIF--BelnrFi").setValue(processedResults[0].BelnrFi);
                    sap.ui.getCore().byId("IVIF--Belnr").setValue(processedResults[0].Belnr);
                  }
                  //B/l
                  if(sDetalView.indexOf("BL") >= 0){
                    sap.ui.getCore().byId("BLIF--Ebeln").setValue(processedResults[0].Ebeln);
                  }
          
                  if(sDetalView.indexOf("IG") >= 0){
                    sap.ui.getCore().byId("IGIF--Mblnr").setValue(processedResults[0].Mblnr);
                    self.getView().getBindingContext().getObject().Mjahr = processedResults[0].Mjahr;
                    
                    // 신라SG 수입 입고 재처리 프로세스 사용 안함 2025-07-24
                    // self._checkNeedReprocess(processedResults);
                  }
                  
                  self.getView().getModel().refresh();
                  sEditMode = "update";
                  self.onPressReplace(sId);
                  self.getView().setBusy(false);
                  self.toggleEditMode("save");
                });
              }
            }.bind(self))
            .fail(function(oError, textStatus, errorThrown){
              var oResponseTextData = JSON.parse(oError.responseText);
              console.log("fail");
              
              var errorMessages = "";
              if (oResponseTextData.error && 
                  oResponseTextData.error.innererror && 
                  oResponseTextData.error.innererror.errordetails && 
                  oResponseTextData.error.innererror.errordetails.length > 0) {
                
                errorMessages = oResponseTextData.error.innererror.errordetails
                  .filter(function(detail) {
                    return detail.message.includes('(error)');
                  })
                  .map(function(detail) {
                    return detail.message;
                  })
                  .join("<br>");
              }
              
              if (oResponseTextData.error && 
                oResponseTextData.error.innererror && 
                oResponseTextData.error.innererror.errordetails) {
                
                // 모든 errordetails의 메시지를 수집하고 bullet point 형식으로 포맷팅
                var errorMessages = oResponseTextData.error.innererror.errordetails
                    .map(function(detail) {
                        return "• " + detail.message;  // bullet point 추가
                    })
                    .join("<br>");  // <br> 태그로 줄바꿈
                
                // MessageBox로 에러 표시
                sap.m.MessageBox.error("저장 중 오류가 발생하였습니다.", {
                    title: "Error",
                    id: "errorMessageBox",
                    details: "<p>상세 내용:</p><p><strong>" + errorMessages + "</strong></p>",
                    contentWidth: "auto",
                    onClose: function (oAction) {
                    }
                });
            }
              
              var oModel = self.getView().getModel();
              var oHeaderSnapshot = self._captureHeaderInputValues();
              self._getODataDelete(oModel, "/" + sBindModel_hEn + "(guid'" + sCreateUuid + "')")
                .always(function () {
                  self.getView().setBusy(false);
                  self.toggleEditMode("fail");
                  self._bindElement(oHeaderSnapshot);
                });
            });
          } else {
            $.when.apply($, aCallUpdateArr).done(function(aReturn){
              if(aReturn !== undefined){
                MessageBoxUtil.showMessage("정상적으로 저장되었습니다.", function() {
                  sEditMode = "update";
                  self.onPressReplace(sId);
                  self.getView().setBusy(false);
                  self.toggleEditMode("save");
                });
              } else {
                MessageBoxUtil.showMessage("정상적으로 저장되었습니다.", function() {
                  sEditMode = "update";
                  self.onPressReplace(sId);
                  self.getView().setBusy(false);
                  self.toggleEditMode("save");
                });
              }
            }.bind(self))
            .fail(function(data, textStatus, errorThrown){
              console.log("fail");
              MessageBoxUtil.showMessage("저장을 실패하였습니다.", function() {
                sEditMode = "update";
                self.onPressReplace(sId);
                self.getView().setBusy(false);
                self.toggleEditMode("fail");
              });
            });

          }

          var oModel = self.getView().getModel();
      
        });

        if (!bHasAnySelection && self.getView().getBusy()) {
          self.getView().setBusy(false);
        }

        function extractNumberFromCurrency(currencyString) {
          // 비숫자 문자를 제거하고 결과를 숫자로 변환
          return currencyString.replace(/[^0-9.]/g, '');
        }
      
      },

      refreshTotalPrice: function () {
        var self = this;
        var oTotalModel = self._ensureTotalModel();

        //화폐단위
        var oNetwr = this._getCurrencyValue();
        var oItemModel = this.getView().getModel("to_Item");
        var aData = (oItemModel && typeof oItemModel.getData === "function") ? oItemModel.getData() : [];
        if (!Array.isArray(aData) && aData && Array.isArray(aData.results)) {
          aData = aData.results;
        }
        var sum = 0;

        if (Array.isArray(aData)) {
          aData.forEach(function (oRow) {
            var raw = oRow && oRow.Reqwr !== undefined ? oRow.Reqwr : 0;
            var num = parseFloat(String(raw).replace(/,/g, ''));
            if (!isNaN(num)) {
              sum += num;
            }
          });
        }

        oTotalModel.setProperty("/totalAmount", this._formatTotalAmount(sum, oNetwr));
        oTotalModel.refresh();
     
      },

      // 재처리 필요 여부 확인 함수
      _checkNeedReprocess: function(aData) {
        var self = this;
        var bNeedReprocess = false;
        var aItemsToReprocess = [];
        
        // 각 데이터 항목 확인
        aData.forEach(function(oItem) {
          // 조건 1: Qmgb가 'Y'이고 Mblnr1이 비어있는 경우
          // 조건 2: Qmgb가 'N'이고 Aufnr이 있지만 Mblnr1이 비어있는 경우
          if ((oItem.Qmgb === 'Y' && (!oItem.Mblnr1 || oItem.Mblnr1 === '')) || 
              (oItem.Qmgb === 'N' && oItem.Aufnr && (!oItem.Mblnr1 || oItem.Mblnr1 === ''))) {
            bNeedReprocess = true;
            aItemsToReprocess.push(oItem);
          }
        });
        
        // 재처리가 필요한 경우
        if (bNeedReprocess) {
          sap.m.MessageBox.confirm("후속문서가 생성되지않았습니다. 재처리하시겠습니까?", {
            title: "재처리 확인",
            actions: ["재처리", "취소"],
            emphasizedAction: "재처리",
            onClose: function(sAction) {
              if (sAction === "재처리") {
                // 재처리 실행
                self._executeReprocess(aItemsToReprocess);
              }
            }
          });
        }
      },

      // 현재 데이터를 다시 조회하여 재처리 필요 여부 확인
      _readCurrentDataAndCheckRperocess: function() {
        var self = this;
        var oContext = this.getView().getBindingContext();
        
        if (oContext) {
          var sPath = oContext.getPath();
          var oModel = this.getView().getModel();
          
          // Header 정보 조회
          oModel.read(sPath, {
            success: function(oData) {
              // Item 정보 조회
              oModel.read(sPath + "/to_Item", {
                success: function(oItemData) {
                  self._checkNeedReprocess(oItemData.results);
                },
                error: function(oError) {
                  console.log("Error reading items:", oError);
                }
              });
            },
            error: function(oError) {
              console.log("Error reading header:", oError);
            }
          });
        }
      },

      // 재처리 실행 함수
      _executeReprocess: function(aItemsToReprocess) {
        var self = this;
        var oModel = this.getOwnerComponent().getModel('asim10Service');
        self.getView().setBusy(true);
        
        if (aItemsToReprocess.length === 0) {
          self.getView().setBusy(false);
          return;
        }
        
        // 각 항목에 대한 처리를 Promise로 래핑
        var aPromises = aItemsToReprocess.map(function(oItem) {
          return new Promise(function(resolve, reject) {
            oModel.callFunction("/reprocess", {
              method: "POST",
              urlParameters: { 
                Uuid: oItem.Uuid 
              },
              success: function(oData) {
                resolve({
                  item: oItem,
                  success: true,
                  data: oData
                });
              },
              error: function(oError) {
                resolve({  // reject 대신 resolve 사용 - 모든 프로세싱 완료 후 실패 항목 확인
                  item: oItem,
                  success: false,
                  error: oError
                });
              }
            });
          });
        });
        
        // 모든 Promise 병렬 실행
        Promise.all(aPromises).then(function(results) {
          self.getView().setBusy(false);
          
          var successCount = results.filter(function(r) { return r.success; }).length;
          var errorCount = results.length - successCount;
          
          if (errorCount > 0) {
            MessageBoxUtil.showMessage("재처리 완료: " + successCount + "건 성공, " + 
                                      errorCount + "건 실패", function() {
              self.getView().getModel().refresh();
            });
          } else {
            self.getView().getModel().refresh();
            sap.m.MessageBox.confirm("재처리가 완료되었습니다 (" + successCount + "건), 후속문서가 생성되지 않았다면 다시 재처리 해주세요", {
              title: "재처리 확인",
              actions: ["확인", "재처리"],
              emphasizedAction: "재처리",
              onClose: function(sAction) {
                if (sAction === "재처리") {
                  // 재처리 실행
                  self.getView().getModel().refresh();
                  self.executeReprocess();
                }
              }
            });
            // MessageBoxUtil.showMessage("재처리가 완료되었습니다 (" + successCount + "건), 후속문서가 생성되지 않았다면 다시 재처리 해주세요", function() {
            //   self.getView().getModel().refresh();
            // });
          }
        });
      },

      //footer cancel btn
      handleCancelBtnPress: function () {
        var self = this;
        var hModel = self.getOwnerComponent().getModel(sBindModel_hDs);
        var iModel = self.getView().getModel("to_Item");
        var oTotalModel = this._ensureTotalModel();
        //수입 계약 발주정보-총금액 화폐 단위 
        // var oNetwr = sap.ui.getCore().byId("BJIF--Netwr")._getUomControl().getProperty('value');
        var oNetwr = this._getCurrencyValue();
        self.toggleEditMode("cancel");
        hModel.resetChanges();
        iModel.setData(oOriginalData);
        oTotalModel.setProperty("/totalAmount", this._formatTotalAmount(oOriginalTotal, oNetwr));
        hModel.refresh(); // UI에 변경사항을 반영하기 위해 모델을 갱신합니다.
        iModel.refresh(); 
        //Message.show("footer cancel btn.");
      },

      //footer show function
      onEditToggleButtonPress: function () {
        var self = this;
        var oObjectPage = self.getView().byId("ObjectPageLayout"),
          bCurrentShowFooterState = oObjectPage.getShowFooter();

        oObjectPage.setShowFooter(!bCurrentShowFooterState);
        onTableToggle();
      },

      _getViewManage: function (sViewId,sColumn){
        var sReturnVal = "";
        oDataView.forEach((item) => {
          if(item.Viewid === sViewId){
            sReturnVal = item[sColumn];
          }
        });
        return sReturnVal;
      },

      // _getGridKeyCheck: function (sViewId){

      //   var self = this;
      //   var sFieldkey = self._getViewManage(sViewId,"Fieldkey");
      //   sFieldkey = sFieldkey.split("|");
      //   var oTable = sap.ui.getCore().byId(sViewId+"--smartTable_edit").getTable(),
      //   oModel = self.getView().getModel("to_Item"),
      //   aSelectedRows = self._getSelectedRow(oModel, oTable),
      //   aSelectedIndex = oTable.getSelectedIndices(),
      //   sKeyChk = 0,
      //   aErrorFields = [];

      //   oTable.getRows().forEach((oRow, rowIndex) => {
      //     // console.log(rowIndex)
      //     // self._markNoneInRow(oTable,rowIndex)
      //   });
      //   // if(aSelectedRows.length) { 
      //   //   aSelectedRows.forEach(function(rowIdx, i){
      //   //     sFieldkey.forEach(function(cellIdx){
      //   //        if(rowIdx[cellIdx] === "" || rowIdx[cellIdx] === undefined || rowIdx[cellIdx] === null ){
      //   //         oTable.getRows()[aSelectedIndex[i]].getCells().forEach((cell) => {
      //   //           var oInput = cell.getAggregation("edit");
      //   //           if (oInput && oInput instanceof sap.m.Input || oInput instanceof sap.m.DatePicker) {
      //   //             var bindingPath =
      //   //               oInput.getBindingInfo("value") &&
      //   //               oInput.getBindingInfo("value").binding &&
      //   //               oInput.getBindingInfo("value").binding.sPath;
      //   //             if (cellIdx.includes(bindingPath)) { 
      //   //               var oInputLabel = oInput.getLabels()[0].getAggregation('label').getProperty('text');
      //   //               oInputLabel = oInputLabel + "은(는) 필수 입력값입니다.";
      //   //               aErrorFields.push(oInputLabel);
      //   //               oInput.setValueState("Error");
      //   //               oInput.setValueStateText(oInputLabel)
      //   //               sKeyChk++;
      //   //             }
      //   //           }
      //   //         });
      //   //       }
      //   //     });
      //   //   }.bind(self));

      //   if(aSelectedRows.length) {
      //     aSelectedRows.forEach(function(rowIdx, i) {
      //       sFieldkey.forEach(function(cellIdx) {
      //         if(rowIdx[cellIdx] === "" || rowIdx[cellIdx] === undefined || rowIdx[cellIdx] === null) {
      //           // 변경된 부분: getAllCurrentContexts()를 사용하여 데이터 접근
      //           var oRowContext = oTable.getBinding('rows').getAllCurrentContexts()[aSelectedIndex[i]];
      //           var oRowData = oRowContext.getObject();
                
      //           // 바인딩 정보 가져오기
      //           var oTable = self.getView().byId("smartTable").getTable();
      //           var aColumns = oTable.getColumns();
                
      //           aColumns.forEach(function(oColumn) {
      //             var oTemplate = oColumn.getTemplate();
      //             if (oTemplate && (oTemplate instanceof sap.m.Input || oTemplate instanceof sap.m.DatePicker)) {
      //               var bindingPath = oTemplate.getBindingInfo("value") && 
      //                               oTemplate.getBindingInfo("value").binding && 
      //                               oTemplate.getBindingInfo("value").binding.sPath;
                    
      //               if (cellIdx.includes(bindingPath)) {
      //                 var oInputLabel = oTemplate.getLabels()[0].getAggregation('label').getProperty('text');
      //                 oInputLabel = oInputLabel + "은(는) 필수 입력값입니다.";
      //                 aErrorFields.push(oInputLabel);
                      
      //                 // 에러 상태 설정은 template에 적용
      //                 oTemplate.setValueState("Error");
      //                 oTemplate.setValueStateText(oInputLabel);
      //                 sKeyChk++;
      //               }
      //             }
      //           });
      //         }
      //       });
      //     }.bind(self));
        
          
      //   }
      //   // if (aSelectedRows.length) {
      //   //   // 테이블의 전체 데이터 가져오기
      //   //   var oTableModel = oTable.getModel();
      //   //   var sPath = oTable.getBinding("rows").getPath(); // 데이터가 바인딩된 경로
      //   //   var aTableData = oTableModel.getProperty(sPath); // 전체 데이터 가져오기
        
      //   //   aSelectedRows.forEach(function (rowIdx, i) {
      //   //     // 선택된 행 데이터 확인
      //   //     var oRowData = aTableData[rowIdx]; // 전체 데이터에서 특정 행 데이터 참조
        
      //   //     sFieldkey.forEach(function (cellIdx) {
      //   //       if (
      //   //         oRowData[cellIdx] === "" ||
      //   //         oRowData[cellIdx] === undefined ||
      //   //         oRowData[cellIdx] === null
      //   //       ) {
      //   //         // 렌더링된 셀 가져오기
      //   //         oTable.getRows()[aSelectedIndex[i]].getCells().forEach((cell) => {
      //   //           var oInput = cell.getAggregation("edit");
      //   //           if (
      //   //             oInput &&
      //   //             (oInput instanceof sap.m.Input || oInput instanceof sap.m.DatePicker)
      //   //           ) {
      //   //             var bindingPath =
      //   //               oInput.getBindingInfo("value") &&
      //   //               oInput.getBindingInfo("value").binding &&
      //   //               oInput.getBindingInfo("value").binding.sPath;
      //   //             if (cellIdx.includes(bindingPath)) {
      //   //               var oInputLabel = oInput
      //   //                 .getLabels()[0]
      //   //                 .getAggregation("label")
      //   //                 .getProperty("text");
      //   //               oInputLabel = oInputLabel + "은(는) 필수 입력값입니다.";
      //   //               aErrorFields.push(oInputLabel);
      //   //               oInput.setValueState("Error");
      //   //               oInput.setValueStateText(oInputLabel);
      //   //               sKeyChk++;
      //   //             }
      //   //           }
      //   //         });
      //   //       }
      //   //     });
      //   //   });
      //   // }
        
      //   return aErrorFields;

      // },
    //   _getGridKeyCheck: function (sViewId) {
    //     var self = this;
    //     var sFieldkey = self._getViewManage(sViewId, "Fieldkey");
    //     sFieldkey = sFieldkey.split("|");
    //     var oTable = sap.ui.getCore().byId(sViewId + "--smartTable_edit").getTable();
    //     var oModel = self.getView().getModel("to_Item");
    //     var aSelectedIndices = oTable.getSelectedIndices();
    //     var sKeyChk = 0;
    //     var aErrorFields = [];
        
    //     // 테이블의 바인딩된 모든 데이터 컨텍스트 가져오기
    //     var oBinding = oTable.getBinding("rows");
    //     var aAllContexts = oBinding.getAllCurrentContexts();
        
    //     // 선택된 인덱스에 해당하는 실제 데이터 가져오기
    //     var aSelectedRows = aSelectedIndices.map(function(iIndex) {
    //         return aAllContexts[iIndex].getObject();
    //     });
    
    //     if (aSelectedRows.length) {
    //         aSelectedRows.forEach(function(rowData, i) {
    //             sFieldkey.forEach(function(cellIdx) {
    //                 if (rowData[cellIdx] === "" || rowData[cellIdx] === undefined || rowData[cellIdx] === null) {
    //                     // 컬럼 정보 가져오기
    //                     var aColumns = oTable.getColumns();
    //                     aColumns.forEach(function(oColumn) {
    //                         var oTemplate = oColumn.getTemplate();
    //                         if (oTemplate && (oTemplate instanceof sap.m.Input || oTemplate instanceof sap.m.DatePicker)) {
    //                             var bindingPath = oTemplate.getBindingInfo("value") &&
    //                                             oTemplate.getBindingInfo("value").binding &&
    //                                             oTemplate.getBindingInfo("value").binding.sPath;
                                
    //                             if (cellIdx.includes(bindingPath)) {
    //                                 // 라벨 정보 가져오기
    //                                 var oInputLabel = oTemplate.getLabels() && 
    //                                                 oTemplate.getLabels()[0] && 
    //                                                 oTemplate.getLabels()[0].getAggregation('label') &&
    //                                                 oTemplate.getLabels()[0].getAggregation('label').getProperty('text');
                                                    
    //                                 oInputLabel = oInputLabel + "은(는) 필수 입력값입니다.";
    //                                 aErrorFields.push(oInputLabel);
                                    
    //                                 // 실제 화면에 보이는 셀에만 에러 상태 설정
    //                                 var visibleRow = oTable.getRows()[i];
    //                                 if (visibleRow) {
    //                                     var cells = visibleRow.getCells();
    //                                     cells.forEach(function(cell) {
    //                                         var oInput = cell.getAggregation("edit");
    //                                         if (oInput && 
    //                                             (oInput instanceof sap.m.Input || oInput instanceof sap.m.DatePicker) &&
    //                                             oInput.getBindingInfo("value") &&
    //                                             oInput.getBindingInfo("value").binding &&
    //                                             oInput.getBindingInfo("value").binding.sPath === bindingPath) {
    //                                             oInput.setValueState("Error");
    //                                             oInput.setValueStateText(oInputLabel);
    //                                         }
    //                                     });
    //                                 }
    //                                 sKeyChk++;
    //                             }
    //                         }
    //                     });
    //                 }
    //             });
    //         }.bind(self));
    //     }
        
    //     return {
    //         keyChk: sKeyChk,
    //         errorFields: aErrorFields
    //     };
    // },
        _getGridKeyCheck: function (sViewId) {
          var self = this;
          var sFieldkey = self._getViewManage(sViewId, "Fieldkey");
          sFieldkey = (sFieldkey || "").split("|");
          var oTable = sap.ui.getCore().byId(sViewId + "--smartTable_edit").getTable();
          var aSelectedIndices = (oTable && oTable.getSelectedIndices) ? oTable.getSelectedIndices() : [];
          var sKeyChk = 0;
          var aErrorFields = [];
      
          // 모든 바인딩 컨텍스트
          var oBinding = oTable && oTable.getBinding && oTable.getBinding("rows");
          var aAllContexts = oBinding && oBinding.getAllCurrentContexts ? oBinding.getAllCurrentContexts() : [];
      
          // 선택된 행의 실제 오브젝트
          var aSelectedRows = aSelectedIndices.map(function (iIndex) {
              return aAllContexts[iIndex] && aAllContexts[iIndex].getObject ? aAllContexts[iIndex].getObject() : null;
          }).filter(function (o) { return !!o; });
      
          if (!aSelectedRows.length) {
              return { keyChk: 0, errorFields: [] };
          }
      
          aSelectedRows.forEach(function (rowData, i) {
              sFieldkey.forEach(function (cellKey) {
                  var v = rowData[cellKey];
                  if (v !== "" && v !== undefined && v !== null) {
                      return; // 값이 있으면 스킵
                  }
      
                  // 컬럼 순회
                  var aColumns = (oTable && oTable.getColumns) ? oTable.getColumns() : [];
                  for (var c = 0; c < aColumns.length; c++) {
                      var oColumn = aColumns[c];
                      var oTemplate = oColumn && oColumn.getTemplate ? oColumn.getTemplate() : null;
                      if (!oTemplate) { continue; }
      
                      // ---- 실제 편집 컨트롤(edit) 찾기 (SmartField/토글형 대응 + 과거 직접 바인딩 대응)
                      var oEditCtrl = null;
      
                      // 1) SmartField/토글형: edit/display 보유
                      if (oTemplate.getAggregation && oTemplate.getAggregation("edit")) {
                          oEditCtrl = oTemplate.getAggregation("edit");
                      }
      
                      // 2) 과거처럼 직접 컨트롤일 수도 있음
                      if (!oEditCtrl && (oTemplate instanceof sap.m.Input || oTemplate instanceof sap.m.DatePicker ||
                                        oTemplate instanceof sap.m.ComboBox || oTemplate instanceof sap.m.Select ||
                                        oTemplate instanceof sap.m.MultiComboBox || oTemplate instanceof sap.m.TimePicker ||
                                        oTemplate instanceof sap.m.DateTimePicker)) {
                          oEditCtrl = oTemplate;
                      }
      
                      // 3) 예외: content/items에 자식 컨트롤이 들어간 경우(첫 번째로 바인딩 있는 컨트롤을 채택)
                      if (!oEditCtrl && oTemplate.getAggregation) {
                          var aggsToProbe = ["content", "items", "cells"];
                          for (var ai = 0; ai < aggsToProbe.length && !oEditCtrl; ai++) {
                              var cand = oTemplate.getAggregation(aggsToProbe[ai]);
                              if (Array.isArray(cand)) {
                                  for (var k = 0; k < cand.length && !oEditCtrl; k++) {
                                      var cc = cand[k];
                                      // 바인딩 여부 빠르게 체크
                                      var _bi = cc && cc.getBindingInfo ? cc.getBindingInfo("value") : null;
                                      var _biDate = cc && cc.getBindingInfo ? cc.getBindingInfo("dateValue") : null;
                                      var _biKey = cc && cc.getBindingInfo ? cc.getBindingInfo("selectedKey") : null;
                                      if ((_bi && _bi.binding) || (_biDate && _biDate.binding) || (_biKey && _biKey.binding)) {
                                          oEditCtrl = cc;
                                      }
                                  }
                              } else if (cand) {
                                  var _bi2 = cand.getBindingInfo ? cand.getBindingInfo("value") : null;
                                  var _bi2Date = cand.getBindingInfo ? cand.getBindingInfo("dateValue") : null;
                                  var _bi2Key = cand.getBindingInfo ? cand.getBindingInfo("selectedKey") : null;
                                  if ((_bi2 && _bi2.binding) || (_bi2Date && _bi2Date.binding) || (_bi2Key && _bi2Key.binding)) {
                                      oEditCtrl = cand;
                                  }
                              }
                          }
                      }
      
                      if (!oEditCtrl) { continue; }
      
                      // ---- 바인딩 경로 추출(value → dateValue → selectedKey 순)
                      var bindingPath = null;
                      var bi = oEditCtrl.getBindingInfo ? oEditCtrl.getBindingInfo("value") : null;
                      if (bi && bi.parts[0].path) { bindingPath = bi.parts[0].path; }
                      if (!bindingPath) {
                          var biDate = oEditCtrl.getBindingInfo ? oEditCtrl.getBindingInfo("value") : null;
                          if (biDate && biDate.parts[0].path) { bindingPath = biDate.parts[0].path; }
                      }
                      if (!bindingPath) {
                          var biKey = oEditCtrl.getBindingInfo ? oEditCtrl.getBindingInfo("value") : null;
                          if (biKey && biKey.parts[0].path) { bindingPath = biKey.parts[0].path; }
                      }
                      if (!bindingPath) { continue; }
      
                      // ---- 키 매칭(부분 경로 가능성 대비)
                      var isMatch = (cellKey && (cellKey === bindingPath || cellKey.indexOf(bindingPath) > -1 || bindingPath.indexOf(cellKey) > -1));
                      if (!isMatch) { continue; }
      
                      // ---- 라벨 텍스트 추출 (LabelEnablement 우선, 실패 시 fallback)
                      var sLabelText = oColumn.getLabel().getText();
                      try {
                          if (sap.ui.core && sap.ui.core.LabelEnablement && sap.ui.core.LabelEnablement.getReferencingLabels) {
                              var aLabelIds = sap.ui.core.LabelEnablement.getReferencingLabels(oColumn) || [];
                              if (aLabelIds.length) {
                                  var oLbl = sap.ui.getCore().byId(aLabelIds[0]);
                                  if (oLbl && oLbl.getText) { sLabelText = oLbl.getText(); }
                              }
                          }
                      } catch (e) { /* ignore */ }
      
                      if (!sLabelText) {
                          sLabelText = oColumn.getLabel().getText();
                      }
                      if (!sLabelText && oTemplate.getLabels && oTemplate.getLabels()[0]) {
                          var oL2 = oTemplate.getLabels()[0];
                          var inner2 = oL2.getAggregation && oL2.getAggregation("label");
                          if (inner2 && inner2.getProperty) {
                              sLabelText = inner2.getProperty("text") || "";
                          } else if (oL2.getText) {
                              sLabelText = oL2.getText() || "";
                          }
                      }
                      if (!sLabelText) { sLabelText = cellKey; }
      
                      var sMsg = sLabelText + "은(는) 필수 입력값입니다.";
                      aErrorFields.push(sMsg);
      
                      // ---- 가시 행의 셀에 에러 마킹 (edit aggregation 우선)
                      var visibleRow = (oTable.getRows && oTable.getRows()[i]) ? oTable.getRows()[i] : null;
                      if (visibleRow && visibleRow.getCells) {
                          var cells = visibleRow.getCells();
                          for (var ci = 0; ci < cells.length; ci++) {
                              var cell = cells[ci];
                              var target = (cell && cell.getAggregation) ? (cell.getAggregation("edit") || cell) : cell;
                              if (!target) { continue; }
      
                              // 대상 컨트롤의 바인딩 경로 재확인
                              var tPath = null;
                              var tBi = target.getBindingInfo ? target.getBindingInfo("value") : null;
                              if (tBi && tBi.parts[0].path) { tPath = tBi.parts[0].path; }
                              if (!tPath) {
                                  var tBiDate = target.getBindingInfo ? target.getBindingInfo("value") : null;
                                  if (tBiDate && tBiDate.parts[0].path ) { tPath = tBiDate.parts[0].path; }
                              }
                              if (!tPath) {
                                  var tBiKey = target.getBindingInfo ? target.getBindingInfo("value") : null;
                                  if (tBiKey && tBiKey.parts[0].path ) { tPath = tBiKey.parts[0].path; }
                              }
      
                              if (!tPath) { continue; }
                              var same = (tPath === bindingPath || tPath.indexOf(cellKey) > -1 || cellKey.indexOf(tPath) > -1);
                              if (same && target.setValueState) {
                                  target.setValueState("Error");
                                  if (target.setValueStateText) { target.setValueStateText(sMsg); }
                              }
                          }
                      }
      
                      sKeyChk++;
                  }
              });
          }, this);
      
          return {
              keyChk: sKeyChk,
              errorFields: aErrorFields
          };
      },
  
      _markNoneInRow: function (oTable, rowIndex) {
        oTable
          .getRows()
          [rowIndex].getCells()
          .forEach((cell) => {
            var oInput = cell.getAggregation("edit");
            if (oInput && oInput instanceof sap.m.Input) {
                oInput.setValueState("None");
            }
          });
      },
      onSmartFieldChange: async function (oEvent) {
        //스마트 필드가 어떤 폼에 존재하는지 찾기 위한 내부 함수
        function findParentForm(control) {
          while (control) {
              if (control instanceof sap.ui.layout.form.Form) { // 또는 해당 폼의 실제 타입에 따라 조정
                  return control;
              }
              control = control.getParent();
          }
          return null;
        }
        var oSource = oEvent.getSource()
        var oInputControl = oSource;
        var getParamValue = oEvent.getParameter("value");
        var oItemModel = this.getView().getModel("to_Item")
        var self = this;
        let context = {
          oModel: oSource.getModel(),
          oFieldKey: oSource.getBindingInfo('value').binding.sPath,
          oSmartField: oSource,
          oForm: findParentForm(oInputControl),
          oData: this.getOwnerComponent().getModel("asim01Service"),
          oItemData: oItemModel,
          sValueHelpValue: getParamValue,
          sEditMode : sEditMode,
          oCurrency : this.oCurrency,
          oPageConfig : this.getView().getModel("viewManage"),
          vOriginalValue : oInputControl.getBindingInfo('value').binding.vOriginalValue,
          self : self
        };

        //참조생성인 경우에는 기존 값을 지워주고 체크한다
        if (sDetalView !== "IM01") {
          context.vOriginalValue = '';
        }
        
        var sFieldKeyUpper = context.oFieldKey.toUpperCase();        
        // 괄호 '(' 이후 첫 번째 공백이 나오기 전까지의 문자열을 매치하기 위한 정규 표현식
        var oMatch = context.sValueHelpValue.match(/^\s*(\w+)(?:\s|\))/);

        if (oMatch !== null) {
            // oMatch[1]은 첫 번째 공백 전까지의 키 값을 포함합니다.
            oMatch = oMatch[1]; // '1000010', 'A1001', 'AAAA' 등의 키 값
            // 이제 sKey 변수에 키 값만 담겨 있습니다.
            var sViewUpperParam = "ZASIMV_" + sFieldKeyUpper + "('" + oMatch + "')";
        }else{
            var sViewUpperParam = "ZASIMV_" + sFieldKeyUpper + "('" + context.sValueHelpValue + "')";
        }


        context.oForm.setBusy(true);
        if (FieldValidators[sFieldKeyUpper]) {
          context = await FieldValidators[sFieldKeyUpper].validate(context, sViewUpperParam);
        }
      },

      _onFieldChangeInternal: async function (oEvent) {
        var self = this;
        const oSource = oEvent.getParameter("changeEvent").getSource();
        const oRow = this._getRowFromEvent(oEvent);
        const iRowIndex = this._getRowIndexFromEvent(oEvent);
        const oFieldKey = this._getFieldKeyFromEvent(oEvent);
        // 프로퍼티가 존재하는지 먼저 확인
        const bValueHelp = oSource.getMetadata().hasProperty("showValueHelp") ?  oSource.getProperty("showValueHelp") : false;
        const oTable = oEvent.getSource().getTable();
        const fieldMapping = {
          Werks: [
            { vhField: 'Werkst', outputField: 'Werkst' }
          ],
          Lgort: [
            { vhField: 'Lgortt', outputField: 'Lgortt' }
          ]
        };

        if(sDetalView.indexOf("IM") >= 0){
          fieldMapping.Matnr = [
            { vhField: 'Maktx', outputField: 'Maktx' },
            // { vhField: 'Meins', outputField: 'Reqms' },
            // 신라SG 부대비 품목 자재 재종 필드 사용안함 2025-07-24
            // { vhField: 'Matjj', outputField: 'Matjj' }
          ];
        }

        if(sDetalView.indexOf("BL") >= 0){
          fieldMapping.Matnr = [
            { vhField: 'Maktx', outputField: 'Maktx' },
            { vhField: 'Meins', outputField: 'Blmns' }
          ];
        }

        if(sDetalView.indexOf("IG") >= 0){
          fieldMapping.charc02 = [{ vhField: 'CharcValueDescription', outputField: 'charc02d' }];
          fieldMapping.charc03 = [{ vhField: 'CharcValueDescription', outputField: 'charc03d' }];
          fieldMapping.charc04 = [{ vhField: 'CharcValueDescription', outputField: 'charc04d' }];
          fieldMapping.charc05 = [{ vhField: 'CharcValueDescription', outputField: 'charc05d' }];
        }


        const sValueHelpValue = oEvent.getParameter('changeEvent').getParameter('value');
        
        var oInputId = oEvent.getParameter('changeEvent').getParameter('id')
        var oInputControl = sap.ui.getCore().byId(oInputId);

        let context = {
          oModel: this.getView().getModel("asim02Service"),  
          sValueHelp: "ZASIMV", 
          bValueHelp: bValueHelp,  
          oFieldKey: oFieldKey,  
          oFieldKeyUpper: oFieldKey.toUpperCase(),  
          oSmartField: oInputControl,  
          oForm: oTable,  
          oData: this.getOwnerComponent().getModel("asim02Service"),  
          oItemData: this.getView().getModel("to_Item"), 
          oItemDataResult: this.getView().getModel("to_Item").getData(),  
          sValueHelpValue: sValueHelpValue, 
          oCurrency: this.oCurrency,  
          sEditMode: sEditMode,  
          oPageConfig: this.getView().getModel("viewManage"),  
          vOriginalValue: '',  
          sValueHelpKey: '', 
          iRowIndex : iRowIndex,
          oSource : oSource,
          this : self
      };

      context.sValueHelpKey = context.sValueHelp + "_" + context.oFieldKeyUpper;

     


      if (sDetalView.indexOf("IM") >= 0 && (oFieldKey === "Zebeln" || oFieldKey === "Zebelp")) {
        const oItemModel = this.getView().getModel("to_Item");
        const rowData = oItemModel.getData()[iRowIndex];

        const sEbeln = rowData.Zebeln;
        const sEbelp = rowData.Zebelp;

        if (sEbeln && sEbelp) {
          oTable.setBusy(true);
          try {
            const sEntitySet = "/YI_ASIM0023N";
            const sKey = `Zebeln='${sEbeln}',Zebelp='${sEbelp}'`;

            const oData = await new Promise((resolve, reject) => {
              context.oModel.read(`${sEntitySet}(${sKey})`, {
                success: (oResult) => resolve(oResult),
                error: (oError) => reject(oError)
              });
            });

            rowData.Matnr = oData.Matnr;
            rowData.Maktx = oData.Maktx;
            rowData.Werks = oData.Werks;
            rowData.Werkst = oData.Werkst;
            rowData.Reqmg = oData.Reqmg;
            rowData.Reqms = oData.Reqms;
            rowData.Reqnr = oData.Reqnr;
            rowData.Reqwr = oData.Reqwr;
            rowData.Waers = oData.Waers;
            rowData.Lgort = oData.Lgort;
            rowData.Lgortt = oData.Lgortt;
            rowData.Aufnr = oData.Aufnr;
            rowData.Kduaf = oData.Kduaf;
            rowData.Kdpos = oData.Kdpos;
            rowData.Knttp = oData.Knttp;
            rowData.Sakto = oData.Sakto;
            rowData.Anln1 = oData.Anln1;
            rowData.Kostl = oData.Kostl;
            rowData.Peinh = oData.Peinh;

            oItemModel.refresh();
          } catch (error) {
            rowData.Matnr = '';
            rowData.Maktx = '';
            oItemModel.refresh();
          } finally {
            oTable.setBusy(false);
          }
        }
      } else

      if (context.bValueHelp) {
        context.oForm.setBusy(true);
        var sValueHelpKey = context.sValueHelp + "_" + context.oFieldKeyUpper; //ex) ASIMV_MATNR_MATNR
        var sValueHelpValueKey = sValueHelpKey + "('" + sValueHelpValue + "')"; //ex) ASIMV_MATNR_MATNR(5)
        //키 값 뒤에 텍스트가 붙으면 제거하고 해당 키 값 조회
        var oMatch = sValueHelpValueKey.match(/(ZASIMV_\w+'\w+?)(?:\s|$)/);
        if (oMatch) {
            var sCleaned = oMatch[1] + "')";
            sValueHelpValueKey = sCleaned;
        }
        //oItemData를 이용하여 sValueHelpValue과 일치하는 값을 찾아서 가져오기 필터값으로 sValueHelpValue 사용
        if (context.bValueHelp && sValueHelpKey.includes(context.oFieldKeyUpper)) {
          if (FieldValidators[context.oFieldKeyUpper] && typeof FieldValidators[context.oFieldKeyUpper].validate === 'function') {
            context = await FieldValidators[context.oFieldKeyUpper].validate(context, sValueHelpValueKey);
          } else {
              // sap.m.MessageToast.show(`${context.oFieldKeyUpper} 유효성 검사는 아직 존재하지 않습니다.`);
          }
        } 
      
      } else {
        if (FieldValidators[context.oFieldKeyUpper] && typeof FieldValidators[context.oFieldKeyUpper].validate === 'function') {
          context = await FieldValidators[context.oFieldKeyUpper].validate(context, sValueHelpValueKey);
        } else {
            // sap.m.MessageToast.show(`${context.oFieldKeyUpper} 유효성 검사는 아직 존재하지 않습니다.`);
        }
      }

        if(oFieldKey === "Matnr" || oFieldKey === "Reqms" || oFieldKey === "Reqmg" || oFieldKey === "Blmng" || oFieldKey === "Ivmng" || oFieldKey === "Cclmng" || oFieldKey === "Eccmng" || oFieldKey === "Failmng" || oFieldKey === "Failmng1" || oFieldKey === "Sampmng" ){
          this._calculateUnitConversion(oTable, oRow, iRowIndex, oFieldKey);
        }
      
        //2025.03.11 구매계약품목필드 추가
        if (oFieldKey === "Reqmg" || oFieldKey === "Reqnr" ||  oFieldKey === "Peinh" ||  oFieldKey === "Waers" ||  oFieldKey === "Blmng" ||  oFieldKey === "Blmpr" ||  oFieldKey === "Blpnh" || oFieldKey === "Zdc1_p" || oFieldKey === "Zdc2_p" || oFieldKey === "Zebelp") {
          this._calculateContractAmount(oTable, oRow, iRowIndex);
        }

        if (oFieldKey === "Hsdat" || oFieldKey === "Maxlz" || oFieldKey === "Vfdat") {
          this._calculateDate(oTable, oRow, iRowIndex, oFieldKey);
        }
    

        const _updateRowData = (oRow, iRowIndex, oData, oFieldKey) => {
          const oModel = oRow.getBindingContext("to_Item").getModel();
          const rowData = oModel.getData()[iRowIndex];
      
          const mappedFields = fieldMapping[oFieldKey];

          
          if (mappedFields) {
              mappedFields.forEach((mapping) => {
                  if (oData[mapping.vhField]) {  // VH 모델에서 해당 필드가 있는지 확인합니다.
                      rowData[mapping.outputField] = oData[mapping.vhField];
                  }
              });
          }
          oModel.refresh();
          oTable.setBusy(false);
        };
      
        const _resetRowData = (oRow, iRowIndex, oFieldKey) => {
          const oModel = oRow.getBindingContext("to_Item").getModel();
          const rowData = oModel.getData()[iRowIndex];
      
          const mappedFields = fieldMapping[oFieldKey];
          if (mappedFields) {
              mappedFields.forEach((mapping) => {
                  rowData[mapping.outputField] = '';
              });
          }
      
          oModel.refresh();
          oTable.setBusy(false);
        };
      
        if (bValueHelp) {
            const sValueHelpKey = this._constructValueHelpKey(oFieldKey);
            const sValueHelpValue = oSource.getProperty("value");
            const sValueHelpValueKey = `${sValueHelpKey}('${sValueHelpValue}')`;
            
            try {
                const oData = await this._fetchValueHelpData(sValueHelpValueKey);
                _updateRowData(oRow, iRowIndex, oData, oFieldKey);
            } catch (error) {
                _resetRowData(oRow, iRowIndex, oFieldKey);
            }
        } else {
            oTable.setBusy(false);
        }

        


        adjustColumnWidthsBasedOnData(oTable);
        
        function adjustColumnWidthsBasedOnData(oTable) {
          const oRows = oTable.getRows();
      
          if (!oRows || oRows.length === 0) {
              return;
          }

           // Value Help를 가지고 있는지 확인하는 함수
            function hasValueHelp(oColumn) {
              const oTemplate = oColumn.getTemplate();
              return oTemplate && oTemplate.hasListeners('valueHelpRequest');
            }
      
          oTable.getColumns().forEach((oColumn, columnIndex) => {
              let maxWidth = 0;
      
              // 현재 열의 너비를 가져옵니다.
              const currentWidth = parseInt(oColumn.getWidth(), 10);
      
              oRows.forEach(oRow => {
                  const oCell = oRow.getCells()[columnIndex];
                  const sText = oCell.getAggregation("edit").getValue();
      
                  // 5자리 이하의 텍스트는 너비를 조절하지 않습니다.
                  if (sText.length <= 2) {
                      return;
                  }
      
                  const tempSpan = document.createElement("span");
                  tempSpan.style.visibility = "hidden";
                  tempSpan.style.whiteSpace = "nowrap";
                  tempSpan.textContent = sText;
                  document.body.appendChild(tempSpan);
      
                  if (tempSpan.offsetWidth > maxWidth) {
                      maxWidth = tempSpan.offsetWidth;
                  }
      
                  document.body.removeChild(tempSpan);
              });

               // Value Help가 있는 경우 추가 여유 너비 부여
              if (hasValueHelp(oColumn)) {
                  maxWidth += 20;
              }
      
              // Add some padding or margin if needed
              maxWidth += 20;
      
              // 최소 너비 설정
              const min_width = 120; // 예: 80px, 원하는 최소 너비값으로 변경 가능
              if (maxWidth < min_width) {
                  maxWidth = min_width;
              }
      
              // 기존 너비보다 계산된 너비가 큰 경우에만 너비를 변경합니다.
              if (maxWidth > currentWidth) {
                  oColumn.setWidth(maxWidth + "px");
              }
          });
        }
      },

      onFieldChange: async function (oEvent) {
        const sleep = (ms) => new Promise(res => setTimeout(res, ms));

        if (this._ofcMode === 'parallel') {
          //즉시 실행 (유효성 동시 처리)
          return this._onFieldChangeInternal(oEvent);
        }

        // 'serial' 또는 'serial+delay' → 큐에 직렬로 연결
        this._ofcQueue = this._ofcQueue.then(async () => {
          if (this._ofcMode === 'serial+delay') {
            await sleep(this._ofcDelayMs); // 호출 사이에 고정 대기
          }
          // 앞의 처리(이전 호출)가 끝난 다음에만 실행
          return this._onFieldChangeInternal(oEvent);
        }).catch((e) => {
          // 에러가 체인을 끊지 않도록 처리
          console.error('onFieldChange error:', e);
        });

        // 호출부엔 즉시 반환 (직렬 큐가 내부에서 처리)
        return;
     
      },

      _calculateUnitConversion: async function(oTable, oRow, iRowIndex, oFieldKey) {
        const oModel = this.getView().getModel("asim02Service");
        const oItemModel = oRow.getBindingContext("to_Item").getModel();
        const rowData = oItemModel.getData()[iRowIndex];
        
        if (!rowData.Matnr) {
          return;
        }
        

        //수입계약 대체단위 계산
        var urlParameters = {};

        if(sDetalView.indexOf("IM") >= 0){
          urlParameters.Matnr = rowData.Matnr;
          urlParameters.Reqms1 = rowData.Reqms1 || "";
          urlParameters.Reqmg = rowData.Reqmg || 0;
          urlParameters.Reqms = rowData.Reqms || "";  
        } else if(sDetalView.indexOf("BL") >= 0){
          urlParameters.Matnr = rowData.Matnr;
          urlParameters.Reqms1 = rowData.Blmns1 || "";
          urlParameters.Reqmg = rowData.Blmng || 0;
          urlParameters.Reqms = rowData.Blmns || "";  
        } else if(sDetalView.indexOf("IV") >= 0){
          urlParameters.Matnr = rowData.Matnr;
          urlParameters.Reqms1 = rowData.Meins1 || 0;
          urlParameters.Reqmg = rowData.Ivmng || 0;
          urlParameters.Reqms = rowData.Meins || 0;
        } else if(sDetalView.indexOf("CC") >= 0){
          urlParameters.Matnr = rowData.Matnr;
          urlParameters.Reqms1 = rowData.Cclmns1 || 0;
          urlParameters.Reqmg = rowData.Cclmng || 0;
          urlParameters.Reqms = rowData.Cclmns || 0;
        } else if(sDetalView.indexOf("EC") >= 0){
          urlParameters.Matnr = rowData.Matnr;
          if(oFieldKey === "Eccmng"){
            urlParameters.Reqms1 = rowData.Eccmns1 || 0;
            urlParameters.Reqmg = rowData.Eccmng || 0;
            urlParameters.Reqms = rowData.Eccmns || 0;
          } else if(oFieldKey === "Failmng" ){
            urlParameters.Reqms1 = rowData.Eccmns1 || 0;
            urlParameters.Reqmg = rowData.Failmng || 0;
            urlParameters.Reqms = rowData.Eccmns || 0;
          } else if(oFieldKey === "Failmng1"){
            urlParameters.Reqms1 = rowData.Eccmns || 0;
            urlParameters.Reqmg = rowData.Failmng1 || 0;
            urlParameters.Reqms = rowData.Eccmns1 || 0;
          }
           else if(oFieldKey === "Sampmng"){
            urlParameters.Reqms1 = rowData.Eccmns1 || 0;
            urlParameters.Reqmg = rowData.Sampmng || 0;
            urlParameters.Reqms = rowData.Eccmns || 0;
          } 
        }

        oTable.setBusy(true);
        
        // Function Import 호출
        oModel.callFunction("/calculateUnitConversion", {
          method: "POST",
          urlParameters: urlParameters,
          success: function(oData) {
            // 결과 적용
            const oResult = oData.calculateUnitConversion;

            if(sDetalView.indexOf("IM") >= 0){  //수입계약
              rowData.Reqmg = oResult.Reqmg;
              rowData.Reqms = oResult.Reqms;
              rowData.Reqms1 = oResult.Reqms1;
              rowData.Reqmg1 = oResult.Reqmg1;
            } else if(sDetalView.indexOf("BL") >= 0){ //B/L
              rowData.Blmng = oResult.Reqmg;
              rowData.Blmns = oResult.Reqms;
              rowData.Blmns1 = oResult.Reqms1;
              rowData.Blmng1 = oResult.Reqmg1;
            } else if(sDetalView.indexOf("IV") >= 0){ //자재유형
              rowData.Ivmng = oResult.Reqmg;
              rowData.Meins = oResult.Reqms;
              rowData.Meins1 = oResult.Reqms1;
              rowData.Ivmng1 = oResult.Reqmg1;
            } else if(sDetalView.indexOf("CC") >= 0){ //통관문서
              rowData.Cclmng = oResult.Reqmg;
              rowData.Cclmns = oResult.Reqms;
              rowData.Cclmns1 = oResult.Reqms1;
              rowData.Cclmng1 = oResult.Reqmg1;
            } else if(sDetalView.indexOf("EC") >= 0){ //통관예정
              if(oFieldKey === "Eccmng"){
                rowData.Eccmng = oResult.Reqmg;
                rowData.Eccmns = oResult.Reqms;
                rowData.Eccmns1 = oResult.Reqms1;
                rowData.Eccmng1 = oResult.Reqmg1;
              } else if(oFieldKey === "Failmng" ){
                rowData.Failmng = oResult.Reqmg;
                rowData.Failmng1 = oResult.Reqmg1;
              } else if(oFieldKey === "Failmng1"){
                rowData.Failmng1 = oResult.Reqmg;
                rowData.Failmng = oResult.Reqmg1;
              } else if(oFieldKey === "Sampmng"){
                rowData.Sampmng = oResult.Reqmg;
                rowData.Sampmng1 = oResult.Reqmg1;
              }
            }
            
            oItemModel.refresh();
            oTable.setBusy(false);
          },
          error: function(oError) {
            console.error("Error:", oError);
            sap.m.MessageToast.show("단위 변환 실패");
            oTable.setBusy(false);
          }
        });
      },
    
      _getRowFromEvent: function (oEvent) {
          return oEvent.getParameter("changeEvent").getSource().getParent().getParent();
      },
    
      _getRowIndexFromEvent: function (oEvent) {
          const sPath = this._getRowFromEvent(oEvent).getBindingContext("to_Item").sPath;
          const aMatches = sPath.match(/\/([0-9]+)$/);
          return aMatches && aMatches.length > 1 ? parseInt(aMatches[1], 10) : -1;
      },
    
      _getFieldKeyFromEvent: function (oEvent) {
          return oEvent.getParameter("changeEvent").getSource().getBindingInfo("value").binding.sPath;
      },
    
      _constructValueHelpKey: function (oFieldKey) {
          return `ZASIMV_${oFieldKey.toUpperCase()}`;
      },
    
      async _fetchValueHelpData(sValueHelpValueKey) {
          const oItemData = this.getOwnerComponent().getModel(sBindModel_iDs);
          return new Promise((resolve, reject) => {
              oItemData.read("/" + sValueHelpValueKey, {
                  success: function (oData) {
                      resolve(oData);
                  },
                  error: function (error) {
                      reject(error);
                  }
              });
          });
      },

      _calculateDate: function (oTable, oRow, iRowIndex, fieldKey) {
        var oModel = oRow.getBindingContext("to_Item").getModel();
        var rowData = oModel.getData()[iRowIndex];

        if (sDetalView.indexOf("IG") < 0) return;
        if (fieldKey === "Vfdat") {
          var error = this._applyIgShelfLifePeriod(rowData);
          if (error) {
            this._applyIgShelfLifeDate(rowData);
            MessageBox.warning(error);
          }
        } else {
          this._applyIgShelfLifeDate(rowData);
        }
        oModel.refresh(true);
      },

      // _calculateContractAmount: function(oTable, oRow, iRowIndex) {
      //   const oModel = oRow.getBindingContext("to_Item").getModel();
      //   const rowData = oModel.getData()[iRowIndex];
      //   const oWaers = rowData.Waers;
      //   var formatted;
      //   var amountOnly;

      //   if(sDetalView.indexOf("IM") >= 0){
      //     rowData.Reqwr = Number(rowData.Reqwr);
      //     rowData.Reqwr = rowData.Reqmg * rowData.Reqnr / rowData.Peinh;
      //     formatted = oCurrencyFormat.format(rowData.Reqwr,oWaers).trim();
      //     amountOnly = formatted.replace(/\s+\w+$/, ''); // 공백 뒤의 글자들 제거
      //     rowData.Reqwr = amountOnly;
      //     //B/L 생성 시 숫자 계산
      //   } else if (sDetalView.indexOf("BL") >= 0){ 
      //     rowData.Blmwr = Number(rowData.Blmwr);
      //     rowData.Blmwr = rowData.Blmng * rowData.Blmpr / rowData.Blpnh;
      //     rowData.Zdc1_n =  ( rowData.Blmwr * Number(rowData.Zdc1_p) ) / 100
      //     rowData.Zdc2_n =  ( rowData.Blmwr * Number(rowData.Zdc2_p) ) / 100
      //     formatted = oCurrencyFormat.format(rowData.Blmwr,oWaers).trim();
      //     amountOnly = formatted.replace(/\s+\w+$/, ''); // 공백 뒤의 글자들 제거
      //     rowData.Blmwr = amountOnly;
          

      //     formatted = oCurrencyFormat.format(rowData.Zdc1_n,oWaers).trim();
      //     amountOnly = formatted.replace(/\s+\w+$/, ''); // 공백 뒤의 글자들 제거
      //     rowData.Zdc1_n = amountOnly;
        

      //     formatted = oCurrencyFormat.format(rowData.Zdc2_n,oWaers).trim();
      //     amountOnly = formatted.replace(/\s+\w+$/, ''); // 공백 뒤의 글자들 제거
      //     rowData.Zdc2_n = amountOnly;
        
      //   }

      //   var oBinding = oTable.getBinding("rows"); // "rows"는 테이블의 행 바인딩에 대한 이름입니다.
        
      //   if (iRowIndex === 0) {
      //     this._setTotalPriceCurrency(oRow, iRowIndex);            
      //   }
        
      //   var aData = oBinding.getContexts().map(function(oContext) { return oContext.getObject(); });
        
      //   // "Reqwr" 필드의 합계 계산
      //   var fTotal = 0;
      //   // aData.forEach(function(oItem) {
      //   //   if (sDetalView.indexOf("IM") >= 0){
      //   //     var fValue = parseFloat(oItem.Reqwr.replace(/,/g, ''));
      //   //     fTotal += fValue;
      //   //   } else if (sDetalView.indexOf("BL") >= 0){
      //   //     var fValue = parseFloat(oItem.Blmwr.replace(/,/g, ''));
      //   //     fTotal += fValue;
      //   //   }
      //   // });
        
        
      //   fTotal = oCurrencyFormat.format(fTotal,oWaers).trim();
      //   this.totalCurrency = fTotal;
      //   // fTotal = fTotal.replace(/\s+\w+$/, '');
      //   // 합계 표시
      //   // totalAmount 값을 업데이트
      //   var oTotalModel = this.getView().getModel("totalModel");
      //   oTotalModel.setProperty("/totalAmount", fTotal);
      //   oTotalModel.refresh();
      //   oModel.refresh();
      // },
    
      _calculateContractAmount: function(oTable, oRow, iRowIndex) {
        const oModel = oRow.getBindingContext("to_Item").getModel();
        const rowData = oModel.getData()[iRowIndex];
        const oWaers = rowData.Waers;
      
        // 화폐 단위에 따라 소수점 자릿수를 결정하는 헬퍼 함수
        function getDecimals(currency) {
          return ['JPY', 'KRW', 'VND'].includes(currency) ? 0 : 2;
        }
      
        if(sDetalView.indexOf("IM") >= 0){
          rowData.Reqwr = Number(rowData.Reqwr);
          rowData.Reqwr = rowData.Reqmg * rowData.Reqnr / rowData.Peinh;
      
          // 소수점 자릿수 설정
          const decimals = getDecimals(oWaers);
          rowData.Reqwr = rowData.Reqwr.toFixed(decimals);
      
          // 천 단위 구분자 및 화폐 단위 제거 (숫자만 표시)
          rowData.Reqwr = rowData.Reqwr.replace(/,/g, '');
      
        } else if (sDetalView.indexOf("BL") >= 0){ 
          // 기존 계산 로직에 널 체크 추가
          rowData.Blmwr = (rowData.Blmng && rowData.Blmpr && rowData.Blpnh) 
          ? rowData.Blmng * rowData.Blmpr / rowData.Blpnh
          : 0;

          // Zdc1_n 및 Zdc2_n 계산 시 null/undefined 체크
          // 신라SG B/L 생성시 관세율 및 부대율 필수값 사용안함 2025-07-24
          rowData.Zdc1_n = (rowData.Blmwr && !isNaN(Number(rowData.Zdc1_p)))
          ? (rowData.Blmwr * Number(rowData.Zdc1_p)) / 100
          : 0;

          rowData.Zdc2_n = (rowData.Blmwr && !isNaN(Number(rowData.Zdc2_p)))
          ? (rowData.Blmwr * Number(rowData.Zdc2_p)) / 100
          : 0;

          // 소수점 자릿수 설정
          const decimals = getDecimals(oWaers);
          rowData.Blmwr = Number(rowData.Blmwr).toFixed(decimals);
          rowData.Zdc1_n = Number(rowData.Zdc1_n).toFixed(decimals);
          rowData.Zdc2_n = Number(rowData.Zdc2_n).toFixed(decimals);

          // 천 단위 구분자 및 화폐 단위 제거 (숫자만 표시)
          rowData.Blmwr = rowData.Blmwr.replace(/,/g, '');
          rowData.Zdc1_n = rowData.Zdc1_n.replace(/,/g, '');
          rowData.Zdc2_n = rowData.Zdc2_n.replace(/,/g, '');
        } else if (sDetalView.indexOf("EX") >= 0){ 
        
          // 소수점 자릿수 설정
          const decimals = getDecimals(oWaers);
          rowData.Wares = rowData.Wares.toFixed(decimals);

          // 천 단위 구분자 및 화폐 단위 제거 (숫자만 표시)
          rowData.Wares = rowData.Wares.replace(/,/g, '');

        }
      
        var oBinding = oTable.getBinding("rows");
      
        if (iRowIndex === 0) {
          this._setTotalPriceCurrency(oRow, iRowIndex);            
        }
      
        var aData = oBinding.getContexts().map(function(oContext) { return oContext.getObject(); });
      
        // 총 합계 계산
        var fTotal = 0;
        aData.forEach(function(oItem) {
          var amountStr;
          if (sDetalView.indexOf("IM") >= 0){
            amountStr = oItem.Reqwr;
          } else if (sDetalView.indexOf("BL") >= 0){
            amountStr = oItem.Blmwr;
          }
          // 문자열을 숫자로 변환 (천 단위 구분자 없음)
          var fValue = parseFloat(amountStr);
          fTotal += fValue;
        });
      
        // 합계 금액 소수점 자릿수 설정
        const totalDecimals = getDecimals(oWaers);
        var totalFormatted = fTotal.toFixed(totalDecimals);
      
        // 천 단위 구분자 및 화폐 단위 제거 (숫자만 표시)
        totalFormatted = totalFormatted.replace(/,/g, '');
      
        // 합계 금액 업데이트
        var oTotalModel = this._ensureTotalModel();
        var oNetwr = this._getCurrencyValue();
        oTotalModel.setProperty("/totalAmount", this._formatTotalAmount(totalFormatted, oNetwr));
        oTotalModel.refresh();
        oModel.refresh();
      },
      
    

    _setTotalPriceCurrency: function (oRow, iRowIndex) {
      const oModel = oRow.getBindingContext("to_Item").getModel();
      const rowData = oModel.getData()[iRowIndex];
      const oWaers = rowData.Waers;
      var oTotalPriceCurrency 
      if (sEditMode === "create") {
        sap.ui.getCore().byId("BJIF--Netwr-sfDisp").setValue(oWaers)
        this.oCurrency = oWaers;
      } else {
        sap.ui.getCore().byId("BJIF--Netwr-sfDisp").setValue(oWaers)
        this.oCurrency = oWaers;
      }

    

    },
    

    onBukrsInit : function () {
      if (sPath === "new") {
        var oBukrs = localStorage.getItem("Bukrs");
        var oBukrsInput =  sap.ui.getCore().byId("BJIF--Bukrs")
        if(oBukrsInput){
          oBukrsInput.setValue(oBukrs);
        }
      }
    },

    onEkorgInit : function () {
      if (sPath === "new") {
        var oEkorg = localStorage.getItem("Ekorg");
        var oEkorgInput =  sap.ui.getCore().byId("BJIF--Ekorg")
        if(oEkorgInput){
          oEkorgInput.setValue(oEkorg);        
        }
      }
    },

      onNetwrInit : function() {
        if (sEditMode === "create") {
          var oField = sap.ui.getCore().byId("BJIF--Netwr")
          if (oField) {
            oField.setEnabled(false);
            oField.setUomEditable(false);
          }
        }
        this._updateFooterTotalAmount();
      },

    onSaveValidation : function () {
      
    },
    onBeforeRebindTable: async function (oEvent) {
      var self = this;
      var oSmartTable = oEvent.getSource();
      var oTable = oSmartTable.getTable();
      var sTableType = oSmartTable.getTableType();
  
      oSmartTable.setBusy(true);
  
      await this.sleep(2000);
      
      // 1. viewService oData 서비스 조회
      var oOdataModel = this.getView().getModel("viewManage");  // viewService 모델 이름을 가정
      var aFilter = [];
      aFilter.push(new Filter("Progid", "EQ", sDetalView));
      var sSorter = [];
      sSorter.push(new Sorter("Viewtp", true));
      sSorter.push(new Sorter("Viewob", false));

      //후속문서 확인을 위한 준비
      var _object;
      await self.waitForBindingContext(self.getView()).then((oBindingContext) => {
        _bindingContext = oBindingContext;
        _object = _bindingContext.getObject();
      });
      var oChkFollow = _object.ChkFollow;

      oOdataModel.read("/YI_ASIM0000C", {
        filters: aFilter,
        sorters: sSorter,
          success: function(oData) {
              var oRelevantData = oData.results.map(self._getIgItemFieldConfig.bind(self)).filter(function(oItem) {
                  // 2. 지정된 조건에 따라 필터
                  return oItem.Progid === sDetalView && oItem.Viewtp === "G";
              });
  
              if (oRelevantData.length > 0) {
                  var sFieldAll = oRelevantData[0].Fieldall;
                  var sFieldCre = oRelevantData[0].Fieldcre;
                  var sFieldUpd = oRelevantData[0].Fieldupd;
                  var sFieldSeq = oRelevantData[0].Fieldseq;
  
                  var aFieldAll = sFieldAll.split("|");
                  var aFieldCre = sFieldCre.split("|");
                  var aFieldUpd = sFieldUpd.split("|");
                  var aFieldSeq = sFieldSeq.split("|");

                  //신규 생성, 수정에 따른 테이블 필드 제어
                  if( sEditMode === 'update' ){
                    if(oChkFollow){
                      var aFieldsToCheck = aFieldAll.filter(function(sField) {
                        return !aFieldSeq.includes(sField);
                      });
                    } else {
                      var aFieldsToCheck = aFieldAll.filter(function(sField) {
                        return !aFieldUpd.includes(sField);
                      });
                    }

                    var aRows = oTable.getRows();
                    aRows.forEach(function (oRow) {
                        oRow.getCells().forEach(function (oCell) {
                            var sAriaLabel = oCell.getAriaLabelledBy();
                            var matches = /-(\w+)$/.exec(sAriaLabel);
                            if (matches && aFieldsToCheck.includes(matches[1])) {
                                var oInputControl;
                                if (oCell.getEdit()) {
                                    oInputControl = oCell.getEdit();
                                    oInputControl.setEditable(false);
                                }
                            }
                        });

                        //부대비 품목 통화 단위 'KRW'
                        // oRow.getCells().forEach(function (oCell) {
                        //   var sAriaLabel = oCell.getAriaLabelledBy();
                        //   var matches = /-(\w+)$/.exec(sAriaLabel);
                        //   var oEditAggr = oCell.getEdit();
                        //   if (matches[1].includes('WaersFees')) {
                        //         oEditAggr.setValue('KRW'); 
                        //     }
                        // });

                        //품목 테이블 새로고침시 날짜 포맷 변환
                        oRow.getCells().forEach(function (oCell) {
                          var oEditAggr = oCell.getEdit();
                          if (oEditAggr.getId().includes('picker')) {
                            var oInputValue;
                              if (oEditAggr.getValue() !== ""){
                                oInputValue = oEditAggr.getValue();
                                oInputValue = self._formatIgDateOnly(oInputValue) || oInputValue;
                                oEditAggr.setValue(oInputValue); 
                              }
                          }
                        
                        });
                    });

                  } else {
                    var aFieldsToCheck = aFieldAll.filter(function(sField) {
                      return !aFieldCre.includes(sField);
                    });

                    var oBinding = oTable.getBinding("rows");
                    var oModel = oBinding.getModel();
                    var sPath = oBinding.getPath();
                    var aAllData = oModel.getProperty(sPath);

                    aAllData.forEach(function(oRowData, iIndex) {
                        Object.keys(oRowData).forEach(function(sKey) {
                            // 날짜 필드
                            if (sKey.includes('Eindt')) { 
                                var sValue = oRowData[sKey];
                                if (sValue) {
                                    oRowData[sKey] = self._formatIgDateOnly(sValue) || sValue;
                                }
                            }
                        });
                    });

                    // 변경된 데이터로 모델 업데이트
                    oModel.setProperty(sPath, aAllData);
                    oModel.refresh(true); // 변경사항 즉시 반영
    
                    var aRows = oTable.getRows();
                    aRows.forEach(function (oRow) {
                        oRow.getCells().forEach(function (oCell) {
                            var sAriaLabel = oCell.getAriaLabelledBy();
                            var matches = /-(\w+)$/.exec(sAriaLabel);
                            if (matches && aFieldsToCheck.includes(matches[1])) {
                                var oInputControl;
                                if (oCell.getEdit()) {
                                    oInputControl = oCell.getEdit();
                                    oInputControl.setEditable(false);
                                }
                            }
                        });

                        //부대비 품목 통화 단위 'KRW'
                        oRow.getCells().forEach(function (oCell) {
                          var sAriaLabel = oCell.getAriaLabelledBy();
                          var matches = /-(\w+)$/.exec(sAriaLabel);
                          var oEditAggr = oCell.getEdit();
                          if (matches[1].includes('WaersFees')) {
                                oEditAggr.setValue('KRW'); 
                            }
                        });

                        //신라SG 수입입고 자재유형 HAWA 박스 수량 셀 활성화
                        var sMtart = "";
                        if(oRow.getBindingContext('to_Item') !== null ){
                          // aRows 안에서 한행씩 Mtart 속성이 있는지 확인
                          var oRowData = oRow.getBindingContext('to_Item').getObject();
                          if (oRowData && oRowData.hasOwnProperty('Mtart')) {
                            sMtart = oRowData.Mtart;
                          }
                          
                          // HAWA 유형이 아닌 자재는 Box 필드를 비활성화
                          oRow.getCells().forEach(function (oCell) {
                            var sAriaLabel = oCell.getAriaLabelledBy();
                            var matches = /-(\w+)$/.exec(sAriaLabel);
                            if (matches && matches[1].includes('Box') && sMtart !== 'HAWA') {
                              var oInputControl;
                              if (oCell.getEdit()) {
                                  oInputControl = oCell.getEdit();
                                  oInputControl.setEditable(false);
                              }
                            }
                          });
                        }

                        //품목 테이블 새로고침시 날짜 포맷 변환
                        oRow.getCells().forEach(function (oCell) {
                          var oEditAggr = oCell.getEdit();
                          if (oEditAggr.getId().includes('picker')) {
                            var oInputValue;
                              if (oEditAggr.getValue() !== ""){
                                oInputValue = oEditAggr.getValue();
                                oInputValue = self._formatIgDateOnly(oInputValue) || oInputValue;
                                oEditAggr.setValue(oInputValue); 
                              }
                          }
                        
                        });
                    });
                  }
              } else {
                  console.log("조건에 맞는 데이터가 없습니다.");
              }
              oSmartTable.setBusy(false);
          },
          error: function(oError) {
              console.log("데이터 조회 오류:", oError);
              oSmartTable.setBusy(false);
          }
      });
    },

    onTestConsole : function (oEvent) {
      debugger;      
    },

    onTableToggle: function(oEvent) {
	
		},
    
    onPressItem: function(oEvent) {
      var sPath, oRow, oIndex, oTable, oObject, pTable, pRow, oDataModelContext, oDataModelData, oDialog;
       oRow = oEvent.getParameter('row');
       oIndex =oRow.getIndex();
       oTable = oRow.getParent();
       oObject =  oRow.getBindingContext().getObject();
       pTable = sap.ui.getCore().byId("IMIT--smartTable_view").getTable();
       pRow = pTable.getRows()[oIndex];
       oDataModelContext;
       oDataModelData;
      
      if(sDetalView.indexOf("IM") >= 0){
        sPath = "IMDE"
      } else if (sDetalView.indexOf("BL") >= 0){
        sPath = "BLDE"
      } else if (sDetalView.indexOf("IV") >= 0){
        sPath = "IVDE"
      } else if (sDetalView.indexOf("EC") >= 0){
        sPath = "ECDE"
      } else if (sDetalView.indexOf("CC") >= 0){
        sPath = "CCDE"
      } else if (sDetalView.indexOf("IG") >= 0){
        sPath = "IGDE"
      } else if (sDetalView.indexOf("EX") >= 0){
        sPath = "EXDE"
      }
      oDialog = this._getDialog(sPath);

  
      // 스마트 테이블에서 선택된 행의 바인딩 컨텍스트를 가져옵니다.
      var oSelectedRowContext = oEvent.getParameter('row').getBindingContext();

      // 필요한 모든 데이터를 포함하는 새로운 바인딩 컨텍스트를 생성합니다.
      var sBindingPath = oSelectedRowContext.getPath();

      // 스마트 폼에 새로운 데이터를 바인딩합니다.
      oDialog.bindElement({ path: sBindingPath });
  
      // 다이얼로그 열기
      oDialog.open();
    },
  

    _getDialog: function(sPath) {
      if (!this._oDialog) {
          this._oDialog = sap.ui.xmlfragment(`asim.view.ST.Fragments.${sPath}`, this); 
          this._oDialog.attachAfterClose(function() {
            this._oDialog.destroy();
            this._oDialog = null;
          }.bind(this));
          this.getView().addDependent(this._oDialog); 
       
      }
      return this._oDialog;
    },
    
    onDialogClose : function (oEvent) {
        var oDialog = oEvent.getSource().getParent();
        oDialog.close();
    },

    onConfirmPress : function (oEvent) {
        var oDialog = oEvent.getSource().getParent();

        
        oDialog.close();
    },

    _masterTableColSet: function (oModel){

      var oObject = this.getView().getBindingContext().getPath().substring(1);
      var mChangeObject = oModel.mChangedEntities[oObject];
      if(mChangeObject === undefined){
        mChangeObject = [];
      }
      var mOdataObject = oModel.oData[oObject];
      var mOdataObjectKeys = Object.keys(mOdataObject); // mOdataObject의 키 배열 추출
      var tempObj = Object.keys(mChangeObject);
      var sTable = [];
      
      if(sDetalView.indexOf("IM") >= 0){//10 IM
        sTable = ["__metadata","Uuid","Reqyr","Reqno","Reqmu","Reqdt","Bukrs","Ekorg","Ekgrp","Lifnr","Loekz","Lifre","Inco1","Inco2","Zterm","Zcdno1","Zcdno2","Zcdno3","Zcdno4","Netwr","Waers","Opdat","Opbnk","Opnum","Opamt","Opwrs","Pterm","Zbd1t","Pedat","Pdate","Oedat","Opdat","Oplif","Sdate","Edate","Colif","Filif","Cont1","Cont2","Acdat","Bokno","Conrt","Trdat","Trbln","Rqrsf","Bbrsf","Bbamt","Bbwrs","Bbdat","Bbgb","Rqche","Isdat","Rqweek","Bbno","Bblif","Bbrate","Blsep","Remak", "CreatedType"];
      }else if(sDetalView.indexOf("BL") >= 0){//30 BL
        sTable = ["__metadata","Uuid","Bliyr","BlinoA","Reqyr","Reqno","Reqmu","Ebeln","Bukrs","Ekorg","Ekgrp","Lifnr","Loekz","Bleno","Bldat","Bleta","Bletd","Rqetd","Rqeta","Bld1t","Bledt","Bldat2","Blgrd","Brgew","Negew","Gewei","Lgnum","Cntno","Mosno", "Kursf", "Blamt","Waers","Blitx","Blche","Eccgb","CreatedType"];
      }else if(sDetalView.indexOf("IV") >= 0){//50 IV
        sTable = ["__metadata","Uuid","Belnr","Gjahr","BudatIv","BelnrFi","Stblg","Stjah","Reqyr","Reqno","Reqmu","Bliyr","Blino","Loekz","Bukrs","Ekorg","Ivlif","Bleno","Decno","Rmwwr","Ivamt","Wmwst1","Ivwae","Kursf","Invno","Iverm","Zlsch","Zfbdt","Zbd1t","Fbedt","Mwskz","Bktxt","Sgtxt","Clgb","Ivgb","Rfche", "CreatedType", "Bupla"]
      }else if(sDetalView.indexOf("CC") >= 0){//70 수입통관
        sTable = ["__metadata","Uuid","Cclno","Cclyr","Reqmu","Reqno","Reqyr","Reqdt","Blino","Bliyr","Eccno","Eccyr","Decno","Loekz","Bukrs","Ekorg","Cclif","Decdt","Ccldt","Ccper","Ccamt","Ccamtk","Ccvat1","Ccvat2","Hwbas","Ccwae","Ccwaek","Ccrsf","Ccdat1","Ccdat2","Cclog","Ccmos","Cclgort","Ccltx", "Kzbzg", "CreatedType"]
      }else if(sDetalView === "IG01"){//90 입고
        sTable = ["__metadata","Uuid","Mblnr","Mjahr","BudatGr","BelnrGr","GjahrGr","SmblnGr","SjahrGr","Reqyr","Reqno","Reqmu","Blino","Bliyr","Loekz","Eccno","Eccyr","Cclno","Cclyr","Bukrs","Ekorg","Lifnr","Bktxt","Grche", "CreatedType"]
      }else if(sDetalView.indexOf("EX") >= 0){//130 부대비
        sTable = ["__metadata","Uuid","Feeno","Feeyr","Zcdno","Loekz","Feegb","Gbno","Feeno1","Bukrs","Ekorg","Reqmu","Reqno","Reqyr","Blino","Bliyr","Cclno","Cclyr","Mblnr","Mjahr","BudatFees","LifreFees","TrlifFees","ZtermFees","IvamtFees","Wmwst1Fees","WaersFees","Zlsch","Mwskz","Zfbdt","Fbedt","Kursf","Bktxt","UnitPrice","Belnr","Gjahr","BelnrFi","GjahrFi","BelnrAp","GjahrAp","BelnrTr","GjahrTr","Mesg","Code","Zetno","RmwwrFees", "CreatedType","Zbd1tFees","Bupla"]
      }else if(sDetalView === "01"){//150 마감
        sTable = ["__metadata","Uuid","Ebeln","Ebelp","Budat","Imche","Belnr","Gjahr", "CreatedType"]
      }else if(sDetalView === "EC01"){//190 통관예정
        sTable = ["__metadata","Uuid","Eccno","Eccyr","Reqmu","Reqno","Reqyr","Reqdt","Blino","Bliyr","Loekz","Bukrs","Ekorg","Eccdt","Egrdt","Eccmrn","Ecctrn","Eccwmn","Ccldt","Cclgort","Cclog","Quacdyn","CreatedType"]
      }

      var arr = [];
      tempObj.forEach((element) => {
        let name = sTable.indexOf(element);
        if(name === -1){
          arr.push(element);
        }
      });
    
      arr.forEach((prop) => {
        delete mChangeObject[prop];
        delete mOdataObject[prop];
      });

    },

    onChangeModel : async function (oEvent) {
      // function findParentForm(control) {
      //   while (control) {
      //       if (control instanceof sap.ui.layout.form.Form) { // 또는 해당 폼의 실제 타입에 따라 조정
      //           return control;
      //       }
      //       control = control.getParent();
      //   }
      //   return null;
      // }

      // oEvent.getSource().setValueState("None");
      // if (sDetalView !== "IM01" ){
      //   var oValue = oEvent.getSource().getProperty('value');
      //   var vOriginalValue = oEvent.getSource().getBindingInfo('value').binding.vOriginalValue;
      //   var oInputControl = oEvent.getSource();
      //   let context = {
      //     oModel: oEvent.getSource().getModel(),
      //     sValueHelp: "ZASIMV",
      //     bValueHelp: true,
      //     oFieldKey: oEvent.getSource().getBindingInfo('value').binding.sPath,
      //     oFieldKeyUpper: oEvent.getSource().getBindingInfo('value').binding.sPath.toUpperCase(),
      //     oSmartField: oEvent.getSource(),
      //     oForm: findParentForm(oInputControl),
      //     oData: this.getOwnerComponent().getModel("asim01Service"),
      //     oItemData: this.getView().getModel("to_Item"),
      //     oItemDataResult: this.getView().getModel("to_Item").getData(),
      //     sValueHelpValue: oValue,
      //     oCurrency : this.oCurrency,
      //     sEditMode : sEditMode,
      //     oPageConfig : this.getView().getModel("viewManage"),
      //     vOriginalValue : '',
      //     sValueHelpKey : ''
      //   };
        
      //   context.sValueHelpKey = context.sValueHelp + "_" + context.oFieldKeyUpper;
  
      //   if (context.bValueHelp) {
      //     context.oForm.setBusy(true);
      //     var sValueHelpKey = context.sValueHelp + "_" + context.oFieldKeyUpper; //ex) ASIMV_MATNR_MATNR
      //     var sValueHelpValueKey = sValueHelpKey + "('" + oValue + "')"; //ex) ASIMV_MATNR_MATNR(5)
      //     //키 값 뒤에 텍스트가 붙으면 제거하고 해당 키 값 조회
      //     var oMatch = sValueHelpValueKey.match(/(ZASIMV_\w+'\w+?)(?:\s|$)/);
      //     if (oMatch) {
      //         var sCleaned = oMatch[1] + "')";
      //         sValueHelpValueKey = sCleaned;
      //     }
      //     //oItemData를 이용하여 sValueHelpValue과 일치하는 값을 찾아서 가져오기 필터값으로 sValueHelpValue 사용
      //     if (context.bValueHelp && sValueHelpKey.includes(context.oFieldKeyUpper)) {
      //       context = await FieldValidators[context.oFieldKeyUpper].validate(context, sValueHelpValueKey);
      //     }
        
      //   }      
      // } 

    },

     onRebindViewTable : function (oEvent) {
      var oSorter = new sap.ui.model.Sorter("Itmno", false); // 두 번째 파라미터는 내림차순 여부입니다. false = 오름차순
      oEvent.getParameter('bindingParams').sorter.push(oSorter);
      
    },

    onCcTaxRate : async function (SField) {
      // 신라 SG 통관문서 총과세가격 계산식 삭제 2025.09.03
      // var nCcamtk
      // var nCcamt = sap.ui.getCore().byId("CCIF--Ccamt").getValue().replace(/[^0-9.]/g, '');
      // await this.sleep(1000);
      // var nCcrsf = sap.ui.getCore().byId("CCIF--Ccrsf").getValue().replace(/[^0-9.]/g, '');
      // var nIvamt;

 
      //   if(SField === "nCcamt"){ //총과세가격 입력했을 경우
      //     nCcamtk = Number(nCcamt)*Number(nCcrsf);
      //   }else{ //통관 환율 입력했을 경우
      //     nCcamtk = Number(nCcamt)*Number(nCcrsf);
      //   }

      //   sap.ui.getCore().byId("CCIF--Ccamtk").setValue(nCcamtk.toString());
    
    },
  
    onIvTaxRate : async function (oEvent,SField) {

      function findParentForm(control) {
        while (control) {
            if (control instanceof sap.ui.layout.form.Form) { // 또는 해당 폼의 실제 타입에 따라 조정
                return control;
            }
            control = control.getParent();
        }
        return null;
      }
      var oSource = oEvent.getSource()
      var getParamValue = oEvent.getParameter("value");
      var oItemModel = this.getView().getModel("to_Item")
  
      let context = {
        oModel: oSource.getModel(),
        oFieldKey: oSource.getBindingInfo('value').binding.sPath,
        oSmartField: oSource,
        oForm: findParentForm(oSource),
        oData: this.getOwnerComponent().getModel("asim05Service"),
        oItemData: oItemModel,
        sValueHelpValue: getParamValue,
        sEditMode : sEditMode,
        oCurrency : this.oCurrency,
        oPageConfig : this.getView().getModel("viewManage"),
        vOriginalValue : ""
      };
      
      var sFieldKeyUpper = context.oFieldKey.toUpperCase();        
      var oMatch = context.sValueHelpValue.match(/^\s*(\w+)(?:\s|\))/);

      if (oMatch !== null) {
          oMatch = oMatch[1];
          var sViewUpperParam = "ZASIMV_" + sFieldKeyUpper + "('" + oMatch + "')";
      }else{
          var sViewUpperParam = "ZASIMV_" + sFieldKeyUpper + "('" + context.sValueHelpValue + "')";
      }

      var nRmwwr = sap.ui.getCore().byId("IVIF--Rmwwr").getValue().replace(/[^0-9.]/g, '');//공급가액
      var nWmwst1 = sap.ui.getCore().byId("IVIF--Wmwst1").getValue().replace(/[^0-9.]/g, '');//부가가치세
      await this.sleep(1000);
      var nTaxRate = sap.ui.getCore().byId("IVIF--TaxRate").getValue();//세금비율
      var nIvamt;
      if (SField === "Mwskz"){
        context.oForm.setBusy(true);
        if (FieldValidators[sFieldKeyUpper]) {
          context = await FieldValidators[sFieldKeyUpper].validate(context, sViewUpperParam);
        }
      }

      if(nRmwwr !== ""){
        if(SField === "Wmwst1"){//부가가치세를 입력했을 경우
          nIvamt = Number(nWmwst1)+Number(nRmwwr);
        }else{
          nWmwst1 = Number(nRmwwr)*Number(nTaxRate)/100;
          sap.ui.getCore().byId("IVIF--Wmwst1").setValue(nWmwst1.toString());
          nIvamt = Number(nRmwwr)+Number(nWmwst1);
        }
        sap.ui.getCore().byId("IVIF--Ivamt").setValue(nIvamt.toString());
        this._updateFooterTotalAmount();
      }
    },

    onExTaxRate : async function (oEvent, SField) {
      function findParentForm(control) {
        while (control) {
            if (control instanceof sap.ui.layout.form.Form) { // 또는 해당 폼의 실제 타입에 따라 조정
                return control;
            }
            control = control.getParent();
        }
        return null;
      }
      var oSource = oEvent.getSource()
      var getParamValue = oEvent.getParameter("value");
      var oItemModel = this.getView().getModel("to_Item")
  
      let context = {
        oModel: oSource.getModel(),
        oFieldKey: oSource.getBindingInfo('value').binding.sPath,
        oSmartField: oSource,
        oForm: findParentForm(oSource),
        oData: this.getOwnerComponent().getModel("asim05Service"),
        oItemData: oItemModel,
        sValueHelpValue: getParamValue,
        sEditMode : sEditMode,
        oCurrency : this.oCurrency,
        oPageConfig : this.getView().getModel("viewManage"),
        vOriginalValue : ""
      };
      
      var sFieldKeyUpper = context.oFieldKey.toUpperCase();        
      var oMatch = context.sValueHelpValue.match(/^\s*(\w+)(?:\s|\))/);

      if (oMatch !== null) {
          oMatch = oMatch[1];
          var sViewUpperParam = "ZASIMV_" + sFieldKeyUpper + "('" + oMatch + "')";
      }else{
          var sViewUpperParam = "ZASIMV_" + sFieldKeyUpper + "('" + context.sValueHelpValue + "')";
      }

      var nRmwwr = sap.ui.getCore().byId("BDIF--RmwwrFees").getValue().replace(/[^0-9.]/g, '');//공급가액
      var nWmwst1 = sap.ui.getCore().byId("BDIF--Wmwst1Fees").getValue().replace(/[^0-9.]/g, '');//부가가치세
      await this.sleep(1000);
      var nTaxRate = sap.ui.getCore().byId("BDIF--TaxRate").getValue();//세금비율
      var nIvamt;

      
      if (SField === "Mwskz"){
        context.oForm.setBusy(true);
        if (FieldValidators[sFieldKeyUpper]) {
          context = await FieldValidators[sFieldKeyUpper].validate(context, sViewUpperParam);
        }
      }

      if(nRmwwr !== ""){
        if(SField === "Wmwst1Fees"){//부가가치세를 입력했을 경우
          nIvamt = Number(nWmwst1)+Number(nRmwwr);
        }else{
          nWmwst1 = Number(nRmwwr)*Number(nTaxRate)/100;
          sap.ui.getCore().byId("BDIF--Wmwst1Fees").setValue(nWmwst1.toString());
          nIvamt = Number(nRmwwr)+Number(nWmwst1);
        }
        sap.ui.getCore().byId("BDIF--IvamtFees").setValue(nIvamt.toString());
      }
    },

    onIvFbedt : function (SField) {
      var dZfbdt = sap.ui.getCore().byId("IVIF--Zfbdt").getValue();//만기기준일
      var dZbd1t = sap.ui.getCore().byId("IVIF--Zbd1t").getValue().replace(/[^0-9.]/g, '');
      var to_Zfbdt = this.convertStringToDate(dZfbdt);
      var sDate = to_Zfbdt.getDate()+Number(dZbd1t);
      to_Zfbdt.setDate(sDate);
      sap.ui.getCore().byId("IVIF--Fbedt").setValue(to_Zfbdt);
    },

    onExFbedt : function (SField) {
      var dZfbdt = sap.ui.getCore().byId("BDIF--Zfbdt").getValue();//만기기준일
      var dZbd1t = sap.ui.getCore().byId("BDIF--Zbd1tFees").getValue().replace(/[^0-9.]/g, '');
      var to_Zfbdt = this.convertStringToDate(dZfbdt);
      var sDate = to_Zfbdt.getDate()+Number(dZbd1t);
      to_Zfbdt.setDate(sDate);
      sap.ui.getCore().byId("BDIF--Fbedt").setValue(to_Zfbdt);
    },

    _distributeExFeeAmounts : function (mParams) {
      var aItems = mParams.items || [];
      var aTableRows = mParams.tableRows || [];
      var sCodeValue = mParams.codeValue;
      var nSupplyAmount = Number(mParams.supplyAmount) || 0;
      var nTaxAmount = Number(mParams.taxAmount) || 0;
      var nInvoiceAmount = Number(mParams.invoiceAmount) || nSupplyAmount + nTaxAmount;
      var aFactors = [];
      var nTotalFactor = 0;

      aItems.forEach(function (item, idx) {
        var nZdc1P = Number(aTableRows[idx] && aTableRows[idx].Zdc1_p) || 0;
        var nFactor = sCodeValue === "ZDC1"
          ? Number(item.Netwr) * (nZdc1P / 100)
          : Number(item.Netwr);

        aFactors.push(nFactor);
        nTotalFactor += nFactor;
      });

      if (!nTotalFactor) {
        return aTableRows;
      }

      var nSupplyTotal = 0;

      aFactors.forEach(function (nFactor, idx) {
        var nSupply = Math.round((nFactor / nTotalFactor) * nSupplyAmount);

        nSupplyTotal += nSupply;
        aTableRows[idx].NetwrFees = nSupply.toString();
      });

      if (aTableRows.length > 0 && nSupplyAmount !== nSupplyTotal) {
        var nSupplyDiff = nSupplyAmount - nSupplyTotal;
        aTableRows[0].NetwrFees = (Number(aTableRows[0].NetwrFees) + nSupplyDiff).toString();
      }

      var nGrossTotal = 0;
      aTableRows.forEach(function (row, idx) {
        var nSupply = Number(row.NetwrFees) || 0;
        var nGross = idx === aTableRows.length - 1
          ? nInvoiceAmount - nGrossTotal
          : Math.round((nSupply / nSupplyAmount) * nInvoiceAmount);

        nGrossTotal += nGross;
        row.WmwstFees = (nGross - nSupply).toString();
      });

      var nTaxTotal = aTableRows.reduce(function (sum, row) {
        return sum + (Number(row.WmwstFees) || 0);
      }, 0);

      if (aTableRows.length > 0 && nTaxAmount !== nTaxTotal) {
        var nTaxDiff = nTaxAmount - nTaxTotal;
        aTableRows[0].WmwstFees = (Number(aTableRows[0].WmwstFees) + nTaxDiff).toString();
      }

      return aTableRows;
    },

    onIvPressDiv : async function () {
      var self = this;
      if(sDetalView.indexOf("IV") >= 0){
        //신라SG 입고 환급인경우
        if(sBindModel_rDs === "asim05Service"){
 
          var sIvAmt = sap.ui.getCore().byId("IVIF--Ivamt").getValue(); // 
          var totalInvoiceAmount = Number(String(sIvAmt).replace(/[^0-9.-]/g, "")) || 0;

        
          var items = oIvItem.results || [];

          if (!items.length || totalInvoiceAmount <= 0) {
            sap.m.MessageToast.show("배분할 금액 또는 품목이 없습니다.");
            return;
          }

          // 3) 분모(Σ) 계산: sum( Ivmng * UnitPrice / per )
          //    per(Blpnh)가 0/빈값이면 1로 간주 (0 나누기 방지)
          var factors = items.map(function (row) {
            var qty  = Number(row.Ivmng) || 0;         // I/V 수량
            var unit = Number(row.UnitPrice) || 0;     // B/L 단가
            var per  = Number(row.Blpnh);              // per
            if (!per || per === 0) { per = 1; }        // 0 or null 보호
            return qty * unit / per;
          });

          var denom = factors.reduce(function (s, v) { return s + v; }, 0);

          if (denom <= 0) {
            // 모든 항목이 0이라면 동일분배도 가능하지만 보통은 에러 처리
            sap.m.MessageToast.show("배분 기준(Σ)이 0입니다. 수량/단가/per 값을 확인해주세요.");
            return;
          }

          // 4) 각 품목 배분액 계산(소수점 2자리 반올림), 차액 누적
          var allocatedSum = 0;
          items.forEach(function (row, idx) {
            var qty  = Number(row.Ivmng) || 0;
            var unit = Number(row.UnitPrice) || 0;
            var per  = Number(row.Blpnh);
            if (!per || per === 0) { per = 1; }

            var factor = qty * unit / per;                // 해당 품목 기준값
            var ratio  = factor / denom;                  // 비율
            var alloc  = totalInvoiceAmount * ratio;      // 배분액(원시)

            // 통화 2자리 반올림
            var allocRounded = Math.round(alloc * 100) / 100;

            // 결과를 어디에 쓸지: 기존 Ivwra 덮어쓰거나 별도 필드에
            // 예) row.Ivwra (I/V 금액)로 저장
            row.Ivwra = allocRounded;

            allocatedSum += allocRounded;
          });

          // 5) 반올림에 의한 차액 보정: 1번(첫 valid) 품목에 더하기
          var diff = Math.round((totalInvoiceAmount - allocatedSum) * 100) / 100; // -0.01 ~ +0.01 등
          if (diff !== 0) {
            // 첫 번째 유효 항목을 찾아 보정
            for (var i = 0; i < items.length; i++) {
              if (typeof items[i].Ivwra === "number") {
                items[i].Ivwra = Math.round((items[i].Ivwra + diff) * 100) / 100;
                break;
              }
            }
          }

         

        } else {

          var nIvamt = sap.ui.getCore().byId("IVIF--Ivamt").getValue();//총송장금액
          var nRmwwr = sap.ui.getCore().byId("IVIF--Rmwwr").getValue().replace(/[^0-9.]/g, '');//공급가액
          var nWmwst1 = sap.ui.getCore().byId("IVIF--Wmwst1").getValue().replace(/[^0-9.]/g, '');//세액
          if(nIvamt === "" || nIvamt === "0" || nIvamt === null){
            MessageBox.error("송장금액이 없습니다.");
            return;
          }
          if(nRmwwr === "" || nRmwwr === "0" || nRmwwr === null){
            MessageBox.error("공급가액이 없습니다.");
            return;
          }
    
          var vTotalAmount = 0;
    
          //전체 row의 수량*단가 의 합을 구한다.
          oIvItem.results.forEach((item, idx) => {
            var vIvmng = item.Ivmng;
            var vUnitPrice = item.UnitPrice;
            vTotalAmount = Number(vTotalAmount)+(Number(vIvmng)*Number(vUnitPrice));
          });
    
          var vTotalToAmount = 0;
          var vTotalToAmountTax = 0;
          var vTableModel = sap.ui.getCore().byId("IMIT--smartTable_edit").getTable().getRows()[0].getBindingContext("to_Item").getModel();
    
          oIvItem.results.forEach((item, idx) => {
    
            var vIvmng = vTableModel.getData()[idx].Ivmng;
            var vUnitPrice = vTableModel.getData()[idx].UnitPrice;
    
            var vAmount = Number(vIvmng)*Number(vUnitPrice);
            
            const vToAmount = Number(vAmount)/Number(vTotalAmount)*Number(nRmwwr);
            var roundVal = Math.round(vToAmount * 100) / 100;
            vTotalToAmount = Number(vTotalToAmount)+Number(roundVal);
            vTableModel.getData()[idx].Ivwra = roundVal.toString();
            
            const vToAmountTax = Number(vAmount)/Number(vTotalAmount)*Number(nWmwst1);
            var roundValTax = Math.round(vToAmountTax * 100) / 100;
            vTotalToAmountTax = Number(vTotalToAmountTax)+Number(roundValTax);
            vTableModel.getData()[idx].Ivwmw = roundValTax.toString();
    
            vTableModel.refresh();
            
          });
          
          if(Number(nRmwwr) !== vTotalToAmount){
            var vDif = Number(nRmwwr)-Number(vTotalToAmount);
            var vIvwra = vTableModel.getData()[idx].Ivwra;
            vIvwra = Number(vIvwra)+Number(vDif);
            
            vTableModel.getData()[idx].Ivwra = vIvwra.toString();
            vTableModel.refresh();
          }
          
          if(Number(nWmwst1) !== vTotalToAmountTax){
            var vDif = Number(nWmwst1)-Number(vTotalToAmountTax);
            var vIvwmw = vTableModel.getData()[idx].Ivwmw;
            vIvwmw = Number(vIvwmw)+Number(vDif);
            
            vTableModel.getData()[idx].Ivwra = vIvwmw.toString();
            vTableModel.refresh();
          }
          
        }
         
    } 

    if(sDetalView.indexOf("EX") >= 0){
      var nIvamt = sap.ui.getCore().byId("BDIF--IvamtFees").getValue();//총송장금액
      var nRmwwr = sap.ui.getCore().byId("BDIF--RmwwrFees").getValue().replace(/[^0-9.]/g, '');//공급가액
      var nWmwst1 = sap.ui.getCore().byId("BDIF--Wmwst1Fees").getValue().replace(/[^0-9.]/g, '');//세액
      if(nIvamt === "" || nIvamt === "0" || nIvamt === null){
        MessageBox.error("송장금액이 없습니다.");
        return;
      }
      if(nRmwwr === "" || nRmwwr === "0" || nRmwwr === null){
        MessageBox.error("공급가액이 없습니다.");
        return;
      }
      var vTableModel = sap.ui.getCore().byId("IMIT--smartTable_edit").getTable().getRows()[0].getBindingContext("to_Item").getModel();
      var oHeaderData = self.getView().getBindingContext().getObject();
      
      var codeServiceModel = self.getOwnerComponent().getModel('codeManage');
      var codeFilters = []
      codeFilters.push(new Filter('Zcode', 'EQ', 'E02.ZCDNO'));
      codeFilters.push(new Filter('Zcdno', 'EQ', oHeaderData.Zcdno));

      var currentCode = await self._getODataRead(codeServiceModel, '/YI_ASIM0001N', codeFilters);
      console.log(currentCode);

      /*
       * 2026-06-29 신라SG 운영 부대비 FI 전표 1원 차이 이슈
       * 기존 로직은 공급가액(NetwrFees)과 세액(WmwstFees)을 각각 비율 배분/반올림해서
       * 화면 품목별 합계(NetwrFees + WmwstFees)가 FI 전표 GRIR 품목 총액과 1원씩 어긋날 수 있었음.
       *
       * 기존 계산 로직:
       *
       * // 총액 계산
       * let vTotalAmount = 0;
       * oExItem.results.forEach((item, idx) => {
       *   const vZdc1_p = vTableModel.getData()[idx].Zdc1_p;
       *   const vAmount = currentCode[0].Zvalu1 === "ZDC1"
       *     ? Number(item.Netwr) * (Number(vZdc1_p) / 100)
       *     : Number(item.Netwr);
       *   vTotalAmount += vAmount;
       * });
       *
       * let vTotalToAmount = 0;
       * let vTotalToAmountTax = 0;
       *
       * oExItem.results.forEach((item, idx) => {
       *   const vZdc1_p = vTableModel.getData()[idx].Zdc1_p;
       *   const vAmount = currentCode[0].Zvalu1 === "ZDC1"
       *     ? Number(item.Netwr) * (Number(vZdc1_p) / 100)
       *     : Number(item.Netwr);
       *
       *   const vToAmount = (vAmount / vTotalAmount) * Number(nRmwwr);
       *   const roundVal = Math.round(vToAmount);
       *   vTotalToAmount += roundVal;
       *   vTableModel.getData()[idx].NetwrFees = roundVal.toString();
       *
       *   const vToAmountTax = (vAmount / vTotalAmount) * Number(nWmwst1);
       *   const roundValTax = Math.round(vToAmountTax);
       *   vTotalToAmountTax += roundValTax;
       *   vTableModel.getData()[idx].WmwstFees = roundValTax.toString();
       * });
       *
       * vTableModel.refresh();
       *
       * if (Number(nRmwwr) !== vTotalToAmount) {
       *   const vDif = Number(nRmwwr) - vTotalToAmount;
       *   const vIvwra = Number(vTableModel.getData()[0].NetwrFees) + vDif;
       *   vTableModel.getData()[0].NetwrFees = vIvwra.toString();
       * }
       *
       * if (Number(nWmwst1) !== vTotalToAmountTax) {
       *   const vDif = Number(nWmwst1) - vTotalToAmountTax;
       *   const vIvwmw = Number(vTableModel.getData()[0].WmwstFees) + vDif;
       *   vTableModel.getData()[0].WmwstFees = vIvwmw.toString();
       * }
       */
      self._distributeExFeeAmounts({
        items: oExItem.results,
        tableRows: vTableModel.getData(),
        codeValue: currentCode[0].Zvalu1,
        supplyAmount: Number(nRmwwr),
        taxAmount: Number(nWmwst1),
        invoiceAmount: Number(String(nIvamt).replace(/[^0-9.-]/g, ''))
      });

      vTableModel.refresh();
    }      // 금액배분이 성공적으로 완료되면 플래그 설정
    self._isAmountDistributed = true;
      
    },

    onExPressDiv : function () {
      
      
      
    },

    onIvCurrateApi: async function () {
      var oView = this.getView();
      var oPrevious = this._ivRateLookup;
      var oLookup = {};
      this._ivRateLookup = oLookup;
      if (oPrevious && oPrevious.cancel) {
        oPrevious.cancel();
      }

      var oRateField = sap.ui.getCore().byId("IVIF--Kursf");
      try {
        // 전기일 변경 시 이전 환율 초기화
        oRateField.setValue("");
        var oDateField = sap.ui.getCore().byId("IVIF--BudatIv");
        var sValue = oDateField.getValue();
        if (!sValue) {
          return;
        }
        var aControls = oDateField.getInnerControls ? oDateField.getInnerControls() : [];
        var oDatePicker = aControls.find(function (oControl) {
          return typeof oControl.getDateValue === "function";
        });
        var sDate;
        if (oDatePicker) {
          var oDate = oDatePicker.getDateValue();
          if (!oDate || !Number.isFinite(oDate.getTime())) {
            throw new Error("올바른 전기일을 입력해 주세요.");
          }
          sDate = oDate.getFullYear() + "-" + String(oDate.getMonth() + 1).padStart(2, "0") + "-" + String(oDate.getDate()).padStart(2, "0");
        } else {
          sDate = this.convertDateToString(sValue, "YYYY-MM-DD");
        }
        var aDate = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(sDate);
        var oCheckDate = aDate && new Date(Number(aDate[1]), Number(aDate[2]) - 1, Number(aDate[3]));
        if (!aDate || oCheckDate.getFullYear() !== Number(aDate[1]) || oCheckDate.getMonth() !== Number(aDate[2]) - 1 || oCheckDate.getDate() !== Number(aDate[3])) {
          throw new Error("올바른 전기일을 입력해 주세요.");
        }

        // 계약 및 B/L 총금액 통화 기준
        var oAmount = sap.ui.getCore().byId("BJIF--Netwr");
        var oContent = oAmount && oAmount.getContent();
        var aItems = oContent && oContent.getItems ? oContent.getItems() : [];
        var sCurrency = aItems[1] && aItems[1].getValue();
        if (!sCurrency) {
          throw new Error("계약 또는 B/L의 통화를 확인해 주세요.");
        }
        if (sCurrency === "KRW") {
          oRateField.setValue("1");
          return;
        }

        oView.setBusy(true);
        var oResult = await this._requestIvCurrate(oView.getModel("CURRATE_SRV"), sCurrency, sDate, oLookup);
        if (this._ivRateLookup !== oLookup) {
          return;
        }
        var oRate = oResult && oResult.results && oResult.results[0];
        if (!oRate) {
          throw new Error("전기일 이전에 등록된 " + sCurrency + "/KRW 환율이 없습니다. 환율을 등록한 후 다시 선택해 주세요.");
        }
        var oValidDate = oRate.ValidityStartDate;
        var nRate = Number(oRate.Exrate);
        if (!oValidDate || typeof oValidDate.getTime !== "function" || !Number.isFinite(oValidDate.getTime()) || !Number.isFinite(nRate) || nRate === 0 || Math.abs(nRate) > 9999.99999) {
          throw new Error("조회된 환율 정보가 올바르지 않습니다. 환율과 환산비율을 확인해 주세요.");
        }
        oRateField.setValue(oRate.Exrate);
        MessageBoxUtil.showMessage("환율기준일 : " + oValidDate.getFullYear() + ". " + (oValidDate.getMonth() + 1) + ". " + oValidDate.getDate());
      } catch (oError) {
        if (this._ivRateLookup === oLookup) {
          MessageBoxUtil.showError(oError.message || "환율을 조회하지 못했습니다. 잠시 후 전기일을 다시 선택해 주세요.");
        }
      } finally {
        // 성공 및 오류 공통 로딩 해제
        if (this._ivRateLookup === oLookup) {
          this._ivRateLookup = null;
          oView.setBusy(false);
        }
      }
    },

    _requestIvCurrate: function (oModel, sCurrency, sDate, oLookup) {
      return new Promise(function (resolve, reject) {
        var bFinished = false;
        var oRequest;
        var iTimer;
        function finish(oError, oData) {
          if (bFinished) {
            return;
          }
          bFinished = true;
          clearTimeout(iTimer);
          oLookup.cancel = null;
          if (oError) {
            reject(oError);
          } else {
            resolve(oData);
          }
        }
        function abort(oError) {
          finish(oError);
          if (oRequest && typeof oRequest.abort === "function") {
            try {
              oRequest.abort();
            } catch (oError) {
              // 요청 중단 오류와 무관한 로딩 해제
            }
          }
        }
        oLookup.cancel = function () {
          abort(new Error("전기일 변경으로 이전 환율 조회를 취소했습니다."));
        };
        // 응답 지연 시 조회 중단
        iTimer = setTimeout(function () {
          abort(new Error("환율 조회 시간이 초과되었습니다. 잠시 후 전기일을 다시 선택해 주세요."));
        }, 30000);
        try {
          oRequest = oModel.read("/YI_ASIM_CURRATE", {
            filters: [
              new Filter("SourceCurrency", "EQ", sCurrency),
              new Filter("TargetCurrency", "EQ", "KRW"),
              new Filter("ValidityStartDate", "LE", sDate)
            ],
            sorters: [new Sorter("ValidityStartDate", true)],
            urlParameters: { "$top": 1 },
            success: function (oData) {
              finish(null, oData);
            },
            error: function () {
              finish(new Error("환율을 조회하지 못했습니다. 환율과 환산비율을 확인한 후 전기일을 다시 선택해 주세요."));
            }
          });
        } catch (oError) {
          finish(new Error("환율을 조회하지 못했습니다. 잠시 후 전기일을 다시 선택해 주세요."));
        }
      });
    },

    onExCurrateApi : function () {

      var self = this;
      self.getView().setBusy(true);
                                          //전기일
      var dBudatFees = sap.ui.getCore().byId("BDIF--BudatFees").getValue();
      dBudatFees = this.convertDateToString(dBudatFees,"YYYY-MM-DD");
      var zBbwrs = sap.ui.getCore().byId("BDIF--WaersFees").getValue();
      var oOdataModel = this.getView().getModel("CURRATE_SRV");
      if(!zBbwrs) {
        sap.m.MessageToast.show(`송장발행처를 선택해주세요.`);
        sap.ui.getCore().byId("BDIF--BudatFees").setValue('');
        self.getView().setBusy(false);
        return;
      }
      if (zBbwrs !== "KRW"){

        var aFilter = [];
        aFilter.push(new Filter("SourceCurrency", "EQ", zBbwrs));
        aFilter.push(new Filter("TargetCurrency", "EQ", "KRW"));
        aFilter.push(new Filter("ValidityStartDate", "LE", dBudatFees));
        var sSorter = [];
        sSorter.push(new Sorter("ValidityStartDate", true));
        
        oOdataModel.read("/YI_ASIM_CURRATE", {
          filters: aFilter,
          sorters: sSorter,
          urlParameters: {
            "$top": 1,
          },
          success: function (oResults) {
            console.log(oResults);
            var cMonth = oResults.results[0].ValidityStartDate.getMonth()+1;
            var currateDate = oResults.results[0].ValidityStartDate.getFullYear() + ". "
            + cMonth + ". "
            + oResults.results[0].ValidityStartDate.getDate();
            sap.ui.getCore().byId("BDIF--Kursf").setValue(oResults.results[0].Exrate);
            
            self.getView().setBusy(false);
            
            MessageBoxUtil.showMessage("환율기준일 : "+currateDate);
          },
          
          error: function (){
            
          }
        });
      } else {
        sap.ui.getCore().byId("BDIF--Kursf").setValue('1');
        self.getView().setBusy(false);
      }



            
    },
    onNavigateToWebGui: function() {
      var sBuKrs = "1000"; // 예시 파라미터 값
  
      if (sap.ushell && sap.ushell.Container && sap.ushell.Container.getService) {
          var oCrossAppNavigator = sap.ushell.Container.getService("CrossApplicationNavigation");
  
          // WebGUI로의 이동을 위한 Hash 생성
          var sHash = oCrossAppNavigator.hrefForExternal({
              target: {
                  semanticObject: "Action",
                  action: "executeGui" // WebGUI를 실행하는 표준 액션
              },
              params: {
                  "Transaction": "*mr11",
                  "PA_BUKRS": sBuKrs
              }
          }) || "";
  
          // 내비게이션 실행
          oCrossAppNavigator.toExternal({
              target: {
                  shellHash: sHash
              }
          });
      } else {
          console.error("Cross-Application Navigation 서비스를 사용할 수 없습니다.");
      }
    },
  

    onNavigateToStandardPOApp: function(oEvent) {
      var sPurchasingDocumentNumber = oEvent.getSource().getValue(); // SmartField에서 구매 주문 번호 값을 가져옴
  
      if (sap.ushell && sap.ushell.Container && sap.ushell.Container.getService) {
          var oCrossAppNavigator = sap.ushell.Container.getService("CrossApplicationNavigation");
  
          // 네비게이션 파라미터 객체를 구성
          var oNavParams = {
              "PurchaseOrder": sPurchasingDocumentNumber,
              "sap-app-origin-hint": "",
              "sap-hide-intent-link": "true"
          };
  
          // Hash 생성
          var sHash = oCrossAppNavigator.hrefForExternal({
              target: {
                  semanticObject: "PurchaseOrder",
                  action: "manage"
              },
              params: oNavParams
          }) || "";
  
          // 내비게이션 실행
          oCrossAppNavigator.toExternal({
              target: {
                  shellHash: sHash
              }
          });
      } else {
          console.error("Cross-Application Navigation 서비스를 사용할 수 없습니다.");
      }
    },

    onNavigateToStandardBLApp: function(oEvent) {
      var sBLNumber = oEvent.getSource().getValue(); // SmartField에서 구매 주문 번호 값을 가져옵니다.
  
      if (sap.ushell && sap.ushell.Container && sap.ushell.Container.getService) {
          var oCrossAppNavigator = sap.ushell.Container.getService("CrossApplicationNavigation");
  
          // 네비게이션 파라미터 객체를 구성합니다.
          var oNavParams = {
              "Blno": "",
              "Blyear": "",
              "Cargmtno": sBLNumber,
              "sap-app-origin-hint": "",
              "sap-hide-intent-link": "true"
          };
  
          // Hash 생성
          var sHash = oCrossAppNavigator.hrefForExternal({
              target: {
                  semanticObject: "YMOON_DEV",
                  action: "Display2"
              },
              params: oNavParams
          }) || "";
  
          // 내비게이션 실행
          oCrossAppNavigator.toExternal({
              target: {
                  shellHash: sHash
              }
          });
      } else {
          console.error("Cross-Application Navigation 서비스를 사용할 수 없습니다.");
      }
    },

    
    onLifreFeesInit : function (oEvent) {
                
    },

 

    excelTempletDown : function(oEvent){
      var aCols, oSettings, oDataSample, oDataTemp;
      oDataTemp = [];
      aCols = this.excelColumnTempConfig();
  
      oDataSample = {};
      oDataSample.Itmno = "";
      oDataSample.Matnr = "100001";
      oDataSample.Reqmg = "100";
      oDataSample.Reqms = "BOX";
      oDataSample.Reqnr = "500";
      oDataSample.Reqwr = "1000";
      oDataSample.Waers = "KRW";
      oDataSample.Werks = "1000";
      oDataSample.Lgort = "1000";
      oDataSample.Remak = "Sample Remark";
      oDataSample.Peinh = "1";
      oDataTemp.push(oDataSample);

      oDataSample = {};
      oDataSample.Itmno = "";
      oDataSample.Matnr = "100001";
      oDataSample.Reqmg = "10";
      oDataSample.Reqms = "BOX";
      oDataSample.Reqnr = "200";
      oDataSample.Reqwr = "5000";
      oDataSample.Waers = "KRW";
      oDataSample.Werks = "1000";
      oDataSample.Lgort = "1000";
      oDataSample.Remak = "Sample Remark";
      oDataSample.Peinh = "1";
      oDataTemp.push(oDataSample);
  
  
      oSettings = {
          workbook: { columns: aCols },
          dataSource: oDataTemp
      };
  
      var oSheet = new Spreadsheet(oSettings);
      oSheet.build();
    },

    excelColumnTempConfig: function() {
      return [
          { label: _i18n.getText("Itmno"), property: "Itmno"},
          { label: _i18n.getText("Matnr"), property: "Matnr" },
          { label: _i18n.getText("Reqmg"), property: "Reqmg" },
          { label: _i18n.getText("Reqms"), property: "Reqms" },
          { label: _i18n.getText("Reqnr"), property: "Reqnr" },
          { label: _i18n.getText("Reqwr"), property: "Reqwr" },
          { label: _i18n.getText("Waers"), property: "Waers" },
          { label: _i18n.getText("Werks"), property: "Werks" },
          { label: _i18n.getText("Lgort"), property: "Lgort" },
          { label: _i18n.getText("Remak"), property: "Remak" },
          { label: _i18n.getText("Peinh"), property: "Peinh" }
      ];
  },

  excelHandleUploadPress: function() {
      var self = this,
      _oTable = sap.ui.getCore().byId("IMIT--smartTable_edit"),
      oFileUploader = sap.ui.getCore().byId("IMIT--iFileUploader");
      
  if(!oFileUploader.getShortenValue()) {
      return MessageToast.show(_i18n.getText("MSG_EXCEL_FILE"), { width: "30em", at: "center" });
  }else{
      _vFlg = true;
  }

  MessageBox.confirm(_i18n.getText("MSG_CHECK_EXCEL"), {
      actions: ["Confirm", sap.m.MessageBox.Action.CANCEL],
      styleClass: "sapUiSizeCompact",
      onClose: function(sAction) {
          if(sAction === "Confirm"){
              oFileUploader.upload();
          }
      }.bind(this)
  });
  },

  excelHandleUploadComplete: function(oEvent) {
      var oFileForm = oEvent.getSource().getDomRef();
      var $oFileInput = $(oFileForm).find("input[type='file']");
      this.excelUpload($oFileInput[0]);
  },

  excelImport: function() {
  },

  excelExport: function() {
      var self = this,
          oView = this.getView(),
          aColumns = oView.byId("iTable").getColumns(),
          aColumnConfig = [],
          sTitle = _i18n.getText("EXPORT_TITLE");
      
      aColumns.forEach(function(col) {
          var sProperty = col.getTemplate().getBindingPath("text") || col.getTemplate().getBindingPath("value");
          var sText = col.getLabel() ? col.getLabel().getText() : col.getMultiLabels()[0].getText().trim();
          
          if (col.getVisible()) {
              aColumnConfig.push({ label: sText, property: sProperty });
          }
      });

      var oRowBinding = oView.byId("IMIT--smartTable_edit").getBinding("rows"),
          oModel = oRowBinding.getModel(),
          sPath = oRowBinding.getPath(),
          aModelData = oModel.getProperty(sPath);

      if (!aModelData || !aModelData.length) return;



      var oSettings = {
          workbook: { columns: aColumnConfig },
          dataSource: aModelData,
          fileName: sTitle + ".xlsx"
      };

      var oSheet = new Spreadsheet(oSettings);
      oSheet.build().finally(function() {
          oSheet.destroy();
      });
  },

  excelUpload: function(fileUpload) {
    var self = this;
    if (typeof FileReader !== "undefined") {
        var reader = new FileReader();

        if (reader.readAsBinaryString) {
            reader.onload = function(e) {
                self.excelProcess(e.target.result);
            };
            reader.readAsBinaryString(fileUpload.files[0]);
        } else {
            reader.onload = function(e) {
                var data = "",
                    bytes = new Uint8Array(e.target.result);
                for (var i = 0; i < bytes.byteLength; i++) {
                    data += String.fromCharCode(bytes[i]);
                }
                self.excelProcess(data);
            };
            reader.readAsArrayBuffer(fileUpload.files[0]);
        }
    } else {
        MessageToast.show(_i18n.getText("MSG_EXCEL_ERROR"));
    }
  },
    excelColumnConfig: function() {
      var  _oTable = sap.ui.getCore().byId("IMIT--smartTable_edit"),
            aColumns = _oTable.getTable().getColumns(),
            aColumnConfig = aColumns.map(function(oCol) {
                if (oCol.getVisible()) {
                    var sLabel = $.trim(oCol.getLabel().getText()),
                        oBindingInfo = this.excelBindingInfo(oCol),
                        sPath = oBindingInfo ? oBindingInfo.parts[0].path : '';
                    return {
                        label: sLabel,
                        property: sPath
                    };
                }
            }.bind(this));
        return aColumnConfig;
    },

    excelProcess: async function(data) {
      var _this = this;
      var _oTable = sap.ui.getCore().byId("IMIT--smartTable_edit");
      var workbook = XLSX.read(data, { type: 'binary' });
      var firstSheet = workbook.SheetNames[0];
      var excelRows = XLSX.utils.sheet_to_row_object_array(workbook.Sheets[firstSheet]),
          aCols = this.excelColumnConfig(),
          aUploadData = [];
  
      // 유효성 검사 및 매핑 함수
      const triggerOnChange = async function(exData, rowIndex) {
          const oRow = _oTable.getTable().getRows()[rowIndex];
          const aCells = oRow.getCells();
  
          for (let field in exData) {
              let oSmartField = null;
              for (let cell of aCells) {
                  if (cell.mAssociations && cell.mAssociations.ariaLabelledBy) {
                      for (let association of cell.mAssociations.ariaLabelledBy) {
                          if (association.includes(field)) {
                              oSmartField = cell.getEdit();
                              break;
                          }
                      }
                  }
                  if (oSmartField) break;
              }
  
              if (oSmartField) {
                  oSmartField.attachChange(function() {
                      var model = _this.getView().getModel();
                      var path = oSmartField.getBindingInfo('value').binding.getContext().getPath() + "/" + field;
                      model.setProperty(path, oSmartField.getValue());
                  });
                  oSmartField.fireChange({value: exData[field]});
              }
          }
      };
  
      // API를 호출하여 구매계약품목번호를 찾는 함수
      const fetchContractItemNumber = async function(purchaseOrder, materialNumber, plant) {
          // const response = await fetch(`API_URL?purchaseOrder=${purchaseOrder}&materialNumber=${materialNumber}&plant=${plant}`);
          // const data = await response.json();
          // return data.contractItemNumber;
          return 'mockContractItemNumber'; // (API 구현 필요)
      };
  
      let invalidRows = [];
  
      // 공급업체 필드 유효성 검사
      const supplierField = sap.ui.getCore().byId("BJIF--Lifnr");
      const supplierValue = supplierField.getValue();
      if (!supplierValue) {
          sap.m.MessageToast.show("공급업체를 먼저 입력하세요.");
          _oTable.setBusy(false);
          return;
      }
  
      // 엑셀 데이터 처리 로직
      for (let i = 0; i < excelRows.length; i++) {
          let item = excelRows[i];
          let exData = {};

          for (let key in item) {
            if (item.hasOwnProperty(key)) {
              if (item[key] === undefined || item[key] === null || item[key] === '') {
                item[key] = "";
              } else {
                item[key] = String(item[key]).trim();
              }
            }
          }
  
          // 유효성 검사
          let invalidFields = [];
          if (!item.자재번호) {
              invalidFields.push("자재번호");
          }
          if (isNaN(parseFloat(item.계약수량)) || parseFloat(item.계약수량) <= 0) {
              invalidFields.push("계약수량");
          }
          if (isNaN(parseFloat(item.계약단가)) || parseFloat(item.계약단가) <= 0) {
              invalidFields.push("계약단가");
          }
          if (!item.플랜트) {
              invalidFields.push("플랜트");
          }
  
          if (invalidFields.length > 0) {
              invalidRows.push(`행 ${i + 1}: ${invalidFields.join(", ")}`);
          } else {
              aCols.forEach(function(col) {
                  var label = col.label,
                      tempPath = col.property;
                  exData[tempPath] = item[label];
              });
  
              // 추가된 필드 매핑
      
              exData.Matnr = item[_i18n.getText("Matnr")] || "";;
              exData.Reqmg = item[_i18n.getText("Reqmg")] || "";;
              exData.Reqms = item[_i18n.getText("Reqms")] || "";;
              exData.Reqnr = item[_i18n.getText("Reqnr")] || "";;
              exData.Reqwr = item[_i18n.getText("Reqwr")] || "";;
              exData.Waers = item[_i18n.getText("Waers")] || "";;
              exData.Werks = item[_i18n.getText("Werks")] || "";;
              exData.Lgort = item[_i18n.getText("Lgort")] || "";;
              exData.Remak = item[_i18n.getText("Remak")] || "";;
              exData.Peinh = '1';
  
              // 구매계약품목번호가 없는 경우 API 호출
              // if (!exData.Zebelp && exData.Zebeln && exData.Matnr && exData.Werks) {
              //     exData.Zebelp = await fetchContractItemNumber(exData.Zebeln, exData.Matnr, exData.Werks);
              // }
  
              aUploadData.push(exData);
              adjustTableRows(_oTable.getTable(), aUploadData.length);
          }
      }
  
      // 유효성 실패한 행이 있는 경우 메시지 박스로 출력 및 aUploadData에서 제거
      if (invalidRows.length > 0) {
          sap.m.MessageBox.error("다음 행의 데이터가 유효하지 않습니다:\n" + invalidRows.join("\n"));
          aUploadData = []; // 유효성 실패한 경우 데이터 제거
          _oTable.setBusy(false);
          return;
      }
      
      // 유효성 검사 및 값 매핑 수행
      for (let i = 0; i < aUploadData.length; i++) {
          _this.onPressCreate("IMIT");
          await triggerOnChange(aUploadData[i], i); 
      }
  
      // 모델 및 UI 업데이트
      var oModel = this.getView().getModel("to_Item");
      oModel.setData(aUploadData);
      var oFileUploader = sap.ui.getCore().byId("IMIT--iFileUploader");
      oFileUploader.setValue("");
      // this.excelImport();  // 추가 처리
      if (!_vFlg) {
          return MessageToast.show(errText);
      }
  
      // 유효성검사 진행 이후
      _oTable.setBusy(false);

      function adjustTableRows(table, dataLength) {
        const minRows = 10;  // 최소 표시 행 수
        // const maxRows = 500; // 최대 표시 행 수
        const newRowCount = Math.max(dataLength, minRows);
        table.setVisibleRowCount(newRowCount);
      }
  },
  
    excelBindingInfo: function(col) {
        var colTemp = col.getTemplate().getEdit();
        if (colTemp.getText) {
            return colTemp.getBindingInfo("text");
        } else if (colTemp.getValue) {
            return colTemp.getBindingInfo("value");
        }
        return null;
    },



     // ============================================
    // 첨부파일 관리 메서드 (UploadSetwithTable 통합 버전)
    // ============================================

    /**
     * 첨부파일 다이얼로그 열기
     */
    onOpenOrderPrintDialog: async function () {
      if (!sDetalView || sDetalView.indexOf("IM") < 0) {
        MessageBox.warning("수입계약(IM) 조회 시에만 발주서 조회가 가능합니다.");
        return;
      }

      var oView = this.getView();
      var oContext = oView.getBindingContext();

      if (!oContext) {
        MessageBox.error("화면에 바인딩된 관리번호가 없습니다.");
        return;
      }

      var sFeatures = "width=1100,height=800,scrollbars=yes,resizable=yes";
      var oPopup = window.open("", "_blank", sFeatures);

      if (!oPopup) {
        MessageBox.error("팝업이 차단되었습니다. 브라우저 설정을 확인해주세요.");
        return;
      }

      oPopup.document.write("<!DOCTYPE html><html><head><title>Loading...</title></head><body><p>Loading purchase order...</p></body></html>");
      oPopup.document.close();

      oView.setBusy(true);

      try {
        var oHeaderData = oContext.getObject();
        var oPrintData = await this._collectOrderPrintData(oHeaderData);
        var sHtml = this._buildOrderPrintHtml(oPrintData);

        oPopup.document.open();
        oPopup.document.write(sHtml);
        oPopup.document.close();
      } catch (oError) {
        oPopup.close();
        MessageBox.error("발주서 정보를 불러오는 중 오류가 발생했습니다. 관리자에게 문의하세요.");
        console.error("Failed to build order print data", oError);
      } finally {
        oView.setBusy(false);
      }
    },

    onOpenAttachmentDialog: function (oEvent) {
      var that = this;

      var oContext = this.getView().getBindingContext();
      var sReqmu = oContext ? oContext.getProperty("Reqmu") : "";

      if (!sReqmu) {
        MessageBox.error("관리번호가 없습니다. 관리번호를 먼저 선택하세요.");
        return;
      }

      if (!this._pAttachmentDialog) {
        this._pAttachmentDialog = this.loadFragment({
          name: "asim.view.CommonFragments.AttachmentDialog"
        }).then(function (oDialog) {
          that._attachmentDialog = oDialog;
          that.getView().addDependent(oDialog);

          that._initAttachmentModel(sReqmu);

          return oDialog;
        });
      }

      this._pAttachmentDialog.then(function (oDialog) {
        that._attachmentModel.setProperty("/reqmu", sReqmu);
        that._attachmentModel.setProperty("/selectedItems", []);
        that._attachmentModel.setProperty("/uploading", false);
        that._attachmentModel.setProperty("/uploadProgress", 0);
        that._attachmentModel.setProperty("/uploadProgressText", "");
        that._attachmentModel.setProperty("/uploadDetails", "");
        that._attachmentModel.setProperty("/itemCount", 0);

        that._refreshAttachmentList();
        oDialog.open();
      });
    },

    _collectOrderPrintData: async function (oHeader) {
      if (!oHeader) {
        throw new Error("헤더 데이터가 존재하지 않습니다.");
      }

      var aItemsRaw = await this._fetchOrderItems(oHeader.Reqno);
      var oSupplierInfo = this._buildSupplierInfoFromHeader(oHeader);

      var nTotalQuantity = 0;
      var nTotalAmount = 0;
      var aUoM = [];

      var aSortedItems = (aItemsRaw || []).slice().sort(function (a, b) {
        var nA = parseInt(a.Itmno, 10);
        var nB = parseInt(b.Itmno, 10);

        if (isNaN(nA) && isNaN(nB)) {
          return 0;
        }
        if (isNaN(nA)) {
          return 1;
        }
        if (isNaN(nB)) {
          return -1;
        }
        return nA - nB;
      });
      var oDate = new Date();
      var aItems = aSortedItems.map(function (oItem) {
        var nItemNo = this._toNumber(oItem.Itmno);
        var sDisplayItmno = "";

        if (!isNaN(nItemNo)) {
          sDisplayItmno = String(nItemNo / 10);
        } else if (oItem.Itmno) {
          sDisplayItmno = String(oItem.Itmno);
        }

        var nQuantity = this._toNumber(oItem.Reqmg);
        if (!isNaN(nQuantity)) {
          nTotalQuantity += nQuantity;
        }

        var nAmount = this._toNumber(oItem.Reqwr);
        if (!isNaN(nAmount)) {
          nTotalAmount += nAmount;
        }

        if (oItem.Reqms) {
          aUoM.push(oItem.Reqms);
        }

        var nUnitPrice = this._toNumber(oItem.Reqnr);

        return {
          itemNo: sDisplayItmno,
          material: oItem.Matnr || "",
          description: oItem.Maktx || "",
          quantity: this._formatQuantity(nQuantity),
          uom: oItem.Reqms || "",
          unitPrice: this._formatUnitPrice(nUnitPrice),
          amount: this._formatAmount(nAmount),
          deliveryDate: this._formatPrintDate(oHeader.Reqdt || oDate)
        };
      }.bind(this));

      var sTotalUom = "";
      if (aUoM.length) {
        var aUniqueUoM = Array.from(new Set(aUoM));
        if (aUniqueUoM.length === 1) {
          sTotalUom = aUniqueUoM[0];
        }
      }

      var iRowsPerPage = 12;
      var iPageCount = Math.max(1, Math.ceil(Math.max(aItems.length, 1) / iRowsPerPage));
      return {
        header: {
          purchaseOrder: oHeader.Reqmu || "",
          docDate: this._formatPrintDate(oHeader.CreatedAt || oHeader.Reqdt),
          page: "1 / " + iPageCount,
          currency: oHeader.Waers || "",
          payTerms: [oHeader.Pterm, oHeader.Ptermt].filter(Boolean).join(" "),
          incoterm: [oHeader.Inco1, oHeader.Inco1t].filter(Boolean).join(" "),
          buyer: oHeader.Ekgrpt || oHeader.Ekgrp || "",
          delvDate: this._formatPrintDate(oHeader.Reqdt || oDate),
        },
        vendor: {
          name: oSupplierInfo.name || oHeader.Lifnrt || "",
          phone: oHeader.Tel || "",
          fax: oHeader.Fax || "",
          addressLine1: oHeader.AddressLine1 || "",
          addressLine2: oHeader.AddressLine2 || ""
        },
        delivery: {
          name: "SILLA SG",
          phone: "02-2142-7321",
          fax: "02-416-0773",
          addressLine1: "SAMRAK-DONG, 343-2",
          addressLine2: "SASANG-GU, BUSAN, KOREA"
        },
        items: aItems,
        totals: {
          quantity: this._formatQuantity(nTotalQuantity),
          amount: this._formatAmount(nTotalAmount),
          uom: sTotalUom
        },
        note: oHeader.Remak || ""
      };
    },

    _fetchOrderItems: async function (sReqno) {
      if (!sReqno) {
        return [];
      }

      var oItemModel = this.getOwnerComponent().getModel("asim02Service");
      if (!oItemModel) {
        return [];
      }

      try {
        return await this._getODataRead(oItemModel, "/YI_ASIM0020N", [new Filter("Reqno", FilterOperator.EQ, sReqno)]);
      } catch (oError) {
        console.error("Failed to load order items for printing", oError);
        return [];
      }
    },

    _buildSupplierInfoFromHeader: function (oHeader) {
      oHeader = oHeader || {};

      return {
        name: oHeader.Lifnrt || "",
        phone: oHeader.SupplierTel || "",
        fax: oHeader.SupplierFax || "",
        addressLine1: oHeader.SupplierAddr1 || "",
        addressLine2: oHeader.SupplierAddr2 || ""
      };
    },

    _formatPrintDate: function (vDate) {
      var oNormalized = this._normalizeDate(vDate);
      return oNormalized ? oPrintDateFormat.format(oNormalized) : "";
    },

    _normalizeDate: function (vDate) {
      if (!vDate) {
        return null;
      }

      if (vDate instanceof Date) {
        return isNaN(vDate.getTime()) ? null : vDate;
      }

      if (typeof vDate === "string") {
        var oMatch = /Date\((\d+)\)/.exec(vDate);
        if (oMatch && oMatch[1]) {
          var nTimestamp = parseInt(oMatch[1], 10);
          if (!isNaN(nTimestamp)) {
            var oFromTimestamp = new Date(nTimestamp);
            return isNaN(oFromTimestamp.getTime()) ? null : oFromTimestamp;
          }
        }

        var oDateOnly = this._parseIgDateOnly(vDate);
        if (oDateOnly) {
          return oDateOnly;
        }

        var oParsed = new Date(vDate);
        return isNaN(oParsed.getTime()) ? null : oParsed;
      }

      if (typeof vDate === "number") {
        var oFromNumber = new Date(vDate);
        return isNaN(oFromNumber.getTime()) ? null : oFromNumber;
      }

      if (typeof vDate === "object" && typeof vDate.ms === "number") {
        var oFromMs = new Date(vDate.ms);
        return isNaN(oFromMs.getTime()) ? null : oFromMs;
      }

      return null;
    },

    _formatQuantity: function (vValue) {
      if (this._orderPrintQuantityFormatter === undefined) {
        this._orderPrintQuantityFormatter = NumberFormat.getFloatInstance({
          maxFractionDigits: 3,
          minFractionDigits: 0,
          groupingEnabled: true
        });
      }

      var nValue = this._toNumber(vValue);
      if (isNaN(nValue)) {
        return "";
      }

      return this._orderPrintQuantityFormatter.format(nValue);
    },

    _formatAmount: function (vValue) {
      if (this._orderPrintAmountFormatter === undefined) {
        this._orderPrintAmountFormatter = NumberFormat.getFloatInstance({
          maxFractionDigits: 2,
          minFractionDigits: 2,
          groupingEnabled: true
        });
      }

      var nValue = this._toNumber(vValue);
      if (isNaN(nValue)) {
        return "";
      }

      return this._orderPrintAmountFormatter.format(nValue);
    },

    _formatUnitPrice: function (vValue) {
      if (this._orderPrintUnitPriceFormatter === undefined) {
        this._orderPrintUnitPriceFormatter = NumberFormat.getFloatInstance({
          maxFractionDigits: 4,
          minFractionDigits: 0,
          groupingEnabled: true
        });
      }

      var nValue = this._toNumber(vValue);
      if (isNaN(nValue)) {
        return "";
      }

      return this._orderPrintUnitPriceFormatter.format(nValue);
    },

    _toNumber: function (vValue) {
      if (vValue === null || vValue === undefined || vValue === "") {
        return NaN;
      }

      if (typeof vValue === "number") {
        return vValue;
      }

      var sValue = String(vValue).replace(/[^0-9.-]/g, "");
      if (!sValue) {
        return NaN;
      }

      var nValue = parseFloat(sValue);
      return isNaN(nValue) ? NaN : nValue;
    },

    _escapeHtml: function (vValue) {
      if (vValue === null || vValue === undefined) {
        return "";
      }

      return String(vValue).replace(/[&<>"']/g, function (sChar) {
        switch (sChar) {
          case "&":
            return "&amp;";
          case "<":
            return "&lt;";
          case ">":
            return "&gt;";
          case "\"":
            return "&quot;";
          case "'":
            return "&#39;";
          default:
            return sChar;
        }
      });
    },

    _formatMultiline: function (sText) {
      if (!sText) {
        return "&nbsp;";
      }

      return this._escapeHtml(sText).replace(/\r\n|\r|\n/g, "<br/>");
    },

    _buildOrderPrintHtml: function (oData) {
      var fnEscape = this._escapeHtml.bind(this);

      var sCssUrl = sap.ui.require.toUrl("asim/view/IM/Fragments/sillasg_im/css/printFormStyle.css");
      var sLogoUrl = sap.ui.require.toUrl("asim/view/IM/Fragments/sillasg_im/img/logo_sillasg.png");

      var sItemRows = (oData.items || []).map(function (oItem) {
        return [
          "<tr>",
          "<td class=\"t-r\">" + (fnEscape(oItem.itemNo) || "&nbsp;") + "</td>",
          "<td class=\"t-l\">" + (fnEscape(oItem.material) || "&nbsp;") + "</td>",
          "<td class=\"t-l\">" + (fnEscape(oItem.description) || "&nbsp;") + "</td>",
          "<td class=\"t-r\">" + (fnEscape(oItem.quantity) || "&nbsp;") + "</td>",
          "<td>" + (fnEscape(oItem.uom) || "&nbsp;") + "</td>",
          "<td class=\"t-r\">" + (fnEscape(oItem.unitPrice) || "&nbsp;") + "</td>",
          "<td class=\"t-r\">" + (fnEscape(oItem.amount) || "&nbsp;") + "</td>",
          "<td>" + (fnEscape(oItem.deliveryDate) || "&nbsp;") + "</td>",
          "</tr>"
        ].join("");
      }).join("");

      var iTargetRowCount = 12;
      var iCurrentCount = (oData.items || []).length;
      var iFillerCount = Math.max(0, iTargetRowCount - iCurrentCount);

      var sFillerRows = new Array(iFillerCount).fill("").map(function () {
        return "<tr><td class=\"t-r\">&nbsp;</td><td class=\"t-l\"></td><td class=\"t-l\"></td><td class=\"t-r\"></td><td></td><td class=\"t-r\"></td><td class=\"t-r\"></td><td></td></tr>";
      }).join("");

      return [
        "<!DOCTYPE html>",
        "<html>",
        "<head>",
        "<meta charset=\"utf-8\">",
        "<meta http-equiv=\"X-UA-Compatible\" content=\"IE=edge\" />",
        "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">",
        "<title>SILLASG - Purchase Order</title>",
        "<link rel=\"stylesheet\" href=\"" + fnEscape(sCssUrl) + "\" type=\"text/css\" />",
        "</head>",
        "<body>",
        "<div class=\"printWrap\">",
        "<div class=\"printLogo\"><img src=\"" + fnEscape(sLogoUrl) + "\" alt=\"SILLA SG\" /></div>",
        "<div class=\"printTitle\"><span>Purchase Order</span></div>",
        "<div class=\"printInfoTable\">",
        "<table>",
        "<tbody>",
        "<tr>",
        "<td><div class=\"flex\"><div>Purchase Order : <span class=\"font-bold\">" + (fnEscape(oData.header.purchaseOrder) || "&nbsp;") + "</span></div></div></td>",
        "<td class=\"t-r\"><div class=\"flex\"><div>Doc. date : <span class=\"font-bold\">" + (fnEscape(oData.header.docDate) || "&nbsp;") + "</span></div></div></td>",
        "</tr>",
        "<tr>",
        "<td></td>",
        "<td class=\"t-r\"><div class=\"flex\"><div></div></div></td>",
        "</tr>",
        "</tbody>",
        "</table>",
        "</div>",
        "<div class=\"printVenTable printTable\" style=\"margin-bottom: 15px;\">",
        "<table>",
        "<colgroup>",
        "<col width=\"4%\"><col width=\"11%\"><col width=\"35%\"><col width=\"4%\"><col width=\"11%\"><col width=\"35%\">",
        "</colgroup>",
        "<tbody>",
        "<tr>",
        "<td rowspan=\"6\" class=\"vertical-text-v\">Vendor</td>",
        "<td class=\"t-lp\">Name</td>",
        "<td class=\"t-lp\"><strong>" + (fnEscape(oData.vendor.name) || "&nbsp;") + "</strong></td>",
        "<td rowspan=\"6\" class=\"vertical-text-d\">Delivery To</td>",
        "<td class=\"t-lp\">Name</td>",
        "<td class=\"t-lp\"><strong>" + (fnEscape(oData.delivery.name) || "&nbsp;") + "</strong></td>",
        "</tr>",
        "<tr>",
        "<td class=\"t-lp\">TEL</td>",
        "<td class=\"t-lp\">" + (fnEscape(oData.vendor.phone) || "&nbsp;") + "</td>",
        "<td class=\"t-lp\">TEL</td>",
        "<td class=\"t-lp\">" + (fnEscape(oData.delivery.phone) || "&nbsp;") + "</td>",
        "</tr>",
        "<tr>",
        "<td class=\"t-lp\">FAX</td>",
        "<td class=\"t-lp\">" + (fnEscape(oData.vendor.fax) || "&nbsp;") + "</td>",
        "<td class=\"t-lp\">FAX</td>",
        "<td class=\"t-lp\">" + (fnEscape(oData.delivery.fax) || "&nbsp;") + "</td>",
        "</tr>",
        "<tr>",
        "<td class=\"t-lp\" rowspan=\"2\">Address</td>",
        "<td class=\"t-lp\" style=\"border-bottom:0px;\">" + (fnEscape(oData.vendor.addressLine1) || "&nbsp;") + "</td>",
        "<td class=\"t-lp\" rowspan=\"2\">Address</td>",
        "<td class=\"t-lp\" style=\"border-bottom:0px;\">" + (fnEscape(oData.delivery.addressLine1) || "&nbsp;") + "</td>",
        "</tr>",
        "<tr>",
        "<td class=\"t-lp\">" + (fnEscape(oData.vendor.addressLine2) || "&nbsp;") + "</td>",
        "<td class=\"t-lp\">" + (fnEscape(oData.delivery.addressLine2) || "&nbsp;") + "</td>",
        "</tr>",
        "<tr>",
        "<td></td>",
        "<td></td>",
        "<td class=\"t-lp\">Buyer</td>",
        "<td class=\"t-lp\">" + (fnEscape(oData.header.buyer) || "&nbsp;") + "</td>",
        "</tr>",
        "<tr>",
        "<td colspan=\"6\" style=\"border-right:0; border-left:0; height:10px;\"></td>",
        "</tr>",
        "<tr>",
        "<td colspan=\"2\" class=\"t-lp\">Payt.Terms</td>",
        "<td class=\"t-lp\">" + (fnEscape(oData.header.payTerms) || "&nbsp;") + "</td>",
        "<td colspan=\"2\" class=\"t-lp\">Incoterm</td>",
        "<td class=\"t-lp\">" + (fnEscape(oData.header.incoterm) || "&nbsp;") + "</td>",
        "</tr>",
        "</tbody>",
        "</table>",
        "</div>",
        "<div class=\"printTable\">",
        "<table>",
        "<thead>",
        "<tr style=\"border:0;\">",
        "<td colspan=\"8\" class=\"t-r\" style=\"border-width:0 0 1px 0;\">Currency : " + (fnEscape(oData.header.currency) || "&nbsp;") + "</td>",
        "</tr>",
        "<tr>",
        "<th>ITEM</th><th>MATERIAL</th><th>DESCRIPTION</th><th>QUANTITY</th><th>UoM</th><th>UNIT PRICE</th><th>AMOUNT</th><th>DELV. DATE</th>",
        "</tr>",
        "</thead>",
        "<tbody>",
        sItemRows,
        sFillerRows,
        "<tr class=\"tfootTh\">",
        "<th colspan=\"3\">TOTAL</th>",
        "<td class=\"t-r\">" + (fnEscape(oData.totals.quantity) || "&nbsp;") + "</td>",
        "<td>" + (fnEscape(oData.totals.uom) || "&nbsp;") + "</td>",
        "<td class=\"t-r\"></td>",
        "<td class=\"t-r\">" + (fnEscape(oData.totals.amount) || "&nbsp;") + "</td>",
        "<td class=\"t-r\">" + (fnEscape(oData.header.delvDate) || "&nbsp;") + "</td>",
        "</tr>",
        "</tbody>",
        "<tfoot>",
        "<tr><td colspan=\"16\" class=\"printFooterSpace\"></td></tr>",
        "</tfoot>",
        "</table>",
        "</div>",
        "<div class=\"printTable printNoteTable\">",
        "<table>",
        "<colgroup><col width=\"10%\"><col width=\"90%\"></colgroup>",
        "<tbody>",
        "<tr style=\"height:150px;\">",
        "<td>Note</td>",
        "<td>" + this._formatMultiline(oData.note) + "</td>",
        "</tr>",
        "</tbody>",
        "</table>",
        "</div>",
        "</div>",
        "</body>",
        "</html>"
      ].join("");
    },

    onCloseAttachmentDialog: function () {
      if (!this._attachmentDialog) {
        return;
      }

      var oTable = Fragment.byId(this.getView().getId(), "attachmentTable");
      if (oTable) {
        oTable.removeSelections(true);
      }

      if (this._attachmentModel) {
        this._attachmentModel.setProperty("/selectedItems", []);
        this._attachmentModel.setProperty("/uploading", false);
        this._attachmentModel.setProperty("/uploadProgress", 0);
        this._attachmentModel.setProperty("/uploadProgressText", "");
        this._attachmentModel.setProperty("/uploadDetails", "");
        this._attachmentModel.setProperty("/itemCount", 0);
      }

      this._attachmentDialog.close();
    },

    onRefreshAttachments: function () {
      this._refreshAttachmentList();
    },

    onSelectionChange: function (oEvent) {
      var oTable = oEvent.getSource();
      var aSelectedItems = oTable.getSelectedItems() || [];
      var aSelectedData = [];

      aSelectedItems.forEach(function (oSelectedItem) {
        var oContext = oSelectedItem.getBindingContext("attachment");
        if (!oContext) {
          return;
        }
        var oObject = oContext.getObject() || {};
        var sPath = oContext.getPath();
        var sPreferredName = oObject.FileType || oObject.FileName || oObject.OriginalFileName || "";
        var sFallbackName = oObject.FileName || oObject.OriginalFileName || sPreferredName;

        aSelectedData.push({
          path: sPath,
          AttachmentId: oObject.AttachmentId || oObject.ID || null,
          FileName: sPreferredName || sFallbackName || "",
          OriginalFileName: sFallbackName || "",
          MimeType: oObject.MimeType || oObject.FileType || "application/octet-stream"
        });
      });

      this._attachmentModel.setProperty("/selectedItems", aSelectedData);
    },
/**
 * 파일 추가 후 처리
 */
onAfterItemAdded: function(oEvent) {
  var oItem = oEvent.getParameter("item");
  
  // 대기 중인 업로드 수 증가
  var iPendingUploads = this._attachmentModel.getProperty("/pendingUploads");
  this._attachmentModel.setProperty("/pendingUploads", iPendingUploads + 1);
  
  sap.m.MessageToast.show("파일이 추가되었습니다: " + oItem.getFileName());
},

/**
* 파일 제거 후 처리
*/
onAfterItemRemoved: function(oEvent) {
  var oItem = oEvent.getParameter("item");
  
  // 대기 중인 업로드 수 감소
  var iPendingUploads = this._attachmentModel.getProperty("/pendingUploads");
  if (iPendingUploads > 0) {
      this._attachmentModel.setProperty("/pendingUploads", iPendingUploads - 1);
  }
  
  sap.m.MessageToast.show("파일이 제거되었습니다: " + oItem.getFileName());
},

/**
* 업로드 시작 전 처리 - uploadItemViaUrl 사용
*/
onBeforeUploadStarts: async function (oEvent) {
  var oItem = oEvent.getParameter("item");
  var sReqmu = this._attachmentModel.getProperty("/reqmu");
  var oCategorySelect = Fragment.byId(this.getView().getId(), "categorySelect");
  var sCategory = oCategorySelect ? oCategorySelect.getSelectedKey() : "GEN";

  console.log("업로드 시작 - 첨부파일 ID 생성 및 데이터 업로드:", oItem.getFileName());

  oEvent.preventDefault();

  this._attachmentModel.setProperty("/uploading", true);
  this._attachmentModel.setProperty("/uploadProgress", 0);
  this._attachmentModel.setProperty("/uploadProgressText", "파일 데이터를 업로드 중입니다...");

  try {
    var oAttachmentRef = this._createAttachmentEntitySync(oItem, sReqmu, sCategory);

    if (!oAttachmentRef || (!oAttachmentRef.attachmentId && !oAttachmentRef.editUrl)) {
      throw new Error("첨부파일 식별 정보를 생성하지 못했습니다.");
    }

    await this._uploadFileContent(oItem, oAttachmentRef);
    this._handleAttachmentUploadSuccess(oItem);
  } catch (oError) {
    console.error("파일 업로드 처리 실패:", oError);
    this._handleAttachmentUploadError(oItem, oError);
  }
},

/**
/**
* uploadItemViaUrl을 사용한 파일 업로드
*/

/**
* 첨부파일 엔티티 생성
*/
_createAttachmentEntitySync: function (oItem, sReqmu, sCategory) {
  var oAttachmentModel = this._attachmentDialog && this._attachmentDialog.getModel("attachment");
  if (!oAttachmentModel) {
    throw new Error("첨부파일 서비스를 사용할 수 없습니다.");
  }

  var oFileObj = oItem && oItem.getFileObject ? oItem.getFileObject() : null;
  if (!oFileObj) {
    throw new Error("업로드할 파일 정보를 찾을 수 없습니다.");
  }

  var sServiceUrl = oAttachmentModel.sServiceUrl || oAttachmentModel.getServiceUrl();
  var sEntityUrl = this._resolveUrl(sServiceUrl, "YC_ASIM_ATTACH");

  var oEntityData = {
    ReqManageNo: sReqmu,
    AttachmentCategory: sCategory || "GEN",
    FileName: oFileObj.name,
    FileType: oFileObj.name,
    MimeType: oFileObj.type || "application/octet-stream",
    IsActiveEntity: true
  };

  var sToken = this._getCSRFTokenSync(oAttachmentModel);
  var oCreateResult = null;
  var oCreateError = null;

  jQuery.ajax({
    url: sEntityUrl,
    type: "POST",
    async: false,
    data: JSON.stringify(oEntityData),
    contentType: "application/json",
    headers: {
      "X-CSRF-Token": sToken,
      "Accept": "application/json"
    },
    success: function (oData, textStatus, xhr) {
      var oResponse = oData || {};

      if (oResponse.value && Array.isArray(oResponse.value) && oResponse.value.length) {
        oResponse = oResponse.value[0];
      }

      if (oResponse.d) {
        oResponse = oResponse.d;
      }

      var sAttachmentId = oResponse.AttachmentId || oResponse.ID || oResponse.AttachmentUUID || null;
      var sEditUrl = oResponse["@odata.editLink"] || oResponse["@odata.id"] || null;

      if (!sEditUrl && xhr) {
        sEditUrl = xhr.getResponseHeader("Location") || xhr.getResponseHeader("location") || null;
      }

      var sPath = sEditUrl;
      if (!sPath && sAttachmentId) {
        sPath = "YC_ASIM_ATTACH(AttachmentId=" + sAttachmentId + ",IsActiveEntity=true)";
      }

      oCreateResult = {
        attachmentId: sAttachmentId,
        editUrl: sEditUrl,
        path: sPath
      };
    },
    error: function (xhr, textStatus, errorThrown) {
      var sMessage = (xhr && xhr.responseText) || errorThrown || textStatus || "첨부파일 엔터티 생성에 실패했습니다.";
      oCreateError = new Error(sMessage);
    }
  });

  if (oCreateError) {
    throw oCreateError;
  }

  if (!oCreateResult || !oCreateResult.attachmentId) {
    throw new Error("첨부파일 식별 정보를 생성하지 못했습니다.");
  }

  return oCreateResult;
},

/**
* CSRF 토큰 확보
*/
_getCSRFTokenSync: function(oModel) {
  var sToken = null;
  var sServiceUrl = oModel.sServiceUrl || oModel.getServiceUrl();
  
  // 기존 토큰 확인
  if (oModel.getHttpHeaders && oModel.getHttpHeaders()["X-CSRF-Token"]) {
      var existingToken = oModel.getHttpHeaders()["X-CSRF-Token"];
      if (existingToken !== "Fetch") {
          return existingToken;
      }
  }
  
  try {
      jQuery.ajax({
          url: sServiceUrl,
          type: "HEAD",
          async: false,
          headers: {
              "X-Requested-With": "XMLHttpRequest",
              "X-CSRF-Token": "Fetch"
          },
          success: function(data, textStatus, xhr) {
              sToken = xhr.getResponseHeader("X-CSRF-Token");
              console.log("CSRF 토큰 획득:", sToken);
          },
          error: function(xhr, textStatus, errorThrown) {
              console.error("CSRF 토큰 요청 실패:", textStatus);
              throw new Error("CSRF token request failed: " + textStatus);
          }
      });
  } catch (error) {
      console.error("CSRF 토큰 처리 오류:", error);
      throw error;
  }
  
  return sToken;
},

/**
* 업로드 완료 처리
*/
onUploadCompleted: function(oEvent) {
  var iStatus = oEvent.getParameter("status");
  var sStatusText = oEvent.getParameter("statusText");
  var oItem = oEvent.getParameter("item");
  var sResponse = oEvent.getParameter("response");
  
  console.log("업로드 완료:", iStatus, oItem.getFileName());
  
  // 대기 중인 업로드 수 감소
  var iPendingUploads = this._attachmentModel.getProperty("/pendingUploads");
  if (iPendingUploads > 0) {
      this._attachmentModel.setProperty("/pendingUploads", iPendingUploads - 1);
  }
  
  if (iStatus === 200 || iStatus === 201 || iStatus === 204) {
      sap.m.MessageToast.show("파일 업로드 성공: " + oItem.getFileName());
      
      // 목록 새로고침
      this._refreshAttachmentList();
      
  } else {
      console.error("업로드 실패:", {
          status: iStatus,
          statusText: sStatusText,
          response: sResponse,
          fileName: oItem.getFileName()
      });
      
      sap.m.MessageBox.error(
          "파일 업로드 실패: " + oItem.getFileName() + 
          "\n상태: " + iStatus + " - " + sStatusText
      );
  }
  
  // 모든 업로드 완료 확인
  if (iPendingUploads <= 1) {
      this._attachmentModel.setProperty("/uploading", false);
      this._attachmentModel.setProperty("/uploadProgressText", "");
      
      if (iStatus === 200 || iStatus === 201 || iStatus === 204) {
          sap.m.MessageToast.show("모든 파일 업로드 완료!");
      }
  }
},

/**
* 첨부파일 목록 새로고침
*/
_refreshAttachmentList: function() {
  var oTable = Fragment.byId(this.getView().getId(), "attachmentTable");
  if (!oTable) {
    return;
  }

  var oBinding = oTable.getBinding("items");
  if (!oBinding) {
    return;
  }

  var sReqmu = this._attachmentModel ? this._attachmentModel.getProperty("/reqmu") : "";
  var aFilters = [];

  if (sReqmu) {
    aFilters.push(new Filter("ReqManageNo", FilterOperator.EQ, sReqmu));
  }

  oBinding.filter(aFilters, "Application");

  var fnUpdateCount = function () {
    if (!this._attachmentModel) {
      return;
    }

    var iCount = 0;
    if (typeof oBinding.getCurrentContexts === "function") {
      iCount = oBinding.getCurrentContexts().length;
    } else if (typeof oTable.getItems === "function") {
      iCount = oTable.getItems().length;
    }

    this._attachmentModel.setProperty("/itemCount", iCount);
  }.bind(this);

  if (typeof oBinding.attachChange === "function") {
    var fnOnce = function () {
      oBinding.detachChange(fnOnce);
      fnUpdateCount();
    };
    oBinding.attachChange(fnOnce);
  }

  oBinding.refresh();
  fnUpdateCount();
},

/**
* 첨부파일 모델 초기화
*/
_initAttachmentModel: function(sReqmu) {
  if (!this._attachmentModel) {
      // JSON Model for UI state
      this._attachmentModel = new sap.ui.model.json.JSONModel({
          reqmu: sReqmu,
          selectedItems: [],
          pendingUploads: 0,
          uploading: false,
          uploadProgress: 0,
          uploadProgressText: "",
          busy: false,
          itemCount: 0
      });
      
      this._attachmentDialog.setModel(this._attachmentModel, "attachmentState");
      
      // manifest에서 OData V4 모델 사용
      var oAttachmentODataModel = this.getOwnerComponent().getModel("asimAttachmentService");
      if (!oAttachmentODataModel) {
          oAttachmentODataModel = new sap.ui.model.odata.v4.ODataModel({
              serviceUrl: "/sap/opu/odata4/sap/yui_asim_attach/srvd/sap/ysd_asim_attach/0001/",
              synchronizationMode: "None",
              operationMode: "Server",
              autoExpandSelect: true,
              earlyRequests: false
          });
      }
      
      this._attachmentDialog.setModel(oAttachmentODataModel, "attachment");
      
      // 첨부파일 테이블 바인딩
      this._bindAttachmentTable(sReqmu);
  }
},



/**
* 첨부파일 테이블 바인딩
*/
_bindAttachmentTable: function(sReqmu) {
  var oTable = sap.ui.core.Fragment.byId(this.getView().getId(), "attachmentTable");
  // if (oTable) {
  //     oTable.bindItems({
  //         path: "/YC_ASIM_ATTACH",
  //         model: "attachment",
  //         filters: [new sap.ui.model.Filter("ReqManageNo", "EQ", sReqmu)],
  //         templateShareable: false
  //     });
      
  //     console.log("첨부파일 테이블 바인딩 완료:", sReqmu);
  // }
},

onDownloadSelected: async function () {
  var aSelected = this._attachmentModel.getProperty("/selectedItems") || [];
  if (!aSelected.length) {
    MessageToast.show("최소 하나의 파일을 선택해주세요.");
    return;
  }

  var oAttachmentModel = this._attachmentDialog.getModel("attachment");
  var sServiceUrl = oAttachmentModel.sServiceUrl || oAttachmentModel.getServiceUrl();

  for (var i = 0; i < aSelected.length; i++) {
    var oItem = aSelected[i];
    try {
      var sEntityUrl = null;

      if (oItem.path) {
        var sPath = oItem.path.charAt(0) === "/" ? oItem.path.substring(1) : oItem.path;
        sEntityUrl = this._resolveUrl(sServiceUrl, sPath);
      }

      if (!sEntityUrl && oItem.AttachmentId) {
        sEntityUrl = this._buildAttachmentEntityUrl(oItem.AttachmentId, sServiceUrl);
      }

      var sDownloadUrl = this._buildFileContentDownloadUrl(sEntityUrl || oItem.path || "");

      if (!sDownloadUrl) {
        throw new Error("다운로드 URL 빌드 실패.");
      }

      sDownloadUrl = this._ensureAbsoluteUrl(sDownloadUrl, sServiceUrl);

      var sFileName = oItem.FileName || oItem.OriginalFileName;
      var sExtension = this._getExtensionFromMime(oItem.MimeType);

      if (!sFileName) {
        sFileName = oItem.OriginalFileName || "download";
      }

      if (sExtension && sFileName.indexOf(".") < 0) {
        sFileName += "." + sExtension;
      }

      await this._downloadFile(sDownloadUrl, sFileName, oItem.MimeType);
    } catch (oError) {
      console.error("파일 다운로드 실패:", oError);
      MessageBox.error("다운로드 중 다음 오류가 발생하였습니다. : " + (oItem.FileName || ""));
    }
  }
},

onCopyDownloadURL: async function () {
  var aSelected = this._attachmentModel.getProperty("/selectedItems") || [];
  if (!aSelected.length) {
    MessageToast.show("파일을 선택해주세요.");
    return;
  }

  var oAttachmentModel = this._attachmentDialog.getModel("attachment");
  var sServiceUrl = oAttachmentModel.sServiceUrl || oAttachmentModel.getServiceUrl();
  var oItem = aSelected[0];

  try {
    var sEntityUrl = null;

    if (oItem.path) {
      var sPath = oItem.path.charAt(0) === "/" ? oItem.path.substring(1) : oItem.path;
      sEntityUrl = this._resolveUrl(sServiceUrl, sPath);
    }

    if (!sEntityUrl && oItem.AttachmentId) {
      sEntityUrl = this._buildAttachmentEntityUrl(oItem.AttachmentId, sServiceUrl);
    }

    var sDownloadUrl = this._buildFileContentDownloadUrl(sEntityUrl || oItem.path || "");

    if (!sDownloadUrl) {
      throw new Error("다운로드 URL 빌드 실패.");
    }

    sDownloadUrl = this._ensureAbsoluteUrl(sDownloadUrl, sServiceUrl);

    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(sDownloadUrl);
      MessageToast.show("다운로드 링크가 클립보드에 복사되었습니다.");
    } else if (window.clipboardData && window.clipboardData.setData) {
      window.clipboardData.setData("Text", sDownloadUrl);
      MessageToast.show("다운로드 링크가 클립보드에 복사되었습니다.");
    } else {
      throw new Error("Clipboard API not available.");
    }
  } catch (oError) {
    console.error("URL 링크 복사 실패 :", oError);
    MessageBox.error("URL 링크 복사 실패 : " + (oError.message || oError));
  }
},

onDeleteSelected: function () {
  var aSelected = this._attachmentModel.getProperty("/selectedItems") || [];

  if (!aSelected.length) {
    MessageToast.show("삭제할 파일을 선택하세요.");
    return;
  }

  var sMessage = aSelected.length === 1 ?
    "선택한 파일을 삭제하시겠습니까?" :
    aSelected.length + "개의 파일을 삭제하시겠습니까?";

  MessageBox.confirm(sMessage, {
    title: "파일 삭제",
    actions: [MessageBox.Action.OK, MessageBox.Action.CANCEL],
    onClose: function (sAction) {
      if (sAction !== MessageBox.Action.OK) {
        return;
      }

      this._performAttachmentDeletion(aSelected);
    }.bind(this)
  });
},

_performAttachmentDeletion: function (aSelected) {
  if (!aSelected || !aSelected.length) {
    return;
  }

  this._attachmentModel.setProperty("/busy", true);

  var oAttachmentModel = this._attachmentDialog.getModel("attachment");
  var sServiceUrl = oAttachmentModel.sServiceUrl || oAttachmentModel.getServiceUrl();
  var sToken = this._getCSRFTokenSync(oAttachmentModel);

  var aDeletionPromises = aSelected.map(function (oItem) {
    return this._deleteAttachment(oItem, sServiceUrl, sToken);
  }.bind(this));

  Promise.allSettled(aDeletionPromises).then(function (aResults) {
    var bAllSuccess = aResults.every(function (oResult) {
      return oResult.status === "fulfilled";
    });

    if (bAllSuccess) {
      MessageToast.show("선택한 파일이 삭제되었습니다.");
    } else {
      var aErrors = aResults.filter(function (oResult) {
        return oResult.status === "rejected";
      }).map(function (oResult) {
        return oResult.reason && oResult.reason.message ? oResult.reason.message : oResult.reason;
      });

      MessageBox.error("일부 파일 삭제에 실패했습니다.\n" + aErrors.join("\n"));
    }

    this._attachmentModel.setProperty("/selectedItems", []);
    this._refreshAttachmentList();
  }.bind(this)).catch(function (oError) {
    MessageBox.error("파일 삭제 중 오류가 발생했습니다.\n" + (oError.message || oError));
  }.bind(this)).finally(function () {
    this._attachmentModel.setProperty("/busy", false);
  }.bind(this));
},

_deleteAttachment: function (oItem, sServiceUrl, sToken) {
  var sEntityUrl = null;

  if (oItem.path) {
    var sPath = oItem.path.charAt(0) === "/" ? oItem.path.substring(1) : oItem.path;
    sEntityUrl = this._resolveUrl(sServiceUrl, sPath);
  }

  if (!sEntityUrl && oItem.AttachmentId) {
    sEntityUrl = this._buildAttachmentEntityUrl(oItem.AttachmentId, sServiceUrl);
  }

  if (!sEntityUrl) {
    return Promise.reject(new Error("삭제 대상의 URL을 결정하지 못했습니다."));
  }

  return new Promise(function (resolve, reject) {
    jQuery.ajax({
      url: sEntityUrl,
      type: "DELETE",
      async: true,
      headers: {
        "X-CSRF-Token": sToken,
        "Accept": "application/json"
      },
      success: function () {
        resolve();
      },
      error: function (xhr, textStatus, errorThrown) {
        var sError = (xhr && xhr.responseText) || errorThrown || textStatus || "파일 삭제 실패";
        reject(new Error(sError));
      }
    });
  });
},

_uploadFileContent: function (oItem, vAttachmentRef) {
  var oAttachmentModel = this._attachmentDialog.getModel("attachment");
  var oFile = oItem.getFileObject();

  if (!oFile) {
    return Promise.reject(new Error("업로드할 파일 정보를 찾을 수 없습니다."));
  }

  var oAttachmentInfo = (typeof vAttachmentRef === "object" && vAttachmentRef !== null) ? vAttachmentRef : {
    attachmentId: vAttachmentRef
  };

  var sServiceUrl = oAttachmentModel.sServiceUrl || oAttachmentModel.getServiceUrl();
  var sEntityUrl = oAttachmentInfo.editUrl ? this._resolveUrl(sServiceUrl, oAttachmentInfo.editUrl) : null;
  var sAttachmentId = oAttachmentInfo.attachmentId;

  if (!sEntityUrl) {
    sEntityUrl = this._buildAttachmentEntityUrl(sAttachmentId, sServiceUrl);
  }

  if (!sEntityUrl) {
    return Promise.reject(new Error("파일 업로드 URL을 결정하지 못했습니다."));
  }

  var sUploadUrl = this._buildFileContentUploadUrl(sEntityUrl);

  if (!sUploadUrl) {
    return Promise.reject(new Error("FileContent 업로드 경로를 결정하지 못했습니다."));
  }

  var sToken = this._getCSRFTokenSync(oAttachmentModel);
  var sMimeType = oFile.type || "application/octet-stream";

  return new Promise(function (resolve, reject) {
    var oReader = new FileReader();

    oReader.onload = function (oEvent) {
      var oArrayBuffer = oEvent && oEvent.target ? oEvent.target.result : null;

      if (!oArrayBuffer) {
        reject(new Error("파일 데이터를 읽어올 수 없습니다."));
        return;
      }

      var oBlob = new Blob([oArrayBuffer], { type: sMimeType });

      jQuery.ajax({
        url: sUploadUrl,
        type: "PUT",
        data: oBlob,
        processData: false,
        cache: false,
        contentType: sMimeType,
        headers: {
          "X-CSRF-Token": sToken,
          "Accept": "application/json"
        },
        success: function () {
          resolve();
        },
        error: function (xhr, textStatus, errorThrown) {
          var sError = (xhr && xhr.responseText) || errorThrown || textStatus || "알 수 없는 오류";
          reject(new Error(sError));
        }
      });
    };

    oReader.onerror = function (oError) {
      var sMessage = (oError && oError.target && oError.target.error && oError.target.error.message) ? oError.target.error.message : "알 수 없는 오류";
      reject(new Error("파일 읽기 실패: " + sMessage));
    };

    oReader.readAsArrayBuffer(oFile);
  });
},

_handleAttachmentUploadSuccess: function (oItem) {
  var sFileName = oItem.getFileName();
  var iPendingUploads = this._attachmentModel.getProperty("/pendingUploads") || 0;
  var iUpdatedPending = Math.max(0, iPendingUploads - 1);

  this._attachmentModel.setProperty("/pendingUploads", iUpdatedPending);
  this._attachmentModel.setProperty("/uploadProgress", 100);
  this._attachmentModel.setProperty("/uploadProgressText", "");

  this._refreshAttachmentList();
  MessageToast.show("파일 업로드 성공: " + sFileName);

  if (iUpdatedPending === 0) {
    this._attachmentModel.setProperty("/uploading", false);
    MessageToast.show("모든 파일 업로드 완료!");
  }

  if (oItem && oItem.destroy) {
    oItem.destroy();
  }
},

_handleAttachmentUploadError: function (oItem, oError) {
  var sFileName = oItem.getFileName();
  var iPendingUploads = this._attachmentModel.getProperty("/pendingUploads") || 0;

  if (iPendingUploads > 0) {
    this._attachmentModel.setProperty("/pendingUploads", iPendingUploads - 1);
  }

  this._attachmentModel.setProperty("/uploading", false);
  this._attachmentModel.setProperty("/uploadProgress", 0);
  this._attachmentModel.setProperty("/uploadProgressText", "");

  var sErrorMessage = (oError && oError.message) ? oError.message : "알 수 없는 오류";
  MessageBox.error("파일 업로드 실패: " + sFileName + "\n오류: " + sErrorMessage);
},

_filterAttachmentTable: function (sReqmu) {
  var oTable = Fragment.byId(this.getView().getId(), "attachmentTable");
  if (!oTable) {
    return;
  }

  if (this._attachmentModel) {
    this._attachmentModel.setProperty("/selectedItems", []);
  }

  var fnApplyFilter = function () {
    var oBinding = oTable.getBinding("items");
    if (oBinding) {
      var aFilters = [];
      if (sReqmu) {
        aFilters.push(new Filter("ReqManageNo", FilterOperator.EQ, sReqmu));
      }
      oBinding.filter(aFilters, "Application");
    }
  }.bind(this);

  if (oTable.getBinding("items")) {
    fnApplyFilter();
  } else {
    sap.delayedCall(0, this, fnApplyFilter);
  }
},

_resolveUrl: function (sServiceUrl, sRelativeOrAbsoluteUrl) {
  if (!sRelativeOrAbsoluteUrl) {
    return null;
  }

  if (/^https?:/i.test(sRelativeOrAbsoluteUrl)) {
    return sRelativeOrAbsoluteUrl;
  }

  if (sRelativeOrAbsoluteUrl.charAt(0) === "/") {
    return sRelativeOrAbsoluteUrl;
  }

  var sBase = sServiceUrl || "";
  var sNormalizedBase = sBase.endsWith("/") ? sBase.slice(0, -1) : sBase;
  var sNormalizedPath = sRelativeOrAbsoluteUrl;

  var sBaseWithoutHost = sNormalizedBase.replace(/^(https?:\/\/[^/]+)?/, "");
  if (sBaseWithoutHost && sBaseWithoutHost.charAt(0) === "/") {
    sBaseWithoutHost = sBaseWithoutHost.substring(1);
  }

  var sPathLower = sNormalizedPath.toLowerCase();
  var sBasePathLower = sBaseWithoutHost ? sBaseWithoutHost.toLowerCase() : "";

  if (sPathLower.indexOf("sap/") === 0) {
    return "/" + sNormalizedPath;
  }

  if (sBasePathLower && sPathLower.indexOf(sBasePathLower) === 0) {
    return "/" + sNormalizedPath;
  }

  if (!sNormalizedBase) {
    return "/" + sNormalizedPath;
  }

  return sNormalizedBase + "/" + sNormalizedPath;
},

_ensureAbsoluteUrl: function (sUrl, sServiceUrl) {
  if (!sUrl) {
    return sUrl;
  }

  if (/^https?:/i.test(sUrl)) {
    return sUrl;
  }

  var sOrigin = "";

  if (sServiceUrl && /^https?:/i.test(sServiceUrl)) {
    try {
      sOrigin = new URL(sServiceUrl).origin;
    } catch (oError) {
      sOrigin = "";
    }
  }

  if (!sOrigin) {
    if (typeof window !== "undefined" && window.location) {
      sOrigin = window.location.origin || (window.location.protocol + "//" + window.location.host);
    }
  }

  if (sUrl.charAt(0) !== "/") {
    sUrl = "/" + sUrl;
  }

  return sOrigin ? sOrigin + sUrl : sUrl;
},

_buildAttachmentEntityUrl: function (sAttachmentId, sServiceUrl) {
  if (!sAttachmentId) {
    return null;
  }

  var sRelative = "YC_ASIM_ATTACH(AttachmentId=" + sAttachmentId + ",IsActiveEntity=true)";

  return this._resolveUrl(sServiceUrl, sRelative);
},

_buildFileContentUploadUrl: function (sEntityUrl) {
  if (!sEntityUrl) {
    return null;
  }

  var sNormalized = sEntityUrl.endsWith("/") ? sEntityUrl.slice(0, -1) : sEntityUrl;

  return sNormalized + "/FileContent";
},

_buildFileContentDownloadUrl: function (sEntityUrl) {
  return this._buildFileContentUploadUrl(sEntityUrl);
},

_downloadFile: function (sUrl, sFileName, sMimeType) {
  if (!sUrl) {
    return Promise.reject(new Error("Download URL is missing."));
  }

  var sName = sFileName || "download";
  var sType = sMimeType || "application/octet-stream";

  return new Promise(function (resolve, reject) {
    jQuery.ajax({
      url: sUrl,
      type: "GET",
      xhrFields: {
        responseType: "blob"
      },
      headers: {
        "Accept": sType
      },
      success: function (oData) {
        try {
          var oBlob = oData instanceof Blob ? oData : new Blob([oData], { type: sType });
          var sObjectUrl = window.URL.createObjectURL(oBlob);
          var oLink = document.createElement("a");
          oLink.href = sObjectUrl;
          oLink.download = sName;
          document.body.appendChild(oLink);
          oLink.click();
          document.body.removeChild(oLink);
          window.URL.revokeObjectURL(sObjectUrl);
          resolve();
        } catch (oError) {
          reject(oError);
        }
      },
      error: function (xhr, textStatus, errorThrown) {
        var sError = (xhr && xhr.responseText) || errorThrown || textStatus || "Download failed";
        reject(new Error(sError));
      }
    });
  });
},

_getExtensionFromMime: function (sMimeType) {
  if (!sMimeType) {
    return "";
  }

  var oMap = {
    "application/pdf": "pdf",
    "application/msword": "doc",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
    "application/vnd.ms-excel": "xls",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
    "application/vnd.ms-powerpoint": "ppt",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
    "text/plain": "txt",
    "text/csv": "csv",
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/gif": "gif",
    "image/bmp": "bmp",
    "application/zip": "zip"
  };

  return oMap[sMimeType.toLowerCase()] || "";
}


  
    });
  }
);
