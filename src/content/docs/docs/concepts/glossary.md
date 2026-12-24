---
title: Glossary
description: Definitions and conventions for telemetry terms as used in OpenTelemetry.
---

This glossary defines terms and [concepts](/docs/concepts/) that are new to the
OpenTelemetry project, and clarifies OpenTelemetry-specific uses of terms common
in the observability field.

We also comment on spelling and capitalization when helpful. For example, see
[OpenTelemetry](#opentelemetry) and [OTel](#otel).

## Terms

### Aggregation

The process of combining multiple measurements into exact or estimated
statistics about the measurements that took place during an interval of time,
during program execution. Used by the [Metric](#metric)
[Data source](#data-source).

<a id="api"></a>

### API

Application Programming Interface. In the OpenTelemetry project, used to define
how telemetry data is generated per [Data source](#data-source).

<a id="application"></a>

### Application

One or more [Services](#service) designed for end users or other applications.

### APM

Application Performance Monitoring is about monitoring software applications,
their performance (speed, reliability, availability, and so on) to detect
issues, alerting and tooling for finding the root cause.

<a id="attribute"></a>

### Attribute

OpenTelemetry term for [Metadata](#metadata). Adds key-value information to the
entity producing telemetry. Used across [Signals](#signal) and
[Resources](#resource). See [attribute spec](/docs/specs/otel/common/#attributes).

### Automatic instrumentation

Refers to telemetry collection methods that do not require the end-user to
modify application's source code. Methods vary by programming language, and
examples include bytecode injection or monkey patching.

<a id="baggage"></a>

### Baggage

A mechanism for propagating [Metadata](#metadata) to help establish a causal
relationship between events and services. See [baggage spec](/docs/specs/otel/baggage/api/).

### Cardinality

The number of unique values for a given [Attribute](#attribute) or set of
attributes. High cardinality means many unique values, which can impact the
performance and storage requirements of telemetry backends, and the memory used
by the [Metric](#metric) SDK. For example, a `user_id` attribute would have high
cardinality, while a `status_code` attribute with values like "200", "404",
"500" would have low cardinality.

### Cardinality limit

A configurable maximum on the number of unique attribute combinations a
[Metric](#metric) SDK tracks for a single metric stream, used to bound memory
usage. When the limit is reached, further combinations are aggregated into a
single overflow data point identified by the `otel.metric.overflow=true`
attribute. See
[Cardinality limits](/docs/concepts/signals/metrics/#cardinality-limits).

### Client library

See [Instrumented library](#instrumented-library).

### Client-side app

A component of an [Application](#application) that is not running inside a
private infrastructure and is typically used directly by end-users. Examples of
client-side apps are browser apps, mobile apps, and apps running on IoT devices.

<a id="collector"></a>

### Collector

The [OpenTelemetry Collector](/docs/collector/), or Collector for short, is a vendor-agnostic
implementation on how to receive, process, and export telemetry data. A single
binary that can be deployed as an agent or gateway.

> **Spelling**: When referring to the [OpenTelemetry Collector](/docs/collector/), always
> capitalize Collector. Use just "Collector" if you are using Collector as an
> adjective &mdash; for example, "Collector configuration".

### Contrib

Several [Instrumentation Libraries](#instrumentation-library) and the
[Collector](#collector) offer a set of core capabilities as well as a dedicated
contrib repository for non-core capabilities including vendor `Exporters`.

### Context propagation

Allows all [Data sources](#data-source) to share an underlying context mechanism
for storing state and accessing data across the lifespan of a
[Transaction](#transaction). See [context propagation
spec](/docs/specs/otel/overview/#context-propagation).

<a id="dag"></a>

### DAG

[Directed Acyclic Graph](https://en.wikipedia.org/wiki/Directed_acyclic_graph).

<a id="data-source"></a>

### Data source

See [Signal](#signal)

<a id="dimension"></a>

### Dimension

A term used specifically by [Metrics](#metric). See [Attribute](#attribute).

<a id="distributed-tracing"></a>

### Distributed tracing

Tracks the progression of a single [Request](#request), called a
[Trace](#trace), as it is handled by [Services](#service) that make up an
[Application](#application). A [Distributed trace](#distributed-tracing)
transverses process, network and security boundaries.

See [Distributed tracing](/docs/concepts/signals/traces/).

### Distribution

A distribution is a wrapper around an upstream OpenTelemetry repository with
some customizations. See [Distributions](/docs/concepts/distributions/).

<a id="entity"></a>

### Entity

A collection of [attributes](#attribute) that identify and describe a physical
or logical object. Entities are typically associated with telemetry. For
example, a CPU entity describes a physical CPU, while a service entity describes
a logical grouping of processes that compose an HTTP or other service.

### Event

An Event is a [Log Record](#log-record) with an event name and a well-known
structure. For example, browser events in OpenTelemetry follow a particular
naming convention and carry particular data in a common structure.

### Exporter

Provides functionality to emit telemetry to consumers. Exporters can be push- or
pull-based.

<a id="field"></a>

### Field

A term used specifically by [Log Records](#log-record). [Metadata](#metadata)
can be added through defined fields, including [Attributes](#attribute) and
[Resource](#resource). Other fields may also be considered `Metadata`, including
severity and trace information. See the [field spec](/docs/specs/otel/logs/data-model/#field-kinds).

### gRPC

A high-performance, open source universal [RPC](#rpc) framework. See
[gRPC](https://grpc.io).

### HTTP

Short for [Hypertext Transfer Protocol](https://en.wikipedia.org/wiki/Hypertext_Transfer_Protocol).

<a id="instrumented-library"></a>

### Instrumented library

Denotes the [Library](#library) for which the telemetry signals
([Traces](#trace), [Metrics](#metric), [Logs](#log)) are gathered. See
[Instrumented library](/docs/specs/otel/glossary/#instrumented-library).

<a id="instrumentation-library"></a>

### Instrumentation library

Denotes the [Library](#library) that provides the instrumentation for a given
[Instrumented library](#instrumented-library).
[Instrumented library](#instrumented-library) and
[Instrumentation library](#instrumentation-library) can be the same
[Library](#library) if it has built-in OpenTelemetry instrumentation. See [the
lib specification](/docs/specs/otel/glossary/#instrumentation-library).

### JSON

Short for [JavaScript Object Notation](https://en.wikipedia.org/wiki/JSON).

<a id="label"></a>

### Label

A term used specifically by [Metrics](#metric). See [Metadata](#metadata).

### Language

Programming Language.

<a id="library"></a>

### Library

A language-specific collection of behavior invoked by an interface.

<a id="log"></a>

### Log

Sometimes used to refer to a collection of [Log records](#log-record). Can be
ambiguous since people also sometimes use [Log](#log) to refer to a single
[Log record](#log-record). Where ambiguity is possible, use additional
qualifiers, for example, `Log record`. See [Log](/docs/concepts/signals/logs/).

<a id="log-record"></a>

### Log record

A recording of data with a timestamp and a severity. May also have a
[Trace ID](#trace) and [Span ID](#span) when correlated with a trace. See [Log
record](/docs/specs/otel/glossary/#log-record).

<a id="metadata"></a>

### Metadata

A key-value pair, for example `foo="bar"`, added to an entity producing
telemetry. OpenTelemetry calls these pairs [Attributes](#attribute). In
addition, [Metrics](#metric) have [Dimensions](#dimension) and [Labels](#label),
while [Logs](#log) have [Fields](#field).

<a id="metric"></a>

### Metric

Records a data point, either raw measurements or predefined aggregation, as time
series with [Metadata](#metadata). See [Metric](/docs/concepts/signals/metrics/).

### OC

Short form for [OpenCensus](#opencensus).

### Observability backend

The component of an observability platform that is responsible for receiving,
processing, storing, and querying telemetry data. Examples include open source
tools like [Jaeger](https://www.jaegertracing.io/) and [Prometheus](https://prometheus.io/), as well as commercial offerings.
OpenTelemetry is not an observability backend.

### Observability frontend

The component of an observability platform that provides user interfaces for
visualizing and analyzing telemetry data. It can be often a part of an
observability backend, particularly when considering commercial offerings.

<a id="opamp"></a>

### OpAMP

Abbreviation for the
[Open Agent Management Protocol](/docs/collector/management/#opamp).

> **Spelling**: Write OpAMP, not `OPAMP` nor `opamp` in descriptions or
> instructions.

<a id="opencensus"></a>

### OpenCensus

Precursor to OpenTelemetry. For details, see
[History](/docs/what-is-opentelemetry/#history).

<a id="opentelemetry"></a>

### OpenTelemetry

Formed through a [merger](/docs/what-is-opentelemetry/#history) of the [OpenTracing](#opentracing) and
[OpenCensus](#opencensus) projects, OpenTelemetry &mdash; the subject of this
website &mdash; is a collection of [APIs](#api), [SDKs](#sdk), and tools that
you can use to [instrument](/docs/concepts/instrumentation/), generate,
[collect](/docs/concepts/components/#collector), and
[export](/docs/concepts/components/#exporters)
[telemetry data](/docs/concepts/signals/) such as [metrics](#metric),
[logs](#log), and [traces](#trace).

> **Spelling**: OpenTelemetry should always be a single unhyphenated word and
> capitalized as shown.

<a id="opentracing"></a>

### OpenTracing

Precursor to OpenTelemetry. For details, see
[History](/docs/what-is-opentelemetry/#history).

### OT

Short form for [OpenTracing](#opentracing).

<a id="otel"></a>

### OTel

Short form for [OpenTelemetry](/docs/what-is-opentelemetry/).

> **Spelling**: Write OTel, not `OTEL`.

### OTelCol

Short form for [OpenTelemetry Collector](#collector).

<a id="otep"></a>

### OTEP

An acronym for [OpenTelemetry Enhancement Proposal](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/README.md).

> **Spelling**: Write "OTEPs" as plural form. Don't write `OTep` or `otep` in
> descriptions.

### OTLP

Short for [OpenTelemetry Protocol](/docs/specs/otlp/).

### OTTL

Short for
[OpenTelemetry Transformation Language](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/pkg/ottl/README.md).

### Propagators

Used to serialize and deserialize specific parts of telemetry data such as span
context and [Baggage](#baggage) in [Spans](#span). See [Propagators](/docs/specs/otel/context/api-propagators/).

### Proto

Language independent interface types. See [opentelemetry-proto](https://github.com/open-telemetry/opentelemetry-proto).

### Receiver

The term used by the [Collector](/docs/collector/configuration/#receivers) to
define how telemetry data is received. Receivers can be push- or pull-based. See
[Receiver](/docs/collector/configuration/#receivers).

<a id="request"></a>

### Request

See [Distributed Tracing](#distributed-tracing).

<a id="resource"></a>

### Resource

A collection of [entities](#entity) or [attributes](#attribute) that identify or
describe a physical or logical object that produces telemetry.

### REST

Short for [Representational State Transfer](https://en.wikipedia.org/wiki/Representational_state_transfer).

<a id="rpc"></a>

### RPC

Short for [Remote Procedure Call](https://en.wikipedia.org/wiki/Remote_procedure_call).

### Sampling

A mechanism to control the amount of data exported. Most commonly used with the
[Tracing](#trace) [Data Source](#data-source). See [Sampling](/docs/specs/otel/trace/sdk/#sampling).

<a id="sdk"></a>

### SDK

Short for Software Development Kit. Refers to a telemetry SDK that denotes a
[Library](#library) that implement the OpenTelemetry [API](#api).

### Semantic conventions

Defines standard names and values of [Metadata](#metadata) in order to provide
vendor-agnostic telemetry data.

<a id="service"></a>

### Service

A component of an [Application](#application). Multiple instances of a
[Service](#service) are typically deployed for high availability and
scalability. A [Service](#service) can be deployed in multiple locations.

<a id="signal"></a>

### Signal

One of [Traces](#trace), [Metrics](#metric) or [Logs](#log). See [Signals](/docs/concepts/signals/).

<a id="span"></a>

### Span

Represents a single operation within a [Trace](#trace). See [Span](/docs/specs/otel/trace/api/#span).

### Span link

A span link is a link between causally-related spans. For details see
[Links between spans](/docs/specs/otel/overview/#links-between-spans) and
[Specifying Links](/docs/specs/otel/trace/api/#specifying-links).

### Specification

Describes the cross-language requirements and expectations for all
implementations. See [Specification](/docs/concepts/components/#specification).

### Status

The result of the operation. Typically used to indicate whether an error
occurred. See [Status](/docs/specs/otel/trace/api/#set-status).

### Tag

See [Metadata](#metadata).

<a id="trace"></a>

### Trace

A [DAG](#dag) of [Spans](#span), where the edges between [Spans](#span) are
defined as parent-child relationship. See [Traces](/docs/specs/otel/overview/#traces).

### Tracer

Responsible for creating [Spans](#span). See [Tracer](/docs/specs/otel/trace/api/#tracer).

<a id="transaction"></a>

### Transaction

See [Distributed Tracing](#distributed-tracing).

### zPages

An in-process alternative to external exporters. When included, they collect and
aggregate tracing and metrics information in the background; this data is served
on web pages when requested. See [zPages](https://github.com/open-telemetry/opentelemetry-specification/blob/main/development/trace/zpages.md).
