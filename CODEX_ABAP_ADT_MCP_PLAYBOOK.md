# Codex ABAP ADT MCP Playbook

This document is for another Codex session using the same OpenAI account and `gpt-5.4` model on this machine.

It explains:

- how to use the `abap_adt` MCP safely
- how to avoid the common SAP SAML / MCP failure modes on this machine
- how the `YI_ASIM0910N` production issue was investigated and resolved analytically

## Scope

This playbook is for:

- SAP ABAP ADT investigation
- CDS source tracing
- production data query and root cause analysis

This playbook is not for:

- production-side object creation
- production-side updates
- production-side deletes
- activation, publish, transport, or any write-like action in production

## Production Safety Rule

For the production SAP system, `abap_adt` must be treated as read-only.

Never do any of the following in production:

- create
- update
- delete
- activate
- publish
- transport
- data correction
- test object creation

Allowed production actions:

- read CDS source
- run SQL/data preview queries
- search objects
- inspect metadata
- inspect structure / where-used

If a requested fix would require a production change, stop at analysis and report the recommended implementation without executing it.

## Local MCP Setup On This Machine

Use the ASCII path for the MCP server entrypoint.

Do not use the Korean OneDrive repository path directly for the Node entrypoint when a Codex MCP launcher is involved.

Use:

```text
C:/Users/sun75/mcp-abap-adt-ascii/bin/mcp-abap-adt.js
```

Expected launch form:

```text
node C:/Users/sun75/mcp-abap-adt-ascii/bin/mcp-abap-adt.js --env-path=C:/Users/sun75/.codex/abap_adt_nly_prd.env
```

Important environment requirements:

- `SAP_CLIENT=080`
- valid `SAP_SESSION_COOKIES_B64`

Do not reintroduce a custom stdio bridge for this server. `mcp-abap-adt` already supports MCP stdio natively.

## Known Failure Mode: Stale SAML Cookie

The most common misleading failure on this machine is a stale SAP SAML cookie.

Symptoms:

- ADT calls return `HTTP 200` but the payload is SAP login HTML
- response is `text/html` instead of ADT XML/JSON
- `GetSession` may still appear to succeed
- `GetView`, `SearchObject`, or package tools may silently return login HTML or parse failures

Important point:

`GetSession` success alone does not prove authenticated ADT access.

## Recommended Verification Order

When `abap_adt` behaves strangely, check in this order:

1. MCP path / stdio startup
2. `SAP_CLIENT` presence
3. external MCP SDK probe
4. SAML cookie validity against `/sap/bc/adt/discovery`
5. only then investigate deeper auth settings

If the external MCP probe works but the in-conversation MCP tools still fail, prefer a fresh Codex session instead of repeatedly debugging the transport in the current conversation.

## Recommended External Probe Pattern

When the built-in MCP tool is stale or unreliable, use a local Node probe with the MCP SDK.

Example:

```js
const { Client } = require('C:/Users/sun75/mcp-abap-adt-ascii/node_modules/@modelcontextprotocol/sdk/dist/cjs/client/index.js');
const { StdioClientTransport } = require('C:/Users/sun75/mcp-abap-adt-ascii/node_modules/@modelcontextprotocol/sdk/dist/cjs/client/stdio.js');

(async () => {
  const client = new Client({ name: 'codex-probe', version: '1.0.0' });
  const transport = new StdioClientTransport({
    command: 'node',
    args: [
      'C:/Users/sun75/mcp-abap-adt-ascii/bin/mcp-abap-adt.js',
      '--env-path=C:/Users/sun75/.codex/abap_adt_nly_prd.env'
    ],
    stderr: 'pipe'
  });

  await client.connect(transport);

  const result = await client.callTool({
    name: 'GetSqlQuery',
    arguments: {
      sql_query: "select * from YI_ASIM0910N where REQMU = '2026000657'",
      row_number: 200
    }
  });

  console.log(JSON.stringify(result, null, 2));
  await transport.close();
})();
```

This pattern was the reliable fallback during the investigation described below.

## Investigation Case

### Business Question

The business reported that in the import progress screen:

- PO `4500029468`
- PO `4500029507`

looked incomplete even though goods receipt was considered complete in operations.

They also observed that these two cases appeared twice in CDS output while normal items appeared once.

### Main Query

Target CDS:

- `YI_ASIM0910N`

Filter:

- `REQMU = '2026000657'`

Observed summary:

- total rows: `99`
- `GRSTATUS = 완료`: `97`
- `GRSTATUS = 미진행`: `2`

Problem rows:

- `4500029468 / ITMNO 0510`
- `4500029507 / ITMNO 0900`

## CDS Trace Path

Use this trace order for `YI_ASIM0910N` GR-status issues:

1. `YI_ASIM0910N`
2. `YI_ASIM0080N`
3. `YI_ASIM0090N_CREATED_FINAL`
4. `YI_ASIM0090N_CREATED`
5. `YI_ASIM0001N`
6. standard purchasing views:
   - `I_PurchaseOrderItemAPI01`
   - `I_PurchaseOrderHistoryAPI01`

## What Was Found

### 1. `YI_ASIM0910N` is not a single-source view

It is a `union all` view.

The relevant behavior is:

- one branch creates normal GR-complete rows
- another branch adds customs-based residual rows

So the two problematic items were not duplicated by a join bug.

They appeared twice because:

- one row was the actual GR row
- one extra row was a residual `미진행` row

### 2. The `미진행` rows came from the customs residual branch

The important branch was the `YI_ASIM0080N` branch.

That branch only contributes a row when residual GR quantity still exists.

This is why the problematic rows had blank GR document fields on screen:

- `MBLNR`
- `MJAHR`
- `ZEILE`

That made them look like GR was not mapped, even though a separate completed GR row existed for the same PO item.

### 3. Completion logic was quantity-based

`YI_ASIM0090N_CREATED_FINAL` calculated completion from:

- customs quantity `CCLMNG`
- accumulated GR quantity `GRMNG`

Threshold configuration came from:

- `YI_ASIM0001N`
- `ZCODE = '3.LIMIT'`
- `ZCDNO = 'C'`

Actual value found:

- `98`

So completion was effectively checked against a 98 percent customs-vs-GR rule.

### 4. Actual data for the two cases

Case 1:

- PO `4500029468`
- item `0510`
- customs quantity `27`
- GR quantity `26`
- residual `1`
- ratio `96.30%`

Case 2:

- PO `4500029507`
- item `0900`
- customs quantity `53`
- GR quantity `51`
- residual `2`
- ratio `96.23%`

Both were below the configured `98%` threshold.

### 5. Standard purchasing data told a different story

From `I_PurchaseOrderItemAPI01`:

- both PO items had `ISCOMPLETELYDELIVERED = 'X'`

From `I_PurchaseOrderHistoryAPI01`:

- actual GR documents existed
- no additional GR quantity existed to close the gap to customs quantity

This means:

- standard purchasing considered the PO items complete
- custom import-progress CDS did not
- the CDS relied on customs-vs-GR quantity logic instead of final-delivery status

## Root Cause Statement

The issue was not a simple missing GR-document mapping problem.

The more accurate statement is:

- the visible `미진행` rows themselves were residual rows without GR fields
- but the underlying business objects did have real GR documents
- the residual rows were appended because customs quantity remained greater than GR quantity under the current completion rule

## Business Interpretation

This matters because WIDIN's process can legitimately end with GR quantity lower than customs quantity.

Example process:

1. shipment completed
2. customs completed
3. goods receipt stage proceeds
4. outsourced import inspection removes defective quantity
5. only good quantity is finally reflected as GR

Under that process, a quantity-only completion rule will repeatedly show red/incomplete items even when operations consider the case finished.

## Recommended Design Direction

The recommended option is not to fully replace the quantity rule.

Recommended logic:

- keep the current `98%` quantity rule
- but also treat the item as complete when PO final-delivery is checked

In other words:

- complete if quantity threshold is satisfied
- or complete if `ISCOMPLETELYDELIVERED = 'X'`

This is the recommended mixed rule.

Why this is safer:

- it preserves the existing quantitative control
- it closes the gap for valid business-end cases after import inspection
- it reduces repeated business complaints for operationally closed items

## Recommended Technical Change Point

Primary change point:

- `YI_ASIM0090N_CREATED_FINAL`

Reason:

- this is the completion-decision layer that produces `CHK` and `MODMG`
- if completion is corrected here, downstream views inherit the right behavior

Recommended implementation direction:

- expose final-delivery status into this layer, directly or via `YI_ASIM0090N_CREATED`
- update `CHK` and `MODMG` logic so final-delivery can close the residual case

Conceptually:

```abap
if quantity_threshold_met or final_delivery_checked
  then complete
  else incomplete
```

Likely downstream impact:

- `YI_ASIM0080N` residual logic will reflect the corrected `CHK_GR` / `MODMG_GR`
- `YI_ASIM0910N` will stop appending separate `미진행` rows for these valid final-delivery cases

## Important Working Rule For Codex

For production:

- analyze only
- read only
- never implement directly in production

If implementation is requested:

- identify the CDS objects to change
- describe the code change
- let the developer apply it in a non-production development path

## Short Handoff Summary

If another Codex session continues this work, it should remember:

- use the ASCII MCP server path
- assume stale SAML cookies before assuming deeper MCP bugs
- external MCP probe is the safest fallback
- production is read-only
- `YI_ASIM0910N` issues must be traced through `YI_ASIM0080N -> YI_ASIM0090N_CREATED_FINAL -> YI_ASIM0090N_CREATED`
- the confirmed root cause for `REQMU = 2026000657` was customs-vs-GR residual quantity, not a plain duplicate-row join bug
- the preferred fix direction is the mixed rule: keep the quantity threshold and additionally accept PO final-delivery status
