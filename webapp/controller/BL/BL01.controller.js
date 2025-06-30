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
    'sap/ui/comp/smartvariants/SmartVariantManagement',
    'sap/ui/comp/smartvariants/PersonalizableInfo',
    "sap/base/util/uid"
    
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
    SmartVariantManagement,
    PersonalizableInfo,
    uid
  ) {
    "use strict";

    /* 상세화면 변수세팅 */
    var sPreView = "BL발행",
      sDetalView = "BL01",
      sBindModel_hDs = "asim03Service",
      sBindModel_iDs = "asim04Service",
      sBindModel_hEn = "YI_ASIM0030N|YI_ASIM0041N",
      sBindModel_iEn = "YI_ASIM0040N",
      sEditMode,
      //참조 생성 모델
      sBindModel_rDs = "BL01PopupService";

    return BaseController.extend("asim.controller.BL.BL01", {
      onInit: function () {
        /**
         * 공통 : 업무영역별 smartTable을 사용하기 위한 model 선언
         * view 에서 entitySet 변경 필요
         */
        sBindModel_hEn.split("|")[0];
        this.onInitSmartTableModel(
          sBindModel_hDs,
          sBindModel_hEn.split("|")[0]
        );

       
        var oRouter = this.getRouter();
        oRouter.attachRouteMatched(this._onRouteMatched, this);
      },

      _onRouteMatched: async function (oEvent) {
        var self = this,
          oView = self.getView(),
          oTable = oView.byId("smartTable");
        oTable.getModel().refresh(true);

        var to_Item = new JSONModel();
        self.getView().setModel(to_Item, "to_Item");
      },

      onSearch: function (oEvent, oTableId) {
        this.onSmartSearch(oEvent, oTableId);
      },

      onPressCell: async function (oEvent) {
        var that = this;
        var sPath = oEvent.getParameter("rowBindingContext").sPath;
        this._RouteDetail(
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

      onPressItem: function (oEvent) {
        var sPath = oEvent.getParameters().row.getBindingContext().getPath();
        this._RouteDetail(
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
        this.createAndOpenDialog(
          "asim.view.BL.Fragments.BL01Popup",
          "BL01PopupService"
        );
      },

      onCreate: function (oEvent, oParam) {
        //참조 생성을 통해서 넘어온 경우 === 파라미터 값을 통해 구분 / BL은 참조생성만 있으므로 해당없음
        if (oParam === "BL01Popup") {
          var sPath = this.selectedPaths;
          sEditMode = "create";
          var sPathString = JSON.stringify(sPath);
          sPathString = encodeURIComponent(sPathString);
          this.onPressDetail(
            sPathString,
            sPreView,
            sDetalView,
            sBindModel_hDs,
            sBindModel_iDs,
            sBindModel_hEn,
            sBindModel_iEn,
            sEditMode,
            sBindModel_rDs
          );
          return;
        }
      },

      onDialogClose: function (oEvent) {
        oEvent.getSource().getParent().close();
      },

      selectedPaths: "",

      //09.13 이연성 팝업 신규 버전 추가
      onTableItemSelectionChange: function (oEvent) {
        var oSmartTable, oTable, oButton, aSelectedItems;
        oButton = this.getView().byId("BL01PopupBtn");
        oSmartTable = this.byId("BL01PopupST");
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

        // 관리 번호기준
        var checkRow = oEvent.getSource().getSelectedItems();

        var checkRowFv = "";
        var checkEbeln = "";
        if (
          checkRow.length > 0 &&
          checkRow[0].getCells &&
          checkRow[0].getCells()[0].getText
        ) {
          checkRowFv = checkRow[0].getCells()[0].getText();
          checkEbeln = checkRow[0].getBindingContext().getObject().Ebeln;
        } else {
          console.error("선택된 항목이 없거나 셀에 접근할 수 없습니다.");
          oButton.setEnabled(false);
          return; // 선택된 행이 없거나 셀에 접근할 수 없으면 함수를 종료합니다.
        }
        // var checkRowFv = checkRow[0].mAggregations.cells[0].mProperties.text;
        // var checkEbeln = checkRow[0].getBindingContext().getObject().Ebeln;
        var bAllUuidsSame = checkRow.every(function (item) {
          return item.mAggregations.cells[0].mProperties.text === checkRowFv;
        });

        if (!bAllUuidsSame) {
          // 분기처리: Uuid 값이 다른 항목이 선택되었습니다.
          oButton.setEnabled(false);
          MessageBox.warning(
            "참조 문서의 관리 번호가 다릅니다. 동일한 관리 번호를 참조 선택해 주세요."
          );
          oTable.removeSelections();
          this.selectedPaths = ""; // 선택된 경로를 초기화합니다.
        } else if (this.selectedPaths.length === 0) {
          oButton.setEnabled(false);
        } else {
          //구매오더가 이미 존재하는지 확인합니다
          if (checkEbeln) {
            sDetalView = "BL02";
          } else {
            sDetalView = "BL01";
          }
          oButton.setEnabled(true);
        }
      },

      onPressLog: function () {
        this.logViewOpenDialog();
      },

      onPressEX: function () {
        var self = this,
          oView = this.getView(),
          oTable = oView.byId("innerTable");

        //선택한 행 정보 가져오기
        var aSelectedItems = oTable.getSelectedIndices();
        var aSelectedPaths = [];

        aSelectedItems.forEach(function (iIndex) {
          var oContext = oTable.getContextByIndex(iIndex);

          if (oContext) {
            aSelectedPaths.push(oContext.getPath());
          }
        });
        console.log(aSelectedPaths);

        var sPath = aSelectedPaths[0];
        var sPathString = JSON.stringify(sPath);
        sPathString = encodeURIComponent(sPathString);
        //this.onPressDetail(sPathString,sPreView,sDetalView,sBindModel_hDs,sBindModel_iDs,sBindModel_hEn,sBindModel_iEn,sEditMode,sBindModel_rDs);
        this.onPressDetail(
          sPathString,
          "부대비관리",
          "EX02",
          "asim13Service",
          "asim14Service",
          "YI_ASIM0130N|YI_ASIM0141N",
          "YI_ASIM0140N",
          "create",
          "asim03Service"
        );
      },

      onPressPreConv: async function () {
        var self = this;
        var oListTable = this.getView().byId("smartTable").getTable();
        var nSelected = oListTable.getSelectedIndices();
        if (nSelected.length <= 0) {
          MessageBox.warning("선급전환문서를 생성할 문서를 선택해주세요.");
          return;
        }
        if (nSelected.length >= 2) {
          MessageBox.warning("선급전환은 다중 선택이 불가능합니다.");
          return;
        }
       
        var oFragmentPath = "asim.view.BL.Fragments.BL01";
        var oDialog = sap.ui.xmlfragment(
          this.getView().getId(),
          oFragmentPath,
          this
        );
        

        // "생성" 버튼 찾기
        var oCreateButton = sap.ui.core.Fragment.byId(
          this.getView().getId(),
          "BL01PrBtn"
        );
        oCreateButton.setEnabled(false); // 처음에는 비활성화

        // 선급전환 문서 테이블 찾기
        var oSmartTable = sap.ui.core.Fragment.byId(
          this.getView().getId(),
          "BL01PRST"
        );
        oDialog.attachAfterOpen( function () {
          var oTableModel = self.getOwnerComponent().getModel("BL01PopupService2");
          oDialog.setModel(oTableModel);
          oSmartTable.fireInitialise()
        }.bind(this));

        oSmartTable.attachDataReceived(this.onDataReceived, this);
       
        oDialog.attachAfterClose(
          function () {
            oDialog.destroy();
            var oTableModel = this.getOwnerComponent().getModel("BL01PopupService2");
            oTableModel.resetChanges();
          }.bind(this)
        );

        oDialog.open();
      },

      // onDialogAfterOpen: function() {
      //   var oSmartTable = sap.ui.core.Fragment.byId(this.getView().getId(), "BL01PRST"); // 다이얼로그 내의 스마트 테이블 ID
      //   if (oSmartTable) {
      //     var sVisibleFields = "Reqmu,Reqno,Cont1,Zcdnoa,WaersFees,RmwwrFeesa,Wmwst1Feesa,IvamtFeesa,RmwwrFees,Wmwst1Fees";
      //     oSmartTable.setInitiallyVisibleFields(sVisibleFields);
      //     oSmartTable.setRequestAtLeastFields(sVisibleFields);
          
      //     var oModel = this.getOwnerComponent().getModel("BL01PopupService2");
      //     oSmartTable.setModel(oModel);
      //     oSmartTable.setEntitySet("YI_ASIM0032N");
      //   }
      // },
      
      onDataReceived: function(oEvent) {
        var oTable = oEvent.getSource().getTable();
        var aRows = oTable.getRows();
        var iRowCount = oTable.getBinding("rows").getLength();
        var oDialog = sap.ui.getCore().byId('application-IM-MAIN-component---BL01--BL01')
      
        
        oDialog.setBusy(true);
      
        if (iRowCount === 0) {
          sap.m.MessageBox.error("선급전환할 부대비 문서가 없습니다.");
          oEvent.getSource().getParent().close();
          oDialog.setBusy(false);
        } else {
          oDialog.setBusy(false);
          // aRows.forEach(function(oRow) {
          //   var aCells = oRow.getCells();
          //   aCells.forEach(function(oCell) {
          //     if (oCell instanceof sap.ui.comp.smartfield.SmartField) { // sap.m.Input 필드에 대한 예시
          //       oCell.attachChange(this.onFieldChange, this);
          //     }
          //   }, this);
          // }, this);

        }
      },

      onFieldChange: function(oEvent) {
        var oInput = oEvent.getSource();
        var sValue = oInput.getValue();
      
        // 숫자이면서 길이가 3자리 이상인지 확인
        if (!(/^\d+$/.test(sValue) && sValue.length >= 3)) {
          // 1초 딜레이 후에 상태 변경 실행
          setTimeout(function() {
            oInput.setValueState(sap.ui.core.ValueState.Error);
            oInput.setValueStateText("숫자는 3자리 이상이어야 합니다.");
          }, 1000); // 1000밀리초 (1초) 딜레이
        } else {
          oInput.setValueState(sap.ui.core.ValueState.None);
        }
      },

      _isValidValue: function(sValue) {
        // 여기에 실제 유효성 검사 로직을 구현합니다.
        return sValue && sValue.length > 3; // 단순 예시 조건
      },

      onPreConvSmartTableInit: function (oEvent) {
        var self = this;
        var oModel = self.getOwnerComponent().getModel("BL01PopupService2");
        // var oModel = self.getView().getModel('to_Item');
        var oTable = oEvent.getSource().getTable();
        var aColumns = oTable.getColumns();
        oTable.setModel(oModel);
        var aFieldsToCheck = [ "RmwwrFees", "Wmwst1Fees" ]
        aColumns.forEach(function(oColumn) {
          var oTemplate = oColumn.getTemplate();
          if (oTemplate instanceof sap.ui.comp.smartfield.SmartField) {
            var sPath = oTemplate.data().configdata.configdata.path
            if (aFieldsToCheck.includes(sPath)) {
              oTemplate.setEditable(true);
              oTemplate.setContextEditable(true);
            }
          }
        });
      

        oTable.attachRowsUpdated(this.onRowsUpdated, this);
      },

      onRowsUpdated: function(oEvent) {
        var oTable = oEvent.getSource();
        var aFieldsToCheck = ["RmwwrFees", "Wmwst1Fees"];

        var aRows = oTable.getRows();

        aRows.forEach(function(oRow) {
            var aCells = oRow.getCells(); 
            aCells.forEach(function(oCell, iIndex) {
            
              var sValue = oCell.getValue();
              var aAriaLabelledBy = oCell.getAriaLabelledBy();
              var bContains = aAriaLabelledBy.some(function(sId) {
                return sId.includes("Wmwst1Feest") || sId.includes("RmwwrFeest");
              });
          
              var oDomRef = oCell.getDomRef();
              var $td = $(oDomRef).closest('td');

              if(bContains && sValue) {
                $td.css('background-color', '#8cc1eda8'); 
              };
          
            });
        });    

        aRows.forEach(function (oRow) {
          oRow.getCells().forEach(function (oCell) {
            var sAriaLabel = oCell.getAriaLabelledBy();
            var matches = /-(\w+)$/.exec(sAriaLabel);
            if (matches && aFieldsToCheck.includes(matches[1])) {
              var oInputControl;
              if (!oCell.getEditable()) {
                oCell.setEditable(true);
                oCell.setContextEditable(true);
              }
            }
          });
        });
       
        var aColumns = oTable.getColumns();
        aColumns.forEach(function(oColumn) {
          var oTemplate = oColumn.getTemplate();
          if (oTemplate instanceof sap.ui.comp.smartfield.SmartField) {
            var sPath = oTemplate.getBindingPath('value');
            if (aFieldsToCheck.includes(sPath)) {
              oTemplate.setEditable(true);
              oTemplate.setContextEditable(true);
            }
          }
        });
      },

      _smartTableSet: async function () {
        var self = this;
        var oTableModel = self.getOwnerComponent().getModel("BL01PopupService2");
        var checkTable = setInterval(function (){
          var oSmartTable = sap.ui.core.Fragment.byId(
            this.getView().getId(),"BL01PRST");
          if (oSmartTable) {
            clearInterval(checkTable);
            var oFieldall = "Reqmu,Reqno,Cont1,Zcdnoa,WaersFees,RmwwrFeesa,Wmwst1Feesa,IvamtFeesa,RmwwrFees,Wmwst1Fees";
        
            oSmartTable.setInitiallyVisibleFields(oFieldall);
            oSmartTable.setRequestAtLeastFields(oFieldall);
            oSmartTable.setModel(oTableModel);
            oSmartTable.setEntitySet("YI_ASIM0032N");
          }
        }.bind(this), 100);
     
      },

      onBeforeRebindTable: function(oEvent) {
        var oBindingParams = oEvent.getParameter("bindingParams");
        var oListTable = this.getView().byId("smartTable").getTable();
        var nSelected = oListTable.getSelectedIndex();
        var oListObject = oListTable.getRows()[nSelected].getRowBindingContext().getObject();
        var oReqmu = oListObject.Reqmu;
        // Reqmu 필터 추가
        var oReqmuFilter = new sap.ui.model.Filter({
          path: "Reqmu", 
          operator: sap.ui.model.FilterOperator.EQ, 
          value1: oReqmu 
        });
        oBindingParams.filters.push(oReqmuFilter);
      
        // 세 필드가 모두 '0'인 경우를 필터링하기 위한 필터
        var aCompositeFilters = [
          new sap.ui.model.Filter("RmwwrFeesa", sap.ui.model.FilterOperator.NE, '0'),
          new sap.ui.model.Filter("Wmwst1Feesa", sap.ui.model.FilterOperator.NE, '0'),
          new sap.ui.model.Filter("IvamtFeesa", sap.ui.model.FilterOperator.NE, '0')
        ];
      
        // 복합 필터 생성 (AND 조건)
        var oCompositeFilter = new sap.ui.model.Filter({
          filters: aCompositeFilters,
          and: false
        });
      
        // 복합 필터 추가
        oBindingParams.filters.push(oCompositeFilter);

        
      
        // 스마트 테이블의 로딩 상태 해제
        oEvent.getSource().setBusy(false);
      },

      // onBeforeRebindTablePopUp : function(oEvent){
      //   var oBindingParams = oEvent.getParameter("bindingParams");
    
      //   if (!oBindingParams.parameters) {
      //       oBindingParams.parameters = {};
      //   }
    
      //   oBindingParams.parameters["$top"] = 9999; 
      // },
      
      

      onTableRowSelectionChange: function(e){
        var check = false; 
        var oCreateButton = sap.ui.core.Fragment.byId(
          this.getView().getId(),
          "BL01PrBtn"
        );

        if (e.getSource().getSelectedIndices().length > 0) {
            check = true; 
        }

        if(check){
          oCreateButton.setEnabled(true);
        } else {
          oCreateButton.setEnabled(false);
        }

        
      },

      onValidationSuccess: function(oEvent) {
        // 유효성 검사 성공 시 로직
        if (!this._isValid) {
          // 유효하지 않은 경우, 이벤트 처리 중지
          oEvent.preventDefault();
          return;
        }
       
        // 유효성 검사 성공 시 로직
        var oInput = oEvent.getSource();
        oInput.setValueState(sap.ui.core.ValueState.None);
      },
      
      onValidationError: function(oEvent) {
        // 유효성 검사 실패 시 로직
        var oInput = oEvent.getParameter("element");
        if (oInput && oInput.setValueState) {
          oInput.setValueState(sap.ui.core.ValueState.Error);
          oInput.setValueStateText("유효하지 않은 값입니다.");
        }
      },

      onTableFieldChange: function(e){
        // var sKey = e.getParameter('changeEvent').getParameter('id');
        // console.log(sap.ui.getCore().byId(sKey).getValueState())
        // sap.ui.getCore().byId(sKey).setValueState('Warning');
        // sap.ui.getCore().byId(sKey).setValue('');
        // console.log(sap.ui.getCore().byId(sKey).getValueState())
        // e.getParameter('changeEvent').getSource().rerender()
        // return;
      },

      onCreatePr : function(e){
        //금액 비교 내부함수
        function validateData(data) {
          var RmwwrFees = parseFloat(data.RmwwrFees);
          var RmwwrFeesa = parseFloat(data.RmwwrFeesa);
          var Wmwst1Fees = parseFloat(data.Wmwst1Fees);
          var Wmwst1Feesa = parseFloat(data.Wmwst1Feesa);

          if (RmwwrFees > RmwwrFeesa) {
            return { valid: false, message: "선급전환공급가액이 선급공급가액을 초과합니다" };
          }
          if (Wmwst1Fees > Wmwst1Feesa) {
            return { valid: false, message: "선급전환세액이 선금세액을 초과합니다." };
          }
            return { valid: true, message: "선급전환문서를 생성하시겠습니까?" };
        };

      

        var self = this;
        var oSmartTable = sap.ui.core.Fragment.byId(
          this.getView().getId(),
          "BL01PRST"
      );
        var oTable = oSmartTable.getTable();
        var oIndices = oTable.getSelectedIndices();
        var aValidObjects = [];
        var bAllValid = true;
        var sErrorMessage = "";
    
        // 선택된 모든 행에 대해 유효성 검사 수행
        for (var i = 0; i < oIndices.length; i++) {
            var oObject = oTable.getRows()[oIndices[i]].getBindingContext().getObject();
            var validationResult = validateData(oObject);
            if (!validationResult.valid) {
                // 하나라도 유효하지 않은 경우
                bAllValid = false;
                sErrorMessage = validationResult.message;
                break;
            } else {
                aValidObjects.push(oObject);
            }
        }
    
        // 모든 항목이 유효한 경우, 문서 생성 프로세스 시작
        if (bAllValid && aValidObjects.length > 0) {
            MessageBox.confirm("선급전환문서를 생성하시겠습니까?", {
                actions: ["확인", sap.m.MessageBox.Action.CANCEL],
                styleClass: "sapUiSizeCompact",
                onClose: function(sAction) {
                    if (sAction === "확인") {
                        self.getView().setBusy(true);
                        self.createRefDoc(aValidObjects);
                    }
                }
            });
        } else if (!bAllValid) {
            MessageBox.error(sErrorMessage);
        }
      },

      generateUUID: function() {
        var d = new Date().getTime();
        if (typeof performance !== 'undefined' && typeof performance.now === 'function'){
            d += performance.now(); //use high-precision timer if available
        }
        var uuid = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            var r = (d + Math.random()*16)%16 | 0;
            d = Math.floor(d/16);
            return (c=='x' ? r : (r&0x3|0x8)).toString(16);
        });
        return uuid;
    },

      

      createRefDoc: async function (data){
        var self = this;
        var oExModel = self.getOwnerComponent().getModel('asim13Service');
        var oViewModel = self.getOwnerComponent().getModel('viewManage')

        var oFragmentPath = "asim.view.BL.Fragments.BL01";
        var oDialog = sap.ui.getCore().byId('application-IM-MAIN-component---BL01--BL01')

        function getEntityProperties(oModel, sEntityType) {
          var oMetaModel = oModel.getMetaModel();
          var oEntityType = oMetaModel.getODataEntityType(sEntityType);
          var oProperties = {};
          oEntityType.property.forEach(function(prop) {
              oProperties[prop.name] = ""; // 빈 문자열로 초기화
          });
          return oProperties;
        }

        // 신규 엔트리 생성
        function createEntryWithEmptyFields(oModel, sPath, sEntityType) {
          var oInitialProperties = getEntityProperties(oModel, sEntityType);
          return oModel.createEntry(sPath, { properties: oInitialProperties });
        }


        oDialog.setBusy(true);
        var aPromises = data.map(async function(oCurrentData) {
          var oFilter = []
          oFilter.push(new Filter('Reqmu', 'EQ', oCurrentData.Reqmu))
          oFilter.push(new Filter('Zcdno', 'EQ', oCurrentData.Zcdnoa))
          oFilter.push(new Filter('Loekz', 'EQ', ''));

          var codeFilters = [];
          codeFilters.push(new Filter('Progid', 'EQ', 'EX01'));
          codeFilters.push(new Filter('Viewid', 'EQ', 'BDIF'));

          // var oCurrentData = data;
          var e =  await self._getODataRead(oExModel, '/YI_ASIM0130N', oFilter);
          // await oExModel.read('/YI_ASIM0130N',{
          //   filters : oFilter,
          //   success : async function(e){

              var oPreDocument = e[0]
              var oDocType = oPreDocument.Zvalu5
              var oDocUuid = oPreDocument.Uuid
              var oDocBlino = oPreDocument.Blino

              var oSmartTable = self.getView().byId('smartTable');
              var oTable = oSmartTable.getTable();
              var oIndex = oTable.getSelectedIndex();
              var oObject = oTable.getRows()[oIndex].getBindingContext().getObject();
              var oToday = new Date();


              var oValiFilter = []
              oValiFilter.push(new Filter('Gbno', 'EQ', oObject.Blino))
              oValiFilter.push(new Filter('Zcdno', 'EQ', oDocType))
              
              var oCheckVali = await self._getODataRead(oExModel, '/YI_ASIM0130N', oValiFilter);

              if (oCheckVali.length > 0){
                MessageBox.error(`${data.Zcdnota} (${data.Zcdnoa}) 문서가 이미 있습니다.`);
                oDialog.setBusy(false);
                self.getView().setBusy(false);
                return;
              }

              var sPath = "/YI_ASIM0130N";            
              var sEntityType = "cds_ysd_asim0130n.YI_ASIM0130NType"; // 메타데이터에서 확인한 엔티티 타입 이름
              var oNewEntry = createEntryWithEmptyFields(oExModel, sPath, sEntityType);
              console.log(oNewEntry)
              // var oContext = oExModel.createEntry("/YI_ASIM0130N");
              var oContext = oNewEntry;
              var oChangeEntites = oContext.getModel().mChangedEntities[oContext.getPath().split('/')[1]]
              var aRemoveProperties = ['Zcdno','__metadata','Belnr','BelnrFi','BelnrAp','BelnrTr','Feeno']

    
              function removeProperties(obj, propsToRemove) {
                propsToRemove.forEach(prop => {
                  delete obj[prop];
                });
                return obj;
              }
              
              console.log(oPreDocument,"속성제거이전")
              oPreDocument = removeProperties(oPreDocument, aRemoveProperties);

              for(let i in Object.keys(oPreDocument)){
                if (oChangeEntites.hasOwnProperty(Object.keys(oPreDocument)[i])) {         
                  oChangeEntites[Object.keys(oPreDocument)[i]] = oPreDocument[Object.keys(oPreDocument)[i]];
                }
              }
              
              //선행 수입계약문서의 품목 정보 조회
              var oImModel = self.getOwnerComponent().getModel('asim01Service');
              var oImFilter = [];
              oImFilter.push(new Filter('Reqmu', 'EQ', oObject.Reqmu))
              var oImData = await self._getODataRead(oImModel, '/YI_ASIM0010N',oImFilter);
              console.log(oImData)

              var oImItemModel = self.getOwnerComponent().getModel('asim02Service');
              var oImItemFilter = [];
              oImItemFilter.push(new Filter('ParentUUID', 'EQ', oImData[0].Uuid))
              var oImItemData = await self._getODataRead(oImItemModel, '/YI_ASIM0020N',oImItemFilter);

              
              if (oImItemData.every(item => item.Chk === 'X')){
                if(Number(oCurrentData.RmwwrFees) != Number(oCurrentData.RmwwrFeesa)){
                  MessageBox.error(`마지막 선급 전환 금액은 선급 잔금과 동일해야합니다. `);
                  oDialog.setBusy(false);
                  self.getView().setBusy(false);
                  oExModel.resetChanges();
                  return;
                }
              }
              
              var Uuid = self.generateUUID();
              oChangeEntites['Zcdno'] = oDocType;
              oChangeEntites['Feegb'] = 'B';
              oChangeEntites['Uuid'] = Uuid;
              oChangeEntites['CreatedType'] = "EX02";
              //참조문서번호는 BL문서에서 가져와야함
              oChangeEntites['Blino'] = oObject.Blino;
              oChangeEntites['Bliyr'] = oObject.Bliyr;
              oChangeEntites['RmwwrFees'] = oCurrentData.RmwwrFees;
              oChangeEntites['Wmwst1Fees'] = oCurrentData.Wmwst1Fees;
              oChangeEntites['IvamtFees'] =  (parseFloat(oCurrentData.RmwwrFees) + parseFloat(oCurrentData.Wmwst1Fees)).toString();
              oChangeEntites['BudatFees'] = oToday;
              oChangeEntites['Zfbdt'] = oToday;
              oChangeEntites['Fbedt'] = oToday;
              self.getView().getModel().refresh();
              var oExItemModel = self.getOwnerComponent().getModel('asim14Service')
              // for (let key in oChangeEntites) {
              //   if (oChangeEntites[key] === '' || oChangeEntites[key] === null) {
              //       delete oChangeEntites[key];
              //   }
              // }            
              console.log('oChangeEntites',oChangeEntites)
              // cancel_invoice_ac, delete_invoice_ac, to_item_oc, __metadata 속성 제거 
              var aRemoveProperties = ['cancel_invoice_ac','delete_invoice_ac','to_Item_oc','__metadata',"Delete_mc","Update_mc", ]
              oChangeEntites = removeProperties(oChangeEntites, aRemoveProperties);
              console.log('oChangeEntites',oChangeEntites)

              // 유지할 필드만 새로운 객체에 복사
              var oFilteredEntities = {
                Bletd: oChangeEntites.Bletd || '',
                Bktxt: oChangeEntites.Bktxt || '',
                BudatFees: oChangeEntites.BudatFees || '',
                Feeyr: oChangeEntites.Feeyr || '',
                Feeno: oChangeEntites.Feeno || '',
                Gbno: oChangeEntites.Gbno || '',
                LifreFees: oChangeEntites.LifreFees || '',
                Mwskz: oChangeEntites.Mwskz || '',
                Reqmu: oChangeEntites.Reqmu || '' || '',
                RmwwrFees: oChangeEntites.RmwwrFees || '' || '',
                WaersFees: oChangeEntites.WaersFees || '' || '',
                Wmwst1Fees: oChangeEntites.Wmwst1Fees || '' || '',
                Zcdno: oChangeEntites.Zcdno || '' || '',
                Zfbdt: oChangeEntites.Zfbdt || '' || '',
                Zlsch: oChangeEntites.Zlsch || '' || '',
                ZtermFees: oChangeEntites.ZtermFees || '' || ''
              };
              
              // 필터링된 엔티티로 교체
              oChangeEntites = oFilteredEntities;

              // 날짜 필드를 OData V2 호환 형식으로 변환
              if (oChangeEntites.BudatFees) {
                if (oChangeEntites.BudatFees instanceof Date) {
                  oChangeEntites.BudatFees = oChangeEntites.BudatFees.toISOString().split('T')[0];
                } else if (typeof oChangeEntites.BudatFees === 'string' && oChangeEntites.BudatFees.length === 8) {
                  // YYYYMMDD 형식을 YYYY-MM-DD로 변환
                  oChangeEntites.BudatFees = oChangeEntites.BudatFees.substring(0, 4) + '-' + 
                                           oChangeEntites.BudatFees.substring(4, 6) + '-' + 
                                           oChangeEntites.BudatFees.substring(6, 8);
                }
              } else {
                // 날짜 필드가 빈 값일 때 기본값 설정
                oChangeEntites.BudatFees = '1111-11-11';
              }

              if (oChangeEntites.Zfbdt) {
                if (oChangeEntites.Zfbdt instanceof Date) {
                  oChangeEntites.Zfbdt = oChangeEntites.Zfbdt.toISOString().split('T')[0];
                } else if (typeof oChangeEntites.Zfbdt === 'string' && oChangeEntites.Zfbdt.length === 8) {
                  // YYYYMMDD 형식을 YYYY-MM-DD로 변환
                  oChangeEntites.Zfbdt = oChangeEntites.Zfbdt.substring(0, 4) + '-' + 
                                        oChangeEntites.Zfbdt.substring(4, 6) + '-' + 
                                        oChangeEntites.Zfbdt.substring(6, 8);
                }
              } else {
                // 날짜 필드가 빈 값일 때 기본값 설정
                oChangeEntites.Zfbdt = '1111-11-11';
              }

              if (oChangeEntites.Bletd) {
                if (oChangeEntites.Bletd instanceof Date) {
                  oChangeEntites.Bletd = oChangeEntites.Bletd.toISOString().split('T')[0];
                } else if (typeof oChangeEntites.Bletd === 'string' && oChangeEntites.Bletd.length === 8) {
                  // YYYYMMDD 형식을 YYYY-MM-DD로 변환
                  oChangeEntites.Bletd = oChangeEntites.Bletd.substring(0, 4) + '-' + 
                                        oChangeEntites.Bletd.substring(4, 6) + '-' + 
                                        oChangeEntites.Bletd.substring(6, 8);
                }
              } else {
                // 날짜 필드가 빈 값일 때 기본값 설정
                oChangeEntites.Bletd = '1111-11-11';
              }

              // 숫자 필드는 문자열이 아닌 실제 숫자 타입으로 변환
              if (oChangeEntites.RmwwrFees && typeof oChangeEntites.RmwwrFees === 'string') {
                oChangeEntites.RmwwrFees = parseFloat(oChangeEntites.RmwwrFees);
              }
              
              if (oChangeEntites.Wmwst1Fees && typeof oChangeEntites.Wmwst1Fees === 'string') {
                oChangeEntites.Wmwst1Fees = parseFloat(oChangeEntites.Wmwst1Fees);
              }

              // UUID 필드 추가 (필요한 경우)
              if (!oChangeEntites.Uuid) {
                oChangeEntites.Uuid = self.generateUUID();
              }

              console.log('최종 파라미터:', oChangeEntites);
              
              // OData 함수 호출을 위한 파라미터 준비
              var oParams = {};
              for (var key in oChangeEntites) {
                if (oChangeEntites.hasOwnProperty(key)) {
                  var value = oChangeEntites[key];
                  
                  // 문자열 필드에 대해 빈 문자열 처리
                  if (value === '' || value === null || value === undefined) {
                    oParams[key] = ''; // 모든 빈 값은 빈 문자열로 설정
                  } else {
                    oParams[key] = value;
                  }
                }
              }
              
              //수정한 oChangeEntites 를 이용하여 선급전환 문서 생성
              oExModel.callFunction("/createAdvanceTransfer", {
                method: "POST", 
                urlParameters: oParams,
                success: function(oData) {
                  console.log("Success", oData);
                  MessageBox.success("선급전환문서가 성공적으로 생성되었습니다.");
                  oDialog.close();
                },
                error: function(oError) {
                  console.error("실패: ", oError);
                  var oErrorDetails = "";
                  try {
                    var oErrorResponse = JSON.parse(oError.responseText);
                    if (oErrorResponse.error && oErrorResponse.error.message) {
                      oErrorDetails = oErrorResponse.error.message.value || oErrorResponse.error.message;
                    }
                  } catch (e) {
                    oErrorDetails = oError.message || "알 수 없는 오류가 발생했습니다.";
                  }
                  MessageBox.error("선급전환문서 생성 실패: " + oErrorDetails);
                }
              });

              //헤더 생성
              // oExModel.submitChanges({
              //   success: async function(oData) {
              //     //헤더 생성 성공 시.. 품목 데이터 준비
              //     console.log("Success", oData);
              //     var oReturn = oData.__batchResponses[0].__changeResponses[0].data;
              //     var sUuid = oReturn.Uuid
              //     oExModel.resetChanges();

              //     var aFilter = []
              //     aFilter.push(new Filter('ParentUUID', 'EQ', oObject.Uuid));

              //     //참조 대상인 B/L 문서의 품목 정보 조회
              //     var oBlItemModel = self.getOwnerComponent().getModel('asim03Service');
              //     var oBlItem = await self._getODataRead(oBlItemModel, '/YI_ASIM0041N',aFilter)
                
              //     var nRmwwr = oChangeEntites['RmwwrFees'];//공급가액
              //     var nWmwst1 = oChangeEntites['Wmwst1Fees'];//세액
                  
                  
              //     //1. 품목총금액 계산 
              //     var nItemTotal = 0;
              //     oBlItem.forEach((item, idx) => {
              //       var vItemAmount = item.Blmng; //품목 수량
              //       var vUnitPrice = item.Blmpr; //단가
              //       // var vPricePer = item.Blpnh;//가격 단위
              //       nItemTotal = Number(nItemTotal)+(Number(vItemAmount)*Number(vUnitPrice));
              //     });

              //     var nItemTotalResult = 0;
              //     var nItemTotalResultTax = 0;
                  
              //     //2. 품목별 (수량 * 단가 * 가격 단위) 합계 => 품목 총 금액
              //     oBlItem.forEach((item, idx) => {

              //       var vBlmng = item.Blmng; //품목 수량
              //       var vUnitPrice = item.Blmpr; //단가
              //       var vPricePer = item.Blpnh; //가격 단위
              //       var vZdc1_p = item.Zdc1_p
              //       var vAmount;

              //       // //관세율 존재 시 관세율 포함 배분
              //       // if(Number(vZdc1_p) > 0){
              //       //    vAmount = Number(vBlmng)*Number(vUnitPrice)*Number(vPricePer)*(Number(vZdc1_p) / 100);
              //       // } else {
              //       // } 
              //       vAmount = (Number(vBlmng)*Number(vUnitPrice)) / Number(vPricePer)
                    
              //       //품목 (수량 * 단가 * 가격단위) / (품목총금액 * 부대비공급가액)
              //       var vToAmount = Number(vAmount)/Number(nItemTotal)*Number(nRmwwr);

              //       //금액 반올림, 소수점은 사용안함
              //       var roundVal = Math.round(vToAmount);

              //       //품목 별 부대비 공급가액 합산
              //       nItemTotalResult = Number(nItemTotalResult)+Number(roundVal);

              //       //품목 별 부대비금액
              //       item.NetwrFees = roundVal.toString();
                    
              //       //품목 별 세액
              //       var vToAmountTax = (Number(vAmount)/Number(nItemTotal))*Number(nWmwst1);
              //       var roundValTax = Math.round(vToAmountTax);
              //       item.WmwstFees = roundValTax.toString();

              //       //품목 세액의 총합
              //       nItemTotalResultTax = Number(nItemTotalResultTax)+Number(roundValTax);

              //     });

              //     //공급가액과 품목 공급가액에 차액이 존재하면 1번 품목에 차액 합산
              //     if(Number(nRmwwr) !== nItemTotalResult){
              //       var vDif = Number(nRmwwr)-Number(nItemTotalResult);
              //       var vNetwrFees = oBlItem[0].NetwrFees;
              //       var vFirstItemAmount = Number(vNetwrFees)+Number(vDif);
                    
              //       oBlItem[0].NetwrFees = vFirstItemAmount.toString();
              //     }

              //     aFilter = []
              //     aFilter.push(new Filter('ParentUUID', 'EQ', oDocUuid));
              //     var oItem = await self._getODataRead(oExModel, '/YI_ASIM0141N', aFilter);
              //     console.log(oItem);
              //     //품목 데이터 갯수만큼 for문 
              //     //품목 데이터를 참조하여 신규 품목 엔트리 생성
              //     //생성 과정에서 불필요한 엔트리 속성 값 제거, 금액 분배 로직을 적용하여 새롭게 적용된 금액 매핑
              //     var aNewEntries = [];
              //     var aRemoveProperties = [
              //     'ParentUUID',
              //     'LastChangedBy',
              //     'LocalLastChangedAt',
              //     '__metadata',
              //     "Gbno",
              //     "to_Head",
              //     'Uuid', 
              //     'ParentUUID', 
              //     'Loekz', 
              //     'Lgort', 
              //     'Lgortt', 
              //     'Blmng', 
              //     'Blmpr',
              //     'Blpnh',
              //     'Blmwr',
              //     'Blmns', 
              //     'Blmng1',
              //     'Blmns1',
              //     'Eindt', 
              //     'Zdc1_n', 
              //     'Zdc2_p', 
              //     'Zdc2_n', 
              //     'Hsdat', 
              //     'Knttp', 
              //     'Sakto', 
              //     'Anln1', 
              //     'Kostl', 
              //     'Zebeln', 
              //     'Zebelp', 
              //     'Chk_iv', 
              //     'Modmg_iv', 
              //     'Chk_ecc', 
              //     'Modmg_ecc', 
              //     'Chk_cc', 
              //     'Modmg_cc', 
              //     'Modpr', 
              //     'ItemIndex'];

              //     oBlItem.forEach(item => {
              //       var newItem = {...item};

              //       newItem.Blino = oObject.Blino;
              //       newItem.Bliyr = oObject.Bliyr;
              //       newItem.MengeFees = item.Blmng;
              //       newItem.MeinsFees = item.Blmns;
              //       newItem.WaersFees = oChangeEntites.WaersFees;
              //       newItem.Gbno = oObject.Blino
                    
              //       aRemoveProperties.forEach(prop => {
              //         delete newItem[prop];
              //       });

              //       newItem.ParentUUID = sUuid;
                    
              //       aNewEntries.push(newItem);

              //     });
              //     console.log('신규 생성되는 품목 정보 =>',aNewEntries)
              //     aNewEntries.forEach(newItem => {
              //       oExItemModel.createEntry("/YI_ASIM0140N", {properties: newItem});
              //     });

              //     oExItemModel.submitChanges({
              //       success: async function(oData) {
              //         console.log("Success", oData);
              //       }
              //     });

              //     MessageBox.information(`부대비번호:${oData.__batchResponses[0].__changeResponses[0].data.Feeno}으로 생성되었습니다.`, {
              //       actions: ["확인", sap.m.MessageBox.Action.CANCEL],
              //       styleClass: "sapUiSizeCompact",
              //       onClose: async function(sAction) {
              //           if (sAction === "확인") {
              //               self.getView().setBusy(false);
              //               var oFragmentPath = "asim.view.BL.Fragments.BL01";
              //               var oDialog = sap.ui.getCore().byId('application-IM-MAIN-component---BL01--BL01')
              //               oDialog.setBusy(false);
              //               oDialog.close();
              //           }
              //       }
              //     })
                // },
              //   error: function(oError) {
              //     console.error("실패: ", oError);
              //     oDialog.setBusy(false);
              //     self.getView().setBusy(false);
              //   }
              // });
              oDialog.setBusy(false);
            // }
          // })
        });

        Promise.allSettled(aPromises).then(function(aResults) {
          console.log("Promise.allSettled")
          var aSuccessfulCreates = [];
          var aFailedCreates = [];
          
          aResults.forEach(function(oResult) {
              if (oResult.status === "fulfilled" && oResult.value) {
                  aSuccessfulCreates.push(oResult.value);
              } else {
                  aFailedCreates.push(oResult.reason);
              }
          });
          console.log(aSuccessfulCreates,aFailedCreates)
          if (aSuccessfulCreates.length > 0) {
              // Handle successful document creations
              // ...
          }

          if (aFailedCreates.length > 0) {
              // Handle failed document creations
              // ...
          }

          oDialog.setBusy(false); // Stop the busy indicator
        });

      },

      createRefDocs: function(aData){
        var self = this;
        var oExModel = self.getOwnerComponent().getModel('asim13Service');
        var oFragmentPath = "asim.view.BL.Fragments.BL01";
        var oDialog = sap.ui.getCore().byId('application-IM-MAIN-component---BL01--BL01');
        var oSmartTable = self.getView().byId('smartTable');
        var oTable = oSmartTable.getTable();
        
        // Process each data item to create documents
        var aPromises = aData.map(function(oCurrentData) {
            return new Promise(function(resolve, reject) {

              var oPreDocFilter = [
                    new Filter('Reqmu', 'EQ', oCurrentData.Reqmu),
                    new Filter('Zcdno', 'EQ', oCurrentData.Zcdnoa),
                    new Filter('Loekz', 'EQ', ''),
                ];
    
                // Read the pre-document
                oExModel.read('/YI_ASIM0130N', {
                    filters: oPreDocFilter,
                    success: async function(oData){
                      var oPreDocument = oData.results[0]
                      var oDocType = oPreDocument.Zvalu5
                      var oDocUuid = oPreDocument.Uuid
                      var oDocBlino = oPreDocument.Blino
          
                      var oSmartTable = self.getView().byId('smartTable');
                      var oTable = oSmartTable.getTable();
                      var oIndex = oTable.getSelectedIndex();
                      var oObject = oTable.getRows()[oIndex].getBindingContext().getObject();
                      var oToday = new Date();
          
          
                      var oValiFilter = []
                      oValiFilter.push(new Filter('Gbno', 'EQ', oObject.Blino))
                      oValiFilter.push(new Filter('Zcdno', 'EQ', oDocType))
                      
                      var oCheckVali = await self._getODataRead(oExModel, '/YI_ASIM0130N', oValiFilter);
          
                      if (oCheckVali.length > 0){
                        MessageBox.error(`${oCurrentData.Zcdnota} (${oCurrentData.Zcdnoa}) 문서가 이미 있습니다.`);
                        oDialog.setBusy(false);
                        self.getView().setBusy(false);
                        return;
                      }
          
                      var oContext = oExModel.createEntry("/YI_ASIM0130N");
                      var oChangeEntites = oContext.getModel().mChangedEntities[oContext.getPath().split('/')[1]]
                      var aRemoveProperties = ['Zcdno','CreatedAt','CreatedBy','Uuid', 'LastChangedAt', 'LastChangedBy','LocalLastChangedAt','__metadata','Belnr','BelnrFi','BelnrAp','BelnrTr','Feeno']
          
             
                      function removeProperties(obj, propsToRemove) {
                        propsToRemove.forEach(prop => {
                          delete obj[prop];
                        });
                        return obj;
                      }
          
                      oPreDocument = removeProperties(oPreDocument, aRemoveProperties);
          
                      for(let i in Object.keys(oPreDocument)){
                        if (oChangeEntites.hasOwnProperty(Object.keys(oPreDocument)[i])) {         
                          oChangeEntites[Object.keys(oPreDocument)[i]] = oPreDocument[Object.keys(oPreDocument)[i]];
                        }
                      }
                      
                      //선행 수입계약문서의 품목 정보 조회
                      var oImModel = self.getOwnerComponent().getModel('asim01Service');
                      var oImFilter = [];
                      oImFilter.push(new Filter('Reqmu', 'EQ', oObject.Reqmu))
                      var oImData = await self._getODataRead(oImModel, '/YI_ASIM0010N',oImFilter);
                      console.log(oImData)
          
                      var oImItemModel = self.getOwnerComponent().getModel('asim02Service');
                      var oImItemFilter = [];
                      oImItemFilter.push(new Filter('ParentUUID', 'EQ', oImData[0].Uuid))
                      var oImItemData = await self._getODataRead(oImItemModel, '/YI_ASIM0020N',oImItemFilter);
          
                      
                      if (oImItemData.every(item => item.Chk === 'X')){
                        if(Number(oCurrentData.RmwwrFees) != Number(oCurrentData.RmwwrFeesa)){
                          MessageBox.error(`마지막 선급 전환 금액은 선급 잔금과 동일해야합니다. `);
                          oDialog.setBusy(false);
                          self.getView().setBusy(false);
                          oExModel.resetChanges();
                          return;
                        }
                      }

                      oChangeEntites['Zcdno'] = oDocType;
                      oChangeEntites['Feegb'] = 'B';
                      oChangeEntites['Uuid'] = "";
                      //참조문서번호는 BL문서에서 가져와야함
                      oChangeEntites['Blino'] = oObject.Blino;
                      oChangeEntites['Bliyr'] = oObject.Bliyr;
                      oChangeEntites['RmwwrFees'] = oCurrentData.RmwwrFees;
                      oChangeEntites['Wmwst1Fees'] = oCurrentData.Wmwst1Fees;
                      oChangeEntites['IvamtFees'] =  (parseFloat(oCurrentData.RmwwrFees) + parseFloat(oCurrentData.Wmwst1Fees)).toString();
                      oChangeEntites['BudatFees'] = oToday;
                      oChangeEntites['Zfbdt'] = oToday;
                      oChangeEntites['Fbedt'] = oToday;
                      self.getView().getModel().refresh();
                      var oExItemModel = self.getOwnerComponent().getModel('asim14Service')
                        
                        // Submit the changes to create the document
                        oExModel.submitChanges({
                            success: async function(oResponse) {
                                resolve(oResponse); 
                                console.log("Success", oResponse);
                                if(oResponse.length > 0){
                                  var oReturn = oResponse.__batchResponses[0].__changeResponses[0].data;
                                  var sUuid = oReturn.Uuid
                                }
                                oExModel.resetChanges();
                                
                                var aFilter = []
                                aFilter.push(new Filter('ParentUUID', 'EQ', oObject.Uuid));
                
                                //참조 대상인 B/L 문서의 품목 정보 조회
                                var oBlItemModel = self.getOwnerComponent().getModel('asim03Service');
                                var oBlItem = await self._getODataRead(oBlItemModel, '/YI_ASIM0041N',aFilter)
                               
                                var nRmwwr = oChangeEntites['RmwwrFees'];//공급가액
                                var nWmwst1 = oChangeEntites['Wmwst1Fees'];//세액
                                
                                
                                //1. 품목총금액 계산 
                                var nItemTotal = 0;
                                oBlItem.forEach((item, idx) => {
                                  var vItemAmount = item.Blmng; //품목 수량
                                  var vUnitPrice = item.Blmpr; //단가
                                  // var vPricePer = item.Blpnh;//가격 단위
                                  nItemTotal = Number(nItemTotal)+(Number(vItemAmount)*Number(vUnitPrice));
                                });
                
                                var nItemTotalResult = 0;
                                var nItemTotalResultTax = 0;
                                
                                //2. 품목별 (수량 * 단가 * 가격 단위) 합계 => 품목 총 금액
                                oBlItem.forEach((item, idx) => {
                
                                  var vBlmng = item.Blmng; //품목 수량
                                  var vUnitPrice = item.Blmpr; //단가
                                  var vPricePer = item.Blpnh; //가격 단위
                                  var vZdc1_p = item.Zdc1_p
                                  var vAmount;
                
                                  // //관세율 존재 시 관세율 포함 배분
                                  // if(Number(vZdc1_p) > 0){
                                  //    vAmount = Number(vBlmng)*Number(vUnitPrice)*Number(vPricePer)*(Number(vZdc1_p) / 100);
                                  // } else {
                                  // } 
                                  vAmount = (Number(vBlmng)*Number(vUnitPrice)) / Number(vPricePer)
                                  
                                  //품목 (수량 * 단가 * 가격단위) / (품목총금액 * 부대비공급가액)
                                  var vToAmount = Number(vAmount)/Number(nItemTotal)*Number(nRmwwr);
                
                                  //금액 반올림, 소수점은 사용안함
                                  var roundVal = Math.round(vToAmount);
                
                                  //품목 별 부대비 공급가액 합산
                                  nItemTotalResult = Number(nItemTotalResult)+Number(roundVal);
                
                                  //품목 별 부대비금액
                                  item.NetwrFees = roundVal.toString();
                                  
                                  //품목 별 세액
                                  var vToAmountTax = (Number(vAmount)/Number(nItemTotal))*Number(nWmwst1);
                                  var roundValTax = Math.round(vToAmountTax);
                                  item.WmwstFees = roundValTax.toString();
                
                                  //품목 세액의 총합
                                  nItemTotalResultTax = Number(nItemTotalResultTax)+Number(roundValTax);
                
                                });
                
                                //공급가액과 품목 공급가액에 차액이 존재하면 1번 품목에 차액 합산
                                if(Number(nRmwwr) !== nItemTotalResult){
                                  var vDif = Number(nRmwwr)-Number(nItemTotalResult);
                                  var vNetwrFees = oBlItem[0].NetwrFees;
                                  var vFirstItemAmount = Number(vNetwrFees)+Number(vDif);
                                  
                                  oBlItem[0].NetwrFees = vFirstItemAmount.toString();
                                }
                
                                aFilter = []
                                aFilter.push(new Filter('ParentUUID', 'EQ', oDocUuid));
                                var oItem = await self._getODataRead(oExModel, '/YI_ASIM0141N', aFilter);
                                console.log(oItem);
                                //품목 데이터 갯수만큼 for문 
                                //품목 데이터를 참조하여 신규 품목 엔트리 생성
                                //생성 과정에서 불필요한 엔트리 속성 값 제거, 금액 분배 로직을 적용하여 새롭게 적용된 금액 매핑
                                var aNewEntries = [];
                                var aRemoveProperties = [
                                'ParentUUID',
                                'LastChangedBy',
                                'LocalLastChangedAt',
                                '__metadata',
                                "Gbno",
                                "to_Head",
                                'Uuid', 
                                'ParentUUID', 
                                'Loekz', 
                                'Lgort', 
                                'Lgortt', 
                                'Blmng', 
                                'Blmpr',
                                'Blpnh',
                                'Blmwr',
                                'Blmns', 
                                'Blmng1',
                                'Blmns1',
                                'Eindt', 
                                'Zdc1_n', 
                                'Zdc2_p', 
                                'Zdc2_n', 
                                'Hsdat', 
                                'Knttp', 
                                'Sakto', 
                                'Anln1', 
                                'Kostl', 
                                'Zebeln', 
                                'Zebelp', 
                                'Chk_iv', 
                                'Modmg_iv', 
                                'Chk_ecc', 
                                'Modmg_ecc', 
                                'Chk_cc', 
                                'Modmg_cc', 
                                'Modpr', 
                                'ItemIndex'];
                
                                oBlItem.forEach(item => {
                                  var newItem = {...item};
                
                                  newItem.Blino = oObject.Blino;
                                  newItem.Bliyr = oObject.Bliyr;
                                  newItem.MengeFees = item.Blmng;
                                  newItem.MeinsFees = item.Blmns;
                                  newItem.WaersFees = oChangeEntites.WaersFees;
                                  newItem.Gbno = oObject.Blino
                                  
                                  aRemoveProperties.forEach(prop => {
                                    delete newItem[prop];
                                  });
                
                                  newItem.ParentUUID = sUuid;
                                  
                                  aNewEntries.push(newItem);
                
                                });
                                console.log('신규 생성되는 품목 정보 =>',aNewEntries)
                                aNewEntries.forEach(newItem => {
                                  oExItemModel.createEntry("/YI_ASIM0140N", {properties: newItem});
                                });
                
                                oExItemModel.submitChanges({
                                  success: async function(oData) {
                                    console.log("Success", oData);
                                  }
                                });
                
                                MessageBox.information(`부대비번호:${oData.__batchResponses[0].__changeResponses[0].data.Feeno}으로 생성되었습니다.`, {
                                  actions: ["확인", sap.m.MessageBox.Action.CANCEL],
                                  styleClass: "sapUiSizeCompact",
                                  onClose: async function(sAction) {
                                      if (sAction === "확인") {
                                          self.getView().setBusy(false);
                                          var oFragmentPath = "asim.view.BL.Fragments.BL01";
                                          var oDialog = sap.ui.getCore().byId('application-IM-MAIN-component---BL01--BL01')
                                          oDialog.setBusy(false);
                                          oDialog.close();
                                      }
                                  }
                                })
                            },
                            error: function(oError) {
                                reject(oError); 
                            }
                        });
                    },
                    error: function(oError) {
                        reject(oError); 
                    }
                });
            });
        });
    
        // Execute all the document creation promises
        Promise.allSettled(aPromises).then(function(aResults) {
            var aSuccessfulCreates = [];
            var aFailedCreates = [];
            
            aResults.forEach(function(oResult) {
                if (oResult.status === "fulfilled" && oResult.value) {
                    aSuccessfulCreates.push(oResult.value);
                } else {
                    aFailedCreates.push(oResult.reason);
                }
            });
            console.log(aSuccessfulCreates,aFailedCreates)
            if (aSuccessfulCreates.length > 0) {
                // Handle successful document creations
                // ...
            }
    
            if (aFailedCreates.length > 0) {
                // Handle failed document creations
                // ...
            }
    
            oDialog.setBusy(false); // Stop the busy indicator
        });
    },
    
    // Utility function to prepare document data by removing unnecessary properties
    prepareDocumentData: function(oPreDocument){
        var aRemoveProperties = ['Zcdno','CreatedAt','CreatedBy','Uuid', 'LastChangedAt', 'LastChangedBy','LocalLastChangedAt','__metadata','Belnr','BelnrFi','BelnrAp','BelnrTr','Feeno'];
        aRemoveProperties.forEach(function(prop) {
            delete oPreDocument[prop];
        });
        return oPreDocument;
    }
    
  });
});

