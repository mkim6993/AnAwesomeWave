# AnAwesomeWave

Turn phones into synchronized stadium concert wristband lights.

## Core Feature

Convert phones into large stadium concert wristband lights that display synchronized effects, similar to what popular bands use at their concerts. An operator controls what clients display through a dashboard. Clients connect to the server via WebSockets using a code or QR code.

## Scaling
- Scaling
- Dashboard to devices should be <100ms latency
- Service up to 19,500 (MSG seat count) devices per party at once
- Stale cues get dropped, trigger stay relevant and up to date
- Prioritizes devices within certain vicinity
- Rate limiting
- Message size


## Inspiration

- [Coldplay - Charlie Brown Live in São Paulo](https://www.youtube.com/watch?v=QKdbJhQfyWA)
- [Coldplay - A Sky Full Of Stars Live](https://www.youtube.com/watch?v=Fpn1imb9qZg)
- [How Concert LED Wristbands Work | WSJ Tech Behind](https://www.youtube.com/watch?v=GCsmZA08oD8)
