# Performance Measurement

High-level description of how AnAwesomeWave measures the performance of its core feature, so scaling work is guided by numbers.

Implementation details, data structures, storage mechanisms, and viewing/analysis tools are deliberately out of scope here. They are designed separately.

## Purpose

The core feature is: users join a party and connect over WebSocket, the operator sends an event, and the server fans the event out to every connected socket.

The README sets two scaling targets:

- Dashboard to device latency under 100 ms
- Up to 19,500 devices per party at once

The measurement system exists to answer one question repeatedly: **where is the current limit, and did my last change move it?**

It is a foundation. It should stay small now and grow as the core features get more complex.

## The Loop

1. Run a load or stress test against the server.
2. Record metrics during the run.
3. View the results and find the first bottleneck.
4. Change one thing.
5. Re-run the same test and compare against the previous run.
6. Keep the change if the numbers improved. Revert it if not. Repeat.

## Starting Metrics

Five server-side metrics. These are the only ones in the first iteration.

| Metric                  | What it tells you                                                                                                                                      |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Fanout duration         | Time the server spends sending one event to all sockets in a party. The direct optimization target. Read as p50, p95, p99, and max, not as an average. |
| Connection count        | Number of sockets in the party at broadcast time. The scale axis that every other metric is plotted against.                                           |
| Message size            | Bytes per broadcast message. A lever for reducing bandwidth and send cost.                                                                             |
| Success vs dead sockets | How many sockets accepted the send and how many were not open. Shows wasted work and connection health.                                                |
| Event loop lag          | How late the server's event loop runs its scheduled work. An early warning that the server's CPU is saturated.                                         |

### What these do not cover

Fanout duration covers only the server's send loop. It does not include network time or client processing, so the 100 ms end-to-end target is only partly covered. Client-side latency is the first planned addition (see Later).

## How Metrics Are Recorded and Stored

- Metrics are recorded in memory on the server while it runs. Recording must not add meaningful load to the path being measured, which is why a database is not used for live recording.
- Each record is tagged with its party, so results can be filtered per party without separate stores per party.
- Data is kept per broadcast, not per socket. Per-socket records at full scale would become the load being measured.
- Live data is disposable. It resets when the server restarts or when a test asks for a reset.
- The durable artifact is the **result of a run**. At the end of a test run, a summary is saved under a run label, together with the test configuration and the code version. Results are kept outside the server so they survive restarts and can be compared later.

## Developer Workflow

### Running a test

1. Start the database and the server in a production-like mode, not the dev watcher.
2. Run the load test with a label, a connection ramp, and a number of broadcasts per step.
3. The test script acts as both a fake audience and a fake operator. It runs separately from the server so the two do not compete for CPU.
4. The server's metrics are reset between ramp steps, so each step produces its own row of results.
5. When the run finishes, the results are saved under the run label.

### Making a change

1. Pick one bottleneck from the results.
2. Change one thing. Changing several at once hides which change helped.
3. Re-run with the same configuration and a new label.
4. Compare the two runs.

### Run types

| Type   | Question it answers                                                                                    |
| ------ | ------------------------------------------------------------------------------------------------------ |
| Load   | Does the system meet the targets at expected load?                                                     |
| Stress | Ramp past expected load until something breaks. Which metric fails first, and does the system recover? |
| Soak   | Hold the target load for a long period. Does memory grow or latency drift over time?                   |
| Spike  | Many clients join at once, like a QR-code scan moment. Joining is a separate bottleneck from fanout.   |

## Reading the Results

The report is meant to be read top to bottom, from the answer to the evidence.

1. **Verdict.** Each target as pass or fail, plus a single line naming the first limit that was hit.
2. **Summary table.** One row per connection step with the five metrics. Cells are colored against thresholds.
3. **Scaling curve.** Fanout time against connection count, with a reference line for perfectly linear growth. A bend away from the line marks where scaling degrades.
4. **Cost per connection.** Fanout time divided by connection count. Flat means linear scaling. Rising means something gets worse with size.
5. **Run timeline.** Connection count, fanout time, event loop lag, and dead sockets on a shared time axis. This shows what else changed at the moment fanout got slow.
6. **Success vs dead per step, and fanout distribution.** Detail on failures, and whether slow broadcasts are rare outliers or a second cluster.
7. **Comparison view.** Two runs overlaid, with a table of the change in each metric per step. This is how you confirm that a change worked.

### Interpreting common patterns

- Fanout time rises with event loop lag at the same moment: the server's CPU is the limit.
- Fanout time rises but event loop lag stays low: look at the WebSocket library, the sockets, or the network.
- Cost per connection stays flat: scaling is linear, and the work is in adding capacity.
- Cost per connection rises: something does more work per socket as the party grows.
- Dead sockets climb at higher counts: connections are dropping under load or are not being cleaned up.
- One server core at 100% while the machine is otherwise idle: a single Node process is the limit, so consider more processes or instances.

## Ground Rules for Valid Results

- Change one thing between runs.
- Use the same configuration when comparing runs.
- Run each configuration two or three times. A single run is noisy.
- Do a warmup before the measured run. The first broadcasts are slower.
- Watch the load generator itself. If its own machine is overloaded, the numbers are not trustworthy.
- Record where the test ran. Laptop numbers are not comparable to cloud numbers.
- Run the load generator on the same machine first to measure server code alone. Move it to a separate machine later to include real network effects.
- Raise OS limits such as open file descriptors before large connection counts, or the test will fail for reasons unrelated to the server.

## Later

Not part of the first iteration, listed so the foundation leaves room for them:

- Client-side end-to-end latency, measured from the operator's send time to each client's receive time.
- Per-socket backpressure (buffered bytes).
- Memory trend over time.
- Connection churn and lifetime.
- Aggregation across multiple server instances once the server scales out.
- Persistent history of production events.
