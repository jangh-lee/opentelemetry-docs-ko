---
title: Extensions
description: List of available OpenTelemetry Collector extensions
---

Extensions provide additional capabilities like health checks and service
discovery. For more information on how to configure extensions, see the
[Collector configuration documentation](/docs/collector/configuration/#extensions).

## Extensions

| Name | Distributions | Stability |
| --- | --- | --- |
| [ACK Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/ackextension) | contrib, K8s | alpha |
| [ASAP Client Authentication Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/asapauthextension) | contrib | deprecated |
| [AWS Proxy Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/awsproxy) | contrib | beta |
| [Azure Authenticator Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/azureauthextension) | contrib | beta |
| [Basic Auth Authenticator Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/basicauthextension) | contrib, K8s | beta |
| [Bearer Token Authenticator Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/bearertokenauthextension) | contrib, K8s | beta |
| [Cgroup Go Runtime Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/cgroupruntimeextension) | contrib, K8s | alpha |
| [Datadog Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/datadogextension) | contrib | alpha |
| [File Telemetry Policy Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/filetelemetrypolicyextension) | contrib | development |
| [Google Client Auth Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/googleclientauthextension) | contrib | beta |
| [Headers Setter Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/headerssetterextension) | contrib, K8s | alpha |
| [Health Check Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/healthcheckextension) | contrib, core, K8s | alpha |
| [Health Check Extension V2](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/healthcheckv2extension) | contrib | development |
| [HTTP Forwarder Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/httpforwarderextension) | contrib, K8s | beta |
| [Jaeger Remote Sampling Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/jaegerremotesampling) | contrib | alpha |
| [Kubernetes Leader Elector Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/k8sleaderelector) | contrib, K8s | alpha |
| [MCP Server](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/mcp) | contrib | development |
| [Memory Limiter Extension](https://github.com/open-telemetry/opentelemetry-collector/tree/v0.167.0/extension/memorylimiterextension) | core | beta |
| [OAuth2 Client Credentials Authenticator Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/oauth2clientauthextension) | contrib, K8s | beta |
| [OIDC Authenticator Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/oidcauthextension) | contrib, K8s | beta |
| [OpAMP Agent Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/opampextension) | contrib, K8s | alpha |
| [Performance Profiler Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/pprofextension) | contrib, core, K8s | beta |
| [Remote Tap Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/remotetapextension) | contrib | development |
| [sd_notify Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/sdnotifyextension) | contrib | alpha |
| [SigV4 Authenticator Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/sigv4authextension) | contrib | beta |
| [Solarwinds APM Settings extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/solarwindsapmsettingsextension) | contrib | development |
| [Sumo Logic Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/sumologicextension) | contrib | alpha |
| [zPages Extension](https://github.com/open-telemetry/opentelemetry-collector/tree/v0.167.0/extension/zpagesextension) | contrib, core, K8s | beta |

## Encoding Extensions

| Name | Distributions | Stability |
| --- | --- | --- |
| [AVRO Log Encoding Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/encoding/avrologencodingextension) ⚠️ | contrib | unmaintained |
| [AWS CloudWatch Metric Streams Encoding Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/encoding/awscloudwatchmetricstreamsencodingextension) | contrib | alpha |
| [AWS Logs Encoding Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/encoding/awslogsencodingextension) | contrib | alpha |
| [Azure Logs/Traces/Metrics Encoding Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/encoding/azureencodingextension) | contrib | alpha |
| [Google Cloud LogEntry Encoding Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/encoding/googlecloudlogentryencodingextension) | contrib | alpha |
| [Jaeger Encoding Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/encoding/jaegerencodingextension) | contrib | alpha |
| [JSON Log Encoding Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/encoding/jsonlogencodingextension) | contrib | alpha |
| [OTLP Encoding Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/encoding/otlpencodingextension) | contrib | beta |
| [Skywalking Encoding Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/encoding/skywalkingencodingextension) | contrib | alpha |
| [Text Encoding Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/encoding/textencodingextension) | contrib | beta |
| [Zipkin Encoding Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/encoding/zipkinencodingextension) | contrib | alpha |

## Observer Extensions

| Name | Distributions | Stability |
| --- | --- | --- |
| [Cloud Foundry Garden Observer Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/observer/cfgardenobserver) | contrib | alpha |
| [Docker Observer Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/observer/dockerobserver) | contrib | beta |
| [Amazon Elastic Container Service Observer](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/observer/ecsobserver) | contrib | beta |
| [Host Observer Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/observer/hostobserver) | contrib, K8s | beta |
| [Kubernetes Observer Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/observer/k8sobserver) | contrib, K8s | alpha |

## Storage Extensions

| Name | Distributions | Stability |
| --- | --- | --- |
| [Database Storage Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/storage/dbstorage) | contrib | alpha |
| [File Storage Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/storage/filestorage) | contrib, K8s | beta |
| [Redis Storage Extension](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/extension/storage/redisstorageextension) | contrib | alpha |
