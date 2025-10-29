sap.ui.define([
  "sap/ui/core/Fragment",
  "sap/ui/model/Filter",
  "sap/ui/model/FilterOperator",
  "sap/m/MessageToast",
  "sap/m/MessageBox"
], function (Fragment, Filter, FilterOperator, MessageToast, MessageBox) {
  "use strict";

  /**
   * 이 파일은 MV00.controller.js의 첨부파일 업로드/다운로드 관련
   * 완전한 커스텀 구현을 보관하기 위한 백업본입니다.
   * 실제 컨트롤러로 사용하지 말고, 필요한 함수 블록을 원본 파일로
   * 복사해 사용하세요.
   */
  return {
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

        that._refreshAttachmentList();
        oDialog.open();
      });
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

    onDownloadSelected: async function () {
      var aSelected = this._attachmentModel.getProperty("/selectedItems") || [];
      if (!aSelected.length) {
        MessageToast.show("Please select at least one file to download.");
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
            throw new Error("Failed to build download URL.");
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
          console.error("File download failed:", oError);
          MessageBox.error("An error occurred while downloading: " + (oItem.FileName || ""));
        }
      }
    },

    onCopyDownloadURL: async function () {
      var aSelected = this._attachmentModel.getProperty("/selectedItems") || [];
      if (!aSelected.length) {
        MessageToast.show("Please select a file to copy its download link.");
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
          throw new Error("Failed to build download URL.");
        }

        sDownloadUrl = this._ensureAbsoluteUrl(sDownloadUrl, sServiceUrl);

        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(sDownloadUrl);
          MessageToast.show("Download link copied to clipboard.");
        } else if (window.clipboardData && window.clipboardData.setData) {
          window.clipboardData.setData("Text", sDownloadUrl);
          MessageToast.show("Download link copied to clipboard.");
        } else {
          throw new Error("Clipboard API not available.");
        }
      } catch (oError) {
        console.error("Copy download URL failed:", oError);
        MessageBox.error("Failed to copy download URL: " + (oError.message || oError));
      }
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
  };
});
