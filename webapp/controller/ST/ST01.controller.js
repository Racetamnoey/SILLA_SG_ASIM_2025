sap.ui.define([
	'asim/controller/BaseController',
	'sap/ui/model/odata/v2/ODataModel'
], function(BaseController, ODataModel) {
	"use strict";

	/* 상세화면 변수세팅 */
	var sPreView = "ST01"
	, sDetalView = "BL01"
	, sBindModel = "asim03Service"
	, sBindModelHeader = "YI_ASIM0030N"
	, sBindModelItem = "YI_ASIM0040N"
	, sEditMode;

	return BaseController.extend("asim.controller.ST.ST01", {

		onInit: function() {

			/**
            * 공통 : 업무영역별 smartTable을 사용하기 위한 model 선언
			* view 에서 entitySet 변경 필요
            */
			this.onInitSmartTableModel(sBindModel,sBindModelHeader);
		},
		/**
		* 공통 : 업무영역별 상세화면 전환 (수정)
		*/
		onPressItem: function (oEvent) {
			var sPath = oEvent.getParameters().row.getBindingContext().getPath();
			sPath = encodeURIComponent(sPath);
			sEditMode = "update";
			this.onPressDetail(sPath,sPreView,sDetalView,sBindModel,sBindModelHeader,sBindModelItem,sEditMode);
		},

		/**
		* 공통 : 업무영역별 상세화면 전환 (신규)
		*/
		onPressCreate: function (oEvent) {
			var sPath = "new";
			sEditMode = "create";
			this.onPressDetail(sPath,sPreView,sDetalView,sBindModel,sBindModelHeader,sBindModelItem,sEditMode);
		}

	});
});
