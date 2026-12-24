---
title: Go zero-code instrumentation
sidebar:
  label: Go
---

Zero-code instrumentation for Go provides a way to instrument any Go application
and capture telemetry data from many popular libraries and frameworks without
any code changes. OpenTelemetry offers two approaches:

- [OpenTelemetry eBPF Instrumentation (OBI)](/docs/zero-code/obi/) attaches to
  running Go applications from the outside using eBPF, without changes to your
  build.
- [Go compile-time instrumentation](/docs/zero-code/go/compile-time/) (`otelc`) injects
  instrumentation into your application binary when you build it.

To decide which one fits your environment, see
[Choosing auto instrumentation](/docs/zero-code/go/choosing-auto-instrumentation/).

:::note
The former
[OpenTelemetry Go Automatic Instrumentation](https://github.com/open-telemetry/opentelemetry-go-instrumentation)
project has been merged into OBI and is no longer maintained. If you use it,
follow its
[migration guide](https://github.com/open-telemetry/opentelemetry-go-instrumentation/blob/main/MIGRATION.md)
to move to OBI.
:::
