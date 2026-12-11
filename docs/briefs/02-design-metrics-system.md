# Brief 2: Investigate and Design the Metrics System

Run after Brief 1. Size: large. Spans the server, a separate load-test tool, and a results report. This is heavy: the requirements are intentionally open, and the design choices need user input.

## Goal

Investigate what the metrics system should be, then propose a design. Do not implement until the user has decided the open questions below.

Read these first:

- `/Users/minsungkim/Personal/AnAwesomeWave/docs/METRICS.md` (what to measure and why)
- `/Users/minsungkim/Personal/AnAwesomeWave/docs/performance-measurement.md` (workflow, storage principles, how results are read, ground rules)
- `/Users/minsungkim/Personal/AnAwesomeWave/README.md` (scaling targets: under 100 ms dashboard to device, 19,500 devices per party)

The core feature being measured: users join a party and register over WebSocket, the operator sends an event, and the server fans it out to every socket in the party.

## What the system is for

Decision support for scaling, for a solo developer right after the MVP. It answers: where is the current limit, and did my last change move it? The loop is: run a test, record metrics, view results, change one thing, re-run, compare.

It is a small foundation, not production monitoring. Keep it simple now, and leave room to grow (stable metric names and tags, a clear place to add client-side latency). Do not design for multiple server instances yet.

## Things to consider carefully

### Measurement validity

- Fanout duration covers only the synchronous send loop. `send()` queues data and does not mean the client received it. The under-100 ms target is therefore only partly covered. Any design and report must say this plainly.
- "Success" means the socket was open at send time. It does not mean delivery.
- Event loop lag is process-wide, not per broadcast or per party. The design must say how it lines up in time with broadcasts.
- Recording must not distort what it measures. Per-broadcast cost must be small, and per-socket records are out.
- The design must include a way to verify the measurement system itself. For example, inject a known delay and confirm it appears in the numbers.

### Realism of the test

- The load generator must follow the real flow: HTTP join, then WebSocket register, then an operator broadcast. Read the join, party and WebSocket routes to model this.
- A single laptop cannot reach 19,500 connections without hitting OS limits (file descriptors, ports). The load generator can become the bottleneck, so it should detect and report its own overload, including its own event loop lag.
- The generator runs as a separate process from the server.
- Run types to support in the design: load, stress, soak, and a spike where many clients join at once. Joining is a separate bottleneck from fanout, and it touches the database.

### How the current code affects the work

Assume Brief 1 has been completed. If it has not, stop and say so. Check the current state of these:

- There was previously more than one broadcast path. Confirm the metrics attach to the core one.
- Any registered socket could send `broadcast`, `kill_all` or `print-stuff` for any `partyId`, and `userId` is client-claimed. Any metrics or reset endpoint must be restricted so it exists only in dev or test.
- `printEverything` logs every socket and would distort a run if triggered.
- Request logging at info level can distort a run.

### Data and comparison

- Live metrics are recorded in memory on the server and are disposable. The durable artifact is the saved result of a run.
- Each saved run must carry enough context to be compared fairly: run label, test configuration, code version, and machine.
- Metrics reset between ramp steps. Decide what happens to broadcasts still in flight at the reset.
- Multiple parties on one server share one event loop. Decide how party tagging and process-wide signals combine.
- Results must be comparable across runs, which includes comparing two runs side by side.

### Repo conventions

- ESM with `.js` extensions on server imports, strict TypeScript, ESLint and Prettier, and tests for new logic (see `.kiro/steering/`).
- The percentile and summary logic needs tests, because wrong numbers are worse than none.
- `packages/shared` stays dependency-free except Zod. Keep metrics code out of it unless it is an API or wire-format contract.
- New server code should fit the Fastify autoload pattern (`plugins/`, `routes/`). The event loop monitor needs start and stop tied to server close.

## Out of scope for this brief

- Implementing anything before the open decisions are answered.
- Metrics beyond the five starting ones (fanout duration, connection count, message size, success vs dead sockets, event loop lag), except to leave room for them.
- Persistent metrics storage in a database, Prometheus, or alerting.
- Optimizing the server. This system finds bottlenecks. Fixing them comes later.

## Open decisions for the user (do not decide silently)

Present each with options and trade-offs, with a recommendation.

1. Where the load-test tool lives in the monorepo and how it is invoked.
2. Where run results are saved, in what general form, and whether they are committed.
3. What technology the results report uses and how it is opened.
4. Pass/fail thresholds: their values, and where they are configured.
5. Whether client-side end-to-end latency is built now or only planned for.
6. How the metrics routes are enabled and kept out of production.
7. How the ramp steps, broadcast counts and run labels are configured.

## Deliverable and done when

- A written design document in `docs/` covering the five starting metrics, how recording works, how a run is executed and saved, how results are presented (see the report layout in `docs/performance-measurement.md`), and how the system verifies itself.
- Each open decision above is answered in the document, or listed as unresolved with options and a recommendation.
- The document states what is covered and what is not (especially the end-to-end latency gap).
- No implementation code is written.
