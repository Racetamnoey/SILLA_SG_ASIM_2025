sap.ui.define([
    "sap/m/MessageBox"
], function(MessageBox) {
    "use strict";

    return {
        showMessage: function(sMessage, fnCallback) {
            MessageBox.show(sMessage, {
                icon: MessageBox.Icon.INFORMATION,
                title: "알림",
                actions: [MessageBox.Action.OK],
                onClose: fnCallback
            });
        },
        showConfirm: function(sMessage, fnCallback) {
            MessageBox.show(sMessage, {
                icon: MessageBox.Icon.QUESTION,
                title: "확인",
                actions: [MessageBox.Action.YES, MessageBox.Action.NO],
                onClose: function(oAction) {
                    if (oAction === MessageBox.Action.YES) {
                        fnCallback(true);
                    } else if (oAction === MessageBox.Action.NO) {
                        fnCallback(false);
                    }
                }
            });
        },

        showError: function(sMessage, fnCallback) {
            MessageBox.error(sMessage, {
                icon: MessageBox.Icon.ERROR,
                title: "오류",
                actions: [MessageBox.Action.OK],
                onClose: fnCallback
            });
        },

        showSuccess: function(sMessage, fnCallback) {
            MessageBox.success(sMessage, {
                icon: MessageBox.Icon.SUCCESS,
                title: "성공",
                actions: [MessageBox.Action.OK],
                onClose: fnCallback
            });
        },
    };
});
