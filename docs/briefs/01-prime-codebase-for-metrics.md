# Brief 1: Prime the Server Codebase for a Metrics System

Run this before Brief 2. Size: medium. Several files in `apps/server` and one in `packages/shared`.

## Goal

Make small, behavior-preserving changes to the server so a metrics and load-testing system can be added cleanly later. This brief does not build any metrics, load script, or report.

Background: `docs/METRICS.md` and `docs/performance-measurement.md` describe the measurement system that will follow. Read them for context only.

## Starting points

- `/Users/minsungkim/Personal/AnAwesomeWave/apps/server/src/services/party/PartyConnectionService.ts`
- `/Users/minsungkim/Personal/AnAwesomeWave/apps/server/src/routes/party/ws.ts`
- `/Users/minsungkim/Personal/AnAwesomeWave/apps/server/src/routes/operator/index.ts`
- `/Users/minsungkim/Personal/AnAwesomeWave/apps/server/src/routes/party/guest/join.ts`
- `/Users/minsungkim/Personal/AnAwesomeWave/apps/server/src/routes/party/index.ts`
- `/Users/minsungkim/Personal/AnAwesomeWave/apps/server/src/plugins/` and `app.ts` (Fastify autoload)
- `/Users/minsungkim/Personal/AnAwesomeWave/apps/server/package.json` (scripts)
- `/Users/minsungkim/Personal/AnAwesomeWave/packages/shared/`

## Verified findings to address

These were observed by reading the files. Confirm each yourself before changing it.

### Must address

1. **Two broadcast paths exist.** `PartyConnectionService.broadcastToParty` sends `light-event` to one party's sockets. The operator route `/manual-mode` loops over every socket on the server (`fastify.websocketServer.clients`), ignores parties, and sends `effect`. Metrics can attach cleanly to only one path.
2. **The broadcast has no seam for observation.** `broadcastToParty` returns nothing, uses `console.log` and a raw `readyState === 1` check, and is a hardcoded module singleton. Counts of sent and dead sockets, and message size, are not available to callers.
3. **WebSocket messages have no schema and no identifier.** Messages are `JSON.parse`d and switched on a string `type` in `ws.ts`. The wire format carries no send time or sequence ID, so client-side latency cannot be added later without changing the format.
4. **Parse and validation defects.**
   - `ws.ts` and the operator route call `JSON.parse` with no error handling, so malformed input throws inside the handler.
   - The operator `/manual-mode` validation sends an error but has no `return`, so invalid effects are still broadcast.
   - The same validation uses `!parsed.opacity`, which rejects a valid `0`.
5. **Join route bug.** In `join.ts`, the 404 and "party ended" branches call `reply.code(...).send(...)` inside the `$transaction` callback and then destructure `{ party, participant }` from the result. This misbehaves for error cases.

### Should address

6. `Participant.partyId` has no database index (already flagged in `.kiro/steering/tech.md`). Every join writes inside a transaction.
7. There is no `test` directory, but the server `test` script points at one. There is no place to put tests for the code this work touches.
8. There is no environment or config module. Logging is set to `-l info` in the `start` script, which logs every request. Log level and a few feature switches need to be configurable.
9. Party creation generates a random join code (3 letters + 3 digits) with no retry on a unique-constraint collision.
10. `operator/index.ts` imports `'../../types/party_controls'` without the `.js` extension, against the repo's ESM rule. The same file has a typo, `diconnect_target`.
11. Sockets that register twice, or that have no `error` handler, can leave stale entries in the connection maps.

## Constraints

- Behavior-preserving. No new features. Items 4 and 5 are defect fixes and are the only intended behavior changes. State them clearly in the summary.
- Follow `.kiro/steering/` (ESM `.js` imports, ESLint and Prettier, strict TypeScript, tests for new logic).
- Keep `packages/shared` dependency-free except Zod.
- Do not add any metrics, timers, load scripts, reports, or new endpoints for them. That is Brief 2.
- Do not change the public HTTP API shapes or the mobile app's expectations. Check `apps/mobile` for any consumer of the WebSocket message shapes before changing them.
- Do not split `PartyConnectionService` into several services, add authentication, or add dead socket pruning. These are out of scope.

## Open decisions (do not decide silently)

- **Which broadcast path is the core one.** Options include making `/manual-mode` call the party-scoped service, retiring one path, or keeping both with a shared function. Present the options and the impact on the mobile app and operator dashboard, and ask.
- **Whether message type names change** (`light-event` vs `effect`) or stay as they are. The mobile app may depend on them.
- **Message identifiers.** Whether to add an ID or send-timestamp field now as optional, or only define the schema and leave the field for Brief 2.
- **Config approach.** What the environment validation looks like and which variables it contains.
- **How the broadcast seam is shaped.** For example, whether the result is returned, whether a recorder or clock is injected, or both.

## Done when

- `pnpm --filter server lint` and the TypeScript build pass.
- The server tests run, with new tests covering any logic that changed (at minimum the join error paths and the parse and validation paths).
- A manual smoke check passes: create a party, join as a guest, connect and register a socket, send a broadcast, and confirm the socket receives it. The mobile app's expected message shapes still work.
- The final summary lists each finding as fixed, deliberately deferred, or blocked on an open decision, and calls out any behavior change.
