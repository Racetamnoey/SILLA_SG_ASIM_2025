# Codex ABAP ADT Auth Recovery Guide

This guide is for Codex / OpenClaw sessions on this machine that are using the ABAP ADT MCP and start getting misleading results because SAP authentication has gone stale.

The goal is simple:

- detect auth failure quickly
- stop wasting time on CDS/business analysis while auth is broken
- recover the SAP ADT session
- re-verify before continuing

## The Core Rule

If an ADT read operation returns SAP login HTML instead of ADT source/data, this is an authentication problem, not a CDS/data problem.

Typical bad payload:

```html
<html> ... SAMLRequest ... accounts.cloud.sap ... </html>
```

If you see that, stop interpreting query results immediately.

Do not say:

- "the CDS returned 0 rows"
- "the view is empty"
- "the source could not be found"

until you have confirmed the ADT session is actually authenticated.

## Fast Diagnosis

Treat the session as auth-broken if any of these happen:

- `GetView(...)` returns HTML instead of CDS source
- `GetPackage(...)` or `GetPackageContents(...)` returns strange HTML or empty/unreliable content
- `SearchObject(...)` fails in a way that suggests unexpected response type
- `GetSession(...)` succeeds, but real ADT reads still behave incorrectly
- a query that should clearly return data suddenly returns suspiciously empty results right after other auth symptoms

Important:

`GetSession` success does not prove authenticated ADT access.

## What This Usually Means

On this machine, the most common cause is:

- stale `SAP_SESSION_COOKIES_B64`

This means:

- the MCP server process can still start normally
- MCP transport can still be healthy
- but SAP ADT rejects the real request and returns the SAML login page

So this is usually:

- not an MCP transport bug
- not a CDS bug
- not a valid business result

It is usually:

- SAP SAML auth stale

## Decision Tree

### Case 1: `GetView` returns HTML

Example:

- you request `YI_ASIM0010N`
- instead of CDS source, you get HTML with `SAMLRequest`

Conclusion:

- auth is stale
- do not continue CDS interpretation

### Case 2: SQL or CDS query returns `0` rows, but the system is expected to have data

If this happens after any HTML-login symptom, do not trust the `0` rows.

Conclusion:

- likely auth issue until proven otherwise

### Case 3: `GetSession` works, but `GetView` / `GetSqlQuery` does not

Conclusion:

- session-id generation is not enough
- real ADT auth is still broken

## Correct Recovery Order

Use this order every time.

1. Confirm you are launching the right MCP server entrypoint.
2. Confirm the env file includes `SAP_CLIENT`.
3. Run an external MCP SDK probe instead of trusting the in-conversation MCP tool state.
4. Verify the cookie against `/sap/bc/adt/discovery`.
5. If the response is login HTML, refresh `SAP_SESSION_COOKIES_B64`.
6. Start a fresh Codex session if the built-in MCP tool still behaves stale after env update.
7. Only after re-verification should you resume CDS/data analysis.

## Required MCP Path On This Machine

Use the ASCII path:

```text
C:/Users/sun75/mcp-abap-adt-ascii/bin/mcp-abap-adt.js
```

Production launch form:

```text
node C:/Users/sun75/mcp-abap-adt-ascii/bin/mcp-abap-adt.js --env-path=C:/Users/sun75/.codex/abap_adt_nly_prd.env
```

## External Probe Pattern

Use a local Node MCP client when the built-in MCP tool is suspected to be stale.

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
    name: 'GetView',
    arguments: {
      view_name: 'YI_ASIM0010N',
      version: 'active'
    }
  });

  console.log(JSON.stringify(result, null, 2));
  await transport.close();
})();
```

Interpretation:

- if the payload contains CDS source, auth is probably fine
- if the payload contains login HTML, auth is stale

## Discovery Check

The correct verification target is:

```text
https://<sap-host>/sap/bc/adt/discovery
```

What counts as acceptable:

- ADT XML
- ADT error payload
- even `406` with non-HTML ADT response can still mean the session is authenticated

What counts as failure:

- `text/html`
- login page content
- SAML form HTML

The key question is not "did I get HTTP 200?"

The key question is:

- "did I get ADT content instead of login HTML?"

## Cookie Refresh

If `/sap/bc/adt/discovery` still returns login HTML, refresh:

- `SAP_SESSION_COOKIES_B64`

Target file:

```text
C:/Users/sun75/.codex/abap_adt_nly_prd.env
```

Minimum SAP host cookies that usually indicate a live session:

- `sap-usercontext`
- `SAP_SESSIONID_*`

Possible refresh paths:

- browser login to the SAP host and re-encode SAP host cookies
- known scripted SAML recovery flow if your local setup already supports it safely

Do not assume manual browser work is the only possible path, but do not pretend auth is valid if you have not actually refreshed the cookies.

## Preferred Recovery Method On This Machine

Do not default to launching a visible Chrome window, attaching DevTools, or tuning remote-debugging ports first.

That path is usually unnecessary here and often wastes time on browser-process issues instead of fixing SAP auth directly.

Preferred order:

1. try scripted HTTP-based SAML recovery
2. validate fresh SAP-host cookies
3. update `SAP_SESSION_COOKIES_B64`
4. re-check `/sap/bc/adt/discovery`
5. only use manual browser login if the scripted flow is blocked

## What "Scripted HTTP-Based SAML Recovery" Means

It means:

- start from the SAP ADT discovery URL
- capture the hidden SAML form returned by SAP
- POST that form to SAP IAS
- submit the IAS login form programmatically
- capture the returned `SAMLResponse`
- POST the `SAMLResponse` back to the SAP host
- collect the resulting SAP-host cookies
- re-encode those cookies into `SAP_SESSION_COOKIES_B64`

This is an HTTP session workflow, not a GUI/browser-attach workflow.

The important point is:

- no visible interactive Chrome window is required
- no remote debugging port is required
- no DevTools attach is required

## Why This Is Better Than Browser Attach

Browser attach introduces a second class of failure:

- Chrome profile conflict
- `DevToolsActivePort` not created
- port `9222` not responding
- existing Chrome session interference
- `user-data-dir` / `profile-directory` mismatch

Those are browser-control problems, not SAP auth problems.

If credentials and the SAML form flow are already available, a direct HTTP session refresh is usually faster and cleaner.

## When Browser Login Is Still Acceptable

Manual browser login is still acceptable if:

- the scripted login flow is blocked
- there is MFA or additional interactive challenge
- the SAP IAS flow changed and cannot be parsed safely

But even then, the browser should be used only to obtain a fresh SAP-host session.

Do not turn browser attach/debugging into the main recovery strategy if the goal is only to refresh `SAP_SESSION_COOKIES_B64`.

## Practical Guidance For Another Agent

If another agent starts saying:

- "I need to launch Chrome with Profile 3"
- "I need remote debugging on 9222"
- "I need DevToolsActivePort before I can recover ADT"

then redirect them with this message:

```text
Do not optimize browser attach first. On this machine the preferred path is scripted SAML recovery over HTTP: discovery -> hidden SAML form -> IAS login -> returned SAMLResponse -> SAP-host cookies -> SAP_SESSION_COOKIES_B64 refresh -> discovery re-check.
```

## Safe Summary

The objective is not "control a browser".

The objective is:

- obtain fresh SAP-host cookies
- encode them into `SAP_SESSION_COOKIES_B64`
- confirm ADT discovery returns non-HTML content again

## Fresh Session Rule

Even after updating `SAP_SESSION_COOKIES_B64`, the current Codex conversation can remain stale.

If this happens:

- external probe works
- built-in MCP still fails

then the correct action is:

- open a fresh Codex session

Do not keep re-debugging transport/auth inside the stale conversation forever.

## What Not To Do

Do not:

- keep reading business meaning from HTML-backed responses
- trust suspicious `0` rows after auth symptoms appear
- keep debugging CDS logic before verifying discovery/auth
- treat `GetSession` success as proof of real ADT access
- attempt production writes during recovery

## Quick Response Template For Another Agent

Use this if another agent is drifting into the wrong path:

```text
This is not a valid CDS/data result yet. The MCP server is up, but ADT auth appears stale because the response is SAP SAML login HTML instead of ADT source/data. Refresh SAP_SESSION_COOKIES_B64, verify /sap/bc/adt/discovery returns non-HTML ADT content, then retry in a fresh session.
```

## Example From This Repository

Observed symptom:

- request for CDS source returned HTML with `SAMLRequest ... accounts.cloud.sap ...`

Correct interpretation:

- not a real CDS response
- not a trustworthy empty result
- SAP SAML auth stale

Correct next action:

1. refresh SAP login session
2. update `SAP_SESSION_COOKIES_B64`
3. verify `/sap/bc/adt/discovery`
4. retry with external probe
5. if needed, continue in a fresh Codex session

## Final Rule

If ADT source/data requests return login HTML, stop analysis and fix auth first.

That single rule prevents most wasted time.
