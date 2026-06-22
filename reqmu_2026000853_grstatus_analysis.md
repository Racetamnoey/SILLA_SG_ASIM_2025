# REQMU 2026000853 GRSTATUS Analysis

## Summary

This document summarizes why `REQMU = 2026000853` shows `입고상태 = 미진행` for:

- `PO 4500029515 / Item 00010`

Conclusion:

- Standard purchasing marks the PO item as complete.
- The custom import-progress CDS still shows `미진행` because the actual GR rows are not linked to the current request/customs chain.
- The GR rows remain attached to an older request chain for the same PO item.

## User-Facing Explanation

This is not the same issue as the previous `98% threshold / final-delivery-check` case.

For this PO item:

- `I_PurchaseOrderItemAPI01.IsCompletelyDelivered = 'X'`
- The current request chain is `REQMU 2026000853`
- But the actual GR document rows are linked to the older request chain `REQMU 2026000720`

Because the current chain has no GR row on its own customs key, the import-progress CDS creates a residual `미진행` row with blank `MBLNR / MJAHR / ZEILE`.

## Current Request Chain

From `zasimt0080n`, the current line for the user’s screen is:

- `REQMU = 2026000853`
- `REQNO = 1000000853`
- `ITMNO = 0010`
- `PO = 4500029515 / 00010`
- `BLINO = 2000000920 / 2026`
- `CCLNO = 4000000698 / 0000`
- `CCLNP = 0010`
- `CCLMNG = 749`

Related facts:

- `YI_ASIM0030N.Blche = 'X'` for `BLINO 2000000920`
- `I_PurchaseOrderItemAPI01.IsCompletelyDelivered = 'X'` for `4500029515 / 00010`

## Actual GR Chain

From `zasimt0100n` and `YI_ASIM0100N`, the actual GR rows for the same PO item are linked to:

- `REQMU = 2026000720`
- `REQNO = 1000000720`
- `ITMNO = 0020`
- `PO = 4500029515 / 00010`
- `BLINO = 2000000792 / 2026`
- `CCLNO = 4000000601 / 0000`
- `CCLNP = 0020`

GR documents found:

- `MBLNR 5000056502`, quantity `50`
- `MBLNR 5000070739`, quantity `749`

There is also an older GR row under `CCLNO 4000000599 / CCLNP 0020`:

- `MBLNR 5000056236`, quantity `50`

## CDS Trace

### 1. Final screen view

`YI_ASIM0910N` shows for `REQMU = 2026000853`, `PO = 4500029515`:

- one row
- `GRSTATUS = 미진행`
- `MBLNR / MJAHR / ZEILE = blank`

That means the row is not coming from a normal GR-document branch with a mapped material document.

### 2. Residual branch source

`YI_ASIM0080N` for `PO = 4500029515 / 00010` returns:

- `CCLNO 4000000601 / CCLNP 0020`
  - `CHK_GR = 'X'`
  - `MODMG_GR = 0`
- `CCLNO 4000000698 / CCLNP 0010`
  - `CHK_GR = null`
  - `MODMG_GR = 749`

So the current request line still has residual quantity according to the CDS chain.

### 3. Why the current line stays residual

`YI_ASIM0090N_CREATED` is defined from:

- `zasimt0100n as _Gritem`
- joined to `zasimt0080n as _Cclitem`
- join condition: `Cclno / Cclyr / Cclnp`

This is the key point.

For the current request chain:

- `zasimt0080n` has `4000000698 / 0010`

But in `zasimt0100n`:

- there is no GR row with `4000000698 / 0010`
- the GR row is stored under `4000000601 / 0020`

Therefore:

- `YI_ASIM0090N_CREATED` has no row for `4000000698 / 0010`
- `YI_ASIM0090N_CREATED_FINAL` has no row for `4000000698 / 0010`
- the new `IsCompletelyDelivered` logic is never reached for that customs key
- `YI_ASIM0080N` falls back to residual quantity `749`
- `YI_ASIM0910N` shows `미진행`

## Why the Recent CDS Change Does Not Fix This Case

The recent change in `YI_ASIM0090N_CREATED_FINAL` works only when the target customs key already exists in `YI_ASIM0090N_CREATED`.

In this case, the current customs key:

- `4000000698 / 0010`

does not exist in `YI_ASIM0090N_CREATED`, because the GR document is linked to another customs key:

- `4000000601 / 0020`

So this is not a failure of the new `IsCompletelyDelivered` condition itself.

It is a data-linking issue across:

- request
- BL
- customs
- GR

## Final Conclusion

For `REQMU = 2026000853`, `PO = 4500029515 / 00010`:

- the PO item is completed in standard purchasing
- the BL also has final-delivery flag
- but the GR rows are still attached to the older request/customs chain `2026000720`
- the current request chain `2026000853` has no mapped GR row on its own customs key
- so `YI_ASIM0910N` generates a blank-document residual row and shows `입고상태 = 미진행`

## Recommended Handling

### Option 1. Data correction / reprocessing

If the business expects `2026000853` to be the active owner of this PO item, then the GR linkage should be corrected so that the GR rows align with the current chain:

- `REQNO 1000000853`
- `ITMNO 0010`
- `BLINO 2000000920`
- `CCLNO 4000000698 / CCLNP 0010`

This is the cleanest fix from a data-consistency perspective.

### Option 2. Additional CDS exception logic

If the business wants the screen to show complete whenever:

- the current customs key has no GR row
- but the PO item is `IsCompletelyDelivered = 'X'`

then the current `YI_ASIM0090N_CREATED_FINAL` change is not enough.

An additional exception would need to be considered at `YI_ASIM0080N` level, because that is where `Modmg_gr` is currently kept as `749`.

This approach would hide the residual symptom on screen, but it would not resolve the underlying chain mismatch in the database.

## Suggested Reply To Requester

The current case is different from the previous final-delivery-check issue.

For `PO 4500029515 / 10`, the standard PO item is indeed marked as delivery complete, but the actual GR document is not linked to the current management number `2026000853`. It is still connected to an older chain under management number `2026000720`.

Because the current chain has no GR row on its own customs key, the import-progress CDS still calculates residual quantity and shows `입고상태 = 미진행`.

So this is not a missed CDS deployment. It is a data-linking issue between the current request/customs line and the actual GR document.
