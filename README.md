## Application Details
|               |
| ------------- |
|**Generation Date and Time**<br>Tue Jul 18 2023 00:57:12 GMT+0000 (Coordinated Universal Time)|
|**App Generator**<br>@sap/generator-fiori-freestyle|
|**App Generator Version**<br>1.10.2|
|**Generation Platform**<br>SAP Business Application Studio|
|**Template Used**<br>simple|
|**Service Type**<br>SAP System (ABAP On Premise)|
|**Service URL**<br>https://my401654-api.s4hana.cloud.sap/sap/opu/odata/sap/YAPI_ASIM0010N_O2
|**Module Name**<br>asim|
|**Application Title**<br>[IM] App|
|**Namespace**<br>|
|**UI5 Theme**<br>sap_horizon|
|**UI5 Version**<br>1.108.18|
|**Enable Code Assist Libraries**<br>False|
|**Enable TypeScript**<br>False|
|**Add Eslint configuration**<br>False|

## asim

A Fiori application.

### Repository contents

- `webapp/`: UI5 application and preview resources.
- `package.json`, `package-lock.json`, `ui5*.yaml`, `approuter/`: dependency, preview, build, and deployment configuration.
- Root-level `abap/`, `scripts/`, and `test/` are archived at `C:/Users/sun75/.codex/archives/BAS_IM/2026-12-10/followup/files/`. Archived checks retain their original source-path assumptions and need an explicit source path before reuse.
- `webapp/test/` contains the preview and browser-test resources referenced by npm commands and remains in the app.
- Investigation evidence, one-off scripts, old reports, and backup ZIPs are stored outside the app at `C:/Users/sun75/.codex/archives/BAS_IM/2026-12-10/files/`, using their original relative paths. The archive parent contains the file inventory and the previous handoff.

### Starting the generated app

-   This app has been generated using the SAP Fiori tools - App Generator, as part of the SAP Fiori tools suite.  In order to launch the generated app, simply run the following from the generated app root folder:

```
    npm start
```

- It is also possible to run the application using mock data that reflects the OData Service URL supplied during application generation.  In order to run the application with Mock Data, run the following from the generated app root folder:

```
    npm run start-mock
```

#### Pre-requisites:

1. Active NodeJS LTS (Long Term Support) version and associated supported NPM version.  (See https://nodejs.org)


