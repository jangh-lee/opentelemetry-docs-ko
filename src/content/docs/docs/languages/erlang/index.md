---
title: Erlang/Elixir
description: A language-specific implementation of OpenTelemetry in Erlang/Elixir.
---

Welcome to the OpenTelemetry Erlang/Elixir documentation. This section introduces
how to use OpenTelemetry with Erlang/Elixir to generate and collect telemetry data
such as metrics, logs, and traces using the OpenTelemetry API and SDKs.

These pages are intended to help you get started and understand the current
capabilities and status of OpenTelemetry Erlang/Elixir.

## Status and Releases

The current status of the major functional components for OpenTelemetry
Erlang/Elixir is as follows:

| Traces              | Metrics              | Logs              |
| ------------------- | -------------------- | ----------------- |
| [Stable](/docs/specs/otel/versioning-and-stability/#stable) | [Development](/docs/specs/otel/versioning-and-stability/#development) | [Development](/docs/specs/otel/versioning-and-stability/#development) |

For releases, including the [latest release](https://github.com/open-telemetry/opentelemetry-erlang/releases/latest), see [Releases](https://github.com/open-telemetry/opentelemetry-erlang/releases). Packages of the API, SDK and OTLP exporter are published to
[`hex.pm`](https://hex.pm) as
[`opentelemetry_api`](https://hex.pm/packages/opentelemetry_api),
[`opentelemetry`](https://hex.pm/packages/opentelemetry) and
[`opentelemetry_exporter`](https://hex.pm/packages/opentelemetry_exporter).

## Version support

OpenTelemetry Erlang supports Erlang 23+ and Elixir 1.13+.

## Repositories

- [opentelemetry-erlang](https://github.com/open-telemetry/opentelemetry-erlang):
  Main repository containing the API, SDK and OTLP Exporter.
- [opentelemetry-erlang-contrib](https://github.com/open-telemetry/opentelemetry-erlang-contrib):
  Helpful libraries and instrumentation libraries for Erlang/Elixir projects
  like [Phoenix](https://www.phoenixframework.org/) and
  [Ecto](https://hexdocs.pm/ecto/Ecto.html)
