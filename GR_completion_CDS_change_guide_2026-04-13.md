# 입고 완료상태 CDS 변경 가이드

작성일: 2026-04-13

## 목적

- `3.LIMIT / C = 98%` 로직은 유지
- 다만 특정 조건일 때는 `완료`로 간주하도록 입고 완료판정 CDS를 수정하는 방법 정리
- 기준안 2가지 제공
  - 권장안: `I_PurchaseOrderItemAPI01.IsCompletelyDelivered = 'X'`
  - 대안: CBO B/L 헤더 `YI_ASIM0030N.Blche = 'X'`

## 결론

- **권장 기준은 `I_PurchaseOrderItemAPI01.IsCompletelyDelivered`**
- 이유:
  - 표준 SAP MM 의미와 일치
  - `Ebeln + Ebelp` 기준의 **품목 레벨** 판단 가능
  - 현재 이슈도 “표준 구매 쪽은 완료인데 수입 진행현황은 미진행” 케이스라 표준값을 따르는 게 자연스러움
- `Blche`는 B/L 헤더 레벨이라 같은 B/L 안 여러 품목을 한 번에 완료로 오판정할 수 있어 보조/대안 용도로만 권장

## 변경해야 할 핵심 CDS

- 메인 변경 대상: `YI_ASIM0090N_CREATED_FINAL`

이유:

- 여기서 `chk`, `Modmg`, `Modmg1`를 계산함
- 이 값이 `YI_ASIM0080N.Chk_gr / Modmg_gr`로 내려감
- 최종적으로 `YI_ASIM0910N`에서 `Modmg_gr <> 0`일 때 잔량 `미진행` 행이 생성됨

즉 화면용 `YI_ASIM0910N`만 바꾸면 문구만 달라질 수 있고, 잔량행은 그대로 남을 수 있으므로 비권장

## 주의사항

`YI_ASIM0090N_CREATED_FINAL`에서 직접 `YI_ASIM0080N`를 association 하면 안 됨.

이유:

- `YI_ASIM0080N`이 이미 `YI_ASIM0090N_CREATED_FINAL`을 left outer join 하고 있음
- 반대로 `FINAL`이 `0080N`을 바라보면 순환참조 위험이 생김

따라서 아래처럼 진행하는 것이 안전함.

1. `YI_ASIM0090N_CREATED`에 필요한 참조키를 먼저 추가
2. `YI_ASIM0090N_CREATED_FINAL`에서 그 키를 이용해 표준 PO item 또는 BL header를 직접 association
3. `chk / Modmg / Modmg1`의 `case`문에 우선완료 조건 추가

## 실제 수정 순서

문서로 볼 때 가장 헷갈리지 않게, **어느 뷰에서 무엇을 찾고 어디에 넣어야 하는지** 기준으로 다시 정리하면 아래 순서임.

### CASE A. `IsCompletelyDelivered` 기준으로 갈 때

수정 대상은 **2개 뷰**임.

1. `YI_ASIM0090N_CREATED`
2. `YI_ASIM0090N_CREATED_FINAL`

### CASE B. `Blche` 기준으로 갈 때

수정 대상도 **2개 뷰**임.

1. `YI_ASIM0090N_CREATED`
2. `YI_ASIM0090N_CREATED_FINAL`

즉 둘 다 최종적으로 손대는 메인 뷰는 `YI_ASIM0090N_CREATED_FINAL`이고, 그 전에 `FINAL`에서 참조할 키를 `YI_ASIM0090N_CREATED`에 먼저 올려주는 구조임.

---

## 1. YI_ASIM0090N_CREATED 먼저 수정

현재 `YI_ASIM0090N_CREATED`는 `_Cclitem`를 이미 join 하고 있으므로, 여기서 필요한 키를 projection에 추가하면 됨.

### 어디를 찾으면 되나

`YI_ASIM0090N_CREATED`에서 아래 블록을 찾으면 됨.

```abap
      _Cclitem.cclmng       as Cclmng,
      _Cclitem.cclmns       as Cclmns,

      @Semantics.quantity.unitOfMeasure: 'Cclmns1'
      _Cclitem.cclmng1      as Cclmng1,
      _Cclitem.cclmns1      as Cclmns1
```

이 **바로 아래에** 필요한 키를 추가하면 됨.

### CASE A. `IsCompletelyDelivered` 기준일 때 추가할 것

```abap
      _Cclitem.ebeln        as Ebeln,
      _Cclitem.ebelp        as Ebelp
```

그리고 `group by`의 맨 아래쪽에 같이 추가:

```abap
  _Cclitem.ebeln,
  _Cclitem.ebelp
```

### CASE B. `Blche` 기준일 때 추가할 것

```abap
      _Cclitem.blino        as Blino,
      _Cclitem.bliyr        as Bliyr
```

그리고 `group by`의 맨 아래쪽에 같이 추가:

```abap
  _Cclitem.blino,
  _Cclitem.bliyr
```

## 2. YI_ASIM0090N_CREATED_FINAL association 추가

### 2-1. 권장안: 표준 PO Item 기준

### 어디를 찾으면 되나

`YI_ASIM0090N_CREATED_FINAL` 상단에서 지금은 대략 이런 구조임.

```abap
define view entity YI_ASIM0090N_CREATED_FINAL as select from YI_ASIM0090N_CREATED as _Item

  association [0..1] to YI_ASIM0001N as _limit on ...
```

이 `association [0..1] to YI_ASIM0001N as _limit ...` **바로 아래에** 새 association 을 추가하면 됨.

```abap
association [0..1] to I_PurchaseOrderItemAPI01 as _poitem
  on  _Item.Ebeln = _poitem.PurchaseOrder
  and _Item.Ebelp = _poitem.PurchaseOrderItem
```

### 2-2. 대안: BL 헤더 Blche 기준

```abap
association [0..1] to YI_ASIM0030N as _blh
  on  _Item.Blino = _blh.Blino
  and _Item.Bliyr = _blh.Bliyr
```

## 3. CASE 수정안

아래 2가지 중 하나를 선택해서 적용하면 됨.

---

## CASE A. 권장안

### 기준

- `I_PurchaseOrderItemAPI01.IsCompletelyDelivered = 'X'` 이면 완료 처리
- 아니면 기존 `3.LIMIT / C` 98% 로직 유지

### `chk` 수정 예시

### 어디를 찾으면 되나

`YI_ASIM0090N_CREATED_FINAL`에서 아래 블록을 찾으면 됨.

```abap
      case
      when _limit.Zvalu1 is null
        then case
             when cast(_Item.Cclmng as abap.dec(20,3)) <= cast(_Item.Grmng as abap.dec(20,3)) then 'X'
             else ''
             end
      else
             case
             when cast(_Item.Cclmng as abap.dec(20,3)) * (cast(_limit.Zvalu1 as abap.dec(20,3)) / 100) <= cast(_Item.Grmng as abap.dec(20,3)) then 'X'
             else ''
             end
      end         as chk,
```

이 전체를 아래 코드로 **교체**하면 됨.

```abap
case
  when _poitem.IsCompletelyDelivered = 'X'
    then 'X'
  when _limit.Zvalu1 is null
    then case
         when cast(_Item.Cclmng as abap.dec(20,3)) <= cast(_Item.Grmng as abap.dec(20,3)) then 'X'
         else ''
         end
  else
       case
       when cast(_Item.Cclmng as abap.dec(20,3)) * (cast(_limit.Zvalu1 as abap.dec(20,3)) / 100) <= cast(_Item.Grmng as abap.dec(20,3)) then 'X'
       else ''
       end
end as chk
```

### `Modmg` 수정 예시

### 어디를 찾으면 되나

바로 아래에 있는 이 블록을 찾으면 됨.

```abap
      case
      when _limit.Zvalu1 is null
        then case
             when cast(_Item.Cclmng as abap.dec(20,3)) <= cast(_Item.Grmng as abap.dec(20,3)) then 0
             else cast(_Item.Cclmng as abap.dec(20,3)) - cast(_Item.Grmng as abap.dec(20,3))
             end
      else
            case
            when cast(_Item.Cclmng as abap.dec(20,3)) * (cast(_limit.Zvalu1 as abap.dec(20,3)) / 100) <= cast(_Item.Grmng as abap.dec(20,3)) then 0
            else cast(_Item.Cclmng as abap.dec(20,3)) - cast(_Item.Grmng as abap.dec(20,3))
            end
      end         as Modmg,
```

이 전체를 아래 코드로 **교체**하면 됨.

```abap
case
  when _poitem.IsCompletelyDelivered = 'X'
    then 0
  when _limit.Zvalu1 is null
    then case
         when cast(_Item.Cclmng as abap.dec(20,3)) <= cast(_Item.Grmng as abap.dec(20,3)) then 0
         else cast(_Item.Cclmng as abap.dec(20,3)) - cast(_Item.Grmng as abap.dec(20,3))
         end
  else
       case
       when cast(_Item.Cclmng as abap.dec(20,3)) * (cast(_limit.Zvalu1 as abap.dec(20,3)) / 100) <= cast(_Item.Grmng as abap.dec(20,3)) then 0
       else cast(_Item.Cclmng as abap.dec(20,3)) - cast(_Item.Grmng as abap.dec(20,3))
       end
end as Modmg
```

### `Modmg1` 수정 예시

### 어디를 찾으면 되나

그 아래에 있는 이 블록을 찾으면 됨.

```abap
      case
      when _limit.Zvalu1 is null
        then case
             when cast(_Item.Cclmng1 as abap.dec(20,3)) <= cast(_Item.Grmng1 as abap.dec(20,3)) then 0
             else cast(_Item.Cclmng1 as abap.dec(20,3)) - cast(_Item.Grmng1 as abap.dec(20,3))
             end
      else
            case
            when cast(_Item.Cclmng1 as abap.dec(20,3)) * (cast(_limit.Zvalu1 as abap.dec(20,3)) / 100) <= cast(_Item.Grmng1 as abap.dec(20,3)) then 0
            else cast(_Item.Cclmng1 as abap.dec(20,3)) - cast(_Item.Grmng1 as abap.dec(20,3))
            end
      end         as Modmg1
```

이 전체를 아래 코드로 **교체**하면 됨.

```abap
case
  when _poitem.IsCompletelyDelivered = 'X'
    then 0
  when _limit.Zvalu1 is null
    then case
         when cast(_Item.Cclmng1 as abap.dec(20,3)) <= cast(_Item.Grmng1 as abap.dec(20,3)) then 0
         else cast(_Item.Cclmng1 as abap.dec(20,3)) - cast(_Item.Grmng1 as abap.dec(20,3))
         end
  else
       case
       when cast(_Item.Cclmng1 as abap.dec(20,3)) * (cast(_limit.Zvalu1 as abap.dec(20,3)) / 100) <= cast(_Item.Grmng1 as abap.dec(20,3)) then 0
       else cast(_Item.Cclmng1 as abap.dec(20,3)) - cast(_Item.Grmng1 as abap.dec(20,3))
       end
end as Modmg1
```

### 기대 효과

- PO item이 표준상 납품완료면 입고완료로 처리
- 기존 98% 완료한도는 나머지 케이스에 그대로 적용
- 가장 표준 정합성이 높음

---

## CASE B. 대안

### 기준

- `YI_ASIM0030N.Blche = 'X'` 이면 완료 처리
- 아니면 기존 `3.LIMIT / C` 98% 로직 유지

### `chk` 수정 예시

### 어디를 찾으면 되나

CASE A와 동일하게 `YI_ASIM0090N_CREATED_FINAL`의 기존 `as chk` 블록 전체를 아래 코드로 **교체**하면 됨.

```abap
case
  when _blh.Blche = 'X'
    then 'X'
  when _limit.Zvalu1 is null
    then case
         when cast(_Item.Cclmng as abap.dec(20,3)) <= cast(_Item.Grmng as abap.dec(20,3)) then 'X'
         else ''
         end
  else
       case
       when cast(_Item.Cclmng as abap.dec(20,3)) * (cast(_limit.Zvalu1 as abap.dec(20,3)) / 100) <= cast(_Item.Grmng as abap.dec(20,3)) then 'X'
       else ''
       end
end as chk
```

### `Modmg` 수정 예시

### 어디를 찾으면 되나

CASE A와 동일하게 기존 `as Modmg` 블록 전체를 아래 코드로 **교체**하면 됨.

```abap
case
  when _blh.Blche = 'X'
    then 0
  when _limit.Zvalu1 is null
    then case
         when cast(_Item.Cclmng as abap.dec(20,3)) <= cast(_Item.Grmng as abap.dec(20,3)) then 0
         else cast(_Item.Cclmng as abap.dec(20,3)) - cast(_Item.Grmng as abap.dec(20,3))
         end
  else
       case
       when cast(_Item.Cclmng as abap.dec(20,3)) * (cast(_limit.Zvalu1 as abap.dec(20,3)) / 100) <= cast(_Item.Grmng as abap.dec(20,3)) then 0
       else cast(_Item.Cclmng as abap.dec(20,3)) - cast(_Item.Grmng as abap.dec(20,3))
       end
end as Modmg
```

### `Modmg1` 수정 예시

### 어디를 찾으면 되나

CASE A와 동일하게 기존 `as Modmg1` 블록 전체를 아래 코드로 **교체**하면 됨.

```abap
case
  when _blh.Blche = 'X'
    then 0
  when _limit.Zvalu1 is null
    then case
         when cast(_Item.Cclmng1 as abap.dec(20,3)) <= cast(_Item.Grmng1 as abap.dec(20,3)) then 0
         else cast(_Item.Cclmng1 as abap.dec(20,3)) - cast(_Item.Grmng1 as abap.dec(20,3))
         end
  else
       case
       when cast(_Item.Cclmng1 as abap.dec(20,3)) * (cast(_limit.Zvalu1 as abap.dec(20,3)) / 100) <= cast(_Item.Grmng1 as abap.dec(20,3)) then 0
       else cast(_Item.Cclmng1 as abap.dec(20,3)) - cast(_Item.Grmng1 as abap.dec(20,3))
       end
end as Modmg1
```

### 기대 효과

- B/L 헤더에서 수동으로 납품완료 체크한 건 강제 완료 처리 가능
- 다만 헤더 레벨이라 동일 B/L 내 일부 품목만 완료되지 않은 경우도 함께 완료로 볼 수 있음

---

## 권장 방향

현재 이슈 기준 권장 순서는 아래와 같음.

1. **1순위:** `IsCompletelyDelivered`
2. **2순위:** `Blche`

업무적으로 수동 override가 꼭 필요하면 아래처럼 혼합도 가능함.

```abap
when _poitem.IsCompletelyDelivered = 'X' or _blh.Blche = 'X'
```

다만 초기 반영은 한 기준만 넣고 검증하는 쪽이 더 안전함.

## 최종 추천

현재 이슈 해결 목적이라면 우선은 **CASE A (`IsCompletelyDelivered`)** 로 가는 것이 가장 적절함.

이유:

- 현재 사용자 인식도 “PO에서는 완료로 보이는데 BAS 진행현황은 미진행” 이기 때문
- 표준 SAP 완료판정과 화면을 맞출 수 있음
- `Blche`는 추후 업무 override 필요 시 보조 규칙으로 추가하는 것이 안전함

## 한 줄 버전

정말 최소로만 말하면 아래처럼 보면 됨.

### 권장안

1. `YI_ASIM0090N_CREATED`
   `_Cclitem.ebeln`, `_Cclitem.ebelp` 추가 + `group by` 추가
2. `YI_ASIM0090N_CREATED_FINAL`
   `_poitem` association 추가
3. `YI_ASIM0090N_CREATED_FINAL`
   `chk`, `Modmg`, `Modmg1`의 `case`문 맨 위에 `when _poitem.IsCompletelyDelivered = 'X' then ...` 추가

### 대안

1. `YI_ASIM0090N_CREATED`
   `_Cclitem.blino`, `_Cclitem.bliyr` 추가 + `group by` 추가
2. `YI_ASIM0090N_CREATED_FINAL`
   `_blh` association 추가
3. `YI_ASIM0090N_CREATED_FINAL`
   `chk`, `Modmg`, `Modmg1`의 `case`문 맨 위에 `when _blh.Blche = 'X' then ...` 추가
