# 선급전환 문서 EX01 미노출 수정 가이드

작성일: 2026-04-14

## 목적

- 선급전환 문서는 실제 생성되는데 EX01 조회화면에서 보이지 않는 문제의 수정 포인트를 정리
- dev 시스템에서 바로 반영할 수 있도록 프론트 수정안과 백엔드 점검 포인트를 함께 문서화
- 운영 반영 전 검증 기준까지 한 번에 정리

## 문제 현상

- BL 화면에서 선급전환 생성 수행
- 시스템상 선급전환 문서는 실제 생성됨
- 그런데 EX01 부대비 리스트에서는 해당 선급전환 문서가 보이지 않음
- 다시 선급전환을 생성하려고 하면 `선급전환할 부대비 문서가 없습니다.` 메시지가 발생

## 운영 확인 결과

신라SG 운영(`my431813`)에서 `REQMU = 2026000098` 기준으로 아래를 확인함.

- 기존 부대비
  - `6000000659 / 02`
  - `6000000654 / 07`
- 선급전환 부대비
  - `6000000669 / 03`
  - `6000000670 / 08`
- 즉 문서는 미생성이 아니라 **이미 생성된 상태**

추가 확인 결과:

- `YI_ASIM0032N`의 원본 `02`, `07`은 선급전환 잔액 필드가 모두 `0`
- 그래서 선급전환 팝업에서 생성 대상이 더 이상 안 잡힘
- EX01 서비스 `YI_ASIM0130N`는 `REQMU`만으로 조회하면 선급전환 문서도 반환함
- 하지만 실제 생성된 선급전환 문서에는 `Bukrs`, `Ekorg`, `Reqno`, `Cont1`, `Blino`, `Gbno` 등이 비어 있음
- EX01은 이 필드들로 조회/Variant를 많이 타기 때문에 화면에서 쉽게 누락됨

즉 핵심은 아래 한 줄이다.

- **문서는 생성되지만 EX01 조회용 헤더값이 비어 있는 상태로 저장되어 화면에서 안 보인다**

---

## 결론

- 1차 원인은 프론트 `BL01.controller.js`의 선급전환 생성 파라미터 축소 로직
- 현재 코드가 생성 직전 객체를 `oFilteredEntities`로 다시 좁히면서 EX01 조회용 헤더값을 누락시킴
- 따라서 dev에서는 우선 프론트 호출 파라미터를 보강해야 함
- 추가로 백엔드 `createAdvanceTransfer` 구현에서도 누락 필드 초기값 방어로직을 넣는 것을 권장

---

## 1. 프론트 수정 대상

수정 파일:

- `webapp/controller/BL/BL01.controller.js`

핵심 구간:

- [BL01.controller.js](webapp/controller/BL/BL01.controller.js) `createRefDoc`
- 대략 `752 ~ 880` 라인 구간

### 현재 문제 흐름

현재 로직은 아래 순서로 동작한다.

1. 참조 부대비 문서 `oPreDocument`를 읽음
2. `oChangeEntites`에 참조 문서 전체 필드를 복사
3. 선급전환 생성용 값 세팅
   - `Zcdno`
   - `Feegb`
   - `Uuid`
   - `CreatedType`
   - `Blino`
   - `Gbno`
   - `Bliyr`
   - 금액/일자
4. 그런데 직후 `oFilteredEntities`를 새로 만들면서 필드를 대폭 축소
5. 이때 EX01 조회에 필요한 헤더값이 빠짐
6. 그 축소된 객체를 `/createAdvanceTransfer`에 전달

문제 구간은 현재 아래와 같다.

```javascript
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
  ZtermFees: oChangeEntites.ZtermFees || '' || '',
  Bupla: oChangeEntites.Bupla || '1000' || '1000'
};
```

여기에는 아래 값이 없다.

- `Bukrs`
- `Ekorg`
- `Reqno`
- `Reqyr`
- `Cont1`
- `Blino`
- `Bliyr`

실제 운영 생성 결과에서 위 필드들이 비어 있었고, 그 때문에 EX01 미노출이 발생한 것으로 판단된다.

---

## 2. 프론트 수정 원칙

수정 원칙은 단순하다.

- `oFilteredEntities`를 없애거나
- 최소한 EX01 조회 및 후속 로직에 필요한 헤더 필드를 반드시 포함시켜야 한다

권장 방식은 다음과 같다.

### 권장 방식

- `oFilteredEntities`로 전체 엔티티를 애매하게 축소하지 말고
- `/createAdvanceTransfer`에 넘길 `oParams`를 명시적으로 다시 만든다
- 금액/일자/코드 필드와 함께 EX01 조회용 헤더 키도 반드시 포함시킨다

이 방식이 좋은 이유:

- 어떤 필드를 함수 import에 넘기는지 명확해짐
- 추후 운영 이슈 시 누락 필드를 찾기 쉬움
- 참조 문서/선택 문서 어느 쪽 값이 우선인지 코드로 드러남

---

## 3. 프론트 수정 상세안

### 3-1. 유지해야 할 기존 세팅

아래 세팅은 그대로 유지한다.

```javascript
oChangeEntites['Zcdno'] = oDocType;
oChangeEntites['Feegb'] = 'B';
oChangeEntites['Uuid'] = Uuid;
oChangeEntites['CreatedType'] = "EX02";
oChangeEntites['Blino'] = oObject.Blino;
oChangeEntites['Gbno'] = oObject.Blino;
oChangeEntites['Bliyr'] = oObject.Bliyr;
oChangeEntites['RmwwrFees'] = oCurrentData.RmwwrFees;
oChangeEntites['Wmwst1Fees'] = oCurrentData.Wmwst1Fees;
oChangeEntites['IvamtFees'] = (parseFloat(oCurrentData.RmwwrFees) + parseFloat(oCurrentData.Wmwst1Fees)).toString();
oChangeEntites['BudatFees'] = oToday;
oChangeEntites['Zfbdt'] = oToday;
oChangeEntites['Fbedt'] = oToday;
```

단, 여기에서 끝내지 말고 아래 헤더 필드도 명시적으로 보강하는 것을 권장한다.

```javascript
oChangeEntites['Bukrs'] = oChangeEntites['Bukrs'] || oPreDocument.Bukrs || oObject.Bukrs;
oChangeEntites['Ekorg'] = oChangeEntites['Ekorg'] || oPreDocument.Ekorg || oObject.Ekorg;
oChangeEntites['Reqno'] = oChangeEntites['Reqno'] || oPreDocument.Reqno || oObject.Reqno;
oChangeEntites['Reqyr'] = oChangeEntites['Reqyr'] || oPreDocument.Reqyr || oObject.Reqyr;
oChangeEntites['Cont1'] = oChangeEntites['Cont1'] || oPreDocument.Cont1 || oObject.Cont1;
```

### 3-2. `oFilteredEntities` 대신 `oParams`를 직접 구성

기존 `oFilteredEntities` 블록 전체를 제거하고 아래 방식으로 교체하는 것을 권장한다.

```javascript
var oParams = {
  Reqmu: oChangeEntites.Reqmu || '',
  Bukrs: oChangeEntites.Bukrs || oPreDocument.Bukrs || oObject.Bukrs || '',
  Ekorg: oChangeEntites.Ekorg || oPreDocument.Ekorg || oObject.Ekorg || '',
  Reqno: oChangeEntites.Reqno || oPreDocument.Reqno || oObject.Reqno || '',
  Reqyr: oChangeEntites.Reqyr || oPreDocument.Reqyr || oObject.Reqyr || '',
  Cont1: oChangeEntites.Cont1 || oPreDocument.Cont1 || oObject.Cont1 || '',
  Blino: oObject.Blino || oChangeEntites.Blino || '',
  Bliyr: oObject.Bliyr || oChangeEntites.Bliyr || '',
  Gbno: oObject.Blino || oChangeEntites.Gbno || '',
  Zcdno: oChangeEntites.Zcdno || '',
  Feegb: oChangeEntites.Feegb || 'B',
  CreatedType: oChangeEntites.CreatedType || 'EX02',
  LifreFees: oChangeEntites.LifreFees || '',
  Mwskz: oChangeEntites.Mwskz || '',
  WaersFees: oChangeEntites.WaersFees || '',
  Zlsch: oChangeEntites.Zlsch || '',
  ZtermFees: oChangeEntites.ZtermFees || '',
  Bupla: oChangeEntites.Bupla || '1000',
  Bletd: oChangeEntites.Bletd || '',
  Bktxt: oChangeEntites.Bktxt || '',
  BudatFees: oChangeEntites.BudatFees || '',
  Zfbdt: oChangeEntites.Zfbdt || '',
  RmwwrFees: parseFloat(oCurrentData.RmwwrFees || 0),
  Wmwst1Fees: parseFloat(oCurrentData.Wmwst1Fees || 0),
  IvamtFees: parseFloat(oCurrentData.RmwwrFees || 0) + parseFloat(oCurrentData.Wmwst1Fees || 0)
};
```

그 다음 날짜 필드 포맷팅은 `oChangeEntites`가 아니라 `oParams` 기준으로 수행하면 된다.

즉 아래 흐름이 더 자연스럽다.

1. `oChangeEntites`에 참조/파생 값 세팅
2. `oParams`를 명시적으로 구성
3. `oParams.BudatFees`, `oParams.Zfbdt`, `oParams.Bletd` 날짜 포맷 변환
4. `/createAdvanceTransfer` 호출

---

## 4. 왜 이 필드들이 꼭 필요한가

EX01은 아래 필드들을 조회 조건으로 적극 사용한다.

파일:

- `webapp/view/EX/EX01.view.xml`

확인 포인트:

- SmartFilterBar 기본 필드에 `Bukrs`, `Ekorg`, `Reqmu`, `Reqno`, `Cont1`, `Blino` 포함
- Variant도 저장되므로 사용자가 평소 쓰던 조회조건이 남아 있을 가능성이 큼

즉 선급전환 문서 생성 후 아래 값이 비어 있으면 EX01에서 누락될 가능성이 매우 높다.

- `Bukrs`
- `Ekorg`
- `Reqno`
- `Cont1`
- `Blino`

운영 실데이터도 이 패턴과 일치했다.

---

## 5. 권장 추가 보완: 백엔드 방어로직

프론트 수정만으로도 해결될 가능성이 높지만, 실제 운영 데이터에서는 `Gbno`까지 비어 있었다.

즉 아래 가능성도 있다.

- 프론트에서 넘겨도
- `createAdvanceTransfer` 백엔드 구현이 일부 필드를 저장하지 않음

그래서 dev에서 시간이 허용되면 백엔드도 같이 보완하는 것이 가장 안전하다.

### 백엔드 권장 보완 내용

`createAdvanceTransfer` 구현 클래스/메서드에서 아래 필드가 initial이면 참조문서 또는 BL 기준으로 다시 채운다.

- `Bukrs`
- `Ekorg`
- `Reqno`
- `Reqyr`
- `Cont1`
- `Blino`
- `Bliyr`
- `Gbno`

권장 우선순위:

1. 함수 import 입력값
2. 참조 부대비 문서
3. BL 헤더
4. 수입계약 헤더

이렇게 방어하면:

- 프론트 누락이 있어도 저장 데이터 품질이 망가지지 않음
- 추후 다른 화면/배치/외부 호출 경로에도 안전함

---

## 6. dev 반영 순서 권장안

### Step 1. 프론트 먼저 수정

- `BL01.controller.js`에서 `oFilteredEntities` 제거 또는 보강
- `oParams` 명시 구성 방식으로 변경

### Step 2. dev에서 선급전환 신규 생성 테스트

테스트 시 확인 항목:

- EX02 생성 성공 여부
- 생성된 부대비번호 확인
- `YI_ASIM0130N` 또는 `zasimt0130n`에서 아래 필드 populated 여부 확인
  - `Bukrs`
  - `Ekorg`
  - `Reqno`
  - `Reqyr`
  - `Cont1`
  - `Blino`
  - `Bliyr`
  - `Gbno`

### Step 3. EX01 조회 테스트

아래 조건으로 각각 확인:

1. `Reqmu`만으로 조회
2. 일반 사용자 기본 Variant로 조회
3. `Bukrs + Reqno + Cont1` 조합으로 조회

세 경우 모두 선급전환 문서가 보여야 정상이다.

### Step 4. 재생성 차단 로직 재확인

생성 후에는 다시 선급전환 팝업에서 해당 원본 문서가 후보에서 빠져야 정상이다.

이 부분은 기존 로직대로 정상이다.

- `YI_ASIM0032N` 잔액이 `0`이면 팝업 후보 제외
- 메시지 `선급전환할 부대비 문서가 없습니다.` 발생 가능

즉 수정 목적은 재생성 허용이 아니라 **기생성 문서의 EX01 정상 노출**이다.

---

## 7. 최소 수정안과 안전 수정안

### 최소 수정안

- `oFilteredEntities`에 아래 필드만 추가
  - `Bukrs`
  - `Ekorg`
  - `Reqno`
  - `Reqyr`
  - `Cont1`
  - `Blino`
  - `Bliyr`

장점:

- 영향 범위가 가장 작음

단점:

- 어떤 필드를 함수에 넘기는지 구조가 여전히 불명확함
- 나중에 같은 누락이 다시 생기기 쉬움

### 안전 수정안

- `oFilteredEntities` 자체를 없애고 `oParams`를 명시 구성
- 백엔드 `createAdvanceTransfer`에도 initial fallback 방어 추가

장점:

- 원인 제거가 가장 명확함
- 운영 재발 방지에 유리

단점:

- 수정 범위가 최소안보다 약간 큼

이번 케이스는 **안전 수정안**을 권장한다.

---

## 8. 최종 권장 결론

- 프론트 `BL01.controller.js`에서 `/createAdvanceTransfer` 호출 직전 파라미터 축소 로직을 수정할 것
- 최소한 `Bukrs/Ekorg/Reqno/Reqyr/Cont1/Blino/Bliyr/Gbno`는 반드시 전달할 것
- 가능하면 `oFilteredEntities` 대신 명시적 `oParams` 방식으로 바꿀 것
- 백엔드 `createAdvanceTransfer`에서도 동일 필드 initial 방어를 넣을 것
- 검증은 생성 성공 여부가 아니라 **생성된 EX02 문서의 헤더 필드 populated 여부 + EX01 노출 여부**로 할 것

이 케이스의 본질은 아래 한 줄이다.

- **선급전환 생성 자체는 정상이나, EX01 조회용 헤더값 누락으로 인해 화면에서 숨겨지는 문제**
