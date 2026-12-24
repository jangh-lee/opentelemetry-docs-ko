---
title: Processors
description: List of available OpenTelemetry Collector processors
---

Processors transform, filter, and enrich telemetry data as it flows through the
pipeline. For more information on how to configure processors, see the
[Collector configuration documentation](/docs/collector/configuration/#processors).

| Name | Distributions | Traces | Metrics | Logs |
| --- | --- | --- | --- | --- |
| [Adaptive Tail Sampling Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/adaptivetailsamplingprocessor) | contrib | alpha | - | - |
| [Attributes Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/attributesprocessor) | contrib, core, K8s | beta | beta | beta |
| [AWS ECS Attributes Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/awsecsattributesprocessor) | contrib | development | development | development |
| [Batch Processor](https://github.com/open-telemetry/opentelemetry-collector/tree/v0.167.0/processor/batchprocessor) | contrib, core, K8s | deprecated | deprecated | deprecated |
| [Cardinality Guardian Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/cardinalityguardianprocessor) | contrib | - | alpha | - |
| [Coralogix Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/coralogixprocessor) | contrib | alpha | - | - |
| [Cumulative to Delta Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/cumulativetodeltaprocessor) | contrib, K8s | - | beta | - |
| [Delta to Cumulative Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/deltatocumulativeprocessor) | contrib, K8s | - | alpha | - |
| [Delta to Rate Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/deltatorateprocessor) | contrib, K8s | - | alpha | - |
| [Drain Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/drainprocessor) | contrib, K8s | - | - | alpha |
| [Filter Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/filterprocessor) | contrib, core, K8s | alpha | alpha | alpha |
| [GenAI Normalizer Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/genainormalizerprocessor) | contrib | alpha | - | - |
| [GeoIP Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/geoipprocessor) | contrib | alpha | alpha | alpha |
| [Group by Attributes Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/groupbyattrsprocessor) | contrib, K8s | beta | beta | beta |
| [Group by Trace Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/groupbytraceprocessor) | contrib, K8s | beta | - | - |
| [Interval Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/intervalprocessor) | contrib, K8s | - | alpha | - |
| [Isolation Forest Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/isolationforestprocessor) | contrib | alpha | alpha | alpha |
| [Kubernetes Attributes Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/k8sattributesprocessor) | contrib, K8s | stable | stable | stable |
| [Log DeDuplication Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/logdedupprocessor) | contrib, K8s | - | - | alpha |
| [Logs Transform Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/logstransformprocessor) | contrib | - | - | development |
| [Lookup Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/lookupprocessor) | contrib | alpha | alpha | alpha |
| [Memory Limiter Processor](https://github.com/open-telemetry/opentelemetry-collector/tree/v0.167.0/processor/memorylimiterprocessor) | contrib, core, K8s | beta | beta | beta |
| [Metrics Generation Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/metricsgenerationprocessor) | contrib | - | alpha | - |
| [Metric Start Time Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/metricstarttimeprocessor) | contrib | - | beta | - |
| [Metrics Transform Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/metricstransformprocessor) | contrib, K8s | - | beta | - |
| [Partitioning Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/partitioningprocessor) | contrib | alpha | alpha | alpha |
| [Probabilistic Sampling Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/probabilisticsamplerprocessor) | contrib, core, K8s | beta | - | alpha |
| [Queue Batch Processor](https://github.com/open-telemetry/opentelemetry-collector/tree/v0.167.0/processor/queuebatchprocessor) | core | beta | beta | beta |
| [Redaction Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/redactionprocessor) | contrib, K8s | beta | alpha | alpha |
| [Remote Tap Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/remotetapprocessor) | contrib, K8s | alpha | alpha | alpha |
| [Resource Detection Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/resourcedetectionprocessor) | contrib, core, K8s | beta | beta | beta |
| [Resource Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/resourceprocessor) | contrib, core, K8s | beta | beta | beta |
| [Rolling Span Latency Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/rollingspanlatencyprocessor) | contrib | alpha | - | - |
| [Schema Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/schemaprocessor) | contrib | alpha | alpha | alpha |
| [Signing Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/signingprocessor) | contrib | development | - | development |
| [Span Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/spanprocessor) | contrib, core | alpha | - | - |
| [Span Pruning Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/spanpruningprocessor) | contrib | alpha | - | - |
| [Sumo Logic Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/sumologicprocessor) | contrib | beta | beta | beta |
| [Tail Sampling Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/tailsamplingprocessor) | contrib, K8s | beta | - | - |
| [Telemetry Policy Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/telemetrypolicyprocessor) | contrib | development | development | development |
| [Transform Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/transformprocessor) | contrib, core, K8s | stable | stable | stable |
| [Unroll Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/unrollprocessor) | contrib | - | - | beta |
| [Verify Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/processor/verifyprocessor) | contrib | - | - | development |
