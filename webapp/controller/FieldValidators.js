sap.ui.define(
    [
        "sap/ui/core/format/NumberFormat",
        "sap/ui/model/Filter",
        "sap/ui/model/odata/v2/ODataModel",
        "sap/m/MessageBox"

    ], function (NumberFormat,Filter,ODataModel,MessageBox) {
        "use strict";

        function readData(context, sValueHelpValueKey) {
            return new Promise((resolve, reject) => {
                context.oForm.setBusy(true);
                context.oModel.read("/" + sValueHelpValueKey, {
                    success: resolve,
                    error: reject
                });
            });
        }

      
        function readService(service, entity, filters) {
            return new Promise((resolve, reject) => {
                service.read(entity, {
                    filters: filters,
                    success: function (response) {
                        resolve(response.results);
                    },
                    error: function (error) {
                        reject(error);
                    }
                });
            });
        }
    

        function checkDuplicate(context, sViewUpperParam) {
            return new Promise((resolve, reject) => {

                var oFilterByValue = new sap.ui.model.Filter(context.oFieldKey, sap.ui.model.FilterOperator.NE, context.vOriginalValue);

                context.oForm.setBusy(true);
                context.oModel.read("/" + sViewUpperParam, {
                    filters: [oFilterByValue],
                    success: function (oData1) {
                        // 첫 번째 필터의 결과를 기반으로 두 번째 필터로 조회 시작
                        // var oFilterByValue2 = new sap.ui.model.Filter(context.oFieldKey, sap.ui.model.FilterOperator.EQ, context.sValueHelpValue);
                        var oFilterByValue2 = []
                        oFilterByValue2.push(new sap.ui.model.Filter(context.oFieldKey, sap.ui.model.FilterOperator.EQ, context.sValueHelpValue));
                        oFilterByValue2.push(new sap.ui.model.Filter('Loekz', 'EQ', ''));
                        context.oModel.read("/" + sViewUpperParam, {
                            // filters: [oFilterByValue2],
                            filters: oFilterByValue2,
                            success: function (oData2) {
                                // 여기서 oData2의 응답을 기반으로 중복을 판단합니다.
                                if (context.vOriginalValue !== context.sValueHelpValue && oData2 && 
                                    oData2 && 
                                    ((Array.isArray(oData2.results) && oData2.results.length > 0) || 
                                     (!Array.isArray(oData2.results) && oData2)))  {  // 중복된 값이 있을 경우
                                    reject();
                                } else {
                                    resolve();
                                }
                            },
                            error: function () {
                                // DB 조회에서 오류가 발생했을 때 중복이 없다고 간주합니다.
                                resolve();
                            }
                        });
                    },
                    error: function () {
                        // 첫 번째 필터에서 DB 조회에서 오류가 발생했을 때 중복이 없다고 간주합니다.
                        resolve();
                    }
                });
            });
        }
        function processData(context, oData) {
            // 공통 처리 로직
            context.oForm.setBusy(false);
            context.oSmartField.setValueState("None");
            context.oSmartField.setValueStateText(null);
            return context;
        }

        function processError(context, sFieldName) {
            const oView = sap.ui.getCore().byId(context.oSmartField.getId()).getParent();
            const oBundle = oView.getModel("i18n").getResourceBundle();
            const sErrorText = oBundle.getText("invalidField", [sFieldName]);

            context.oSmartField.setValueState("Error");
            context.oSmartField.setValueStateText(sErrorText);
            // context.oSmartField.setValue("");
            context.oForm.setBusy(false);
            console.error(sErrorText);
        }

        function processDuplicateError(context, sFieldName) {
            const oView = sap.ui.getCore().byId(context.oSmartField.getId()).getParent();
            const oBundle = oView.getModel("i18n").getResourceBundle();
            const sDuplicateText = oBundle.getText("duplicateField", [sFieldName, context.sValueHelpValue]);

            context.oSmartField.setValueState("Error");
            context.oSmartField.setValueStateText(sDuplicateText);
            // context.oSmartField.setValue("");
            context.oForm.setBusy(false);
            console.error(sDuplicateText);
        }

        function processNumberNegative(context, sFieldName) {
            const oView = sap.ui.getCore().byId(context.oSmartField.getId()).getParent();
            const oBundle = oView.getModel("i18n").getResourceBundle();
            const sErrorText = oBundle.getText("negativeOrZeroField", [sFieldName]);

            context.oSmartField.setValueState("Error");
            context.oSmartField.setValueStateText(sErrorText);
            context.oForm.setBusy(false);
            console.error(sErrorText);
        }

        function processMaxError(context, sFieldName, mxmmQntty) {
            const oView = sap.ui.getCore().byId(context.oSmartField.getId()).getParent();
            const oBundle = oView.getModel("i18n").getResourceBundle();
            const sErrorText = oBundle.getText("maxQuantityOver", [sFieldName, mxmmQntty]);

            context.oSmartField.setValueState("Error");
            context.oSmartField.setValueStateText(sErrorText);
            context.oForm.setBusy(false);
            console.error(sErrorText);
        }


        function processNaNerror(context, sFieldName) {
            const oView = sap.ui.getCore().byId(context.oSmartField.getId()).getParent();
            const oBundle = oView.getModel("i18n").getResourceBundle();
            const sErrorText = oBundle.getText("NaNfield", [sFieldName]);

            context.oSmartField.setValueState("Error");
            context.oSmartField.setValueStateText(sErrorText);
            context.oForm.setBusy(false);
            console.error(sErrorText);
        }

        function processWeightUnitError(context, sValueHelpValueKey) {
            var oMatnr = context.oItemData.getData()[context.iRowIndex].Matnr
            var oFilter1 = new sap.ui.model.Filter('Matnr', sap.ui.model.FilterOperator.EQ, oMatnr);
            var oFilter2 = new sap.ui.model.Filter('Meins', sap.ui.model.FilterOperator.EQ, context.sValueHelpValue);

            var oCombinedFilter = new sap.ui.model.Filter({
                filters: [oFilter1, oFilter2],
                and: true
            });

                return new Promise((resolve, reject) => {
                    context.oForm.setBusy(true);
                    context.oModel.read("/" + sValueHelpValueKey, {
                        filters: [oCombinedFilter],
                                success: resolve,
                                error: reject
                    });
                });
        }

        const oCurrencyFormat = NumberFormat.getCurrencyInstance({
            currencyCode: true,
            maxFractionDigits: 2, // 최대 2자리 소수점
            groupingEnabled: true, // 천 단위 구분자 사용
            groupingSeparator: ",", // 천 단위 구분자
            decimalSeparator: "." // 소수점 구분자
        });

        const oNumberFormat = NumberFormat.getFloatInstance({
            maxFractionDigits: 2, // 최대 2자리 소수점
            groupingEnabled: false // 천 단위 구분자 사용하지 않음
        });

        function convertDateToODataFormat(sDate, sPattern) {
            // UI5 날짜 포맷 인스턴스를 생성합니다.
            var oUI5DateFormat = sap.ui.core.format.DateFormat.getDateInstance({pattern: sPattern});
            // 날짜 객체를 파싱합니다.
            var oDate = oUI5DateFormat.parse(sDate);
            
            if (!oDate) {
                console.error("날짜 변환에 실패했습니다: ", sDate, sPattern);
                return null;
            }
        
            // ISO 형식의 문자열로 변환합니다. UTC를 사용하여 시간대 영향을 배제합니다.
            var oODataDateFormat = sap.ui.core.format.DateFormat.getInstance({
                pattern: "yyyy-MM-ddT00:00:00"
            });
            return oODataDateFormat.format(oDate);
        }
        
        // 패턴별로 날짜 변환을 테스트합니다.
        this.aDatePatterns = [
            "dd.MM.yyyy", "MM/dd/yyyy", "MM-dd-yyyy",
            "yyyy.MM.dd", "yyyy/MM/dd", "yyyy-MM-dd",
            "GYMMDD", "yyyyMMdd", "ddMMyyyy"
        ];

        async function calcuateMaxQuantiy(context, pService, pKey, pText ){
            
            var codeService = context.this.getOwnerComponent().getModel('codeManage'),
            rootService = context.this.getOwnerComponent().getModel(pService.root),
            targetService = context.this.getOwnerComponent().getModel(pService.target);
            
            var rootArray,
            targetArray,
            codeFilter = [],
            keyFilter = [],
            readQueue = [];
            
            var changeData = context.oItemData.oData[context.iRowIndex],
            rootKey = changeData[pKey.root],
            targetKey = changeData[pKey.target];
            
            var inputData = parseFloat(context.sValueHelpValue)

            codeFilter.push(new Filter("Zcode", 'EQ' , pKey.code),
                            new Filter("Zcdno", 'EQ', pKey.cdno));
            
            keyFilter.push(new Filter(pKey.root, 'EQ', rootKey),
                           new Filter(pKey.target, 'EQ', targetKey),
                           new Filter('Loekz', 'NE', 'X'));

            context.this.getView().setBusy(true);

            var readQueue = [];

            readQueue.push(readService(codeService, '/YI_ASIM0001N', codeFilter));
            readQueue.push(readService(rootService, pService.rootEntity, keyFilter));
            readQueue.push(readService(targetService, pService.targetEntity, keyFilter));
            
            $.when.apply($, readQueue).done(function (codeResponse, rootResponse, targetResponse) {
            
                var mxmldPrcnt = parseFloat(codeResponse[0].Zvalu2);
                var oRootData = rootResponse[0];
                var mxmQntty = parseFloat(oRootData[pKey.rootQty]) * mxmldPrcnt / 100;
                
                if (targetResponse.length > 0) {
                    var dcmntCrtd = targetResponse.reduce(function (accumulator, item) {
                        // 현재 수정 중인 문서와 같은 UUID를 가진 항목을 건너뜁니다.
                        if (item.Uuid === changeData.Uuid) {
                            return accumulator;
                        }
                
                        var existData = accumulator.find(function (accItem) {
                            return accItem[pKey.target] === item[pKey.target];
                        });
                
                        var targetQty = parseFloat(item[pKey.targetQty]);
                        if (existData) {
                            existData[pKey.targetQty] += targetQty;
                        } else {
                            var newObj = {};
                            newObj[pKey.target] = item[pKey.target];
                            newObj[pKey.targetQty] = targetQty;
                            accumulator.push(newObj);
                        }
                
                        return accumulator;
                    }, []);
                    
                    if (dcmntCrtd.length > 0) {
                        var crtdQty = parseFloat(dcmntCrtd[0][pKey.targetQty]);
                        if (inputData + crtdQty > mxmQntty) {
                            processMaxError(context, pText, (mxmQntty - crtdQty).toFixed(2));
                            return;
                        }
                    }
                } 

                if (inputData > mxmQntty) {
                    processMaxError(context, pText, mxmQntty.toFixed(2));
                } else {
                    processData(context);
                }
                context.this.getView().setBusy(false);
            }).fail(function () {
                console.error(pText + "예외 오류 발생");
                context.this.getView().setBusy(false);
            });
        }

   

        return {

            //---------------------------------------------------------------------------------------------
            // 발주정보
            //---------------------------------------------------------------------------------------------
            LIFNR: {
                validate: async function (context, sValueHelpValueKey) {
                    try {
                        const oData = await readData(context, sValueHelpValueKey);
                        if (context.sEditMode === "create") {
                            const idsToCurrencyUpdate = ["BJIF--Netwr-sfDisp", "GSIF--Opamt-sfEdit", "BBIF--Bbamt-sfEdit"];
                            idsToCurrencyUpdate.forEach(id => {
                                sap.ui.getCore().byId(id).setProperty('value', oData.PurchaseOrderCurrency);
                                context.oCurrency = oData.PurchaseOrderCurrency;
                                context.oItemData.getData().forEach(item => {
                                    item.Waers = oData.PurchaseOrderCurrency;
                                    context.oItemData.refresh();
                                });
                            });
                        } else {
                            const idsToCurrencyUpdate = ["BJIF--Netwr-sfDisp", "GSIF--Opamt-sfEdit", "BBIF--Bbamt-sfEdit"];
                            idsToCurrencyUpdate.forEach(id => {
                                sap.ui.getCore().byId(id).setProperty('value', oData.PurchaseOrderCurrency);
                                context.oCurrency = oData.PurchaseOrderCurrency;
                                context.oItemData.getData().forEach(item => {
                                    item.Waers = oData.PurchaseOrderCurrency;
                                    context.oItemData.refresh();
                                });
                            });
                        }

                        const idsToAssociateUpdate = {
                            "BJIF--Ekgrp": oData.Ekgrp,
                            "BJIF--Ekorg": oData.Ekorg,
                            "BJIF--Inco1": oData.Inco1,
                            "BJIF--Inco2": oData.Inco2,
                            "BJIF--Zterm": oData.Zterm,
                        };

                        Object.keys(idsToAssociateUpdate).forEach(id => {
                            const control = sap.ui.getCore().byId(id);
                            if (!control.getValue()) {
                                control.setProperty('value', idsToAssociateUpdate[id]);
                                // control.getParent().getParent().getParent().getParent().check();
                            }
                        });

                        processData(context, oData);
                    } catch (error) {
                        processError(context, "공급업체");
                    }

                    return context;
                }
            },
            BUKRS: {
                validate: async function (context, sValueHelpValueKey) {
                    //대문자로 변경 후 검색
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "회사코드");
                    }
                }
            },
            EKORG: {
                validate: async function (context, sValueHelpValueKey) {
                    //대문자로 변경 후 검색
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "구매조직");
                    }
                }
            },
            EKGRP: {
                validate: async function (context, sValueHelpValueKey) {
                    //대문자로 변경 후 검색
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "구매그룹");
                    }
                }
            },
            ZTERM: {
                validate: async function (context, sValueHelpValueKey) {
                    //대문자로 변경 후 검색
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "지급조건");
                    }
                }
            },
            INCO1: {
                validate: async function (context, sValueHelpValueKey) {
                    //대문자로 변경 후 검색
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "인도조건");
                    }
                }
            },

            //---------------------------------------------------------------------------------------------
            // 수입정보
            //---------------------------------------------------------------------------------------------

            CONT1: {
                validate: async function (context, sValueHelpValueKey) {
                    try {
                        await checkDuplicate(context, sValueHelpValueKey);
                        processData(context, {});
                    } catch (error) {
                        processDuplicateError(context, "계약번호1 ");
                    }
                }
            },
            OPNUM: {
                validate: async function (context, sValueHelpValueKey) {
                    try {
                        await checkDuplicate(context, sValueHelpValueKey);
                        processData(context, {});
                    } catch (error) {
                        processDuplicateError(context, "L/C번호 ");
                    }
                }
            },
            LIFRE: {
                validate: async function (context, sValueHelpValueKey) {
                    //대문자로 변경 후 검색
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "공급처");
                    }
                }
            },
            COLIF: {
                validate: async function (context, sValueHelpValueKey) {
                    //대문자로 변경 후 검색
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "실계약처");
                    }
                }
            },
            ZCDNO3: {
                validate: async function (context, sValueHelpValueKey) {
                    // 신라SG 수정 사항 2025.08.12 
                    //대문자로 변경 후 검색
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "선적지");
                    }
                }
            },
            ZCDNO1: {
                validate: async function (context, sValueHelpValueKey) {
                    //대문자로 변경 후 검색
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "도착지");
                    }
                }
            },
            ZCDNO2: {
                validate: async function (context, sValueHelpValueKey) {
                    // 신라SG 수정 사항 2025.08.12 
                    //대문자로 변경 후 검색
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "운송수단");
                    }
                }
            },
            ZCDNO4: {
                validate: async function (context, sValueHelpValueKey) {
                    //대문자로 변경 후 검색
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "운송형태");
                    }
                }
            },
            FILIF: {
                validate: async function (context, sValueHelpValueKey) {
                    //대문자로 변경 후 검색
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "파이낸스");
                    }
                }
            },
            CONRT: {
                validate: async function (context, sValueHelpValueKey) {
                    //대문자로 변경 후 검색
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "계약유형");
                    }
                }
            },

            //---------------------------------------------------------------------------------------------
            // 개설정보
            //---------------------------------------------------------------------------------------------
            PTERM: {
                validate: async function (context, sValueHelpValueKey) {
                    //대문자로 변경 후 검색
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "결제조건");
                    }
                }
            },
            OPBNK: {
                validate: async function (context, sValueHelpValueKey) {
                    //대문자로 변경 후 검색
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "개설은행");
                    }
                }
            },
            OPLIF: {
                validate: async function (context, sValueHelpValueKey) {
                    //대문자로 변경 후 검색
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "오픈처");
                    }
                }
            },
            //---------------------------------------------------------------------------------------------
            // 부보정보
            //---------------------------------------------------------------------------------------------
            BBLIF: {
                validate: async function (context, sValueHelpValueKey) {
                    // 신라SG 수정 사항 2025.08.12 
                    //대문자로 변경 후 검색
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "보험회사");
                    }
                }
            },
            BBGB: {
                validate: async function (context, sValueHelpValueKey) {
                    //대문자로 변경 후 검색
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "보험조건");
                    }
                }
            },
            //---------------------------------------------------------------------------------------------
            // B/L 정보
            //---------------------------------------------------------------------------------------------
            //B/L번호
            BLENO : {
                validate : async function (context, sValueHelpValueKey) {
                    try {
                        await checkDuplicate(context, sValueHelpValueKey);
                        processData(context, {});
                    } catch (error) {
                        processDuplicateError(context, "B/L번호 ");
                    }
                }
            },
            //모선번호
            MOSNO : {
                validate : async function (context, sValueHelpValueKey) {
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "모선번호");
                    }
                }
            },
            //---------------------------------------------------------------------------------------------
            // I/V 정보
            //---------------------------------------------------------------------------------------------
            //지급처
            IVLIF : {
                validate : async function (context, sValueHelpValueKey) {
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "지급처");
                    }
                }
            },
            //지급조건
            IVERM : {
                validate : async function (context, sValueHelpValueKey) {
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "지급조건");
                    }
                }
            },
             //지급방법
            ZLSCH : {
                validate : async function (context, sValueHelpValueKey) {
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "지급방법");
                    }
                }
            },
            //세금코드
            MWSKZ : {
                validate : async function (context, sValueHelpValueKey) {
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "세금코드");
                    }
                }

            },
            //환율
            KURSF : {
                validate : async function (context, sValueHelpValueKey) {
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "" || context.sValueHelpValue === '0') {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "환율");
                    }
                }

            },

            //---------------------------------------------------------------------------------------------
            // 통관예정정보
            //---------------------------------------------------------------------------------------------
            //보세창고
            CCLGORT : {
                // 신라SG 수정 사항 2025.08.12 
                validate : async function (context, sValueHelpValueKey) {
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "보세창고");
                    }
                }

            },

            //---------------------------------------------------------------------------------------------
            // 통관정보
            //---------------------------------------------------------------------------------------------
             //세관
             CCLIF : {
                validate : async function (context, sValueHelpValueKey) {
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "세관");
                    }
                }

            },
            //신고자
            CCPER : {
                validate : async function (context, sValueHelpValueKey) {
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "신고자");
                    }
                }

            },
            //환적모선
            CCMOS : {
                validate : async function (context, sValueHelpValueKey) {
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "환적모선");
                    }
                }

            },

            //---------------------------------------------------------------------------------------------
            // 부대비정보
            //---------------------------------------------------------------------------------------------
            //송장발행처
            LIFREFEES: {
                validate: async function (context, sValueHelpValueKey) {
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "송장발행처");
                    }
                    try {
                        const oData = await readData(context, sValueHelpValueKey);
                        const idsToCurrencyUpdate = ["BDIF--IvamtFees-sfDisp"];
                        if (context.sEditMode === "create") { //IvamtFees
                            context.oCurrency = oData.PurchaseOrderCurrency;
                            context.oItemData.getData().forEach(item => {
                                item.WaersFees = context.oCurrency
                                context.oItemData.refresh();
                            });
                        } else {
                            context.oCurrency = oData.PurchaseOrderCurrency;
                            context.oItemData.getData().forEach(item => {
                                item.WaersFees = context.oCurrency
                                context.oItemData.refresh();
                            });
                        }

                        const idsToAssociateUpdate = {
                            "BJIF--Ekgrp": oData.Ekgrp,
                            "BJIF--Ekorg": oData.Ekorg,
                            "BJIF--Inco1": oData.Inco1,
                            "BJIF--Inco2": oData.Inco2,
                            "BJIF--Zterm": oData.Zterm,
                        };

                        Object.keys(idsToAssociateUpdate).forEach(id => {
                            const control = sap.ui.getCore().byId(id);
                            if (!control.getValue()) {
                                control.setProperty('value', idsToAssociateUpdate[id]);
                                // control.getParent().getParent().getParent().getParent().check();
                            }
                        });

                        processData(context, oData);
                    } catch (error) {
                        processError(context, "송장발행처");
                    }

                    return context;
                }

            },
            //지급방법
            ZCDNO : {
                validate : async function (context, sValueHelpValueKey) {
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "부대비항목");
                    }

                    //동일한 참조 문서 지급방법 중복 체크
                    var oObject = context.self.getView().getBindingContext().getObject();
                    var sKey = context.sValueHelpValue; 
                    var sPath = context.self.getView().getBindingContext().sPath.split('/',2)[1]
                    var mChangedEntities = context.self.getView().getModel().mChangedEntities[sPath]
                    var currentModel = context.self.getView().getModel();
                    
                    var filters = [new sap.ui.model.Filter('Gbno',sap.ui.model.FilterOperator.EQ, oObject.Gbno)];
                    
                    // GUID 형식 체크 및 필터 추가
                    var guidPattern = /YI_ASIM0130N\(guid'([^']+)'\)/;
                    var guidMatch = sPath.match(guidPattern);
                    if (guidMatch && guidMatch[1]) {
                        var guid = guidMatch[1];
                        filters.push(new sap.ui.model.Filter('Uuid', sap.ui.model.FilterOperator.NE, guid));
                    }
                    
                    var currentData = await readService(currentModel, '/YI_ASIM0130N', filters);
                    // 신라SG 부대비 유형 중복 체크 비활성화 2025.09.18
                    if(currentData.length > 0){
                        var errCheck = false;
                        // var hasMatchingZcdno = currentData.some(function(item) {
                        //     return item.Zcdno === sKey;
                        // });
                        // if (hasMatchingZcdno) {
                        //     var errCheck = true;
                        //     processDuplicateError(context, '부대비항목');
                        // } else {
                        //     var errCheck = false;
                        //     processData(context);

                        // }
                    }
                    if(!errCheck){

                        //선급전환 연동 여부에 따른 분기처리 
                        var codeServiceModel = context.self.getOwnerComponent().getModel('codeManage');
                        var codeFilters = []
                        codeFilters.push(new Filter('Zcode', 'EQ', 'E02.ZCDNO'));
                        codeFilters.push(new Filter('Zcdno', 'EQ', oObject.Zcdno));
                        
                        var currentCode = await readService(codeServiceModel, '/YI_ASIM0001N', codeFilters);
                        
                        //조건에 부합하는 코드 정보 확인 (단건)
                        if(currentCode.length === 1){
                            console.log(currentCode[0]);
                            //해당 코드 선급지시자 유무 체크
                            if(currentCode[0].Zvalu4 === 'S' && currentCode[0].Zvalu5){
                                var preDocCode = currentCode[0].Zvalu5;
                                if(preDocCode){
                                    codeFilters = []
                                    codeFilters.push(new Filter('Zcdno', 'EQ', preDocCode));
                                    codeFilters.push(new Filter('Reqmu', 'EQ', oObject.Reqmu));
                                    codeFilters.push(new Filter('Loekz', 'EQ', ''));

                                    var aPreDocument = await readService(currentModel, '/YI_ASIM0130N', codeFilters);
                                    //결과는 1건 or 0건
                                    console.log(aPreDocument);
                                    if(aPreDocument.length === 1){
                                        MessageBox.confirm('선급문서가 존재합니다. 부대비 정보를 업데이트 하시겠습니까?', {
                                            actions: ["확인", sap.m.MessageBox.Action.CANCEL],
                                            styleClass: "sapUiSizeCompact",
                                            onClose: async function(sAction) {
                                                if (sAction === "확인") {
                                                    //화면 관리 DB에서 부대비 필드 정보 가져옴
                                                    var oViewModel = context.self.getOwnerComponent().getModel('viewManage')
                                                    codeFilters = [];
                                                    codeFilters.push(new Filter('Progid', 'EQ', 'EX01'));
                                                    codeFilters.push(new Filter('Viewid', 'EQ', 'BDIF'));

                                                    var aViewInfo = await readService(oViewModel, '/YI_ASIM0000C', codeFilters);
                                                    var FieldCre = aViewInfo[0].Fieldcre
                                                    var aExFields = FieldCre.split('|');
                                                    var aRemoveProperties = ['Zcdno']
                                                    aExFields.filter(function(field) {
                                                        return aRemoveProperties.indexOf(field) === -1;
                                                    });
                                                    
                                                    aExFields.forEach(function(key) {
                                                        if (aPreDocument[0].hasOwnProperty(key)) {         
                                                            mChangedEntities[key] = aPreDocument[0][key];
                                                            
                                                        }
                                                    });
                                                    var oToday = new Date();
                                                    mChangedEntities['Zcdno'] = oObject.Zcdno;
                                                    mChangedEntities['BudatFees'] = oToday;
                                                    mChangedEntities['Zfbdt'] = oToday;
                                                    mChangedEntities['Fbedt'] = oToday;
                                                    context.self.getView().getModel().refresh();
                                                }
                                            }
                                        });
                                    } else {
                                        MessageBox.error('선급문서가 존재하지 않습니다.')
                                        processError(context, "부대비항목");
                                    }
                                }
                           
                            }   
                            //신라 SG 부대비 항목 의제매입세인 경우 헤더 화폐단위 KRW 고정 처리  2025.09.09
                            //     else if (currentCode[0].Zvalu1 === '14800000' && currentCode[0].Zvalu2 === 'D' && currentCode[0].Zvalu3 === 'S' && currentCode[0].Zvalu6 === 'VL')
                            // { 
                            //     const oData = await readData(context, sValueHelpValueKey);
                                
                            //     // 의제매입세로 변경하기 전 원래 화폐단위 저장
                            //     const idsToCurrencyUpdate = ["BJIF--Netwr-sfDisp"];
                            //     idsToCurrencyUpdate.forEach(id => {
                            //         const currencyField = sap.ui.getCore().byId(id);
                            //         if (currencyField && !context.self._originalCurrency) {
                            //             context.self._originalCurrency = currencyField.getProperty('value');
                            //         }
                            //     });
                                
                            //     if (context.sEditMode === "create") {
                            //         idsToCurrencyUpdate.forEach(id => {
                            //             sap.ui.getCore().byId(id).setProperty('value', 'KRW');
                            //         });
                            //     } else {
                            //         idsToCurrencyUpdate.forEach(id => {
                            //             sap.ui.getCore().byId(id).setProperty('value', 'KRW');
                            //         });
                            //     }
                            //     processData(context, oData);
                            // }
                            // else {
                            //     // 의제매입세가 아닌 다른 항목으로 변경하는 경우 화폐단위 원복
                            //     const oData = await readData(context, sValueHelpValueKey);
                                
                            //     if (context.self._originalCurrency) {
                            //         const idsToCurrencyRestore = ["BJIF--Netwr-sfDisp"];
                            //         idsToCurrencyRestore.forEach(id => {
                            //             const currencyField = sap.ui.getCore().byId(id);
                            //             if (currencyField) {
                            //                 currencyField.setProperty('value', context.self._originalCurrency);
                            //             }
                            //         });
                            //         // 원복 후 저장된 원래 화폐단위 정보 초기화
                            //         delete context.self._originalCurrency;
                            //     }
                            //     processData(context, oData);
                            // }
                        }
                    }
                }

            },
            //지급조건
            ZTERMFEES : {
                validate : async function (context, sValueHelpValueKey) {
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "지급조건");
                    }
                }

            },
            //지급방법
            ZLSCH : {
                validate : async function (context, sValueHelpValueKey) {
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "지급방법");
                    }
                }

            },
            //세금코드
             MWSKZ : {
                validate : async function (context, sValueHelpValueKey) {
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "세금코드");
                    }
                }

            },

            //사업장
            BUPLA : {
                validate : async function (context, sValueHelpValueKey) {
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {
                        // 추가된 로직: 공백 또는 null 체크
                        if (!context.sValueHelpValue || context.sValueHelpValue.trim() === "") {
                            processData(context, {});
                            return;
                        }

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "사업장");
                    }
                }

            },




            //---------------------------------------------------------------------------------------------
            // 품목정보
            //---------------------------------------------------------------------------------------------
            MATNR: {
                validate: async function (context, sValueHelpValueKey) {
                    //대문자로 변경 후 검색
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    let oData
                    try {
                        oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "자재번호");
                    }

                    // const idsToAssociateUpdate = {
                    //     "Matnr": (oData && oData.Matnr) ? oData.Matnr : "",
                    //     "Maktx": (oData && oData.Maktx) ? oData.Maktx : "",
                    //     "Reqmg-sfEdit": (oData && oData.Meins) ? oData.Meins : "" ,
                    // };

                    // Object.keys(idsToAssociateUpdate).forEach(id => {
                    //     const control = sap.ui.getCore().byId(id);
                    //     if (control !== undefined){
                    //         control.setProperty('value', idsToAssociateUpdate[id]);
                    //     }
                    // });

                }
            },
            ZEBELN          : {
                validate : async function (context) {}

            },
            // ZEBELN: {

            //     validate: async function (context) {
            //         const fieldValue = context.sValueHelpValue;

            //         // 공백 또는 null 체크
            //         if (!fieldValue || fieldValue.trim() === "") {
            //             processError(context, "계약수량");
            //             return;
            //         }

            //         let numericValue = parseFloat(fieldValue);

            //         if (isNaN(numericValue)) {
            //             processNaNerror(context, "계약수량");
            //             return;
            //         }

            //         if (numericValue <= 0) {
            //             processNumberNegative(context, "계약수량");
            //             return;
            //         }

            //         processData(context);
            //     }

            // },
            REQMG: {
                validate: async function (context) {
                    const fieldValue = context.sValueHelpValue;

                    // 공백 또는 null 체크
                    if (!fieldValue || fieldValue.trim() === "") {
                        processError(context, "계약수량");
                        return;
                    }

                    let numericValue = parseFloat(fieldValue);

                    if (isNaN(numericValue)) {
                        processNaNerror(context, "계약수량");
                        return;
                    }

                    if (numericValue <= 0) {
                        processNumberNegative(context, "계약수량");
                        return;
                    }
                    var oReqwr
                    let oData
                    // if(context.oForm !== undefined){
                    //     oData = context.oForm.getBindingContext().getObject();
                    //     oReqwr = oNumberFormat.format((oData.Reqmg * oData.Reqnr) / oData.Peinh);
                    //     console.log(oReqwr)
                    //     const idsToAssociateUpdate = {
                    //         "Reqwr":  oReqwr,
                    //     };


                    //     Object.keys(idsToAssociateUpdate).forEach(id => {
                    //         const control = sap.ui.getCore().byId(id);
                    //         control.setProperty('value', idsToAssociateUpdate[id]);
                    //     });
                    // }
                    // oReqwr = oCurrencyFormat.format((oData.Reqmg * oData.Reqnr) / oData.Peinh, oData.Netwr).trim().replace(/\s+\w+$/, '');


                    processData(context);
                }
            },
            REQNR: {
                validate: async function (context) {
                    const fieldValue = context.sValueHelpValue;

                    // 공백 또는 null 체크
                    if (!fieldValue || fieldValue.trim() === "") {
                        processError(context, "계약단가");
                        return;
                    }

                    let numericValue = parseFloat(fieldValue);

                    if (isNaN(numericValue)) {
                        processNaNerror(context, "계약단가");
                        return;
                    }

                    // if (numericValue <= 0) {
                    //     processNumberNegative(context, "계약단가");
                    //     return;
                    // }

                    processData(context);
                }
            },
            PEINH: {
                validate: async function (context) {
                    const fieldValue = context.sValueHelpValue;

                    // 공백 또는 null 체크
                    if (!fieldValue || fieldValue.trim() === "") {
                        processError(context, "가격단위");
                        return;
                    }

                    let numericValue = parseFloat(fieldValue);

                    if (isNaN(numericValue)) {
                        processNaNerror(context, "가격단위");
                        return;
                    }

                    if (numericValue <= 0) {
                        processNumberNegative(context, "가격단위");
                        return;
                    }

                    processData(context);
                }
            },
            WERKS: {
                validate: async function (context, sValueHelpValueKey) {
                    //대문자로 변경 후 검색
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    let oData
                    try {
                        oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "플랜트");
                    }

                    // const idsToAssociateUpdate = {
                    //     "Werks": (oData && oData.Werks) ? oData.Werks : "",
                    //     "Werkst": (oData && oData.Werkst) ? oData.Werkst : ""
                    // };

                    // Object.keys(idsToAssociateUpdate).forEach(id => {
                    //     const control = sap.ui.getCore().byId(id);
                    //     if (control !== undefined){
                    //         control.setProperty('value', idsToAssociateUpdate[id]);
                    //     }
                    // });

                }
            },
            LGORT: {
                validate: async function (context, sValueHelpValueKey) {
                    const fieldValue = context.sValueHelpValue;

                    // 공백 또는 null 체크
                    if (!fieldValue || fieldValue.trim() === "") {
                        processData(context);
                        return; // 공백이나 빈 값인 경우 함수 종료
                    }

                    //대문자로 변경 후 검색
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    
                    let oData
                    try {
                        oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "저장위치");
                    }

                    // //대문자로 변경 후 검색
                    // sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    // context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    // let oData
                    // try {
                    //     oData = await readData(context, sValueHelpValueKey);
                    //     processData(context, oData);
                    // } catch (error) {
                    //     processError(context, "저장위치");
                    // }

                    // const idsToAssociateUpdate = {
                    //     "Lgort": (oData && oData.Lgort) ? oData.Lgort : "",
                    //     "Lgortt": (oData && oData.Lgortt) ? oData.Lgortt : ""
                    // };

                    // Object.keys(idsToAssociateUpdate).forEach(id => {
                    //     const control = sap.ui.getCore().byId(id);
                    //     if (control !== undefined){
                    //         control.setProperty('value', idsToAssociateUpdate[id]);
                    //     }
                    // });

                }
            },

            MATJJ: {
                validate: async function (context, sValueHelpValueKey) {


                }
            },

            WAERS: {
                validate: async function (context, sValueHelpValueKey) {
                    //대문자로 변경 후 검색
                    sValueHelpValueKey = sValueHelpValueKey.toUpperCase();
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    try {

                        const oData = await readData(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "통화단위");
                    }

                }
            },
            REMAK: {
                validate: async function (context, sValueHelpValueKey) {


                }
            },

            BLMNG: {
                validate: async function (context) {
                    var fieldValue = context.sValueHelpValue;

                    // 공백 또는 null 체크
                    if (!fieldValue || fieldValue.trim() === "") {
                        processError(context, "B/L수량");
                        return;
                    }

                    let numericValue = parseFloat(fieldValue);

                    if (isNaN(numericValue)) {
                        processNaNerror(context, "B/L수량");
                        return;
                    }

                    if (numericValue <= 0) {
                        processNumberNegative(context, "B/L수량");
                        return;
                    }
                    /**
                    * 단계별 완료한도(3.LIMIT) 품목 수량 정합성 체크 추가
                    * root : 참조하는 문서 정보
                    * target : 생성하는 문서 정보
                    */
                    var pService = {
                        root : 'asim02Service', 
                        target : 'asim04Service',
                        rootEntity : '/YI_ASIM0020N',
                        targetEntity : '/YI_ASIM0040N',
                    };

                    var pKey = {
                        code : '3.LIMIT',
                        cdno : 'A',
                        root : 'Reqno',
                        target : 'Itmno',
                        rootQty : 'Reqmg',
                        targetQty : 'Blmng'
                    };

                    calcuateMaxQuantiy(context,pService,pKey,'B/L수량');

                }
            },
           
            BLMPR: {
                validate: async function (context) {
                    const fieldValue = context.sValueHelpValue;

                    // 공백 또는 null 체크
                    if (!fieldValue || fieldValue.trim() === "") {
                        processError(context, "B/L단가");
                        return;
                    }

                    let numericValue = parseFloat(fieldValue);

                    if (isNaN(numericValue)) {
                        processNaNerror(context, "B/L단가");
                        return;
                    }
  
                    context.oItemData.refresh();


                    processData(context);
                }
            },
            BLPNH: {
                validate: async function (context) {
                    const fieldValue = context.sValueHelpValue;
                    var oData = context.oItemData.oData[context.iRowIndex];
                    var Blmwr = Number(oData.Blmwr);
                    var Zdc1_p = Number(oData.Zdc1_p); 
                    var Zdc2_p = Number(oData.Zdc2_p); 

                    // 공백 또는 null 체크
                    if (!fieldValue || fieldValue.trim() === "") {
                        processError(context, "가격단위");
                        return;
                    }

                    let numericValue = parseFloat(fieldValue);

                    if (isNaN(numericValue)) {
                        processNaNerror(context, "가격단위");
                        return;
                    }

                    if (numericValue <= 0) {
                        processNumberNegative(context, "가격단위");
                        return;
                    }

                    processData(context);

                    
                    
                    oData.Zdc1_n =  (Zdc1_p * Blmwr).toFixed(2).toString();
                    oData.Zdc2_n =  (Zdc2_p * Blmwr).toFixed(2).toString();
  
                    context.oItemData.refresh();
                }
            },
            BLMNS: {
                validate: async function (context) {
                    //대문자로 변경 후 검색
                    context.oSmartField.setValue(context.sValueHelpValue.toUpperCase());
                    var oMatnr = context.oItemData.getData()[context.iRowIndex].Matnr
                    var sValueHelpValueKey = "ZASIMV_MATNR('" + oMatnr + "')";
                    let oData
                    try {
                        oData = await processWeightUnitError(context, sValueHelpValueKey);
                        processData(context, oData);
                    } catch (error) {
                        processError(context, "자재번호");
                    }
                },
            },
            //관세율
            ZDC1_P: {
                validate: async function (context) {
                //   var oData = context.oItemData.oData[context.iRowIndex];
                //   var oTotalPrice = Number(oData.Blmwr);
                //   var oPercent = Number(oData.Zdc1_p);
                //   var amountOnly = formatted.replace(/\s+\w+$/, '');
                //   oData.Zdc1_n =  (oPercent * oTotalPrice / 100).toFixed(2).toString();

                //   context.oItemData.refresh();
                }
            },
            //부대율
            ZDC2_P: {
                validate: async function (context) {
                //   var oData = context.oItemData.oData[context.iRowIndex];
                //   var oTotalPrice = Number(oData.Blmwr);
                //   var oPercent = Number(oData.Zdc2_p);
                  
                //   oData.Zdc2_n =  (oPercent * oTotalPrice / 100).toFixed(2).toString();

                //   context.oItemData.refresh();
                }
            },
            IVMNG: {
                validate: async function (context) {
                  const fieldValue = context.sValueHelpValue;
                   // 공백 또는 null 체크
                   if (!fieldValue || fieldValue.trim() === "") {
                    processError(context, "I/V수량");
                    return;
                }

                let numericValue = parseFloat(fieldValue);

                if (isNaN(numericValue)) {
                    processNaNerror(context, "I/V수량");
                    return;
                }

                if (numericValue <= 0) {
                    processNumberNegative(context, "I/V수량");
                    return;
                }

                processData(context);
                
                }
            },
            IVWRA: {
                validate: async function (context) {
                    const fieldValue = context.sValueHelpValue;
                    // 공백 또는 null 체크
                    if (!fieldValue || fieldValue.trim() === "") {
                     processError(context, "I/V금액");
                     return;
                    }
    
                    let numericValue = parseFloat(fieldValue);
    
                    if (isNaN(numericValue)) {
                        processNaNerror(context, "I/V금액");
                        return;
                    }
    
                    if (numericValue <= 0) {
                        processNumberNegative(context, "I/V금액");
                        return;
                    }
    
                    processData(context);
                    }
            },
            EINDT: {
                validate : async function (context) {
                    const fieldValue = context.sValueHelpValue;
                    aDatePatterns.forEach(function(sPattern) {
                        var sFormattedDate = convertDateToODataFormat(fieldValue, sPattern);
                        // console.log(sFormattedDate); 
                        context.oSource.setProperty('value',sFormattedDate );
                    });
                    processData(context);

                }
            },
            HSDAT: {
                validate : async function (context) {
                    const fieldValue = context.sValueHelpValue;
                    aDatePatterns.forEach(function(sPattern) {
                        var sFormattedDate = convertDateToODataFormat(fieldValue, sPattern);
                        // console.log(sFormattedDate); 
                        context.oSource.setProperty('value',sFormattedDate );
                    });
                    processData(context);
               }
            },
            QUADT: {
                validate : async function (context) {
                    const fieldValue = context.sValueHelpValue;
                    aDatePatterns.forEach(function(sPattern) {
                        var sFormattedDate = convertDateToODataFormat(fieldValue, sPattern);
                        // console.log(sFormattedDate); 
                        context.oSource.setProperty('value',sFormattedDate );
                    });
                    processData(context);
               }

            },

            ECCMNG : {
                validate : async function (context) {
                    var fieldValue = context.sValueHelpValue;

                    // 공백 또는 null 체크
                    if (!fieldValue || fieldValue.trim() === "") {
                        processError(context, "통관예정수량");
                        return;
                    }

                    let numericValue = parseFloat(fieldValue);

                    if (isNaN(numericValue)) {
                        processNaNerror(context, "통관예정수량");
                        return;
                    }

                    if (numericValue <= 0) {
                        processNumberNegative(context, "통관예정수량");
                        return;
                    }
                    /**
                    * 단계별 완료한도(3.LIMIT) 품목 수량 정합성 체크 추가
                    * root : 참조하는 문서 정보
                    * target : 생성하는 문서 정보
                    */
                    var pService = {
                        root : 'asim04Service', 
                        target : 'asim20Service',
                        rootEntity : '/YI_ASIM0040N',
                        targetEntity : '/YI_ASIM0200N',
                    };

                    var pKey = {
                        code : '3.LIMIT',
                        cdno : 'B',
                        root : 'Blino',
                        target : 'Blinp',
                        rootQty : 'Blmng',
                        targetQty : 'Eccmng'
                    };

                    calcuateMaxQuantiy(context,pService,pKey,'통관예정수량');
                }

            },
            QUACD  : {
                validate : async function (context) {}

            },
            QUARS   : {
                validate : async function (context) {}

            },
            FAILMNG    : {
                validate : async function (context) {}

            },
            
            SAMPMNG     : {
                validate : async function (context) {}

            },
            ECCREMAK      : {
                validate : async function (context) {}

            },
            CCLMNG       : {
                validate : async function (context) {
                    var fieldValue = context.sValueHelpValue;

                    // 공백 또는 null 체크
                    if (!fieldValue || fieldValue.trim() === "") {
                        processError(context, "통관수량");
                        return;
                    }

                    let numericValue = parseFloat(fieldValue);

                    if (isNaN(numericValue)) {
                        processNaNerror(context, "통관수량");
                        return;
                    }

                    if (numericValue <= 0) {
                        processNumberNegative(context, "통관수량");
                        return;
                    }
                    /**
                    * 단계별 완료한도(3.LIMIT) 품목 수량 정합성 체크 추가
                    * root : 참조하는 문서 정보
                    * target : 생성하는 문서 정보
                    */
                    var pService = {
                        root : 'asim04Service', 
                        target : 'asim08Service',
                        rootEntity : '/YI_ASIM0040N',
                        targetEntity : '/YI_ASIM0080N',
                    };

                    var pKey = {
                        code : '3.LIMIT',
                        cdno : 'B',
                        root : 'Blino',
                        target : 'Blinp',
                        rootQty : 'Blmng',
                        targetQty : 'Cclmng'
                    };

                    calcuateMaxQuantiy(context,pService,pKey,'통관수량');

                }

            },
            GRMNG        : {
                validate : async function (context) {
                    var fieldValue = context.sValueHelpValue;

                    // 공백 또는 null 체크
                    if (!fieldValue || fieldValue.trim() === "") {
                        processError(context, "입고수량");
                        return;
                    }

                    let numericValue = parseFloat(fieldValue);

                    if (isNaN(numericValue)) {
                        processNaNerror(context, "입고수량");
                        return;
                    }

                    if (numericValue <= 0) {
                        processNumberNegative(context, "입고수량");
                        return;
                    }
                    /**
                    * 단계별 완료한도(3.LIMIT) 품목 수량 정합성 체크 추가
                    * root : 참조하는 문서 정보
                    * target : 생성하는 문서 정보
                    */
                    var pService = {
                        root : 'asim08Service', 
                        target : 'asim10Service',
                        rootEntity : '/YI_ASIM0080N',
                        targetEntity : '/YI_ASIM0100N',
                    };

                    var pKey = {
                        code : '3.LIMIT',
                        cdno : 'C',
                        root : 'Cclno',
                        target : 'Cclnp',
                        rootQty : 'Cclmng',
                        targetQty : 'Grmng'
                    };

                    calcuateMaxQuantiy(context,pService,pKey,'입고수량');
                }

            },
            //배치번호
            CHARG         : {
                validate: async function (context) {
                    const fieldValue = context.sValueHelpValue;

                    // 공백 또는 null 체크
                    if (!fieldValue || fieldValue.trim() === "") {
                        processError(context, "배치번호");
                        return;
                    }

                    let numericValue = parseFloat(fieldValue);

                    if (isNaN(numericValue)) {
                        processNaNerror(context, "배치번호");
                        return;
                    }
  
                    context.oItemData.refresh();


                    processData(context);
                }

            },
            MAXLZ          : {
                validate : async function (context) {}

            },

            NETWRFEES  : {
                validate : async function (context) {}
            }
            
            




        };
    });
