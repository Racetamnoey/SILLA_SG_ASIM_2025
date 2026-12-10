# HANDOFF

> 🤖 Auto-maintained by scribe. Other agents: read this at session start, update at session end.

## 🎯 Current Task
Local repository cleanup completed on 2026-12-10 at the user's request. See Last Session for the scope and validation. Historical file paths under `artifacts/`, retired `scripts/*.cjs`, and moved root reports now resolve under `C:/Users/sun75/.codex/archives/BAS_IM/2026-12-10/files/`. The remaining root `abap/`, `scripts/`, and `test/` folders now resolve under `C:/Users/sun75/.codex/archives/BAS_IM/2026-12-10/followup/files/`. Future investigation, backend snapshots, and verification output belong outside the app.

Historical project context (not a request to resume SAP changes):

Latest change: CALC_VALUE and REPROCESS now send the item batch for movement 322. Activated in L5I DEV on 2026-12-09 with active-source readback from DEV080/100. Actual receipt retry pending; L5IK900373 remains unreleased.

Prior investigation snapshot: on 2026-12-02, confirmed five unlinked standard receipts for management 2026000007 / PO 4500000084. No remediation or SAP mutation was performed. See Last Session and the current evidence.

Latest YS MEDI work: optional Y_MANAGE/Y_BPLOT receipt inputs, common-management mapping, standard batch-save integration with legacy save-error messages deployed to DEV 080/100 on 2026-11-30. See Last Session. Preserve Shilla charc01-charc12, the expiry-date behavior, and the prior receipt rollback. Actual DEV100 initial goods-receipt save and standard batch-value persistence passed on 2026-11-30; both test receipts were subsequently cancelled on 2026-11-30 (net 0 KG); batch masters/characteristic values remain. See the latest cleanup verification evidence.

Prior project context, preserved:
Completed TEST promotion and runtime verification in BIH/100 (my429323). AAWK904191/task AAWK904192 is released with 14 label-only DDLS. Both consistency checks and TEST precheck passed; manual import completed (started 15:17:39 KST, 2 min 16 sec). Four fresh screens and actual Excel exports show 품의번호 with zero old labels. No production forwarding or business-data write. Evidence: artifacts/cont2-qa-2026-11-05/result.json. Prior full ATC belongs to AAWK904189; no new independent full ATC run is claimed.

Completed the read-only customs-app role lookup in AAW/080. The Business Catalogs app shows exactly one catalog for [IM] 통관현황: Z002_MM_004_01_BCT_01. Its business-role usage and role-template usage are both zero. No role/catalog/user assignments were changed. Evidence: artifacts/customs-role-check-2026-11-04/result.json and catalog-no-roles.png.

Completed preceding change: corrected the missed Shilla customs-create label in eleven follow-on CDS definitions with the exact user comment. Active readback and the reported 2025000005 / TEST 품의 form passed. AAWK904189 contains 19 DDLS and remains unreleased. See artifacts/cont2-followup-2026-11-04/result.json.

Prior task context, preserved:
Completed TDD/ZAM 080 frontend access repair: restored 33 IAM service mappings, activated inconsistent runtime artifacts, and assigned CB9980000001 eleven M menu permissions for company/purchasing organization 4310/4310 with explicit user approval. Deployed asynchronous role loading and authorized organization selection to YASIM_LATEST on ZAMK901608. Live Fiori contract navigation and query passed. Role binding Publish state remains false despite working reads/writes; attachment stays excluded. No business transaction processing or transport release.

최근 참고할 워크로그:
- `advance_transfer_EX01_fix_guide_2026-04-14.md` — 과거 동일 증상 참고(현재 action 계약은 `Gbno` 중심으로 재확인 필요)
- `CODEX_ABAP_ADT_AUTH_RECOVERY_GUIDE.md` / `CODEX_ABAP_ADT_MCP_PLAYBOOK.md` — ADT MCP 운영 참고

## 📍 Status
Local cleanup and verification are complete. The following SAP cleanup checkpoint is historical and was not resumed in this session.

**Partial cleanup checkpoint: 302 primary objects verified absent after manual deletion stopped: 291 root-phase objects and eleven approved external consumers. Root inventory is 824 entries, including generated entries and nine packages. Full emptying is not complete.**
- Readiness review 028 refreshed that 824-entry inventory. Git main at aba7badccffbef40fd98e4fda9201322698c1eea has 850 serialized metadata objects / 1,384 files. 131 names/types overlap; 68 non-package entries differ in package assignment if imported under YASIM. Confirm actual root mapping; 719 not in these roots are not proven globally absent.
- Confirmed I_Product does not expose YY1_PROD_UIJE_PRD, which incoming YI_ASIM0071N uses. Six of eight sampled released CDS sources match Git; YI_ASIM0070N and YI_ASIM0130N differ. ZASIMT0130N adds five field names. Recommend reusing identical definitions and targeted prerequisite resolution, not automatic deletion of every generated entry. No import/activation test occurred.
- User waived additional backups, confirmed concurrent manual deletion, then said they would stop and asked Codex to continue faster. Native mutation batches are serial; read-only checks may overlap unrelated requests. Other packages remain deferred.
- Earlier post-resumption removals total 140; batches 019-022 added 150: 31 bindings, 31 service definitions, 54 CDS definitions, 29 IAM apps and five tables. All independently absent. Excludes native companion entries and temporary helper. Earlier 174-entry delta mixes user/Codex work. Latest snapshot: inventory-after-022.json.
- User confirmed deleting user sessions, not app objects. The stale IAM lock is resolved. Detach 017 removed exactly 31 approved service links; native UNLOCK returned 200. Final independent app read is 200 with zero service entries and unchanged UI5 ID YASIM_LATEST_UI5R. All 31 formerly blocked bindings are now absent.
- The first thirty and next fifteen exact outside custom consumers are now approved. Batch 024 removed five DDLS; batch 025 removed four BDEF and two classes; all eleven independently absent. Batch 026 removed root table ZPOGETTHEADER001, independently absent. Same-named CDS definitions remain distinct. Latest reconciled evidence: verified-primary-025-027.json and inventory-after-026.json.
- Further read-only dependency traversal found nine services, three IAM apps and two catalogs. Proposed minimal scope is nine service deletions plus three exact link removals; preserve apps/catalogs and shared app ZIAM_MM_0010_EXT's other link ZMM_UI_0010/0001. No approval yet. Fourteen CDS APIs remain C1 RELEASED, six expose no edit/delete capability. No API state was changed. ZAMK900835 release is unauthorized; proxy/authorization/orphan/number-range blockers remain. No bypass, internal-table edit or production write; partial recovery remains incomplete.

## Item Creation Field Repair (2026-09-29 by codex)
- The restored IM01/IMIT Fieldcre was empty and locked all new item cells. Updated only this field through standard OData MERGE (204), using the archived seed class field list intersected with current Fieldall.
- Enabled Matnr, Reqmg, Reqms, Reqnr, Peinh, Reqwr, Waers, Werks, Lgort, Remak. Independent read verified the new value and all other configuration fields unchanged. Update/follow-on modes were not modified.
- User tab contained unsaved header values; preserved it and used a separate browser tab for verification. No business save or frontend deployment. Evidence: outputs/item-create-config-fix.json.
## Detail Configuration Repair (2026-09-29 by codex)
- Confirmed YI_ASIM0000C had zero rows in TDD/ZAM 080. Restored 90 configuration rows for 16 detail program variants from the pre-cleanup TDD backup through normal OData POST; all returned 201. New UUIDs were generated by SAP.
- Verified all 90 records against the backup, normalizing numeric Viewob representation; zero mismatches. Every referenced fragment exists. Preserved existing backup field editability rules; latest Shilla parity is not established.
- Live browser now renders all five IM01 sections and 4310 company/purchasing organization. No frontend redeployment, business document save, or transport release. Evidence: current Codex outputs/detail-view-repair-result.md and import-detail-restored.png.
## Latest Access Repair (2026-09-28 by codex)
- Restored 33 IAM service mappings. Re-activated existing behavior/runtime artifacts without editing ABAP business sources; main and purchase bindings now published. Role binding still reports unpublished/missing IWSG; runtime role read/create works. Attachment excluded.
- Registered eleven M permissions for CB9980000001 at 4310/4310 using normal OData after explicit user approval. First create returned an error after persistence; verified and skipped it to avoid duplicates. Remaining ten returned 201.
- Deployed async role-loading and authorized organization fixes from the isolated frontend copy. Build and focused tests passed; live manifest/preload match. ZAMK901608 remains unreleased; IAM save preserved ZAMK900159.
- Browser verified tile launch, contract menu, 4310 filters, enabled creation controls and successful empty query. Purchase entity GET returned 200. No business documents were created/changed. Evidence and current exceptions: Codex workspace outputs/access-repair-result.md.
## Last Session (2026-12-10 frontend-only folder cleanup by codex)
- User requested that `abap/`, `scripts/`, and root `test/` also leave this UI5 project. Moved all three folders intact: 21 files to `C:/Users/sun75/.codex/archives/BAS_IM/2026-12-10/followup/files/`; total archived files across both phases: 1,512.
- Verified all 21 new archive hashes, all 1,491 initial archive hashes, and all 214 originally protected contents (including relocated files). No file contents were discarded or overwritten.
- UI5 build passed; every generated file is identical to the first cleanup build. Kept `webapp/test/` for existing preview/browser-test commands. Existing SheetJS warning remains.
- Updated external-folder rules, Git exclusions, and archive pointers. Archived checks retain original source-path assumptions. No application change, SAP connection, deployment, transport action, or Git commit.
- Follow-up inventory and verification: `C:/Users/sun75/.codex/archives/BAS_IM/2026-12-10/followup/`; pre-follow-up maintenance documents are in its `before/` folder.

## 📚 Previous Sessions

### Previous session (2026-12-10 repository cleanup by codex)
- User requested removal of unnecessary evidence and non-application clutter. Moved 1,491 files (107,723,989 bytes) to `C:/Users/sun75/.codex/archives/BAS_IM/2026-12-10/files/`, retaining original relative paths; no archived file was discarded.
- Archived investigation artifacts, twelve one-off scripts, old root reports, three generated/diagnostic ZIPs, an unused UI5 configuration copy, historical project metadata, and the one-off ABAP repair draft. Kept application/ABAP sources, active tooling, maintained tests, and Claude files.
- Verified all archive SHA-256 hashes and 214 protected files. Added external-output rules to AGENTS.md/.gitignore and an archive pointer to README.md; preserved pre-existing application/configuration edits.
- Local UI5 build, 36 regression tests, startup checks, fee distribution, and four date-copy checks passed. Repaired only a missing UI5Date mock in the existing date-copy check. Build retains the SheetJS top-level-scope warning.
- No SAP connection/change, deployment, transport action, Git commit, or cleanup of another customer project. Full pre-cleanup handoff: `C:/Users/sun75/.codex/archives/BAS_IM/2026-12-10/before/HANDOFF.md`.

### Previous session (2026-12-09 quality-transfer batch fix by codex)
- User requested batch propagation in both CALC_VALUE and REPROCESS. Added Batch = ls_qm-charg to both movement-322 JSON item builders in ZBP_I_ASIM0100N; two executable lines and two comments added, with no deletions or other method changes.
- Activated in L5I DEV080 on L5IK900373 / task L5IK900374. Six active source comparisons passed across DEV080/100; zero syntax errors, eight unchanged warnings, and no target inactive objects. Definitions and behavior definition are unchanged.
- Synchronized the implementation, metadata and evidence to the existing CBO mirror. The removed test scaffolding remains removed; no new test code was introduced.
- No actual receipt retry, stock posting/reversal, ABAP Unit, ATC, transport release, QA/production change or Git commit. Runtime receipt verification remains pending.
- Evidence: artifacts/import-gr-quality-batch-20261209/verification.json and implementation.diff.

### Previous session (2026-12-09 L5I100 quality-transfer batch review by codex)
- Read-only follow-up for management 2026000011 after the user changed the expiration year to 2028. Confirmed actual API_MATERIAL_DOCUMENT_SRV 322 request omits Batch and fails with M7/018.
- Failing item is material 102211 / plant 2000 / location 2400 / 100 KG. Material 120118 / plant 1000 is already stock type 02 after 101 and correctly skips another 322.
- Active ZBP_I_ASIM0100N CALC_VALUE and REPROCESS 322 builders omit LS_QM-CHARG. Proposed adding Batch to both builders; no SAP or local application-source change, activation, test posting or commit.
- Screenshot batch RO26113004 was present on receipt 5000000340; reversal 5000000341 fully offsets both 100 KG items. Earlier 338->339 also fully reverses. CBO receipt headers remain absent at the query snapshot.
- Evidence and proposed insertion: C:/Users/sun75/OneDrive/바탕 화면/와이즈메디/artifacts/import-gr-error-20261209/quality-transfer/REPORT.md.

### Previous session (2026-12-09 L5I100 receipt error review by codex)
- Investigated screenshot management 2026000011 / PO 4500000141 through active L5I/100 source, read-only queries and the standard OData Error Log app. No SAP mutations or Git commit.
- Matched 15:44:36 KST request/response: both items sent expiry 2026-11-02 against posting 2026-11-30. SAP 12/008 reports a 28-day SLED shortfall; top-level MM_IM_ODATA_API_MDOC/014 hides this cause.
- GET_API_ERROR reads only error.message.value; API_ERROR repeats that request-level message for both items. Recommend validating real expiry dates and retaining inner error details; no code change made.
- Later independent attempts created 5000000334 and 5000000336, each fully reversed by 5000000335 and 5000000337 respectively; both material quantities net to zero. Final CBO receipt query returned zero rows. A later batch-required error is separate and was not fully analyzed.
- Evidence: C:/Users/sun75/OneDrive/바탕 화면/와이즈메디/artifacts/import-gr-error-20261209/REPORT.md and associated source/data snapshots.

### Previous session (2026-12-09 Shilla advance-balance review by codex)
- User requested investigation and copyable CDS proposals only. Read DFZ/100 active sources and data for 2026000245, 2026000254 and 2026000181; reviewed all workbook sheets and ten screenshots. Latest requested deliverable: artifacts/shilla-advance-review-20261209/proposal/with-original-comment/YI_ASIM0032N.ddls preserves the full original in a block comment, followed by the verified proposal; one active definition and exact proposal parity confirmed. No SAP mutations or Git commit.
- YI_ASIM0032N aggregates after joining original/transfer headers: 2 originals / 1 transfer duplicates deductions; 1 original / 2 transfers duplicates original amounts. All eight affected expense groups reconcile to zero when aggregated separately.
- Z002_MM_002_I_08 casts balances to dec(20,0), producing -30,700 versus -30,749 and 182,500 versus 182,522; 0181 also reproduces -69,200 versus -69,285.
- 0254 cost values 19,021 / 19,022 / 19,022 correctly subtract code-73 refunds. Workbook SUM adds them; ledger 0L FI 2000003267 confirms credit cost lines. All 19 local reconciliation checks match. Full FI clearing audit is not claimed.
- User requested full YI_ASIM0032N code without new CDS objects and regression review. Evidence: artifacts/shilla-advance-review-20261209/proposal/ and regression/. All 283 current groups reconciled across six amounts: 279 unchanged, only four reported groups corrected; actual partial case 2026000146 retains KRW 5,000. Fourteen local synthetic cases passed, including refunds and tax; no actual advance-refund rows exist. A fresh 579-document metadata recheck confirmed no missing contract fields and no mismatches across 258 matched pairs; see regression/contract-recheck.json. The missing-contract risk was synthetic only. No SAP source change, activation or commit.

## Archived Sessions

### Previous session (2026-12-09 receipt test-code removal by codex)
- User explicitly requested production-only ZBP_I_ASIM0100N. Cleared class-relevant local test declarations and test classes; removed FRIENDS and all eight TEST-SEAM wrapper pairs, retaining their executable bodies.
- Compared every production method body before/after removal: unchanged except test markers. Preserved receipt creation, existing receipt handling, 101/261/322 tracking, reverse-order cancellation, duplicate prevention, save messages and RAP cleanup. Behavior definition unchanged.
- Activated in L5I/080 on L5IK900373 / task L5IK900374; both remain modifiable. Eight active source comparisons passed across DEV080/100, zero syntax errors, eight unchanged warnings, and no target inactive objects. Sources and metadata synchronized to the CBO mirror.
- The prior 19 tests passed before removal; no tests were run after removal because the suite is no longer installed. No real receipt/reversal, ATC, CTS release, QA/production change or Git commit. Existing request-local recovery limitations remain.
- Evidence: artifacts/import-gr-production-only-20261209/verification.json and source-preservation.json. Historical snapshots remain as evidence and are not active source.

### Previous session (2026-12-09 receipt handler style refactoring by codex)
- User requested the L5IK900373 receipt changes follow the existing import-solution class style for maintainability. Removed lcx_gr_save_failed and lcl_gr_compensation; moved document tracking/cancellation into lhc_yi_asim0100n.
- calc_value now sets return_msg and returns on ordinary errors; existing api_error cancels new documents before reporting the save error. Preserved reverse-order cancellation, existing-document exclusion, duplicate prevention, cancellation error messages and RAP cleanup. Reprocess and the behavior definition remain unchanged.
- Activated in L5I/080 on L5IK900373 / task L5IK900374; both remain modifiable. Nineteen DEV100 tests passed with API injections and RAP simulation, eight source comparisons passed, zero syntax errors, eight unchanged warnings, and no simulation rows persisted. No target inactive objects remain; unrelated inactive objects were left untouched.
- No real receipt/reversal, historical remediation, ATC, transport release, QA/production change or Git commit. Request-local recovery retains the previously documented non-atomic failure limits.
- Evidence: artifacts/import-gr-style-20261209/verification.json. Updated sources, tests, project metadata, handoff and checksums in the BAS_IM repository and CBO mirror.

### Previous session (2026-12-03 new receipt save compensation by codex)
- User approved automatic reversal for new receipt save errors with explanatory comments. This supersedes the November 30 no-reversal choice; historical remediation and a durable recovery workflow remain excluded.
- Updated ZBP_I_ASIM0100N and YI_ASIM0100N in L5I/080 on request L5IK900373 / task L5IK900374. Records successful new 101/261/322 posts and reverses them in reverse order on handled downstream failure. Added RAP early-save cleanup and request-state cleanup; existing receipts are excluded.
- Nineteen DEV100 ABAP Unit tests passed with standard APIs stubbed and RAP simulation only. Eight active source comparisons passed, syntax has zero errors, inactive count is zero, and no simulation headers persisted. No real posting/reversal, ATC, frontend deployment, transport release, QA/production change, or Git commit.
- Read-only historical verification found December 2 reversals for 194-198 and 201, predating this work; CBO rows match the older snapshot. No historical cancellation was performed by this change or its tests.
- Evidence: artifacts/import-gr-compensation-20261203/verification.json and REPORT.md. Request-local compensation cannot guarantee recovery from fatal/process/unknown-HTTP/final-persistence failures or cancellation failure; no durable recovery mechanism was added.

### Previous session (2026-12-02 receipt orphan investigation by codex)
- Read-only L5I/100 queries confirmed five active unlinked standard receipts 5000000194-198/2026 for management 2026000007 and PO 4500000084. Receipt 199 is reversed by 200; receipt 201 has active CBO header/items.
- PO items 00010 and 00020 each have standard net receipts of 600 KG versus 100 KG in active CBO receipt items: 500 KG unlinked per item, 1,000 KG total. The five old CBO headers have no document number and are marked deleted.
- Active DEV080 item implementation matches the local source. Standard receipt posts before characteristic/follow-on processing and CBO linkage. A later characteristic failure returns before linkage and api_error rejects save; create has no automatic reversal or orphan guard.
- Historical recovery evidence identifies a post-receipt DCL dump for document 198. Do not attribute the older documents to the November 30 characteristic change; individual causes for 194-197 were not re-established.
- No SAP writes, posting/reversal, source change, deployment, transport action, or tests. Evidence: artifacts/import-gr-orphan-check-20261202/verification.json and read-only query/source snapshots.

### Previous session (2026-11-30 legacy characteristic error handling by codex)
- User selected Shilla HTTP call order and existing save failure format; already-posted standard receipts are not automatically reversed. New characteristic failures stop CBO save and later processing through YASIM_MSG 001/error.
- Removed Charcmsg from table/views/behavior/screen and removed the dedicated retry action/button. Retained charc13/14, their mappings, legacy charc01-charc12 behavior, previous orphan-guard rollback and existing quality/expiry/cancellation changes.
- Eight active sources match, inactive count zero. DEV100 RAP error/save simulation plus 14 helper tests passed; no simulation rows persisted. Local frontend 36 and deployed-controller 13 tests passed, build passed, all 294 deployed files verified with five intended changes.
- The two earlier test receipts remain cancelled (249->251, 250->252; year 2026), net 0 KG. No new business posting, real post-GR failure recreation, browser interaction, QA/production change, CTS release or Git commit. Requests 355/337/351 remain modifiable.
- Evidence: artifacts/import-characteristics-strict-20261130/verification.json and REPORT.md. Sources, tests, handoff, metadata, evidence and checksums synchronized to the CBO mirror.

### Previous session (2026-11-30 test receipt cleanup and value-help review by codex)
- Cancelled the two explicitly requested DEV100 test receipts: 5000000249 -> 5000000251 and 5000000250 -> 5000000252, all year 2026. Standard reversal links/flags and four PO history movements confirm net 0 KG; CBO headers/items are deleted and headers retain reversal links.
- Fixed ZBP_I_ASIM0090N cancellation EML to update only Parentuuid/Cmblnr1/Cmjahr1/Loekz, avoiding the new read-only Charcmsg. First reversal had already posted before the dump; reconciled its CBO flags through OData without reposting. Second cancellation passed through the fixed action.
- Batch masters T261130001/T261130002 and characteristic values remain; receipt cancellation does not delete them. Active source matches and inactive count is zero. Existing CTS L5IK900339 remains modifiable; no release, QA/production change or Git commit.
- Separate charc13/14 value help is feasible but not implemented. Existing ZASIMV_CHARC02/03/11 read predefined characteristic allowed values; DEV100 Y_MANAGE/Y_BPLOT have none. Existing batch values plus optional new free entry are a feasible source; G01.CHARC only maps input fields to characteristic IDs.
- Evidence: artifacts/import-test-cleanup-vh-20261130/verification.json and REPORT.md. Original/CBO code, evidence, metadata, handoff and checksums synchronized. Previous quality/expiry behavior and orphan-guard rollback remain preserved.

### Previous session (2026-11-30 actual import receipt verification by codex)
- Verified real DEV100 initial save through the app OData route: 5000000250/2026, batch T261130002, 1 KG, Y_MANAGE=2026000010 and Y_BPLOT=IM261130-02. Standard API and CM R_01 reads matched; no retry was needed for the initial save.
- Earlier receipt 5000000249/2026, batch T261130001, 1 KG, now has Y_MANAGE=2026000008 and Y_BPLOT=IM261130-01 after batch-only recovery. Both test receipts remain, 2 KG total; neither was cancelled. Repeating the second batch action left values/ETags unchanged and created no additional receipt.
- Fixed the save-phase technical-definition DCL read, first-send versus subsequent HTTP paths, stale GET query fields, redirect/HTML false success, post-write verification, and truncated retry warnings. Preserve Shilla charc01-charc12, existing quality/expiry behavior, and the prior orphan-guard rollback.
- Fourteen ABAP Unit tests passed; three active source files match and zero inactive objects remain. Requests L5IK900355/337/351 remain modifiable. No new frontend deployment, browser-click test, QA/production change, release, or Git commit.
- Evidence: artifacts/import-characteristics-e2e-20261130/verification.json and REPORT.md. Original/CBO source, tests, metadata, documentation and checksums synchronized.

### Previous session (2026-11-30 import batch characteristics by codex)
- Added optional management/supplier lot inputs through new slots charc13/charc14, preserving Shilla charc01-charc12. Registered G01.CHARC and IG01/IMIT input/display mappings in runtime client 100; client 080 has management mapping only because Y_BPLOT is absent there.
- Activated table, three views, behavior definition, helper and receipt behavior. New mapping validation precedes GR; new batch-save failures retain the receipt link and Charcmsg. Added a dedicated batch-only retry action and button. Prior orphan-guard rollback and existing quality behavior remain preserved.
- Passed 12 ABAP Unit, 41 frontend and 18 deployed-controller tests. Verified eight active sources, zero inactive objects, client-100 service metadata/configuration, and all 294 deployed UI5 files. Five intended assets changed, with unrelated deployed resources preserved.
- Requests L5IK900355 (model/helper), L5IK900337 (existing behavior include), and L5IK900351 (existing UI5 assets) remain modifiable. Promote backend dependencies together and maintain target-client mapping before acceptance testing.
- No goods receipt or standard batch value was written for testing. Actual posting/API persistence and browser interaction remain untested. No QA/production import, transport release or Git commit.
- Client-100 batch-only retry no-op probe passed (HTTP 200), with all item values unchanged. Retained Parentuuid in the result update to honor the existing composite table key.
- Evidence: artifacts/import-characteristics-save-20261130/verification.json and IMPLEMENTATION.md. Original/CBO sources, tests, metadata, documentation and checksums synchronized.

### Previous session (2026-11-30 receipt shelf life by codex)
- IG01 item UI hides Box, displays Maxlz read-only, and permits Vfdat selection during creation. The existing forward calculation remains; direct selection and expiry-date copies recalculate period = expiry - manufacture - 1 day. Invalid copied dates leave all target rows unchanged.
- Y_MANAGE/Y_BPLOT fields and requiredness remain deferred pending user confirmation. Preserve existing characteristic values when implementing those additions; no batch characteristic backend changes were made.
- Deployed only five changed Y_ASIM assets to YS MEDI L5I DEV 080 using L5IK900351/task L5IK900352, both unreleased. All 294 repository entries and runtime controller/preload on host my444889/client 100 matched. Existing receipt rollback and unrelated server assets were preserved.
- Local tests: 35 passed; deployed-controller date/configuration tests: 6 passed; UI5 build passed. Browser calendar interaction and actual goods receipt save were not performed. No QA import, transport release, business posting, or Git commit.
- Evidence: artifacts/ig-shelf-life-20261130/verification.json. Sources, tests, handoff, evidence and YS MEDI metadata synchronized to the CBO mirror. The shared repository's Shilla deployment YAML remains unchanged; the YS MEDI mirror uses the new DEV transport.

### Previous session (2026-11-26 Shilla advance route by codex)
- Investigated the user's requested Shilla no-PO goods-principal and expense-advance paths through read-only DFZ/100 data and active source. Verified management 2026000146, KUREHA: FI advance 2400001020/2026 was created 2026-09-01, before related PO 4500001377 was created 2026-09-28. Debit account 14220030; route KZ / FBDC_C014; no PO reference.
- The same management's goods invoice 5105602793/2026 (FI 2000002483/2026) was created 2026-09-28 using B/L and PO. Explicit clearing fields link its payable to 2400001118/2026 and original advance 2400001020 to 7400000256/2026. Posting dates are earlier than creation dates; do not conflate them.
- Separate expense advances 6000001546 (T/T fee) and 6000001578 (insurance) used account 15808000 without PO, then transferred via 6000001678/1679 with PO. All 270 retained posted contract-reference expense headers are bank fees or insurance, not evidence of goods-principal processing through that branch.
- Evidence: artifacts/shilla-goods-advance-route-20261126/verification.json and README.md. Retained data cannot establish every archived/deleted scenario or exact UI click history. Raw KRW packed values require currency scaling. Initial unaligned codes and failed optional amount query are explicitly excluded from findings.
- No SAP writes, code changes, postings, deployment, transport action or Git commit. Preserve the completed receipt rollback. Do not implement a goods-advance IV branch without reconciling the intended YS MEDI accounting workflow with this verified separate FI advance path.

### Previous session (2026-11-26 IV investigation by codex)
- Diagnosed YS MEDI management 2026000011: both contract items have blank PO and PO item 00000. Two authorized DEV/100 negative API requests differing only in PurchaseOrderItem (00000 versus empty string) both returned HTTP 400, M8/036 before invoice creation. Evidence: artifacts/import-contract-iv-blank-test-20261126/verification.json. An independent standard-invoice data-preview check was denied; no access bypass was attempted.
- Read current Shilla AAW/DFZ IV source: identical to each other. YS MEDI differs only in two common-code ORDER BY additions, with identical PO handling. Current standard CL_MMIV_SI_API_CREATE is also identical between DFZ and YS MEDI.
- Retained DFZ/100 headers with invoice numbers: 224 not deleted plus 32 logically deleted, all B/L reference. Nondeleted joined items total 1,388; no blank-PO posted item found even including logical deletions. Contract-reference posted headers: zero. This supports a different exercised path, not a newly introduced PO-handling regression; archived/physically deleted cases are outside scope.
- Do not implement the proposed G/L/advance branch yet. The user's remembered successful Shilla no-PO scenario must be reconciled with the observed data and intended accounting flow. Existing fee advance configuration is not automatically suitable for goods advances.
- Previous receipt rollback remains in force. No SAP business-source changes or successful business postings were made during the IV investigation. Evidence: artifacts/import-iv-shilla-comparison-20261126/verification.json; no Git commit or deployment.


### Previous session (2026-11-26 rollback by codex)
- User explicitly requested rollback of all added unlinked-receipt guards, including delete, reprocess and new-save blocking. Restored ZBP_I_ASIM0090N and ZBP_I_ASIM0100N exactly to the saved pre-work active sources.
- Preserved the pre-existing manual WITH PRIVILEGED ACCESS change in the quality branch. Removed Codex's other changes from these behavior sources, including the additional privileged reads, document/year retention, static error reset and message changes.
- Deleted the newly introduced ZCL_ASIM_GR_GUARD and its tests. Verified the two restored sources and helper absence in L5I/080 and 100; activation has zero errors and no inactive objects.
- Synchronized original/CBO sources and metadata; removed the added helper exports. Earlier fix/test evidence is retained as history only. No business-document/stock changes, UI deployment, transport release, QA/production promotion or Git commit.
- Evidence: artifacts/import-gr-rollback-20261126/verification.json. Current requests 337/339 are retained; the user-modified request description was preserved.


### Previous session (2026-11-26 by codex)
- Activated the YS MEDI receipt DCL/orphan-posting fix in L5I/080; all four final sources match active L5I/100 readback. Retained the existing manual privileged-read fix and corrected the remaining three quality reads.
- Added an unlinked-101 guard to new save, reprocess and delete_contract. Existing active CBO links and cancelled receipts are excluded; a missing CBO MBLNR no longer allows silent deletion when a standard posting remains.
- Passed 18 permanent ABAP Unit tests (including four RAP-handler tests) and three live-CDS blocking tests in client 100 with rollback/save simulation. Stock, batch history and management-7 CBO headers are unchanged. No successful external 101/102 cycle was tested.
- L5IK900339 contains the helper/tests/header guard; the existing L5IK900337 contains the item behavior. Both remain unreleased. Import 339 before 337 when promotion is authorized. Orphan 5000000198/2026 and its residual stock remain; no business correction, QA/production promotion or Git commit.
- Synchronized applicable source, tests, evidence, metadata and checksums. Evidence: artifacts/import-gr-recovery-20261126/verification.json and REPORT.txt.


### Previous session (2026-11-24 by codex)
- Answered the Shilla contract edit question using the documented DFZ/100 case 2026000264 and local screen controls. Open contracts without follow-on documents use FIELDUPD; existing follow-on documents use FIELDSEQ. Purchase-order references use a separate IM04 profile.
- Prior DFZ case confirmed no follow-on documents and an item save failure on derived Eindt. AAW/080 fix evidence is artifacts/import-contract-save-aaw-20261124/verification.json (AAWK904209, modifiable at verification).
- Fresh DFZ configuration query could not resolve the host from this session. No fresh live rule or affected management number was verified. No source changes, SAP writes, transport actions or Git commit.

### Previous session (2026-11-24 by codex)
- Deployed the IM01-IM03 item save fix to Y_ASIM in L5I/080 under modifiable L5IK900309 / L5IK900310. The request copy omits the calculated Eindt field. Verified all 294 repository files.
- In L5I/100, saved and requeried contract 1000000003 item 10 at quantity 2.000 and USD 9.75. Restored and independently verified all original item values. The header change timestamps reflect the saves.
- Verified the live B/L reference DatePicker and the deployed controller's OData create argument 2026-11-24T00:00:00. The B/L remained unsaved. All 29 regression tests passed.
- Synchronized source, tests, metadata and evidence. Evidence: artifacts/import-contract-save-20261124/verification.json.


### Previous session (2026-11-24 by codex)
- DFZ/100 management 2026000264 maps to contract 1000000264, item 0010. It is open with no B/L or contract-referenced expense. Stored quantity is 179522.270 KG and price is 8.20 USD per KG. Header Reqdt is initial, so YI_ASIM0020N derives Eindt from the system date (2026-11-24 at read time). ZASIMT0020N has no Eindt column.
- The reported preload TypeError matches the selected-row save path calling a string method on Eindt. The skipped request was followed by a success message and reload. The separately verified no-selection path also sends no item update.
- The final UI5 scope removes the derived Eindt from import contract item create/update request copies only. The earlier shared date-normalization change was superseded to preserve B/L and other processes.
- Deployed the scoped save fix to Y_ASIM in AAW/080 under modifiable CTS AAWK904209/task AAWK904210. SAP test mode and four staged regression tests passed. All 296 archive entries matched readback; only five UI5 assets changed and the runtime preload matched. No live business save, CTS release, promotion, or Git commit. Evidence: artifacts/import-contract-save-aaw-20261124/verification.json.
- BIH/100 browser verified a visible, blank delivery-date cell for 2026000156 in display mode. DFZ/100 item 0010 of 2026000264 returns initial Eindt from display CDS YI_ASIM0021N and a system-date value from edit CDS YI_ASIM0020N. BIH ADT authentication did not return valid source. New contract rows initialize without Eindt, and the save returns to the display CDS. B/L reference CDS YI_ASIM0042N derives its own date, and ZBP_I_ASIM0040N sends that B/L item date to the purchase-order schedule. The contract edit CDS date is not selected in the reviewed downstream CDS references. BIH OData declares Eindt as Edm.DateTime with date-only display; its IM01 grid lists it in Fieldall only. The edit controller discards the typed value binding and disables editing, which explains the raw date string and hidden calendar icon.

### Previous session (2026-11-19 by codex)
- Corrected L5I/100 M/USD/KRW/20260930 raw rate to 13.58400 with unchanged 1:100 factors; effective rate is 1358.40000. Other retrieved rates and import factors are unchanged.
- Deployed IV lookup error/empty-result cleanup, date/currency validation, KRW=1, timeout and stale-request protection to Y_ASIM on unreleased L5IK900004. All 294 archive entries match; five assets changed.
- Thirteen source/preload checks and ten batch regressions passed. Live B/L 8893131111 / management 2026000005 verified September rate, empty-result recovery and November rate; unsaved test tab closed, independent read confirmed zero IV documents.
- Synchronized sources, tests, metadata, checksums and evidence. Evidence: artifacts/import-iv-fix-20261119/verification.json. No Git commit or QA/production promotion.

### Previous session (2026-11-19 by codex)
- Investigated L5I/100 IV loading for management number 2026000005 / B/L 8893131111 (USD). No SAP writes, source changes, deployment or transport release.
- Confirmed M/USD/KRW/20260930 raw rate 1358.4 multiplied by import factor 100 overflows YI_ASIM_CURRATE DEC(9,5). SAP SQL 314 is recorded; OData returns HTTP 500 / RAISE_SHORTDUMP.
- Deployed onIvCurrateApi has success-only busy cleanup. The extracted live handler reproduces persistent busy on HTTP errors and empty results; the valid 2026-10-30 rate returns 1324.52.
- Correction requires reconciling the raw rate with 1:100 factors and adding UI error/empty-result cleanup. Evidence: artifacts/import-iv-loading-20261119/REPORT.txt; original incident posting date remains unspecified.


### Previous session (2026-11-16 by codex)
- Removed the YS MEDI taxable-base voucher feature: Shilla-only receipt prerequisite, customs create/reverse remnants, fee-99 shortcut and UI resources. Legacy Bset persistence remains; the consumption interface excludes it.
- Activated four ABAP objects and deployed Y_ASIM on unreleased L5IK900004. Exact active readback and 294-file deployment verification passed; class checks have zero errors (7/3 warnings), CDS activation has six cardinality warnings.
- L5I/100 metadata excludes voucher actions/Bset, the customs list loads, and ten batch-validator regressions pass against the final preload. No receipt save or accounting posting.
- Synchronized applicable sources, evidence, metadata and checksums with the CBO project. Evidence: artifacts/import-tax-voucher-removal-20261116/verification.json. No Git commit.


### Previous session (2026-11-16 by codex)
- Fixed YS MEDI receipt CHARG validation: accept text up to 10 characters; reject only longer values with a specific i18n message.
- Deployed a targeted six-asset patch to Y_ASIM in L5I DEV 080 on unreleased L5IK900004. All 296 readback files matched; unrelated files were preserved.
- Ten source and ten preload regression checks passed. Live L5I/100 entry accepted RO26111602, rejected RO261116020 and cleared the error after correction. No receipt save or posting.
- Synchronized validator/test sources and evidence with the YS MEDI CBO project; retained the pre-existing appDescription difference. Evidence: artifacts/import-batch-validation-20261116/verification.json. No Git commit.

### Previous session (2026-11-05 by codex)
- User completed Eclipse login and window restoration. Corrected descriptions for AAWK904191/192 and ran both standard consistency checks successfully.
- Released task then request through Eclipse. Independent AAW GetTransport confirms both R and the same 14 DDLS; source/comment preflight passed. No separate full ATC run was launched or claimed.
- Selected only AAWK904191 in BIH/100 Import Collection. Precheck confirmed validity; manual import started at 15:17:39 KST and completed in 2 min 16 sec. Live status Imported / Not Forwarded; 14 content items.
- Reloaded the TEST import app and verified all four screens plus actual Excel downloads: expense 385 rows/N1, closing 103 rows/O1, cost 772 rows/AL1, progress 234 rows/AA1. Every workbook has one 품의번호 header and zero old labels; populated-value counts and hashes are in export-checks.json.
- Optional Cont2 columns were selected temporarily without saving variants. No business save, production forwarding, frontend deployment or Git commit. QA connector auth remains stale; browser verification is independent and complete. Evidence: artifacts/cont2-qa-2026-11-05/result.json and README.md.

### 2026-11-05 by codex - QA preflight and authentication handoff
- User confirmed foreign-purchase/customs verification and requested remaining fixes through TEST. Confirmed QA as BIH/100 from local configuration and live Test banner. Existing AAWK904189 is imported (13:40:29), not forwarded.
- Fresh AAW GetTransport/GetView checks: AAWK904191/192 is D with exactly 14 DDLS; all active sources contain the new label and exact comment, zero old explicit labels. Four pre-existing inactive objects are unchanged. No new ATC or CTS check completed yet.
- Existing Chrome QA session works; expense settings still show the old label, 385 rows. Saved before screenshot/AX evidence. QA MCP cookie recovery and one IAB sign-in failed; do not repeat credentials or confuse the working browser session with valid connector auth.
- Standard Eclipse workflow reached AAW_KO_BTP01 native login dialog. Asked user to complete Open Logon Page in Browser and Finish because computer-use guidance prohibits native authentication automation. Authentication handoff is pending; no request/task release, QA import, production forwarding or business save.
- Resume: after login open AAWK904191, fix malformed descriptions if supported, run required checks, release task then request, import only this request in BIH, then verify four screens and actual Excel headers. Evidence/preflight: artifacts/cont2-qa-2026-11-05. No Git commit.

### 2026-11-05 by codex - additional Cont2 labels and development verification
- User reported old labels in import closing, expenses, cost overview and progress overview. Confirmed separate explicit labels in their interface/projection CDS; the two cubes inherit the corrected interface labels.
- Changed only labels and the exact requested comment in 14 DDLS: YI_ASIM0130N/0131N/0132N/0133N/0134N, YI_ASIM0150N, YC_ASIM0150N, YI_ASIM0900N/0910N, ZASIMV_CONT1/REQMU/REQNO/BLINO, and YI_ASIM_EX_MULTI. Fresh independent active readback matches all 14; four pre-existing inactive DDLX/HTTP objects remain untouched.
- Verified four fresh live screens and actual downloads: closing O1/5 rows/2 populated values, expenses N1/3 rows, cost AL1/3 rows, progress AA1/8 rows/1 populated value. All Excel headers are 품의번호 with zero old labels. Closing/progress preserve TEST 품의. Optional Cont2 columns were selected temporarily without saving variants.
- AAWK904191/task AAWK904192 has exactly 14 DDLS, target /AAW_ATO/, owner CB9980000014 and remains D. The creation tool replaced Korean description characters with #; request/task descriptions may need manual correction. No full ATC, CTS release simulation, release/import, production write, business save, frontend deployment or Git commit.
- Sources, exact diff, before/active snapshots, four screenshots/workbooks and verification are in artifacts/cont2-extra-2026-11-05. Application popups and common helpers were source-verified; only the four named report screens received full UI/export checks. Both external MCP helper processes completed.

### 2026-11-04 by codex - C1 virtual-field correction
- User requested correcting the remaining C1 annotation warning while preserving YI_ASIM0070N virtual-field calculation, then rerunning ATC and checking CTS readiness.
- Created YC_ASIM0070N/YC_ASIM0082N projections, YC_ASIM0070N projection behavior and ZCL_ASIM0070_VE adapter. Updated YSD_ASIM0070N with the original entity aliases and removed only the forbidden calculation annotation from the released YI_ASIM0070N interface. Existing calculator ZCL_ASIM0010_FL and the C1 RELEASED contract are preserved.
- All six changed objects are active and independently match prepared sources. Existing header/item expanded response and OData metadata are byte-identical before/after; requesting only Uuid/ChkFollow still returns true. No business save/delete test was performed.
- Full ATC run FA163EB572AB1FE1B68471525DCF67CB / worklist FA163EB572AB1FE1B68470E9F5AE07CB completed all 11 phases without cancellation and covers exactly all 24 transport objects. Result FA163EB572AB1FE1B6847169CB1407CB has P1=0, P2=0, P3=3 and zero tool failures. The three existing client-safety P3 findings explicitly allow transports; the virtual-annotation blocker is gone.
- Standard task release simulation passed again after ATC completion. AAWK904189/AAWK904190 remain D with 24 active objects, so release may proceed based on the verified checks. Four unrelated inactive objects are preserved. No actual release, import, production write, business data change or commit. Evidence: artifacts/c1-virtual-field-2026-11-04/result.json; verified at 2026-11-04T08:00:24Z.

### 2026-11-04 by codex - pre-correction ATC readiness
- User requested final ATC verification and a decision whether CTS can be released. Final recommendation: do not release yet; a remaining priority-2 finding has effectOnTransports=blockPriority.
- Run FA163EB572AB1FE1B683D1AA5F31E7CB now reports all 11 phases Completed. Result FA163EB572AB1FE1B683D1A5C6F8E7CB and worklist FA163EB572AB1FE1B683D0FE41B347CB cover exactly the 19 transport DDLS. Actual findings are P1=0, P2=1, P3=3; no tool failures. The original CHARC06 compatibility finding is the only removed finding.
- Remaining blocker: YI_ASIM0070N line 515 uses @ObjectModel.virtualElementCalculatedBy for ChkFollow / ZCL_ASIM0010_FL, which is not allowed for its released C1 API. Preserve the calculation when resolving the release consistency issue; no annotation or API release state was changed. The three client-safety P3 findings explicitly allow transports.
- Repeated CTS task release simulation passed, but does not supersede the ATC blocking classification. Request AAWK904189/task AAWK904190 remain D; all 19 are active and four unrelated inactive objects were preserved. No actual release, import, production write, business data change or commit.
- Requested cancellation of the delayed background run before it returned Completed. A synchronous recheck, worklist FA163EB572AB1FE1B6840E12334C07CB, was started before that completion and still awaited its HTTP response at the last check. Evidence, source line and detailed readiness decision are saved under artifacts/charc06-compatibility-2026-11-04.

### 2026-11-04 by codex - CHARC06 snapshot repair
- Fixed the user-reported CHARC06 CTS compatibility blocker in AAW/080 through the standard Manage API Snapshots GenerateAPI action, selecting only Z002_MM_004_I_CCC (DDLS/CDS_STOB).
- Verified ZASIMT0100N history changed EST No from CHAR(5) to CHAR(15), with released transport AAWK904060 dated 2026-07-23; current DFZ production is also CHAR(15). The old API baseline was captured 2026-03-27. Its exact saved field length was not directly exportable/readable.
- Refreshed that one API in SAP Default snapshot ZCUSTOM_DEVELOPMENT/100/0000/-1 at 2026-11-04T07:08:06Z. Generation status S, zero unextracted objects; the other 116 API metadata entries, check relevance C, active CDS source and API release state are unchanged.
- CTS task release simulation passed with release_simulation=X. AAWK904189/AAWK904190 remain D with 19 DDLS; no actual release, source edit, business data change, production write or Git commit occurred. Full ATC run FA163EB572AB1FE1B683D1AA5F31E7CB is still checking objects; worklist FA163EB572AB1FE1B683D0FE41B347CB.
- Evidence and the guarded diagnostic/one-API refresh helpers are under artifacts/charc06-compatibility-2026-11-04; result.json records verification and limitations. Four unrelated inactive objects were preserved.

### 2026-11-04 by codex - CHARC06 CTS diagnosis
- User reported a CTS release error for Z002_MM_004_I_CCC: CHARC06 length differs from snapshot 100(0000), while the source editor shows no underline.
- The supplied source projects _GR.charc06. Read-only AAW/080 inspection traced it through Z002_MM_004_I_GR and YI_ASIM0100N to ZASIMT0100N, currently CHAR(15), labeled EST No. The prior snapshot length remains unverified.
- The saved Cont2 before/after diff only adds the Cont2 projection and its comment in this view; CHARC06 is unchanged there. Explained API compatibility checks versus syntax checks, with SAP Help documentation.
- No SAP source, API snapshot, release state, transport, or business data was changed. Compare the baseline CHARC06 definition before selecting a fix; no transport release or Git commit was performed.

### 2026-11-04 by codex - customs-status catalog role lookup
- User asked which role contains the customs-status app because it is missing from their account. Inspected the live AAW/080 Business Catalogs application in read-only mode.
- Application-name search for [IM] 통관현황 returns exactly one catalog, Z002_MM_004_01_BCT_01. Its details show one application and the custom extension Z002_MM_004_01_IAM_01_EXT.
- The selected business-role usage section shows zero roles and an empty table; role-template usage is also zero. No existing role ID can therefore be provided for this catalog. Linking it to the intended import business role and assigning that role to the intended user is a proposed follow-up only.
- Saved catalog detail/search accessibility evidence and a screenshot under artifacts/customs-role-check-2026-11-04. No SAP source, business data, role, catalog, user assignment, deployment, transport or Git commit changes.

### 2026-11-04 by codex - customs-create Cont2 follow-up
- User reported 계약번호2 on the customs-create form. Reproduced the exact 2025000005 / TEST 품의 case; YI_ASIM0070N and YI_ASIM0071N had explicit old labels independent of YI_ASIM0010N.
- Renamed only Cont2 labels and added the exact user comment in eleven related header/reference CDS definitions: 0030/0031, 0050/0051/0052, 0070/0071, 0090/0091, and 0190/0191 (YI_ASIM prefix, N suffix). Source comparison confirms no other logic changes.
- All eleven active sources match; each contains one requested comment and none is inactive. AAWK904189 now contains 19 DDLS and remains modifiable/unreleased. No production write, frontend upload, business save, or commit.
- Fresh UI verified the customs reference filter as 품의번호 and the same 신규 detail as 품의번호 / TEST 품의. Test forms were cancelled and the agent tab closed. ADT previews also confirmed TEST 품의 in the customs-create source and both purchase/customs-before reports; other follow-on forms were not visually retested.
- Evidence: artifacts/cont2-followup-2026-11-04/result.json, apply-external.json, source-checks.json, change.patch, before/after screenshots, and cont2-followup-sources-and-evidence.zip. Earlier all-blank evidence remains historical; the current sample now contains TEST 품의.

### 2026-11-04 by codex - initial Cont2 UI verification
- Verified the live AAW/080 contract detail label and the default Cont2 columns in external-purchase, customs-before, and customs-completed screens; captured four screenshots.
- Downloaded and inspected actual Excel files: contract 9 rows/Q1, purchase 6 rows/AS1, customs-before 5 rows/K1, and completed 1 row/J1 (Reqmu 2025000004). All headers are 품의번호; none retain 계약번호2.
- Contract Cont2 is optional in the standard list. Selected it temporarily for export and confirmed fresh navigation restored the standard unselected state; no variant was saved. No business data, SAP source, role/catalog, production, or transport changes were made.
- AAW ZASIMT0010N has no nonblank Cont2, so populated-value propagation is not verified. The current login could not find the customs tile; the deployed app URL worked. The filtered completed-customs query took several minutes and its export also required waiting, but both succeeded.
- Evidence: artifacts/cont2-ui-check-2026-11-04/result.json, export-checks.json, four unchanged downloaded workbooks, screenshots, and the read-only nonblank query. No Git commit.

### 2026-11-04 by codex - Cont2 implementation
- Applied the eight reviewed CDS changes in AAW/080 with the exact comment `// 이연성 계약번호2 -> 품의번호 변경 2026.11.04`, preserving Cont2 storage, keys, joins, calculations, and default filters.
- Independently re-read all eight active sources: every source matches the prepared file and contains one requested comment. No changed object remains inactive; four unrelated inactive objects were preserved. Foreign-purchase rows remain 6 and customs-before rows remain 5 for company 1000/date 20261104.
- Request AAWK904189/task AAWK904190 contains exactly the eight DDLS objects, targets /AAW_ATO/, and remains modifiable/unreleased. No production write, frontend upload, business save, or Git commit occurred.
- CreateTransport needed internal user CB9980000014. The initial LOCAL request AAWK904187 remains empty after a rejected target mismatch. Some 45-second checks/activations timed out; an external MCP process with transient 180-second limits completed the final three objects. Global MCP configuration was unchanged.
- Evidence and sources: artifacts/cont2-change-2026-11-04/result.json, verify-external.json, change.patch, and cont2-sources-20261104.zip. UI, Excel export, business-save testing, and the full customs-completed count remain unverified. All helper processes completed.

### 2026-11-04 by codex - Cont2 impact review
- Completed the requested read-only Shilla review: rename contract Cont2 from 계약번호2 to 품의번호 and add the same value to the external-purchase progress and customs-status applications.
- Read eight active CDS definitions in AAW/080 and DFZ/100; all eight match after newline normalization. Existing ZASIMT0010N.CONT2 is CHAR(20), so the proposed scope preserves storage, technical names, and values.
- Proposed eight CDS changes: YI_ASIM0010N; Z002_MM_002_I_08/C_08; Z002_MM_004_I_IM/I_CCB/I_CCC/R_01/R_02. Customs has separate before/completed branches. Reuse existing contract joins and add result columns without new filters.
- Saved active source evidence and the implementation/verification outline in artifacts/cont2-review-2026-11-04/review.json. BAS_IM internal IS01/CC01 are different from the requested report apps. The contract SmartField uses CDS metadata; changing i18n alone is insufficient.
- No application source edit, SAP mutation, activation, deployment, business-data query, or runtime test was performed. Implementation remains pending; preserve unrelated working-tree changes and earlier task sections.

### 2026-10-14 by codex - deployment tooling comparison
- Compared IMCodeManage/asim with BAS_IM after the user confirmed running npm run deploy-wisemedi. Both WiseMedi YAML files use my444908-api, reentranceTicket, package YASIM and transport L5IK900004; only the app repository name differs.
- Verified installed and locked @sap/ux-ui5-tooling versions: IMCodeManage/asim 1.10.6 versus BAS_IM 1.27.0. The old deployment provider ignores target.authenticationType and retries HTTP 401 with username/password prompts; 1.27.0 has the explicit ReentranceTicket provider branch.
- Recommended updating only IMCodeManage/asim's deployment tool to the known working 1.27.0. No dependency installation, application/configuration edit, SAP request or deployment was performed; only this handoff was updated.

### 2026-09-28 by codex - previous frontend and access session
- IAM/catalog mapping and current-user tile placement completed. Existing role users and other catalog preserved; no backend services added. ZAMK901608 now contains 227 entries including SIA7 Y_BC_IM_0001 and remains unreleased. Screenshots and mapping report are in the current Codex workspace outputs directory.

- User authorized removing attachment settings from manifest and redeploying. Removed exactly the asimAttachmentService dataSource/model from the isolated TDD copy; source repository webapp unchanged. Build passed.
- SAP reported Deployment Successful for YASIM_LATEST/YTEST_001 in ZAM 080. ZAMK901608/task ZAMK901609 records 226 entries and remains unreleased. No ABAP business-object/service/data changes.
- Live manifest and Component-preload returned 200 and matched the new build; attachment manifest settings are absent. Attachment controller fallback remains; UI/business execution was not tested.
- SAP updated YASIM_LATEST_UI5R (action latest to MAIN) and created YASIM_LATEST_2_UI5R from frontend inbounds. Updated outputs report/archive/manifest/log/transport CSV. No commit.

### 2026-09-28 by codex — previous frontend deployment failure
- User narrowed the task to frontend only. Verified my407000/ZAM client 080; used local BAS_IM fc65766 and existing YASIM_LATEST/YTEST_001.
- Built successfully, created frontend request ZAMK901608/task ZAMK901609 through SAP Fiori tools after MCP transport-create XML failure. TestMode passed; actual deployment failed on app identity and missing attachment service.
- Prepared a separate TDD copy with asim_latest namespace, rebuilt, and retried. Identity error resolved; SAP still rejected SRVD YSD_ASIM_ATTACH 0001 with HTTP 400. No successful app upload, backend mutation, feature removal, business execution, transport release or commit.
- Final transport read shows no objects in request/task. Deliverables and failure log: C:/Users/sun75/Documents/Codex/2026-09-28/referenced-chatgpt-conversation-this-is-an/outputs/. Original webapp preserved; new ui5-deploy.tdd080.yaml targets TDD only.

### 2026-09-28 by codex — prior spreadsheet session
- Completed the separate WiseMedi spreadsheet request: retained MES_IF_001, copied nine supplied SAP-to-MES mapping sheets, and linked ten IDs in the MES sheet's ID column. There is no ID worksheet in the supplied V2.3 workbook.
- Saved the separate result under C:/Users/sun75/Documents/Codex/wisemedi-mapping-20260928/outputs/mes-mapping-20260928/. Original workbooks were not modified; no SAP calls, cleanup, import, activation, deployment or Git commit occurred.
- Saved-file checks passed for all twelve sheets: values, formulas, visible cell styles, notes, merges, validation counts, dimensions and ten native internal hyperlink targets. Reviewed rendered mapping headers and MES navigation; native Excel click execution was not available.
- Preserved the source IF_031 hidden filter-name #REF! defect without unrelated repair. Supporting build and verification evidence is in C:/Users/sun75/Documents/Codex/wisemedi-mapping-20260928/.

### 2026-09-28 by codex — scoped TDD table data cleanup
- User explicitly requested deleting all ZASIMT0010N data and confirmed TDD/ZAM 080. Live count was 34.
- Executed a fixed-table ABAP helper guarded by ZAM/080 and expected count 34; deleted 34, committed, and independently queried count 0. Table definition was preserved.
- Created/activated temporary ZCL_TMP_CLEAR_ASIM0010N in ZIM with ZAMK900835, then deleted it using native checked deletion. No transport release or other table deletion.
- Saved the scoped helper and source under scripts/tdd-clear-asim0010n.cjs and artifacts/tdd-cleanup-2026-09-28/clear-asim0010n.abap. The broader package-cleanup hold remains in place.

### 2026-09-28 by codex — Shilla import readiness review
- Accessed the user-provided private Git repository with existing Git Credential Manager credentials; did not use or persist the pasted token. Warned that the exposed token should be revoked/replaced. Created a separate no-checkout read-only clone and pinned main commit aba7badccffbef40fd98e4fda9201322698c1eea. No code/hooks from that repository executed.
- Refreshed TDD/ZAM 080 inventory and compared object identities/package assignments using reusable read-only helpers. Seven consistency assertions and helper syntax checks passed. Package DEVC parent fields are excluded from the final 68 non-package assignment differences. Existing code/dirty files preserved; no commit.
- Verified the missing product extension using a failing exact-field query plus successful control/full-column queries. Read eight active CDS sources and two tables: six CDS match, two differ; fee-header table has five additional incoming fields. Field-name comparison is not complete type/key compatibility testing.
- Documented missing frontend payload and unresolved service-model, communication/configuration, number-range, package and transport prerequisites. Source Git is a port-preparation snapshot; parity with Shilla production is not independently verified. Global collisions and end-to-end import/runtime remain unverified.
- Saved shilla-import-readiness-028.md and evidence, held mutation guard for review-only scope, and updated handoff. No SAP changes, additional deletion, import, activation, class execution, deployment, Git push or transport release. No requests in flight. The earlier nine-service/three-IAM-link deletion proposal is still unapproved.

### 2026-09-28 by codex — second external approval and service dependency closure
- Applied the user's exact fifteen-object approval, expanding the guarded external allowlist to 45. Added bounded read-only dependency-check/metadata modes and a reusable closure helper; sixteen scope-safety fixtures and six cookie checks passed. Whole external packages and further consumers remain excluded.
- Batch 025 removed BDEF YJYI010N, YJYI020N, YJYR010N, ZR_SAMPLE_0001 and classes ZBP_JYR010N, ZBP_R_SAMPLE_0001. Batch 026 removed ZPOGETTHEADER001 plus its native text companion. Independent exact searches and root inventory verify seven primary removals; companions excluded. Prior table data snapshot exists, but complete recovery is not guaranteed.
- Read-only native reference traversal and five app/catalog metadata reads found fourteen additional objects. Proposed minimum changes are nine service deletions and three link removals; preserve apps/catalogs and the unrelated ZMM_UI_0010/0001 link. This new scope is not approved. See service-dependency-review-027.md; published services require supported unpublish first.
- Reconciled total is 302 primary removals, root inventory 824, and 34 of 45 approved external objects remaining. API, proxy, orphan, transport and number-range blockers persist. ZAMK900007/KD owns Y_JJY bindings; do not steal locks/change ownership/release it. ZAMK900835 also remains unreleased.
- Updated checkpoints and handoff, preserving unrelated workspace/shared-connector edits and all prior history. No SAP requests remain in flight. No commit, production write, forced unlock, API-state change or transport release. Full cleanup and Shilla port remain incomplete.

### 2026-09-28 by codex — first external approval and API dependency review
- Resumed root cleanup; nine newly reviewed native attempts in batch 023 all failed. Saved unchanged independent inventory, individual generated-object checks and complete ZAMK900835 read-only transport details. Did not release the request.
- User explicitly approved the exact thirty external consumers. Added a fixed name/type/package/URI allowlist and separate external confirmation guard, with fifteen passing safety fixtures plus six passing cookie checks. Whole external packages and the preserved IAM app remain excluded.
- Batch 024 removed five DDLS: YI_TEST_0003, Z002_MM_004_I_DCS, Z002_MM_002_I_11, Z002_MM_002_I_12 and ZFTA_IF_001. Separate exact searches verify all five absent; the same-named ZFTA_IF_001 package remains. Total after manual deletion stopped is now 295 primary objects, not an inventory-delta count.
- Read native API metadata for fourteen stable-API candidates and full-type where-used for eight with contract-edit capabilities. Found fifteen additional unapproved consumers, including four hidden by stable-API deletion messages. Saved exact list, packages and evidence; no API state was changed.
- No SAP request remains in flight. Unrelated workspace/shared-connector edits preserved; no commit, production write, forced unlock or transport release. Full cleanup and Shilla port remain incomplete. Next decision: exact fifteen further consumers; see further-consumers-review-024.md.

### 2026-09-28 by codex — IAM session resolution and service/model cleanup
- Resumed after user deleted user sessions. Fixed pre-PUT service-binding MIME 406 by using supported v2, and now preserve native UNLOCK results. Cookie regression checks (six) and scope-safety checks (ten) passed; scoped handler transpiled. IAM app and unrelated shared-connector edits preserved.
- Detached 31 approved links, verified the app, unpublished/deleted the 31 bindings, then removed independent model/IAM/table objects. YUI_ASIM0150N_O2 and YUI_ASIM0900N_O2 unpublish timed out but separate reads verified unpublished before deletion. No blind retries.
- Final independent inventory verifies 150 additional primary removals and 825 remaining entries. Five deleted tables have prior data snapshots, including the blank-key marker for ZASIMTBOOLEAN. Complete restore/source coverage is not guaranteed. Six UIAD deletions in 022 failed; no transport was released.
- Read-only exact searches verified 30 external custom consumers in Z002_MM_004, Z002_MM_002, ZCBO_MM_0010, Y_JJY, Y_LJS, Y_UI_ODATA_TEST and ZFTA_IF_001. An asynchronous scope question is pending; no external consumer was modified. See external-consumers-review.md.
- Saved native results, final verification and coordination state; no SAP request remains in flight. No commit. Full cleanup and the separate Shilla port remain incomplete; do not re-enter the resolved stale-IAM-lock investigation.

### 2026-09-28 by codex — cleanup before stale IAM session resolution
- Continued approved cleanup with native scoped APIs; independently verified all fifty batch 016 successes against a fresh 1,101-entry inventory. Batch 016 also returned ninety-one failures, preserved without blind retries.
- Deleted four classes, seven unpublished bindings and seven UI5 repositories; independently verified each. Three UI5 repositories failed with transport/LADI errors; YASIM_ROLE was already API-404 before submission and is not counted as our deletion.
- Diagnosed our stale IAM edit lock and repaired connection cookie-store initialization. No IAM service-link update occurred. User screenshot confirms editor Unlock is disabled. Official Public Cloud guidance provides Maintain User Sessions (F6049); obtain a filtered CB9980000001 session list and identify the exact stale session before ending anything. No blanket session deletion or transport release.
- Created exact ZIM helper ZCL_TDD_IM_NR_CLEANUP, ran only released interval READ for four names, then deleted and searched it absent. Runtime objects were reported missing despite inactive definitions and earlier interval-delete blockers; no interval deletion or internal-table changes executed.
- Saved current evidence/coordination checkpoint and preserved unrelated local/shared-connector edits. No SAP request remains in flight. No commit; full cleanup and the separate Shilla port remain incomplete.

### 2026-09-28 by codex — verified native cleanup after manual deletion stopped
- Continued approved no-additional-backup cleanup through a repaired native MCP connector; preserved unrelated local/shared-connector edits.
- Saved native check/deletion results, inventory deltas and coordination state. Batch 010 submitted 314 objects and returned 60 primary successes plus 53 TABT/DTT auxiliary successes; all auxiliary names match selected parents. Failures are preserved, not retried. Batch 011 removed three bindings and nine generated companion entries from YASIM.
- Three unpublish requests timed out at 120 seconds, but independent version-specific reads verified unpublished before deletion. Fresh exact searches verify all three bindings absent. The prior false-success class ZCL_DELETE_DATA_001 is now genuinely deleted and absent in the batch 010 snapshot.
- Empty-child checks did not submit package deletion: API/PO_POST still report one object; ATTACH is conservatively blocked on its parent-package weak reference. See remaining-checkpoint.json and empty-package-check.json. No SAP request remains in flight; full cleanup needs remaining-object work and a decision about preserved-app references. No production writes, commits, forced unlocks, or transport releases.

### 2026-09-28 by codex — initial verified class cleanup and connector blocker
- Recorded exact YASIM/ZIM package-priority scope and deferred all other-package cleanup.
- Saved active/inactive main source, metadata and local include results for 15 ZIM classes; no external callers were found for this candidate set.
- Deleted and independently verified 2 classes. Stopped on ZCL_DELETE_DATA_001 when a fresh query contradicted the reported deletion success; other 12 candidates were not submitted.
- Added fresh-process MCP read/backup/guarded-cleanup helpers. Diagnosed the connector's response-discarding implementation without patching its shared installation or using raw HTTP.
- Updated local checkpoints and handoff; existing unrelated changes preserved. No commit, deployment, table changes or transport release.

### 2026-09-28 by codex — initial inventory and data snapshot
- Recovered read-only TDD 080 access after the user's permission change; no SAP mutation/deletion calls were made.
- Inventoried YASIM, ZIM and subpackages, ZSB01, ZSB02; user explicitly included stock movement/settings apps and custom data/settings after backup.
- Exported 28 import tables / 2,224 rows; fixed export loss of the blank ZASIMTBOOLEAN row with a synthetic marker. Counts match, but restore has not been tested.
- Identified 60 distinct inactive object names in the initial YASIM/ZIM inventory; user approved the exact Y_KSH/ZCL_ABAP_001 consumer after backup and its active source/read results were saved. TDD 100 auth recovery remains unverified (login HTML).
- Preserved existing local changes; see checkpoint README for backup gaps and safe continuation. No commit or deployment.

### 2026-09-28 by codex — initial access attempt
- User requested removal of the old TDD import solution in preparation for a Shilla port.
- Reviewed local project instructions and connection routing; attempted read-only ASIM package discovery on TDD 080 and 100.
- Tool approval restrictions blocked both requests before an inventory could be obtained; no deletion, deployment, or SAP data mutation was attempted.
- Resume with permitted TDD MCP access, build the exact inventory and recovery plan, then resolve any ambiguous data/shared-object scope before deletion.

### 2026-08-19 by codex — verified repair result
- `6000001458` 헤더는 `BELNR=5105602457`, `GJAHR=2026`, `BELNR_FI=2000002147`, `GJAHR_FI=2026`으로 보정됨
- `YI_ASIM0130N.POSTGB=X`, `STATUS=3`; `LAST_CHANGED_BY=CB9980000010`, `LAST_CHANGED_AT=20260819013358.6968760`
- `AssignmentReference=60000014582026` 활성 송장은 기존 `5105602457/2026` 1건이고 역분개 없음
- FI `2000002147/2026`은 기존 송장 `5105602457/2026`을 계속 참조하며 역분개 없음; 복구 실행 시 신규 송장/FI 생성 없음

### 2026-08-19 by codex — investigation
- DFZ read-only로 `6000001458` 원본·89개 품목과 송장 `5105602457`/FI `2000002147`을 교차 확인; 참조값·금액·텍스트가 일치하고 역분개 없음
- `YI_ASIM0130N`의 `Postgb`는 raw `BELNR` 존재 여부만 보며, 현재 raw `BELNR/BELNR_FI`가 공란이라 화면의 `아니오`가 정상 계산됨
- 2026년 L/C Amend(11) 5건 비교: 정상 4건은 송장/FI가 같은 초에 생성되고 1초 뒤 헤더 갱신; 이번 건만 FI가 송장보다 5초 늦고 헤더 갱신 없음
- `ZCL_IF_COMMON_001->post`의 silent catch와 `post_action`의 HTTP status/빈 `order_id` 미검증 때문에 외부 성공·내부 연결 누락이 발생 가능한 경로를 확정
- `ZCL_ASIM_REPAIR_EX_LINK.clas.abap` 실행 후 DFZ read-only 재검증: 네 연결 필드와 `POSTGB=X/STATUS=3` 반영, 동일 AssignmentReference 송장 1건 유지, 신규 송장/FI 없음

### 2026-07-23 by codex
- 관리번호 `2026000116` 수입입고 저장 경로를 UI `IG01` → header `YI_ASIM0090N` → item `YI_ASIM0100N`의 `calc_value`/`api_error`로 추적
- DFZ read-only 확인: PO `4500000530` 3개 품목·수량/단위는 정상이고 부대비 `27/28/99`도 모두 전기 완료; 실패 후 입고 header/item은 남지 않음
- 후속 스크린샷 재확인 결과 제조일은 `2026-04-07 / 2026-03-24 / 2026-04-04`로 모두 입력되어 있어 빈 `HSDAT` 원인 가설은 철회
- DFZ PO history에는 송장 이력만 있고 GR은 없으며, 배치 `2607200001`도 대상 자재 `301578/301581/301582`에는 기존 생성 이력이 없음
- `MV00.controller.js` item-create fail 처리에서 빈 `errordetails` 배열을 그대로 상세창에 출력해 backend top-level message가 가려지는 UI 결함 확인
- 사용자가 후속 확인 후 해당 건이 해결됐다고 확인; 실제 오류 응답 원문과 최종 조치 내용은 공유되지 않음
- SAP 객체와 앱 소스는 변경하지 않음
### 2026-07-22 by claude
- `인수인계서_수입솔루션.md` 신규 작성 — 수입 솔루션 전반 한국어 인수인계 문서 (담당자 이연성 퇴사 예정 대비); 현재 untracked/미커밋
- 본 세션 코드 변경 없음; 기존 미커밋 변경분(BL01/MV00/i18n/배포설정)은 건드리지 않았고, 해당 변경분은 `fc65766` "[IM-이연성] 입고 복사 기능 & 선급전환 오류 수정 20260722" (author Racetamnoey, 2026-07-22)로 커밋됨
- 문서 핵심 기록: git remote가 개인 계정 `Racetamnoey/ASIM_2025` — 퇴사 전 회사 계정으로 이관 필수
- 문서 핵심 기록: 선급전환 빈 `Gbno` 수정(backend AAW 반영·검증)이 최우선 미완 작업

### 2026-07-15 by codex
- SAP 활성 원본 `createAdvanceTransfer` 317줄을 세션 기록에서 복구해 기존 Header `YI_ASIM0130N` → Item `YI_ASIM0140N` 2단계 EML 구조 유지
- 첨부본은 `Gbno`/원천 헤더/원천 품목/배분금액 0/채번 guard, 빈 EML 방지, Action CID 결과 매핑만 남김
- `DISTINCT + 1건 강제`, Deep CBA, 보상 DELETE, 전체 Root 재조회 제거; AST parse 및 abaplint Standard에서 신규 parser error 없음
- SAP 객체 수정·활성화는 하지 않았으며 AAW 실제 구문검사와 회귀 테스트는 후속 필요
### 2026-07-15 by codex
- 사용자가 전달한 `createAdvanceTransfer`에서 `Gbno`/원천 헤더/원천 품목 guard가 올바른 위치에 들어간 것을 확인
- 첨부 소스에 헤더 tuple 유일성, 품목금액 0, 채번 실패, 빈 EML, nested FAILED/MAPPED 방어를 추가
- 별도 item root 생성을 `_Item` deep CBA로 전환하고 실패 root 보상 삭제, action CID 계약, 완전한 `$self` 결과를 반영; AST/semantic 정적 분석 오류 없음
- SAP 객체 수정·활성화는 하지 않았으며 AAW 실제 구문검사와 회귀 테스트는 후속 필요

### 2026-07-15 by codex
- UI5 `SmartTable.requestAtLeastFields`에 선급전환 연결 필드를 추가해 개인화 Variant에서도 `Blino`가 `$select`에서 빠지지 않도록 수정
- 선택 B/L context를 `data.map` 전에 snapshot하고 `Reqmu/Blino` 공란이면 i18n 오류를 표시한 뒤 action 호출을 중단하도록 보완
- 검증된 `sBlino`를 중복검사와 `/createAdvanceTransfer`의 `Gbno`에 직접 사용; `npm run build` 성공
- backend fail-fast 및 운영 `6000001246/1247` 정리는 미수행

### 2026-07-15 by codex
- DFZ raw header/item, 정상 B/L source, active RAP action/parameter structure를 read-only로 교차 확인해 `Gbno` 공란을 직접 원인으로 확정
- 동일 관리번호는 세 차례 2건씩 생성됐고 앞선 `1242~1245`는 삭제 표시, 현재 `1246/1247`만 활성; 여섯 문서 모두 품목 0건
- UI는 `oObject.Blino`를 `Gbno`로 보내도록 작성돼 있으나 SmartTable 요청필드 보장이 없어 사용자 Variant별 누락 가능성이 큼
- 영구 조치는 UI 필수필드/사전검증과 backend 실패 처리이며, 현재 운영 문서 정리·재생성은 별도 승인 후 수행 필요

### 2026-07-03 by claude
- 깨진 `npm run deploy` 원인 진단: 2026년 6월 S4HC 업그레이드 후 UI host(`my425835.s4hana.cloud.sap`)가 MYSAPSSO2 reentrance-ticket 헤더 인증을 거부, `-api` host만 허용 → 401 후 무의미한 username/password 프롬프트로 fallback
- 수정: `ui5-deploy.yaml` `target.url`을 `https://my425835-api.s4hana.cloud.sap/`로 변경 (`authenticationType: reentranceTicket` 유지); transport는 `AAWK904001`(사용자 갱신)
- 환경 정비: `@sap/ux-ui5-tooling` 1.16.3 → 1.27.0 (구버전은 `-api.s4hana.cloud.sap` 도메인 매핑 없음), 상위 폴더 stray `GitHub/node_modules`를 `node_modules_stray_backup`으로 rename, 프로젝트 node_modules 클린 재설치 (`@ui5/cli` 3.11.13 유지)
- 검증: `npm run deploy` 성공 — build → reentrance ticket 인증 → Deployment Successful, 앱 경로 `/sap/bc/ui5_ui5/sap/y_asim`
- `ui5-deploy.yaml` / `package.json` / `package-lock.json` 변경분 미커밋; 상세 원인 노트는 Claude memory `s4hc-fiori-deploy-api-url`

### 2026-07-01 by codex
- 사용자 제보 화면 기준 `IS01` 수입진행현황이 `YCUBE_ASIM0910N` / `YI_ASIM0910N`을 조회함 확인
- DFZ read-only로 `REQMU 2026000131`, `REQNO 1000000131`, `ITMNO 0010` source/data 추적
- 원천 B/L item은 `2000000150=40000 KG`, `2000000187=20000 KG`로 정상이며 1차 40톤은 통관/입고 완료
- `YI_ASIM0030N_CREATED`의 `group by _blitem.blmng` 때문에 B/L 누적이 `60000 KG`가 아니라 `40000 KG` / `20000 KG` 두 행으로 갈라짐 확인
- `YI_ASIM0030N_CREATED_FINAL`과 `YI_ASIM0020N`이 각각 `Modmg=20000` / `40000` 잔량행을 만들어 `YI_ASIM0910N`에 여러 줄이 나타나는 흐름 확인

### 2026-06-29 by codex
- 첨부된 `deploy-to-abap` 설정 문서 기준으로 현재 `ui5-deploy.yaml`와 `package.json` deploy scripts 비교
- `npm run deploy-test`가 `Start deployment in test mode (Y/n)?` 확인 프롬프트에서 멈추는 것을 재현
- `ui5-deploy.yaml`에서 `log: 5`를 `verbose: true`로 교체하고 `yes: true`, `target.client: "080"` 추가
- 검증 완료: `node scripts/verify-ex-fee-distribution.js`, `npm run build`
- 재시도한 `npm run deploy-test`는 프롬프트 없이 SAP deploy/auth 단계로 진입했으나 2분 타임아웃; Codex가 만든 test deploy 프로세스만 종료했고 기존 `fiori deploy --config ui5-deploy.yaml` 프로세스는 건드리지 않음
- 이후 basic/env credential 방식으로 전환했으나 AAW/080이 `/sap/bc/adt/discovery?sap-client=080&saml2=disabled`에 대해 `401 Unauthorized` 반환; `retry: false`를 추가해 잘못된 credential에서 반복 입력 프롬프트는 제거됨

### 2026-06-29 by codex
- 신라SG 운영 DFZ(`my431813`) read-only MCP probe로 `FEENO 6000001120 / 2026`, `REQMU 2026000135`, FI `2000001599` 확인
- 부대비 코드 `26` 설정 `E02.ZCDNO-ZVALU1=ZDC2` 확인; 프론트 EX 배분은 `YI_ASIM0141N.Netwr` 기준으로 공급가액/세액을 별도 반올림
- 운영 저장 품목은 화면과 동일: `250,985+25,098=276,083`, `149,015+14,902=163,917` KRW
- FI 전표는 GRIR line을 `276,084 / 163,916` KRW로 저장해 각 1원 차이지만 총액 `440,000` KRW는 일치하는 원인 확인
- `MV00.controller.js` EX 배분을 `NetwrFees` 배분 후 총액 기준 gross를 맞추고 `WmwstFees = gross - NetwrFees`로 역산하도록 수정
- `scripts/verify-ex-fee-distribution.js` 신규 추가; 운영 케이스가 `250985/25099`, `149015/14901`로 떨어지는지 검증
- 검증 완료: `verify-ex-fee-distribution`, `verify-ig-date-copy`, `npm run build`; 배포/커밋은 미수행

### 2026-06-19 by codex
- `npm run start` 후 FLP sandbox 타일 `[IM] App` 클릭 시 `#ASIM-MAIN` 컴포넌트 로딩 실패를 headless browser 콘솔로 재현
- `ui5.yaml` 기본 `/sap` proxy는 `my425826.s4hana.cloud.sap`에 `authenticationType: reentranceTicket`로 연결됨 확인
- `/sap/.../$metadata` 38건이 XML이 아니라 `text/html` SAP login/SAML HTML로 반환되어 UI5 OData metadata가 `Invalid metadata document`로 실패
- 같은 HTML 응답이 localhost 쿠키를 누적시켜 cookie header가 약 36KB까지 커지고, 이후 `/controller/App.controller.js`, `/controller/Main.controller.js`, ushell 리소스가 `431 Request Header Fields Too Large`로 실패
- 브라우저 캐시/쿠키 삭제 후 재확인해도 `/sap/.../$metadata`는 계속 `text/html`이고, 새 브라우저 컨텍스트에서도 쿠키 38개/약 37KB가 다시 쌓여 `431` 재발 확인
- 사용자 인증 재시도 후에도 기본 `ui5.yaml`의 `/sap` proxy는 IAS SAML form HTML을 반환하고, `ui5-local.yaml`은 `my425826-api.s4hana.cloud.sap`에 대해 KeyStore credential 없음 + Basic 401로 확인
- in-app browser가 `https://my425826.s4hana.cloud.sap/sap/saml2/sp/acs/100`에서 `SAML2 service not accessible`, `No RelayState mapping found`로 종료됨 확인; 이는 인증 성공이 아니라 stale/wrong-browser SAML roundtrip 실패
- 이후 in-app browser에 `You can close this tab now` 성공 화면이 떴지만, 서버 직접 확인에서는 `/sap/.../$metadata`와 `/sap/bc/lrep/flex/settings`가 여전히 `text/html` IAS SAML form이며 `<edmx:Edmx>` 아님
- 붙여넣은 콘솔의 `App.controller.js`/`Main.controller.js` script load error는 실제 파일 누락이 아니라 `431 Request Header Fields Too Large`; `duplicate id application-ASIM-MAIN-component`는 실패 후 타일 재클릭으로 생긴 2차 오류
- 코드/설정 변경 없음; 쿠키 삭제는 증상 완화일 뿐이고 실제 조치는 SAP/Fiori tools reentranceTicket 인증 회복 또는 Basic credential 제공
### 2026-06-19 by codex
- `npm run start` 실패 원인을 프론트 코드가 아니라 PowerShell 현재 경로 형식 문제로 확인
- 오류 당시 cwd가 `Microsoft.PowerShell.Core\FileSystem::\\?\C:\Users\sun75\OneDrive\문서\GitHub\BAS_IM` 형태였고, npm script가 기본 `cmd.exe`를 사용하면서 `cmd`가 UNC cwd로 오해해 `C:\Windows`로 fallback함
- 정상 경로 `C:\Users\sun75\OneDrive\문서\GitHub\BAS_IM`에서는 `cmd /d /c cd`와 `npm exec -- fiori run --help`가 정상 동작함 확인
- 코드/설정 변경 없음; 해결은 `Set-Location -LiteralPath 'C:\Users\sun75\OneDrive\문서\GitHub\BAS_IM'`로 일반 경로로 이동 후 `npm run start`
- 참고: 현재 글로벌 Node는 `v25.8.1`; 경로 문제 해결 후 SAP Fiori tooling 호환 오류가 별도로 나오면 Node LTS로 재확인 필요

### 2026-06-18 by codex
- `webapp/view/BL/Fragments/BL01Popup.fragment.xml` 기준 B/L 생성 팝업이 `BL01PopupService`의 `YI_ASIM0031N` entitySet을 직접 조회함 확인
- DFZ read-only 조회에서 `YI_ASIM0031N`은 `REQNO 1000000131` 기준 0건, `YI_ASIM0010N` header는 미완료 상태로 확인
- `YI_ASIM0020N` item `0010`은 계약수량 `60000 KG`이나 `_created_bl` 결과 때문에 `Chk='X'`, `Modmg=0`으로 계산되어 팝업에서 제외됨 확인
- `YI_ASIM0030N_CREATED`는 기존 B/L 누적을 `40000 KG`로 정상 집계하고, `YI_ASIM0030N_CREATED_FINAL`에서 `3.LIMIT / A = ZVALU1 10` 조건 때문에 완료 처리되는 흐름 확인
- 권고 방향: `YI_ASIM0030N_CREATED_FINAL`의 완료판정을 `Reqmg * (100 - ZVALU1) / 100 <= Blmng` 또는 업무상 정확히 전량 기준으로 수정 검토

### 2026-06-15 by codex
- 첨부 Gateway 오류에서 fatal detail 확인: `PURCHASEORDERQUANTITYUNIT`, `ORDERQUANTITY`, `Please enter an order quantity`, `Please check units of measure and conversion factor`
- DFZ `YI_ASIM0010N`, `YI_ASIM0020N`, `YI_ASIM0042N`, `YI_ASIM0030N`, `YI_ASIM0040N`를 read-only 조회해 관리번호 `2026000139` 데이터 흐름 확인
- `YI_ASIM0042N` active source에서 BL 참조 item이 계약 `Reqmg/Reqms`, `Reqmg1/Reqms1`를 각각 `Blmng/Blmns`, `Blmng1/Blmns1`로 넘기는 구조 확인
- 표준 `I_Product` 기준 해당 자재들의 base unit은 `M`, 구매오더단위/가변 구매오더단위는 미설정으로 확인했으나 자재 master 자체에서는 `800156`만의 차이 없음
- `I_PurchasingInfoRecordApi01` 비교에서 `800156` PIR `5300001609`만 `VarblPurOrdUnitIsActive` 공란이고, `800139`처럼 같은 `1200 M/ROL` 변환 자재는 `VarblPurOrdUnitIsActive=1`로 확인
- 권고 방향: `800156` PIR의 가변 구매오더 단위 설정 보완이 우선이며, 백엔드 payload fallback으로는 `OrderQuantity=143`, `PurchaseOrderQuantityUnit=ROL` 등 ROL 기준 전송 또는 가격단위까지 M 기준으로 일관 변환하는 방식 검토

### 2026-06-04 by codex
- `webapp/view/IV/Fragments/IV01Popup.fragment.xml`, `IV02Popup.fragment.xml`에서 계약/B/L 팝업별 entitySet 및 create parameter 확인
- `webapp/controller/IV/IV01.controller.js`에서 `popupCreate`, `onCreate`, `_checkAdvanceTransfer` 흐름 확인
- `webapp/controller/ST/MV00.controller.js`에서 reference item read, header create, item create, `CreatedType` 저장 흐름 확인
- DFZ CDS active source 확인: `YI_ASIM0051N`, `YI_ASIM0052N`, `YI_ASIM0062N`, `YI_ASIM0063N`, `YI_ASIM0050N_CREATED_IVGB`, `YI_ASIM0130N`
- 결론: 계약참조는 계약 open 수량 기준 조기 IV 생성 경로이고, B/L참조는 B/L 생성 후 BL item/BL 금액 기준 생성 경로이며 선급 전환 검증이 추가됨

### 2026-06-04 by codex
- 사용자 보고 3건 분석 후 `MV00.controller.js` IG 일괄 복사 날짜 경로를 수정
- `_normalizeIgCopyValue`, `_applyIgShelfLifeDate`, 테이블 날짜 재포맷 경로가 date-only helper를 사용하도록 변경
- `Hsdat/Maxlz` 삭제 시 기존 `Vfdat`가 남던 조기 return 로직을 명시 초기화로 보완
- 브라우저 콘솔 로그에서 빈 sandbox config와 malformed favicon 링크를 확인해 정리
- `webapp/manifest.json`, `ui5.yaml`, `ui5-prd.yaml`, `ui5-test.yaml`, `ui5-cus.yaml`, `ui5-mock.yaml`의 UI5 runtime 기준을 `1.120.46`으로 맞춤
- `Component.js` `init: async function`을 `init: function`으로 수정해 `[FUTURE FATAL] init must not have a return value` 제거
- RED/GREEN 검증: `node scripts/verify-ig-date-copy.js`
- Startup 검증: `node scripts/verify-ui5-startup-config.js`
- UI5 임시 빌드 검증 성공; 실제 `dist`는 건드리지 않음; 인앱 브라우저는 로컬 URL을 `ERR_BLOCKED_BY_CLIENT`로 차단해 화면 검증 불가
- 신규 TR/배포 시도: `deploy-to-abap`은 기존 TR 필요 확인, `mcp__abap_adt.CreateTransport`는 응답 XML 구조 오류, SAP UX `TransportRequestService`는 stale/invalid SAML로 실패
- AAW SAML 복구 시도 결과 현재 저장 계정은 Development Tenant에서 인증 실패; `fiori deploy --testMode --authenticationType basic`도 `401`로 실패해 실제 배포 미수행

### 2026-06-01 by codex
- `webapp/view/CommonFragments/POVH.fragment.xml`에서 구매오더 참조 생성 팝업이 `YI_ASIM0011N` SmartFilter/SmartTable을 직접 조회함 확인
- `YI_ASIM0011N` active source에서 hard filter `_header.CorrespncExternalReference = ''` 확인
- DFZ SQL 확인: import header 조건 112건은 전부 `CorrespncExternalReference <> ''`; blank 조건까지 추가하면 0건
- NLY/NLY_PRD 비교 확인: `YI_ASIM0011N` source는 DFZ와 동일하나 NLY는 실제 조회 결과 573건 존재
- DFZ follow-up: 현재 데이터상 "B/L 미생성 + external reference blank" PO 후보는 0건

### 2026-04-14 by codex
- `YI_ASIM0910N`에서 `REQMU = 2026000853`, `PO = 4500029515`는 blank `MBLNR`의 `GRSTATUS = 미진행` row 1건만 존재함 확인
- 현재 관리번호 체인: `REQNO 1000000853 / ITMNO 0010 / BLINO 2000000920 / CCLNO 4000000698 / CCLNP 0010`
- 실제 GR 체인: `REQNO 1000000720 / ITMNO 0020 / BLINO 2000000792 / CCLNO 4000000601 / CCLNP 0020`, `MBLNR 5000056502`, `5000070739`
- `YI_ASIM0090N_CREATED`는 `zasimt0100n`과 `zasimt0080n`를 `Cclno/Cclyr/Cclnp`로 join하므로 현재 키 `4000000698 / 0010`는 집계뷰에 생성되지 않고, 변경한 `IsCompletelyDelivered` 로직도 적용 대상 row가 없음
- 결론: 이번 건은 지난 98%/납품완료체크 케이스가 아니라, 동일 PO의 GR이 이전 관리번호 체인에 남아 있는 연결 문제

### 2026-04-14 by codex
- 사용자에게 dev 반영용 수정안 정리 예정: 핵심 수정 포인트는 `webapp/controller/BL/BL01.controller.js`의 `/createAdvanceTransfer` 호출 직전 `oFilteredEntities`
- 현재 `oChangeEntites`에 세팅한 `Blino/Bliyr/Gbno/CreatedType` 외에도 EX01 조회용 헤더 키 `Bukrs/Ekorg/Reqno/Reqyr/Cont1` 등이 `oFilteredEntities`에서 탈락함
- 권고안은 `createAdvanceTransfer`를 전체 엔티티 사본으로 보내지 말고, 함수 import 계약 기준의 명시 파라미터 객체를 만들되 위 헤더 키를 반드시 포함시키는 방식
- EX01은 [view/EX/EX01.view.xml] 기준 `Bukrs/Reqno/Cont1/Blino` 등을 SmartFilter 기본 조회필드로 사용하므로, 생성 후 이 값들이 저장되는지로 검증 가능
- 사용자 요청에 따라 상세 수정 가이드 문서 `advance_transfer_EX01_fix_guide_2026-04-14.md` 신규 작성

### 2026-04-14 by codex
- 사용자 확인으로 신라SG 운영 URL `my431813` 확보 후, 외부 MCP stdio probe를 `C:/Users/sun75/.codex/abap_adt_dfz.env`로 read-only 연결해 재조회
- `YI_ASIM0130N` 기준 기존 부대비는 `6000000659 (02)`, `6000000654 (07)`이고 선급전환 부대비는 `6000000669 (03)`, `6000000670 (08)`로 이미 생성됨
- 선급전환 2건은 둘 다 `2026-04-13 08:02:13` 생성, `CREATEDTYPE = EX02`, `STATUS = 2`, `POSTGB/BELNR`는 비어 있음
- `YI_ASIM0032N`에는 원본 코드 `02`, `07`가 남아 있지만 `RMWWRFEESA / WMWST1FEESA / IVAMTFEESA`가 전부 `0.00`이라 UI 필터에 의해 팝업에서 제외됨
- 따라서 사용자 메시지 "선급전환할 부대비 문서가 없습니다."는 미생성 의미가 아니라 잔여 선급전환 가능 금액 0으로 인한 화면 필터 결과
- EX01 미노출 추가 확인: 실제 OData `YUI_ASIM0130N_O2/YI_ASIM0130N?$filter=Reqmu eq '2026000098'`는 `0654/0659/0669/0670` 4건을 반환함
- 다만 선급전환 `0669/0670`는 `Bukrs/Ekorg/Reqno/Cont1/Gbno/Blino` 등이 비어 있어 EX01의 저장 Variant 또는 공통 조회조건(`Bukrs=1000`, `Reqno=1000000098` 등)에 쉽게 걸려 숨겨질 수 있음
- 프론트 생성 코드 `webapp/controller/BL/BL01.controller.js`에서 `/createAdvanceTransfer` 호출 전 `oFilteredEntities`로 파라미터를 축소하면서 `Bukrs/Ekorg/Reqno/Reqyr/Cont1/Blino/Bliyr` 등을 탈락시키는 흐름 확인
### 2026-04-13 by codex
- CDS 반영 여부를 두 연결에서 읽기 전용 확인: `abap_adt_nly_prd`의 `YI_ASIM0090N_CREATED_FINAL`은 `_poitem.IsCompletelyDelivered` 기준 `chk / Modmg` 수정이 active 상태였고, `abap_adt` 쪽 active 소스는 아직 구버전이었음
- 이슈 2건 재조회 결과 `abap_adt_nly_prd` 기준 둘 다 `YI_ASIM0910N.GRSTATUS = 완료`로 확인
- 상세 확인: `4500029468 / 00010 / 0510`은 `MBLNR 5000050723`, `4500029507 / 00010 / 0900`은 `MBLNR 5000050791`로 각각 `완료`
- `YI_ASIM0090N_CREATED_FINAL`에서도 두 건 모두 `CHK = 'X'`, `MODMG = 0.000`으로 확인되어 잔량행 발생 조건이 해소된 상태
- `abap_adt` 연결은 동일 케이스 row 자체가 없고 source도 미반영이라, 이번 확인 대상 운영과 다른 환경으로 보임

### 2026-04-13 by codex
- `YI_ASIM0090N_CREATED_FINAL`, `YI_ASIM0080N`, `YI_ASIM0910N`, `YI_ASIM0030N`, `YI_ASIM0040N`, `YI_ASIM0090N_CREATED` 읽기 분석
- 입고 완료판정의 근본 로직은 `YI_ASIM0090N_CREATED_FINAL`의 `chk / Modmg / Modmg1` 계산부임을 재확인
- `3.LIMIT / C`의 98% 판정은 그대로 두고, `YI_ASIM0030N.Blche = 'X'`일 때 우선적으로 완료 처리하는 방향 제안
- 추천 변경안: `YI_ASIM0090N_CREATED_FINAL`에 `YI_ASIM0080N` 및 `YI_ASIM0030N` association 추가 후 `when _blh.Blche = 'X' then 'X'/0` 분기 삽입
- 표준 PO 확인 결과 `I_PurchaseOrderAPI01` 헤더에는 납품완료 플래그가 없고 `I_PurchaseOrderItemAPI01.IsCompletelyDelivered` 아이템 필드만 존재
- 현재 이슈 관점 추천은 `Blche`보다 `I_PurchaseOrderItemAPI01.IsCompletelyDelivered` 우선 사용: item 레벨/표준 의미 일치; `Blche`는 header 레벨이라 BL 전체 오판정 위험
- `GR_completion_CDS_change_guide_2026-04-13.md` 생성: `IsCompletelyDelivered` 기준안과 `Blche` 기준안 모두 문서화, 순환참조 회피를 위해 `YI_ASIM0090N_CREATED`에 키 추가 후 `FINAL`에서 association 하는 방식으로 정리
- 현재 화면 이슈 기준 downstream 사용 필드는 `chk`와 `Modmg`; `YI_ASIM0080N`는 `_created_gr.Modmg`만 사용하므로 `Modmg1`이 실제 뷰에 없으면 이번 수정 범위에서 제외 가능

### 2026-04-10 by codex
- `3.LIMIT` 수량 검증이 `ZVALU1(미달한도)`가 아니라 `ZVALU2(초과한도)`만 사용하는 점 재확인
- `FieldValidators.calcuateMaxQuantiy()`가 `mxmldPrcnt = parseFloat(codeResponse[0].Zvalu2)`로 상한만 계산함
- 따라서 계약 100, BL 9 입력은 현재 로직상 에러 아님; 누적수량이 상한 초과할 때만 막힘
- 운영 SQL 재조회 결과 `3.LIMIT`의 `A/B/C` 모두 `ZVALU1=95`, `ZVALU2=1000` 확인
- 조사 내용을 `LIMIT_ZVALU1_ZVALU2_analysis_2026-04-10.md`로 문서화

### 2026-04-09 by codex
- `MV00.controller.js`와 `FieldValidators.js`를 추적해 수량 한도 로직 위치 확인
- `3.LIMIT` 적용 단계 확인: B/L=`A`, 통관예정=`B`, 통관=`B`, 입고=`C`
- 실제 조회 로직은 `MV00` 본문이 아니라 `FieldValidators.calcuateMaxQuantiy()`에서 `YI_ASIM0001N`를 읽는 구조 확인
- 읽기 전용 SQL 조회로 운영 설정 확인: `YI_ASIM0001N`의 `3.LIMIT`는 `A/B/C` 모두 존재, 현재 `ZVALU2=1000`
- 코드 변경 없음, 조사만 수행

### 2026-04-08 by claude
- BAS_IM에 handoff 프로토콜 세팅
- `AGENTS.md` 맨 위에 handoff 섹션 prepend (기존 Production Safety / CDS 조사 규칙은 전부 보존)
- `CLAUDE.md` 신규 생성 (AGENTS.md와 동일한 프로덕션 안전 규칙 복제 + openclaw/Claude 전용 지시)
- `HANDOFF.md` 최초 생성
- 실제 BAS_IM 코드나 백엔드는 건드리지 않음

## 📝 Next Steps
Keep future evidence and one-off tools under `C:/Users/sun75/.codex/archives/BAS_IM/`. The SAP follow-ups below are historical and require a separate user request before resuming.

1. Review shilla-import-readiness-028.md with the user. Confirm destination root/package mapping and the missing I_Product.YY1_PROD_UIJE_PRD semantics/exposure. No implementation is authorized by providing a Git URL/token. Existing authentication worked without the pasted token; do not copy that token into files or commands.
2. Before an approved import, compare target package assignments and the two changed released CDS/table layouts, resolve global collisions, supported transport/owner constraints, and missing runtime configuration. Six sampled released CDS sources match and are reuse candidates. The Git snapshot has no UI5 executable payload or SRVC/SPRX definitions; frontend and model setup are separate checks. No internal-table edits or authorization bypass.
3. If cleanup is chosen again, the exact 45 external objects remain the last authorized external deletion scope (eleven removed); nine more services/three IAM links remain unapproved. Old IAM lock/link issue is resolved. Neither ZAMK900835 (929 entries/three tasks) nor ZAMK900007/KD may be released/force-unlocked automatically. Review the mutation guard before any explicitly authorized next step.

### Previous issue follow-up (Shilla posting-link repair)
1. 현업 화면 새로고침 후 부대비 `6000001458`의 전기여부 `예`, 송장/FI 링크 이동을 최종 확인
2. 운영 확인 증적을 남긴 뒤 일회성 복구 클래스의 실행 권한 회수 또는 객체 제거 여부 결정
3. 개발계에서 `post_action`의 HTTP 2xx/JSON 구조화 파싱, 외부 성공 후 로컬 저장 실패 복구, 중복 방지 검증을 보완
4. 동일 증상 재발 여부를 모니터링하고 발생 시 HTTP/Gateway 원문을 보존
5. 기존 선급전환 `createAdvanceTransfer` AAW 반영 및 운영 `6000001246/1247` 정리는 별도 작업으로 유지

## ⚠️ Gotchas / Notes
- **git remote가 개인 계정** (`Racetamnoey/ASIM_2025`) — 담당자 퇴사 전 회사 계정 이관 필요. 상세는 `인수인계서_수입솔루션.md` 참조.
- **AAW 배포는 반드시 `-api` host 사용**: `ui5-deploy.yaml` `target.url` = `https://my425835-api.s4hana.cloud.sap/` — UI host(`my425835.s4hana.cloud.sap`)는 2026년 6월 S4HC 업그레이드 이후 reentrance-ticket 인증을 401로 거부함. yaml을 UI host로 되돌리면 배포가 다시 깨짐.
- `@sap/ux-ui5-tooling`은 1.27.0 이상 유지 필요 (1.16.3은 `-api.s4hana.cloud.sap` 도메인 매핑이 없음)
- `C:\Users\sun75\OneDrive\문서\GitHub\node_modules_stray_backup` — 실수 설치된 상위 폴더 node_modules를 rename한 것 (모듈 해석 오염 원인). 원복 금지.
- **유지보수 모드 ≠ 실험 가능**: 운영 중인 고객사 코드. 회귀 방지가 모든 "개선"보다 우선. 문제 해결 최소 범위만 건드릴 것.
- **실제 SAP 운영 백엔드 연결됨** — `abap_adt` MCP 사용 시 READ-only 강제. 쓰기 금지. 자세한 건 AGENTS.md/CLAUDE.md "Production Safety" 섹션 참조.
- **시스템 구분 기준(사용자 확인)**: `JBC` = 위딘/다인 개발, `NLY` = 위딘/다인 운영, `AAW` = 신라SG 개발
- `YI_ASIM0011N` DFZ 조사 결과: import-relevant PO는 header `CorrespncExternalReference`가 비어 있지 않은 데이터가 정상 패턴처럼 보임
- **GR status 케이스 구분**: `REQMU 2026000657`은 동일 통관키 내 완료판정 문제였고, `REQMU 2026000853`은 동일 PO의 GR가 이전 관리번호 체인(`2026000720`)에 남아 있는 연결 문제
- **DINE과 혼동 주의**: DINE은 같은 수입 솔루션의 **다른 고객사 커스텀 버전**. BAS_IM에서 고친 것을 그대로 DINE에 복사하면 안 됨 (프로세스 차이 존재).
- **RAP 백엔드**는 Codex IDE + abap_adt MCP에서 주로 작업. UI5/Fiori 프론트는 어느 툴에서든 가능.
- **OneDrive 경로** — 심볼릭 링크 불안정. `AGENTS.md`와 `CLAUDE.md`는 실제 파일로 중복 유지 중. Production Safety 섹션 변경 시 두 파일 다 수정 필수.
- `package.json`, `ui5*.yaml` 여러 개 있음 (cus/deploy/local/mock/prd/test) — 환경별 빌드 설정.

## 📚 Related Files
Archive resolution: moved paths below are relative to `C:/Users/sun75/.codex/archives/BAS_IM/2026-12-10/files/`. Root `abap/`, `scripts/verify-*.js`, and `test/` paths instead resolve under `C:/Users/sun75/.codex/archives/BAS_IM/2026-12-10/followup/files/`. Application and instruction paths still resolve against this repository. `manifest.json` in the archive parent records every moved file and its SHA-256.

- `artifacts/tdd-cleanup-2026-09-28/shilla-import-readiness-028.md` — current read-only assessment, concrete missing field, reuse candidates and limits
- `artifacts/tdd-cleanup-2026-09-28/shilla-object-comparison-028.json` / `inventory-before-import-review-028.json` — pinned Git identities versus refreshed 824-entry TDD inventory
- `artifacts/tdd-cleanup-2026-09-28/import-read-results-028.json` / `import-field-check-028.json` / `shilla-source-comparison-028.json` — active source/package reads and successful product-column verification, business rows omitted
- `scripts/shilla-import-review.cjs` / `scripts/shilla-import-source-compare.cjs` / `scripts/tdd-import-read.cjs` — read-only comparison tools, fixed TDD MCP target, no credential persistence
- `artifacts/tdd-cleanup-2026-09-28/service-dependency-review-027.md` / `proposed-service-scope-027.json` — pending nine-service deletion and three-link removal proposal; apps/catalogs/other links preserved
- `artifacts/tdd-cleanup-2026-09-28/external-consumers-approved-025.json` / `verified-primary-025-027.json` / `inventory-after-026.json` — current 45-object authorization, seven further verified removals, total 302 and remaining root inventory 824
- `artifacts/tdd-cleanup-2026-09-28/dependency-closure-027.json` / `catalog-review-027.json` — read-only downstream reference traversal and shared IAM metadata
- `scripts/tdd-cleanup-dependency-review.cjs` — bounded reusable native read-only dependency traversal; never deletes
- `artifacts/tdd-cleanup-2026-09-28/further-consumers-review-024.md` / `further-external-consumers-024.json` — historical fifteen-object review; all fifteen subsequently approved
- `artifacts/tdd-cleanup-2026-09-28/external-consumers-approved-024.json` / `verified-primary-024.json` — historical thirty-object authorization and five verified removals
- `artifacts/tdd-cleanup-2026-09-28/api-states-024.json` / `api-where-used-024.json` — native API capabilities and full-type usages, no API changes
- `artifacts/tdd-cleanup-2026-09-28/inventory-after-023.json` / `transport-review-023.json` — unchanged 825 root entries and complete read-only ZAMK900835 review
- `artifacts/tdd-cleanup-2026-09-28/deletion-blocker.md` — confirmed deletion outcomes, false-success connector diagnosis, and resume guard
- `artifacts/tdd-cleanup-2026-09-28/package-scope.json` — current YASIM/ZIM priority inventory
- `scripts/tdd-package-cleanup.cjs` / `scripts/tdd-cleanup-probe.cjs` — scoped native MCP mutation and read-only verification helpers; fresh checks and live scope guards remain required
- `artifacts/tdd-cleanup-2026-09-28/inventory-after-016.json` / `verified-primary-016.json` — historical 1,101-entry snapshot and fifty independently absent batch 016 objects
- `artifacts/tdd-cleanup-2026-09-28/coordination-state.json` — scope approvals, preserved-app exception, old IAM lock and current checkpoint
- `artifacts/tdd-cleanup-2026-09-28/inventory-after-022.json` / `verified-primary-017-022.json` — historical 825-entry snapshot and 150 independently absent primary objects
- `artifacts/tdd-cleanup-2026-09-28/iam-detach-017.json` / `iam-final-after-022.json` — successful detach/unlock and preserved final IAM app
- `artifacts/tdd-cleanup-2026-09-28/external-consumers-review.md` / `external-consumers-022.json` — exact 30-object outside-scope review, not a deletion approval
- `artifacts/tdd-cleanup-2026-09-28/README.md` — cleanup scope, live evidence, partial snapshot limitations and next steps
- `artifacts/tdd-cleanup-2026-09-28/inventory.json` — candidate objects and TDD 080 counts, not a deletion allowlist
- `ZCL_ASIM_REPAIR_EX_LINK.clas.abap` — 부대비 `6000001458` 기존 송장/FI 연결정보 EML 보정 및 자동/수동 원복 클래스 초안
- `인수인계서_수입솔루션.md` — 수입 솔루션 종합 인수인계 문서 (2026-07-22 작성, 미커밋)
- `AGENTS.md` / `CLAUDE.md` — 에이전트 시스템 프롬프트 (Production Safety 포함)
- `webapp/view/BL/BL01.view.xml` — B/L SmartTable 필수 요청필드 설정
- `webapp/controller/BL/BL01.controller.js` — `createRefDoc` 및 `createAdvanceTransfer` payload
- `advance_transfer_EX01_fix_guide_2026-04-14.md` — 과거 동일 증상 기록(현재 backend 계약 기준 재검토 필요)
- `README.md`
- `package.json`
- `ui5.yaml`
- `webapp/view/IV/Fragments/IV01Popup.fragment.xml` — 계약참조 생성 popup
- `webapp/view/IV/Fragments/IV02Popup.fragment.xml` — B/L참조 생성 popup
- `webapp/controller/IV/IV01.controller.js` — IV list/popup selection flow
- `webapp/controller/ST/MV00.controller.js` — 공통 reference create/save flow
- `IG_bulk_copy_worklog.md` — IG bulk copy 작업 로그
- `reqmu_2026000657_grstatus_analysis.md` — GR status 분석 케이스
- `reqmu_2026000853_grstatus_analysis.md` — 신규 GR status 분석 케이스
- `CODEX_ABAP_ADT_AUTH_RECOVERY_GUIDE.md` — ADT 인증 복구
- `CODEX_ABAP_ADT_MCP_PLAYBOOK.md` — ADT MCP 플레이북


## OData publication follow-up (2026-09-28)
- User explicitly authorized publishing all services required by the import frontend and listing failures separately.
- Verified TDD host my407000.s4hana.cloud.sap, ZAM client 080. Scope: 33 unique manifest services, FIN_CLRG_RSET_SRV in the controller, and the attachment V4 binding (manifest remains unchanged).
- 29 newly published; YAPI_ASIM_CURRATE_O2 was already published. Final independent SRVB reads confirm 30/34 custom bindings published. Standard FIN_CLRG_RSET_SRV metadata is already available. Metadata checks: 32/35 HTTP 200 with Edmx.
- Four publication exceptions: YUI_ASIM0010N_O2 and YUI_ASIM0010C_O2 have missing inbound IWSG errors; YUI_ASIM0013N and YUI_ASIM_ATTACH are readable as active SRVB but publication reports the binding does not exist. Do not equate that publication message with complete repository absence.
- YUI_ASIM0010C_O2 metadata returns 200 despite published=false. Main contract and purchase-contract metadata return 403 /IWFND/MED/170. Attachment returns UCON 403. No UCON/security bypass or backend business-logic repair was performed.
- Publication requests sometimes time out after the server changes state. Judge completion from a fresh SRVB read and metadata, not the MCP success wrapper or HTTP status alone.
- Outputs: odata-publish-result.md, odata-publish-all.csv, odata-publish-exceptions.csv, odata-publish-evidence.json, odata-runtime-verification.json under the current Codex workspace outputs directory. No business data was created or modified and no transport was released.




- Browser verification passed in a separate ZAM/080 new-contract screen (4310/4310): configured item inputs are editable. Evidence: import-item-create-enabled.png in the task outputs. No business document was saved; the user's original tab was preserved.

## TDD Contract Save Repair (2026-09-29)
- Restored IM01/IMIF Fieldcre from archived seed, including mandatory Cont1. IMIT was unchanged (OData verification).
- Staged TDD MV00 now checks Cont1 before create, detects inner batch errors and refuses item processing without a created UUID. Original repo webapp is unchanged.
- Built and deployed YASIM_LATEST through ZAMK901608; deployed preload and manifest match. Regression tests for header failures and success passed. No business document save was executed.
