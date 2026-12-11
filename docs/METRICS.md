# Performance Metrics

This document defines what performance metrics should be measured for the WebSocket fanout system.

## Goal

Measure the core feature: operator sends event → server fans out to all connected clients via WebSocket.

Target: <100ms latency to 19,500 concurrent devices.

## Essential Starting Metrics

These are the foundational metrics needed to establish a baseline and measure improvements during scaling efforts.

### 1. Fanout Duration

**What:** Total time from when the server begins broadcasting a message to when it completes sending to all sockets in a party.

**Why:** This is the direct optimization target. Shows how long the server takes to iterate through all connections and call send() on each. If this takes too long, we cannot meet the <100ms latency requirement.

**Measurement:** Start timestamp when `broadcastToParty` begins, end timestamp when loop completes. Record p50, p95, and p99 percentiles (not just average) to understand tail latency.

### 2. Connection Count

**What:** Number of active WebSocket connections in the party at the time of broadcast.

**Why:** Need to understand how performance scales with connection count. Essential for plotting "fanout duration vs N connections" to identify if scaling is linear, sublinear, or exponential.

**Measurement:** Size of the connection set for the party when broadcast occurs.

### 3. Message Size

**What:** Size in bytes of the serialized message being broadcast to clients.

**Why:** Message size directly impacts network bandwidth and transmission time. Larger messages take longer to send and consume more bandwidth. This is an easy optimization lever (compression, removing redundant data).

**Measurement:** Byte length of the JSON stringified message payload.

### 4. Success vs Dead Socket Count

**What:** Number of sockets successfully sent to (readyState === OPEN) versus number of sockets that were dead/closing/closed during broadcast attempt.

**Why:** Dead sockets represent wasted work during fanout iteration. If 10% of connections are dead, cleanup and pruning becomes worth optimizing. High dead socket rate indicates connection health issues.

**Measurement:** Count sockets where send() succeeded vs count where readyState was not OPEN.

### 5. Event Loop Lag

**What:** Delay between when a scheduled callback should execute and when it actually executes.

**Why:** Early warning signal that the Node.js event loop is saturated. If event loop lag is high, the bottleneck is CPU/event loop processing, not network or WebSocket library. Helps distinguish between server compute issues vs network issues.

**Measurement:** Schedule a callback to run every 100ms, measure actual time between executions vs expected 100ms.

---

## Additional Metrics (Reference Only)

The following metrics are NOT essential for the initial measurement system but are documented here for future reference as the system grows in complexity:

### End-to-End Latency

- Full round trip from operator action to client receives and displays effect
- Requires client-side instrumentation
- Shows true user-perceived latency including network transit time

### Per-Socket Send Duration

- Individual time taken for each socket.send() call
- Helps identify slow individual clients
- Useful for detecting problematic device types or network conditions

### Buffered Amount

- Bytes queued in socket buffers but not yet transmitted (`socket.bufferedAmount`)
- Critical indicator of backpressure
- Shows if server is generating data faster than clients can consume

### Memory Usage Trend

- Heap usage during broadcasts
- Map sizes (connections, connectionToProfile)
- Indicates memory leaks or unbounded growth patterns

### CPU Usage

- CPU time per broadcast
- Garbage collection frequency during load

### Network Bandwidth

- Outbound bytes per second
- Total bandwidth consumed per broadcast

### Fanout Time by Batch

- Measure fanout time for first 100 sockets, next 100, etc.
- Reveals if performance degrades during iteration (non-linear scaling)

### Connection Lifetime Distribution

- How long connections stay alive (p50, p95, p99)
- Connection churn rate (connects/disconnects per second)

### Client Performance Metrics

- Frame rate while displaying effects (60fps target)
- Client-side processing time
- WebSocket reconnection frequency

### Party-Level Metadata

- Geographic distribution of clients
- Device type distribution (iOS vs Android, models)
- Broadcast frequency (events per minute)
- Peak concurrent connections

### Environmental Context

- Server instance type and resources
- Datacenter/region
- Number of concurrent parties running

---

**Note:** The "Essential Starting Metrics" section defines WHAT to measure and WHY. Implementation details, data structures, storage mechanisms, and viewing/analysis tools are deliberately excluded and should be designed separately.
