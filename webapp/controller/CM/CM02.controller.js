sap.ui.define(
  ["sap/ui/core/mvc/Controller", "sap/ui/model/json/JSONModel", "sap/m/MessageBox"],
  function (Controller, JSONModel, MessageBox) {
    "use strict";
    var _ItemData;
    return Controller.extend("asim.controller.CM.CM02", {
      /**
       * 컨트롤러 라이프사이클
       */

      onInit: function () {
        var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
        oRouter.getRoute("CM02").attachMatched(this._onRouteMatched, this);
      },

      _onRouteMatched: function (oEvent) {
        console.log("===================onRounteMatched===============");

        this._setInitialModel();
        this._setViewControlModel();

        var sPath = decodeURIComponent(oEvent.getParameter("arguments").sPath);
        sPath === "new" ? this._newData() : this._bindElement(sPath);
      },

      /**
       * 초기화 및 구성
       */

      _bindElement: function (sPath) {
        var oModelMNA = new JSONModel();
        this.getView().setModel(oModelMNA, "oModelMNA");

        console.log("_bindElement=>sPath===", sPath)
        var oView = this.getView();
        var oSmartForm = this.getView().byId("CODE");
        var oEditTable = this.getView().byId("smarttable");
        var oViewTable = this.getView().byId("smartTable2");

        //조회 테이블만 보이게
        oViewTable.setVisible(true);
        //스마트 폼, 테이블 수정 비활성 
        oSmartForm.setEditable(false);
        oEditTable.setVisible(false);
        //set createMode false
        var oPageModel = this.getView().getModel("listView");
        oPageModel.setProperty("/createMode", false);
        this.getView().setModel(null);
        var oModel = this.getOwnerComponent().getModel("codeManage");
        this.getView().setModel(oModel);

        var oModelMNA = this.getView().getModel("oModelMNA");
        //read _expanded
        oModel.read(sPath, {
          urlParameters: {
            "$expand": "to_0001N"
          },
          success: function (r) {
            console.log(r, "=>to_0001N", r.to_0001N.results
            );
            _ItemData = r.to_0001N.results;
            oModelMNA.setData(_ItemData);
            console.log(`%c TableBindingModel === ` + oModelMNA, "color:#56b6c2", oModelMNA.oData,);
          },
          error: function (e) {
            console.log(e);
          }
        })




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
        // this._setViewStatus("read");

      },

      _setInitialModel: function () {
        var oModel = this.getOwnerComponent().getModel("codeManage");

        this.getView().setModel(oModel);
        this._fetchAndSetEmptyDataStructure();
      },

      _setViewControlModel: function () {
        var oModel = new JSONModel({
          createMode: true,
        });
        this.getView().setModel(oModel, "listView");
      },

      _removeAllEmptyRows: function () {
        var oSmartTable = this.getView().byId("smarttable");
        var oModelMNA = this.getView().getModel("oModelMNA");
        var oData = oModelMNA.getData();

        var newOData = oData.filter(function (row) {
          for (var prop in row) {
            if (row.hasOwnProperty(prop) && row[prop]) {
              return false; // 현재 행에 값이 있는 경우
            }
          }
          return false; // 현재 행이 빈 경우
        });

        oModelMNA.setData(newOData);
      },

      _removeEmptyFirstRow: function () {
        var oSmartTable = this.getView().byId("smarttable");
        var oModelMNA = this.getView().getModel("oModelMNA");
        var oData = oModelMNA.getData();

        // if (oData.length > 0) {
        //   var firstRow = oData[0];
        //   var isEmpty = true;

        //   // 각 속성의 값을 확인하여 비어있는지 판단
        //   for (var prop in firstRow) {
        //     if (firstRow.hasOwnProperty(prop) && firstRow[prop]) {
        //       isEmpty = false;
        //       break;
        //     }
        //   }

        //   // 첫 번째 행이 비어있다면 제거
        //   if (isEmpty) {
        //     oData.splice(0, 1);
        //     oModelMNA.setData(oData);
        //   }
        // }
      },

      _setViewStatus: function (status) {
        // 스마트 폼 가져오기
        var oSmartForm = this.getView().byId("CODE");



        // 스마트 테이블과 내부 테이블 가져오기
        var oEditTable = this.getView().byId("smarttable");
        var oViewTable = this.getView().byId("smartTable2")
        //++조회용 테이블, 편집용 테이블 처리
        oEditTable.setVisible(true);
        oViewTable.setVisible(false)

        var oTable = oEditTable.getTable();

        if (status === "read") {
          // 스마트 폼을 수정 불가능하게 만들기
          oSmartForm.setEditable(false);
          oEditTable.setVisible(false);
          oViewTable.setVisible(true)

          // oViewTable.setTable

        } else if (status === "edit") {
          //소분류 코드만 수정 모드로 전환

        }
      },

      /**
       * 데이터 가져오기 및 설정 관련
       */

      _fetchAndSetEmptyDataStructure: function () {
        var sSet = "/" + "YI_ASIM0001N";
        this.getView()
          .getModel()
          .read(sSet, {
            success: this._handleModelReadSuccess.bind(this),
            error: this._handleModelReadError.bind(this),
          });
      },

      _handleModelReadSuccess: function (oData) {
        var oModelData;

        if (oData.results && oData.results.length > 0) {
          var oEmptyData = this._getEmptyDataStructure(oData.results[0]);
          // var oEmptyData = oData.results[0];
          if (oEmptyData) {
            oModelData = [oEmptyData];
          } else {
            oModelData = [];
          }
        } else {
          oModelData = [];
        }


        this._removeEmptyFirstRow();
      },

      _handleModelReadError: function () {
        sap.m.MessageToast.show("oData fetching failed");
      },

      _getEmptyDataStructure: function (data) {
        var oEmptyData = Object.assign({}, data);
        for (var prop in oEmptyData) {
          if (oEmptyData.hasOwnProperty(prop)) {
            oEmptyData[prop] = "";
          }
        }
        return oEmptyData;
      },

      _newData: function () {
        var oForm = this.getView().byId("CODE");
        var oODataModel = this.getOwnerComponent().getModel("codeManage");
        oForm.setModel(oODataModel);
        var oContext = oODataModel.createEntry("/YI_ASIM0000N", {});
        oForm.setBindingContext(oContext);
      },

      /*
       * 이벤트 처리
       */

      onInitialise: function (oEvent) {
        var oTable = oEvent.getSource().getTable();
        var aColumns = oTable.getColumns();
        aColumns.forEach((column) => {
          var sPath = "oModelMNA>" + column.data("p13nData").columnKey;
          column.getTemplate().getDisplay().bindText(sPath);
          column.getTemplate().getEdit().bindValue(sPath);
        });
        oTable.bindRows("oModelMNA>/");
        oTable.setEditable(false);
      },

      onAddRow: function () {
        var oModel = this.getView().getModel("oModelMNA");

        // oModel의 존재 여부 확인
        if (!oModel) {
          oModel = new sap.ui.model.json.JSONModel([]); // 새로운 JSONModel을 생성
          this.getView().setModel(oModel, "oModelMNA");
        }

        var oData = oModel.getData();

        // 데이터가 없거나 정의되지 않은 경우 빈 배열로 초기화
        if (!oData || !Array.isArray(oData)) {
          oData = [];
        }

        oData.push({});
        oModel.setData(oData);
      },

      onSave: function () {
        var oSaveData = this._prepareSaveData();
        this._checkForValidationErrors(oSaveData);
      },

      onDelete: function () {
        var oSmartTable = this.getView().byId("smarttable");
        var aSelectedIndices = oSmartTable.getTable().getSelectedIndices();

        aSelectedIndices.sort((a, b) => b - a);

        var oModelMNA = this.getView().getModel("oModelMNA");
        var oData = oModelMNA.getData();
        aSelectedIndices.forEach((index) => oData.splice(index, 1));
        oModelMNA.setData(oData);
      },

      onCancel: function () {
        var oConfirmDialog = new sap.m.Dialog({
          title: "취소",
          type: "Message",
          state: "Warning",
          content: new sap.m.Text({
            text: "수정 중인 정보가 저장되지 않았습니다. 그래도 페이지를 떠나시겠습니까?",
          }),
          beginButton: new sap.m.Button({
            text: "확인",
            press: async () => {
              // Set the view to busy mode
              this.getView().setBusy(true);

              this._removeAllEmptyRows();
              this.getOwnerComponent().getRouter().navTo("CM01");

              // Close the dialog and set the view back to non-busy mode
              oConfirmDialog.close();
              this.getView().setBusy(false);
            },
          }),
          endButton: new sap.m.Button({
            text: "취소",
            press: () => oConfirmDialog.close(),
          }),
          afterClose: () => oConfirmDialog.destroy(),
        });
        oConfirmDialog.open();
      },

      onToggleEdit: function () {
        var oPageModel = this.getView().getModel("listView");
        oPageModel.setProperty("/createMode", true);
        this._setViewStatus("edit");
        this.getView().byId("smarttable").setEditable(true);
        this._changeViewMode("edit");
      },

      /**
       * 유효성 검사 및 오류 처리
       */

      _checkForValidationErrors: async function (oSaveData) {
        var oSmartForm = this.getView().byId("CODE");
        var oSmartTable = this.getView().byId("smarttable");
        var oTable = oSmartTable.getTable();
        var oModelMNA = this.getView().getModel("oModelMNA");
        var oData = oModelMNA ? oModelMNA.getData() || [] : [];
        var aErrors = [];
        var bErrorFound = false;

        bErrorFound = await this._checkForValidationSmartForm(oSmartForm);

        this._resetValueStates(oTable);

        oData.forEach((oRow, rowIndex) => {
          var aRowErrors = this._checkForValidationErrorsInRow(oRow);
          if (aRowErrors && aRowErrors.length > 0) {
            aErrors.push(
              "Row " + (rowIndex + 1) + ": " + aRowErrors.join(", ")
            );
            this._markErrorsInRow(oTable, rowIndex, aRowErrors);
            bErrorFound = true;
          }
        });

        // If there were errors, show them
        if (bErrorFound) {
          sap.m.MessageToast.show(aErrors.join("\n"));
        } else {
          this._saveConfirm(oSaveData);
        }
      },

      _resetValueStates: function (oTable) {
        oTable.getRows().forEach((row) => {
          row.getCells().forEach((cell) => {
            var oInput = cell.getAggregation("edit");
            if (oInput && oInput instanceof sap.m.Input) {
              oInput.setValueState("None");
            }
          });
        });
      },

      _markErrorsInRow: function (oTable, rowIndex, aRowErrors) {
        aRowErrors.forEach((field) => {
          oTable
            .getRows()
          [rowIndex].getCells()
            .forEach((cell) => {
              var oInput = cell.getAggregation("edit");
              if (oInput && oInput instanceof sap.m.Input) {
                var bindingPath =
                  oInput.getBindingInfo("value") &&
                  oInput.getBindingInfo("value").binding &&
                  oInput.getBindingInfo("value").binding.sPath;
                if (bindingPath === field) {
                  oInput.setValueState("Error");
                }
              }
            });
        });
      },

      _checkForValidationSmartForm: async function (oSmartForm) {
        try {
          const result = await oSmartForm.check();

          // 오류가 없을 경우 result 배열이 비어있을 것입니다.
          if (result && result.length === 0) {
            return false;
          } else {
            return true;
          }
        } catch (error) {
          console.error("Error checking smart form validation:", error);
          return true;
        }
      },

      _onFormValidationError: function () {
        return true;
      },

      _checkForValidationErrorsInRow: function (oRow) {
        var aErrors = [];
        var aMandatoryFields = ["Zcdno", "Ztext"];
        aMandatoryFields.forEach((field) => {
          if (!oRow[field]) {
            aErrors.push(field);
          }
        });
        return aErrors;
      },

      /**
       * 데이터 저장
       */

      _prepareSaveData: function () {
        var oODataModel = this.getOwnerComponent().getModel("codeManage");
        var oPendingChanges = oODataModel.getPendingChanges();
        var sMainKey = Object.keys(oPendingChanges)[0];
        // var oSaveData = oPendingChanges[sMainKey];

        //이미 존재하는 데이터에 하위 데이터를 추가하는 경우 oPendingChanges는 존재하지 않습니다.
        //대신 현재 뷰에 바인딩된 모댈의 uuid 키값을 사용합니다.
        // if (!oSaveData) {
        // oSaveData = this.getView().getModel("oModelMNA").getData();
        var oSaveData = this.getView().getBindingContext().getObject();
        // }

        // 데이터 가져오기 전에 모델 및 데이터의 존재 여부 확인
        var oSmartTableModel = this.getView()
          .byId("smarttable")
          .getModel("oModelMNA");
        var oSmartTableData = [];
        if (oSmartTableModel) {
          oSmartTableData = oSmartTableModel.getData() || [];
        }
        this.oHeaderData = this.getView().getBindingContext().getObject();
        oSaveData.to_0001N = oSmartTableData;

        // 여기서 각 항목의 Zcode를 oSaveData.Zcode로 설정합니다.
        oSaveData.to_0001N.forEach((item) => {
          item.Zcode = oSaveData.Zcode;
        });

        var attributesToRemove = [
          "Parentuuid",
          "Delete_mc",
          "Update_mc",
          "to_0000N",
          "__metadata",
        ];
        oSaveData.to_0001N.forEach((item) => {
          attributesToRemove.forEach((attr) => delete item[attr]);
        });

        //만약 신규 생성이 아닌 기존 데이터를 수정하는 경우에는 update function을 호출합니다.
        if (oSaveData.Uuid) {
          oSaveData.Update_mc = true;
        }

        return oSaveData;
      },

      _saveConfirm: function (oSaveData) {
        var oConfirmDialog = new sap.m.Dialog({
          title: "Save",
          type: "Message",
          content: new sap.m.Text({
            text: "저장하시겠습니까?",
          }),
          beginButton: new sap.m.Button({
            text: "확인",
            press: () => {
              // Set the view to busy mode
              this.getView().setBusy(true);

              this._sendDataToBackend(oSaveData);
              // Close the dialog and set the view back to non-busy mode
              oConfirmDialog.close();
              this.getView().setBusy(false);
              this._setViewStatus("read");
            },
          }),
          endButton: new sap.m.Button({
            text: "취소",
            press: () => oConfirmDialog.close(),
          }),
          afterClose: () => oConfirmDialog.destroy(),
        });
        oConfirmDialog.open();
      },

      _sendDataToBackend: function (Data) {
        return new Promise((resolve, reject) => {
          var oODataModel = this.getOwnerComponent().getModel("codeManage");
          var _this = this;
          // 첫 번째 요청: 헤더 업데이트
          // var mParameters = {
          //     groupId: "batchGroupId",  // 임의로 정한 그룹 ID
          //     changeSetId: "changeSetId"  // 임의로 정한 changeset ID
          // };

          // oODataModel.setDeferredGroups(["batchGroupId"]);
          oODataModel.submitChanges(
            {
              success: function (e) {
                console.log("-----SubmitChange is Success-----", e);
                this._changeViewMode("read");
              },
              error: function (e) {
                console.log(e)
              }
            }
          );

          // 다중 아이템 생성 요청을 changeset에 추가
          Data.to_0001N.forEach((itemData) => {
            let sGuid = itemData.Uuid;
            let sPath = "/YI_ASIM0001N(Parentuuid=guid'" + this.oHeaderData.Uuid + "',Uuid=guid'" + sGuid + "')";

            // 상태 확인
            // let oExistingItem = oODataModel.getContext(sPath);

            if (sGuid !== undefined) { // 이미 존재하는 아이템 업데이트
              oODataModel.update(sPath, itemData, {

                success: function (e) {
                  console.log("-----Update is Success-----", e);
                },
                error: function (e) {
                  console.log(e);
                }
              });
            } else { // 새로운 아이템 생성
              oODataModel.create(
                "/YI_ASIM0000N(Uuid=guid'" + this.oHeaderData.Uuid + "')/to_0001N",
                itemData,
                {
                  success: function (e) {
                    console.log("-----Create is Success-----", e);
                  },
                  error: function (e) {
                    console.log(e);
                  }
                }
              );
            }
          });


        });
      },

      onPressDelete: function (oEvent) {
        this.getView().setBusy(true);
        var oTable = this.getView().byId("innerTable");
        var oViewTable = this.getView().byId("innerTable2");
        var oModel = this.getView().getModel("codeManage");
        var self = this;

        //수정모드 테이블에서 삭제할 데이터를 선택
        var aSelectedRows = oTable.getSelectedIndices();

        // 선택한 행이 없으면 종료
        if (aSelectedRows.length === 0) {
          this.getView().setBusy(false);
          return;
        }

        MessageBox.confirm("선택한 행을 삭제하시겠습니까?", {
          title: "삭제",
          actions: [sap.m.MessageBox.Action.YES, sap.m.MessageBox.Action.NO],
          onClose: function (oAction) {
            if (oAction === sap.m.MessageBox.Action.YES) {
              var fnDeleteRow = function (iIndex) {
                  var oPath;
                  var oLocalPath = oTable.getContextByIndex(iIndex).getPath();
                  
                  // 예외 처리 추가
                  try {
                      oPath = oViewTable.getContextByIndex(iIndex).getPath();
                  } catch (error) {
                      console.error("Error getting oPath: ", error);
                  }
          
                  var oObject = oModel.getProperty(oLocalPath);
          
                  // 선택한 행의 데이터가 빈 값인 경우
                  if (!oObject) {
                      self.onDelete();
                      return;
                  }
          
                  var oKey = oObject.Uuid;
          
                  if (oPath) {
                      oModel.remove(oPath, {
                          success: function () {
                              sap.m.MessageToast.show("Data deleted for key: " + oKey);
                              self.onDelete();
                          },
                          error: function () {
                              sap.m.MessageToast.show("Data deletion failed for key: " + oKey);
                          }
                      });
                  }
              };
          
              for (var i = 0; i < aSelectedRows.length; i++) {
                  fnDeleteRow(aSelectedRows[i]);
              }
          
              oModel.refresh();
          
            } else {
              sap.m.MessageToast.show("Delete cancelled");
            }
            self.getView().setBusy(false); // 모든 작업 완료 후 Busy 상태 해제
          }
        });
      },


      _changeViewMode: function (status) {
        this.getView().setBusy(true);
        var oView = this.getView();
        var oSmartForm = oView.byId("CODE");
        var oPageController = oView.byId("ObjectPageLayout")
        if (status === "read") {
          oPageController.setShowFooter(false)
        } else if (status === "edit") {
          oPageController.setShowFooter(true)
        };
        oSmartForm.setEditable(false);
        this.getView().setBusy(false);

      },

    });
  }
);
