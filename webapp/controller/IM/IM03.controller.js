sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast",
    "sap/ui/model/json/JSONModel",
    "sap/ui/table/Column",
    "sap/m/Label",
    "sap/m/Text"
], function(Controller, MessageToast, JSONModel, Column, Label, Text) {
    "use strict";
    
    return Controller.extend("asim.controller.IM.IM03", {
        onInit: function() {
            // 신규 엔트리를 저장할 JSON 모델 초기화
            this._oViewModel = new JSONModel({
                newEntries: []
            });
            this.getView().setModel(this._oViewModel, "viewModel");
            
            // Router pattern matched 이벤트 핸들러 등록
            var oRouter = this.getOwnerComponent().getRouter();
            oRouter.getRoute("IM03").attachPatternMatched(this._onRoutePatternMatched, this);
        },

        _onRoutePatternMatched: function() {
            // OData 모델 초기화
            this._oODataModel = this.getView().getModel();
            
            if (!this._oODataModel) {
                MessageToast.show("OData 모델을 찾을 수 없습니다.");
                return;
            }

            // 메타데이터 로드 후 테이블 초기화
            this._oODataModel.metadataLoaded().then(function() {
                this._setTableColumns();
            }.bind(this)).catch(function(error) {
                MessageToast.show("메타데이터 로드 중 오류가 발생했습니다.");
                console.error("Metadata loading error:", error);
            });
        },

        _setTableColumns: function() {
            try {
                var oTable = this.byId("idPurchaseTable");
                var oModel = this.getView().getModel();
                
                // 기존 컬럼 제거
                oTable.removeAllColumns();
                
                oModel.getMetaModel().loaded().then(function() {
                    var oEntityType = oModel.getMetaModel().getODataEntityType("cds_ysd_asim0010n.YI_ASIM_IM_MULTI3Type");
                    oEntityType.property.forEach(function(oProperty) {
                        // FieldControl 어노테이션 확인
                        if (oProperty["com.sap.vocabularies.Common.v1.FieldControl"]) {
                            var sLabel = oProperty["sap:label"] || oProperty.name;
                            var oColumn;
        
                            // 단위 관련 필드 확인 (통화 또는 측정 단위)
                            var sUnitProperty = oProperty["sap:unit"] || 
                                             (oProperty["Org.OData.Measures.V1.Unit"] && 
                                              oProperty["Org.OData.Measures.V1.Unit"].Path);
        
                            if (sUnitProperty) {
                                if (sUnitProperty === "Waers") {  // 통화 금액 필드
                                    oColumn = new Column({
                                        label: new Label({
                                            text: sLabel
                                        }),
                                        template: new Text({
                                            text: {
                                                parts: [
                                                    {path: "viewModel>" + oProperty.name},
                                                    {path: "viewModel>" + sUnitProperty}
                                                ],
                                                type: "sap.ui.model.type.Currency",
                                                formatOptions: {
                                                    showMeasure: true,
                                                    currencyCode: true
                                                }
                                            }
                                        }),
                                        sortProperty: oProperty.name,
                                        filterProperty: oProperty.name,
                                        width: this._getColumnWidth(oProperty, sLabel, true)
                                    });
                                } else {  // 일반 단위 필드 (수량 등)
                                    oColumn = new Column({
                                        label: new Label({
                                            text: sLabel
                                        }),
                                        template: new Text({
                                            text: {
                                                parts: [
                                                    {path: "viewModel>" + oProperty.name},
                                                    {path: "viewModel>" + sUnitProperty}
                                                ],
                                                type: "sap.ui.model.type.Unit",
                                                formatOptions: {
                                                    showMeasure: true,
                                                    customUnits: {
                                                        "EA": {
                                                            "decimals": 0,
                                                            "format": "##,###"
                                                        },
                                                        "KG": {
                                                            "decimals": 3,
                                                            "format": "##,###.000"
                                                        },
                                                        "M": {
                                                            "decimals": 2,
                                                            "format": "##,###.00"
                                                        },
                                                        "L": {
                                                            "decimals": 3,
                                                            "format": "##,###.000"
                                                        }
                                                    }
                                                }
                                            }
                                        }),
                                        sortProperty: oProperty.name,
                                        filterProperty: oProperty.name,
                                        width: this._getColumnWidth(oProperty, sLabel, true)
                                    });
                                }
                            } else {
                                // 일반 필드
                                oColumn = new Column({
                                    label: new Label({
                                        text: sLabel
                                    }),
                                    template: new Text({
                                        text: "{viewModel>" + oProperty.name + "}"
                                    }),
                                    sortProperty: oProperty.name,
                                    filterProperty: oProperty.name,
                                    width: this._getColumnWidth(oProperty, sLabel)
                                });
                            }
                            
                            oTable.addColumn(oColumn);
                        }
                    }.bind(this));
                }.bind(this))
                .catch(function(error) {
                    MessageToast.show("메타데이터 로드 중 오류가 발생했습니다.");
                    console.error("Error loading metadata:", error);
                });
        
            } catch (error) {
                MessageToast.show("테이블 컬럼 설정 중 오류가 발생했습니다.");
                console.error("Error setting table columns:", error);
            }
        },

        _formatWithUnit: function(value, unit) {
            if (value === undefined || value === null) return "";
            
            // 수량/단위 포맷팅
            if (typeof value === "number") {
                var oFormatOptions = {
                    decimals: this._getDecimalPlaces(value),
                    style: "decimal"
                };
                
                var oNumberFormat = sap.ui.core.format.NumberFormat.getFloatInstance(oFormatOptions);
                return oNumberFormat.format(value) + " " + (unit || "");
            }
            
            return value + " " + (unit || "");
        },

        _getDecimalPlaces: function(value) {
            // 값의 소수점 자릿수 계산
            if (Math.floor(value) === value) return 0;
            return value.toString().split(".")[1].length || 0;
        },
        
        _getColumnWidth: function(oProperty, sLabel, bHasUnit) {
            // 기본 여백 설정
            var iPadding = 30;  // 좌우 패딩
            var iMinWidth = 80; // 최소 너비
            var iMaxWidth = 300; // 최대 너비
            
            // 라벨 길이에 따른 기본 너비 계산 (한글 문자는 2배의 너비 할당)
            var iLabelWidth = Array.from(sLabel).reduce(function(total, char) {
                return total + (/[\u3131-\uD79D]/.test(char) ? 16 : 8);
            }, 0);

            // 데이터 타입에 따른 추가 너비 계산
            var iDataWidth = 0;
            switch (oProperty.type) {
                case "Edm.Decimal":
                    // 정밀도와 스케일을 고려한 너비 계산
                    var iPrecision = parseInt(oProperty.precision) || 10;
                    var iScale = parseInt(oProperty.scale) || 0;
                    iDataWidth = (iPrecision + 2) * 8; // 숫자 + 소수점 + 천단위 구분자 고려
                    if (bHasUnit) {
                        iDataWidth += 50; // 단위 표시를 위한 추가 공간
                    }
                    break;
                case "Edm.String":
                    if (oProperty.maxLength) {
                        iDataWidth = Math.min(oProperty.maxLength * 8, 200);
                    } else {
                        iDataWidth = 100;
                    }
                    break;
                case "Edm.DateTime":
                    iDataWidth = 120;
                    break;
                default:
                    iDataWidth = 80;
            }

            // 라벨 너비와 데이터 너비 중 큰 값 선택
            var iWidth = Math.max(iLabelWidth + iPadding, iDataWidth);
            
            // 최소/최대 너비 제한 적용
            iWidth = Math.max(iMinWidth, Math.min(iMaxWidth, iWidth));

            return iWidth + "px";
        },


        onSampleUpload: function() {
            // 샘플 데이터 배열
            var aSampleData = [
                {
                    "Ebeln": "4600000018",
                    "Ebelp": "00010",
                    "Reqmg": "100.000",
                    "Reqms": "EA",
                    "Reqnr": "1000.000",
                    "Waers": "KRW",
                    "Werks": "1000",
                    "Lgort": "3000",
                    "Reqno": "",
                    "Lifnr": "3000011",
                    "Cont1": "Test1"
                },
                {
                    "Ebeln": "4600000019",
                    "Ebelp": "00010",
                    "Reqmg": "300.000",
                    "Reqms": "EA",
                    "Reqnr": "3000.000",
                    "Waers": "KRW",
                    "Werks": "1000",
                    "Lgort": "3000",
                    "Reqno": "",
                    "Lifnr": "3000001",
                    "Cont1": "Test2"
                }
            ];
            
            // 뷰 모델 업데이트
            this._oViewModel.setData({
                newEntries: aSampleData
            });
            
            // SmartTable의 내부 테이블에 바인딩
            var oSmartTable = this.byId("smartTable");
            var oInnerTable = oSmartTable.getTable();
            oInnerTable.bindRows("viewModel>/newEntries");
            
            MessageToast.show("샘플 데이터 3건이 생성되었습니다.");
        },

        onCreateButtonPress: function() {
            var that = this;
            var aEntries = this._oViewModel.getProperty("/newEntries");
            var aErrorItems = []; // 오류 항목을 저장할 배열
            var oModel = this.getView().getModel();

            // 각 엔트리에 대해 Function Import 호출
            var aPromises = aEntries.map(function(oEntry) {
                return new Promise(function(resolve, reject) {
                    oModel.callFunction("/uploadImport", {
                        method: "POST",
                        urlParameters: {
                            Zebeln: oEntry.Ebeln,
                            Zebelp: oEntry.Ebelp,
                            Reqmg: oEntry.Reqmg,
                            Reqms: oEntry.Reqms,
                            Reqnr: oEntry.Reqnr,
                            Waers: oEntry.Waers,
                            Matnr: '',
                            Werks: oEntry.Werks,
                            Lgort: oEntry.Lgort,
                            // Reqno: oEntry.Reqno,
                            Cont1: oEntry.Cont1,
                            Lifnr: oEntry.Lifnr
                        },
                        success: function(oData, oResponse) {
                            resolve({
                                data: oData.uploadImport,
                                message: oResponse.headers["sap-message"]
                            });
                        },
                        error: function(oError) {
                            reject(oError);
                        }
                    });
                });
            });

            // 오류 메시지에서 구매계약번호와 품목번호를 추출하는 함수
            function extractErrorInfo(sMessageText) {
                var aMatch = sMessageText.match(/(\d{10}).*?(\d{5})/);
                if (aMatch) {
                    return {
                        Ebeln: aMatch[1],
                        Ebelp: aMatch[2]
                    };
                }
                return null;
            }

            // 모든 Function Import 호출이 완료될 때까지 대기
            Promise.all(aPromises).then(function(aResults) {
                // 메시지 처리 및 오류 항목 식별
                aResults.forEach(function(oResult) {
                    if (oResult.message) {
                        try {
                            var oMessage = JSON.parse(oResult.message);
                            
                            // 메인 메시지 처리
                            if (oMessage.severity === "error") {
                                var oErrorInfo = extractErrorInfo(oMessage.message);
                                if (oErrorInfo) {
                                    MessageToast.show(oMessage.message);
                                    aErrorItems.push(oErrorInfo);
                                }
                            }

                            // details 배열의 오류 메시지 처리
                            if (oMessage.details && Array.isArray(oMessage.details)) {
                                oMessage.details.forEach(function(oDetail) {
                                    if (oDetail.severity === "error") {
                                        var oDetailErrorInfo = extractErrorInfo(oDetail.message);
                                        if (oDetailErrorInfo) {
                                            MessageToast.show(oDetail.message);
                                            aErrorItems.push(oDetailErrorInfo);
                                        }
                                    }
                                });
                            }
                        } catch (e) {
                            console.error("Error parsing sap-message:", e);
                        }
                    }
                });

                // 오류가 없는 데이터만 필터링
                var aValidResults = aResults.map(function(oResult) {
                    return oResult.data;
                }).filter(function(oData) {
                    // 오류 항목 목록에 없는 데이터만 유지
                    return !aErrorItems.some(function(oErrorItem) {
                        return oErrorItem.Ebeln === oData.Ebeln && 
                               oErrorItem.Ebelp === oData.Ebelp;
                    });
                });

                // 유효한 데이터가 있는 경우에만 모델 업데이트
                if (aValidResults.length > 0) {
                    that._oViewModel.setProperty("/newEntries", aValidResults);
                }

                // 처리 결과 메시지 표시
                var sMessage = "총 " + aEntries.length + "건 중 " +
                             aValidResults.length + "건 처리완료, " +
                             aErrorItems.length + "건 오류 발생";
                MessageToast.show(sMessage);

            }).catch(function(oError) {
                MessageToast.show("처리 중 오류가 발생했습니다.");
                console.error("Error during data upload:", oError);
            });
        },

        onBeforeRebindTable: function(oEvent) {
            // 자동 바인딩 방지
            oEvent.preventDefault();
        }
    });
});