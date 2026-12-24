---
title: Exporters
description: List of available OpenTelemetry Collector exporters
---

Exporters send telemetry data to observability backends and destinations. For
more information on how to configure exporters, see the
[Collector configuration documentation](/docs/collector/configuration/#exporters).

:::note
Components marked with ⚠️ are unmaintained and have no active
codeowners. They may not receive regular updates or bug fixes.
:::

| Name | Distributions | Traces | Metrics | Logs |
| --- | --- | --- | --- | --- |
| [Alertmanager Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/alertmanagerexporter) | contrib | development | - | development |
| [AlibabaCloud LogService Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/alibabacloudlogserviceexporter) | contrib | beta | beta | beta |
| [AWS CloudWatch Logs Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/awscloudwatchlogsexporter) | contrib | - | - | alpha |
| [AWS CloudWatch EMF Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/awsemfexporter) | contrib | - | beta | - |
| [AWS Kinesis Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/awskinesisexporter) | contrib | beta | beta | beta |
| [AWS S3 Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/awss3exporter) | contrib | alpha | alpha | alpha |
| [AWS X-Ray Tracing Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/awsxrayexporter) | contrib | beta | - | - |
| [Azure Blob Storage Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/azureblobexporter) | contrib | alpha | alpha | alpha |
| [Azure Data Explorer Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/azuredataexplorerexporter) | contrib | beta | beta | beta |
| [Azure Monitor Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/azuremonitorexporter) | contrib | beta | beta | beta |
| [BMC Helix Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/bmchelixexporter) | contrib | - | alpha | - |
| [Cassandra Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/cassandraexporter) | contrib | alpha | - | alpha |
| [ClickHouse Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/clickhouseexporter) | contrib | beta | alpha | beta |
| [Coralogix Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/coralogixexporter) | contrib | beta | beta | beta |
| [Datadog Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/datadogexporter) | contrib | beta | beta | beta |
| [DataSet Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/datasetexporter) | contrib | alpha | - | alpha |
| [Debug Exporter](https://github.com/open-telemetry/opentelemetry-collector/tree/v0.167.0/exporter/debugexporter) | contrib, core, K8s | alpha | alpha | alpha |
| [Apache Doris Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/dorisexporter) | contrib | alpha | alpha | alpha |
| [Elasticsearch Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/elasticsearchexporter) | contrib | beta | beta | beta |
| [Faro Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/faroexporter) | contrib | alpha | - | alpha |
| [File Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/fileexporter) | contrib, core, K8s | alpha | alpha | alpha |
| [Google Cloud Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/googlecloudexporter) | contrib | beta | beta | beta |
| [Google Cloud Pub/Sub Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/googlecloudpubsubexporter) | contrib | beta | beta | beta |
| [Google Cloud Storage Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/googlecloudstorageexporter) | contrib | development | development | alpha |
| [Google Cloud Managed Prometheus Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/googlemanagedprometheusexporter) | contrib | - | beta | - |
| [Honeycomb Marker Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/honeycombmarkerexporter) | contrib | - | - | alpha |
| [InfluxDB Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/influxdbexporter) | contrib | beta | beta | beta |
| [Kafka Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/kafkaexporter) | contrib, core | beta | beta | beta |
| [Load Balancing Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/loadbalancingexporter) | contrib, K8s | beta | alpha | beta |
| [LogicMonitor Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/logicmonitorexporter) ⚠️ | contrib | unmaintained | - | unmaintained |
| [Logz.io Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/logzioexporter) ⚠️ | contrib | unmaintained | - | unmaintained |
| [NATS Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/natsexporter) | contrib | development | development | development |
| [No-op Exporter](https://github.com/open-telemetry/opentelemetry-collector/tree/v0.167.0/exporter/nopexporter) | contrib, core, K8s | beta | beta | beta |
| [OpenSearch Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/opensearchexporter) | contrib | alpha | development | alpha |
| [OpenTelemetry Arrow Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/otelarrowexporter) | contrib, K8s | beta | beta | beta |
| [OTLP gRPC Exporter](https://github.com/open-telemetry/opentelemetry-collector/tree/v0.167.0/exporter/otlpexporter) | contrib, core, K8s, otlp | stable | stable | stable |
| [OTLP HTTP Exporter](https://github.com/open-telemetry/opentelemetry-collector/tree/v0.167.0/exporter/otlphttpexporter) | contrib, core, K8s, otlp | stable | stable | stable |
| [Prometheus Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/prometheusexporter) | contrib, core | - | beta | - |
| [Prometheus Remote Write Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/prometheusremotewriteexporter) | contrib, core | - | beta | - |
| [Pulsar Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/pulsarexporter) | contrib | alpha | alpha | alpha |
| [RabbitMQ Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/rabbitmqexporter) | contrib | alpha | alpha | alpha |
| [Sematext Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/sematextexporter) | contrib | - | development | development |
| [Sentry Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/sentryexporter) | contrib | alpha | - | alpha |
| [SignalFx Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/signalfxexporter) | contrib | - | beta | beta |
| [Splunk HTTP Event Collector (HEC) Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/splunkhecexporter) | contrib | beta | beta | beta |
| [STEF Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/stefexporter) | contrib | - | alpha | - |
| [Sumo Logic Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/sumologicexporter) | contrib | beta | beta | beta |
| [Syslog Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/syslogexporter) | contrib | - | - | alpha |
| [TencentCloud LogService Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/tencentcloudlogserviceexporter) | contrib | - | - | beta |
| [Tinybird Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/tinybirdexporter) | contrib | alpha | alpha | alpha |
| [Zipkin Exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/exporter/zipkinexporter) | contrib, core | beta | - | - |
