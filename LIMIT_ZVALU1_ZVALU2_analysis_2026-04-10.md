# 3.LIMIT ZVALU1 / ZVALU2 조사 메모

작성일: 2026-04-10

## 목적

- `3.LIMIT` 코드에서 `ZVALU1(미달한도)`와 `ZVALU2(초과한도)`가 실제로 어디에 쓰이는지 확인
- `MV00` 기반 B/L, 통관예정, 통관, 입고 생성 시 수량 검증이 어떤 값으로 동작하는지 정리

## 결론

- 현재 수량 검증 로직은 `3.LIMIT`의 `ZVALU2`만 사용한다.
- `3.LIMIT`의 `ZVALU1(미달한도)`는 현재 확인한 범위에서 수량 검증에 사용되지 않는다.
- 따라서 예를 들어 계약수량이 100이고 B/L 수량을 9로 입력하더라도, `미달한도 10%` 때문에 막히는 구조는 아니다.
- 현재 구현은 "최소수량 보장"이 아니라 "최대허용수량 초과 방지" 방식이다.

## 핵심 로직

위치: `webapp/controller/FieldValidators.js`

```js
readQueue.push(readService(codeService, '/YI_ASIM0001N', codeFilter));

var mxmldPrcnt = parseFloat(codeResponse[0].Zvalu2);
var oRootData = rootResponse[0];
var mxmQntty = parseFloat(oRootData[pKey.rootQty]) * mxmldPrcnt / 100;
```

```js
if (inputData + crtdQty > mxmQntty) {
    processMaxError(context, pText, (mxmQntty - crtdQty).toFixed(2));
    return;
}

if (inputData > mxmQntty) {
    processMaxError(context, pText, mxmQntty.toFixed(2));
} else {
    processData(context);
}
```

해석:

- `mxmldPrcnt`는 `Zvalu2`에서 읽는다.
- 최대 허용수량은 `기준수량 x ZVALU2 / 100`으로 계산한다.
- 이미 생성된 누적수량 + 현재 입력수량이 최대 허용수량을 넘는지만 검사한다.
- `ZVALU1(미달한도)`는 이 계산에 들어가지 않는다.

## 단계별 적용 코드

### 1. B/L 생성

- 필드: `BLMNG`
- 코드: `3.LIMIT / A`
- 위치: `webapp/controller/FieldValidators.js`

```js
var pKey = {
    code : '3.LIMIT',
    cdno : 'A',
    root : 'Reqno',
    target : 'Itmno',
    rootQty : 'Reqmg',
    targetQty : 'Blmng'
};
```

### 2. 통관예정 생성

- 필드: `ECCMNG`
- 코드: `3.LIMIT / B`

```js
var pKey = {
    code : '3.LIMIT',
    cdno : 'B',
    root : 'Blino',
    target : 'Blinp',
    rootQty : 'Blmng',
    targetQty : 'Eccmng'
};
```

### 3. 통관 생성

- 필드: `CCLMNG`
- 코드: `3.LIMIT / B`

```js
var pKey = {
    code : '3.LIMIT',
    cdno : 'B',
    root : 'Blino',
    target : 'Blinp',
    rootQty : 'Blmng',
    targetQty : 'Cclmng'
};
```

### 4. 입고 생성

- 필드: `GRMNG`
- 코드: `3.LIMIT / C`

```js
var pKey = {
    code : '3.LIMIT',
    cdno : 'C',
    root : 'Cclno',
    target : 'Cclnp',
    rootQty : 'Cclmng',
    targetQty : 'Grmng'
};
```

## 예시 해석

조건:

- 계약수량 100
- `3.LIMIT / A`
- 화면에 `미달한도 = 10`, `초과한도 = 1000`으로 보이는 경우

현재 코드 기준 계산:

- 사용값: `ZVALU2 = 1000`
- 최대 허용수량 = `100 x 1000 / 100 = 1000`

결과:

- B/L 수량 9 입력: 에러 안 남
- B/L 수량 1000 이하: 통과 가능
- 누적 생성수량 + 현재 입력수량이 1000 초과: 그때 에러

즉 `미달한도 10%`를 보고 "최소 90개 이상 입력해야 한다"처럼 동작하지 않는다.

## ZVALU1 사용처 확인 결과

현재 프론트 코드에서 확인한 `ZVALU1` 사용처는 아래 2곳이다.

- `webapp/controller/ST/MV00.controller.js:5380`
- `webapp/controller/ST/MV00.controller.js:5391`

해당 로직은 `3.LIMIT`가 아니라 부대비 코드 `E02.ZCDNO` 관련 금액배분 분기다.

```js
const vAmount = currentCode[0].Zvalu1 === "ZDC1"
  ? Number(item.Netwr) * (Number(vZdc1_p) / 100)
  : Number(item.Netwr);
```

해석:

- `ZVALU1`이 `ZDC1`인지 여부로 금액배분 기준을 바꾸는 용도
- 완료한도, 미달한도 수량체크와는 무관

## 정리 문구

공유용으로는 아래처럼 설명 가능하다.

> 현재 완료한도(3.LIMIT) 수량 체크는 `ZVALU2(초과한도)`만 사용하고 `ZVALU1(미달한도)`는 사용하지 않고 있습니다. 따라서 계약 100개에 B/L 9개 입력 시 `미달한도 10%` 때문에 막히지는 않습니다. 현재 구현은 최소수량 체크가 아니라 최대허용수량 초과 여부만 막는 구조입니다.
