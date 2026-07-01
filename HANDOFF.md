# HANDOFF

> 🤖 Auto-maintained by scribe. Other agents: read this at session start, update at session end.

## 🎯 Current Task
**신라SG 운영 관리번호 2026000131 수입진행현황 분할 B/L 3줄 표시 분석** — 계약 60톤이 B/L 40톤/20톤으로 분할됐고 1차 40톤은 통관/입고 처리됐으나, `IS01` 수입진행현황에서 기대보다 여러 줄로 보이는 원인 확인.

최근 참고할 워크로그:
- `IG_bulk_copy_worklog.md` — IG 일괄 복사 기능 최초 구현/검증 로그
- `reqmu_2026000657_grstatus_analysis.md` — 기존 GR status 케이스 참고
- `CODEX_ABAP_ADT_AUTH_RECOVERY_GUIDE.md` / `CODEX_ABAP_ADT_MCP_PLAYBOOK.md` — ADT MCP 운영 참고

## 📍 Status
**원인 확인 / 코드 수정 미수행**
- `IS01` 화면은 `YUI_ASIM0910N_O2`의 `YCUBE_ASIM0910N`을 조회하며 backend source는 `YI_ASIM0910N`
- DFZ read-only 조회: `YI_ASIM0040N` 기준 `REQNO 1000000131 / ITMNO 0010` B/L item은 정상 2건: `2000000150=40000 KG`, `2000000187=20000 KG`
- 1차 B/L `2000000150`은 `YI_ASIM0080N` 통관 `4000000112 / 0010`, `CHK_GR='X'`, `MODMG_GR=0`; `YI_ASIM0100N` 입고 `5000001095 / 2026 / 0001`, `GRMNG=40000 KG`
- 직접 원인은 `YI_ASIM0030N_CREATED`가 `sum(_blitem.blmng)`를 하면서도 `group by _blitem.blmng`를 포함해 분할 B/L `40000 / 20000`을 한 누적행 `60000`으로 합치지 못하는 것
- 그 결과 `YI_ASIM0030N_CREATED_FINAL`이 `60000-20000=40000`, `60000-40000=20000` 잔량 두 행을 만들고, `YI_ASIM0020N` 및 `YI_ASIM0910N`에 중복/잔량행이 전파됨
- 현재 DFZ `3.LIMIT / A` 설정은 `ZVALU1=95`, `ZVALU2=1000`; 누적이 `60000`으로 합쳐지면 95% 완료판정도 충족됨

## ✅ Last Session (2026-07-01 by codex)
- 사용자 제보 화면 기준 `IS01` 수입진행현황이 `YCUBE_ASIM0910N` / `YI_ASIM0910N`을 조회함 확인
- DFZ read-only로 `REQMU 2026000131`, `REQNO 1000000131`, `ITMNO 0010` source/data 추적
- 원천 B/L item은 `2000000150=40000 KG`, `2000000187=20000 KG`로 정상이며 1차 40톤은 통관/입고 완료
- `YI_ASIM0030N_CREATED`의 `group by _blitem.blmng` 때문에 B/L 누적이 `60000 KG`가 아니라 `40000 KG` / `20000 KG` 두 행으로 갈라짐 확인
- `YI_ASIM0030N_CREATED_FINAL`과 `YI_ASIM0020N`이 각각 `Modmg=20000` / `40000` 잔량행을 만들어 `YI_ASIM0910N`에 여러 줄이 나타나는 흐름 확인

## 📚 Previous Sessions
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
1. 1차 수정 대상은 `YI_ASIM0030N_CREATED`: `group by _blitem.blmng` 제거하고 계약키/단위 기준으로 `sum(_blitem.blmng)`가 한 행이 되게 수정
2. 수정 후 `YI_ASIM0030N_CREATED_FINAL`에서 `REQNO 1000000131 / ITMNO 0010`이 `Blmng=60000`, `Chk='X'`, `Modmg=0`으로 떨어지는지 확인
3. `YI_ASIM0020N`이 같은 계약품목을 1행만 반환하는지, `YI_ASIM0910N`에서 불필요 잔량행이 사라지는지 확인
4. 회귀 확인: 부분 B/L이 실제로 남아야 하는 케이스(예: 계약 60톤 중 B/L 40톤만 생성)와 완전 분할 완료 케이스를 함께 조회

## ⚠️ Gotchas / Notes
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
- `AGENTS.md` / `CLAUDE.md` — 에이전트 시스템 프롬프트 (Production Safety 포함)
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
