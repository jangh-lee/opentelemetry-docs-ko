---
title: Signals
description: Learn about the categories of telemetry supported by OpenTelemetry
---

The purpose of OpenTelemetry is to collect, process, and export [signals](/docs/specs/otel/glossary/#signals).
Signals are system outputs that describe the underlying activity of the
operating system and applications running on a platform. A signal can be
something you want to measure at a specific point in time, like temperature or
memory usage, or an event that goes through the components of your distributed
system that you'd like to trace. You can group different signals together to
observe the inner workings of the same piece of technology under different
angles.

OpenTelemetry currently supports:

- [Traces](/docs/concepts/signals/traces/)
- [Metrics](/docs/concepts/signals/metrics/)
- [Logs](/docs/concepts/signals/logs/)
- [Baggage](/docs/concepts/signals/baggage/)

Also under development or at the [proposal](https://github.com/open-telemetry/opentelemetry-specification/tree/main/oteps/#readme) stage:

- [Events](/docs/specs/otel/logs/data-model/#events), a specific type of [log](/docs/concepts/signals/logs/)
- [Profiles](/docs/concepts/signals/profiles/)
