---
title: Components
description: OpenTelemetry Collector components - receivers, processors, exporters, connectors, and extensions
---

The OpenTelemetry Collector is made up of components that handle telemetry data.
Each component has a specific role in the data pipeline.

## Component Types

- **[Receivers](/docs/collector/components/receiver/)** - Collect telemetry data from various sources and
  formats
- **[Processors](/docs/collector/components/processor/)** - Transform, filter, and enrich telemetry data
- **[Exporters](/docs/collector/components/exporter/)** - Send telemetry data to observability backends
- **[Connectors](/docs/collector/components/connector/)** - Connect two pipelines, acting as both exporter
  and receiver
- **[Extensions](/docs/collector/components/extension/)** - Provide additional capabilities like health
  checks
