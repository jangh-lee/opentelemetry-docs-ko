---
title: Receivers
description: List of available OpenTelemetry Collector receivers
---

Receivers collect telemetry data from various sources and formats. For more
information on how to configure receivers, see the
[Collector configuration documentation](/docs/collector/configuration/#receivers).

:::note
Components marked with ⚠️ are unmaintained and have no active
codeowners. They may not receive regular updates or bug fixes.
:::

| Name | Distributions | Traces | Metrics | Logs |
| --- | --- | --- | --- | --- |
| [Active Directory Domain Services Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/activedirectorydsreceiver) | contrib | - | beta | - |
| [Windows Active Directory Inventory Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/activedirectoryinvreceiver) | contrib | - | - | alpha |
| [Aerospike Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/aerospikereceiver) | contrib | - | alpha | - |
| [Apache Web Server Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/apachereceiver) | contrib | - | beta | - |
| [Apache Spark Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/apachesparkreceiver) | contrib | - | alpha | - |
| [AWS CloudWatch Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/awscloudwatchreceiver) | contrib | - | alpha | alpha |
| [AWS Container Insights Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/awscontainerinsightreceiver) | contrib | - | beta | - |
| [AWS ECS Container Metrics Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/awsecscontainermetricsreceiver) | contrib | - | beta | - |
| [AWS Kinesis Data Firehose Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/awsfirehosereceiver) | contrib | - | alpha | alpha |
| [AWS Lambda Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/awslambdareceiver) | contrib | - | alpha | alpha |
| [AWS S3 Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/awss3receiver) | contrib | alpha | alpha | alpha |
| [AWS X-Ray Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/awsxrayreceiver) | contrib | beta | - | - |
| [Azure Blob Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/azureblobreceiver) | contrib | alpha | - | alpha |
| [Azure Event Hub Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/azureeventhubreceiver) | contrib | beta | beta | beta |
| [Azure Functions Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/azurefunctionsreceiver) | contrib | - | development | development |
| [Azure Monitor Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/azuremonitorreceiver) | contrib | - | alpha | - |
| [Carbon Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/carbonreceiver) | contrib | - | beta | - |
| [Chrony Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/chronyreceiver) | contrib | - | beta | - |
| [Cisco OS Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/ciscoosreceiver) | contrib | - | alpha | - |
| [Cloudflare Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/cloudflarereceiver) | contrib | - | - | alpha |
| [Cloud Foundry Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/cloudfoundryreceiver) | contrib | - | beta | development |
| [CollectD `write_http` plugin JSON receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/collectdreceiver) | contrib | - | beta | - |
| [CouchDB Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/couchdbreceiver) | contrib | - | beta | - |
| [Datadog Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/datadogreceiver) | contrib | alpha | alpha | alpha |
| [DNS Check Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/dnscheckreceiver) | contrib | - | development | - |
| [Docker Stats Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/dockerstatsreceiver) | contrib | - | alpha | - |
| [Elasticsearch Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/elasticsearchreceiver) | contrib | - | beta | - |
| [Envoy ALS (Access Log Service) Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/envoyalsreceiver) | contrib | - | - | alpha |
| [Expvar Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/expvarreceiver) | contrib | - | alpha | - |
| [Faro Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/faroreceiver) | contrib | alpha | - | alpha |
| [File Log Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/filelogreceiver) | contrib, core, K8s | - | - | beta |
| [File Stats Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/filestatsreceiver) | contrib | - | beta | - |
| [FlinkMetrics Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/flinkmetricsreceiver) | contrib | - | alpha | - |
| [Fluent Forward Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/fluentforwardreceiver) | contrib, K8s | - | - | beta |
| [GitHub Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/githubreceiver) | contrib | alpha | alpha | - |
| [GitLab Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/gitlabreceiver) | contrib | alpha | - | - |
| [gNMI Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/gnmireceiver) | contrib | - | development | - |
| [Google Cloud Monitoring Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/googlecloudmonitoringreceiver) | contrib | - | alpha | - |
| [Google Pub/Sub Push Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/googlecloudpubsubpushreceiver) | contrib | - | - | alpha |
| [Google Pub/Sub Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/googlecloudpubsubreceiver) | contrib | beta | beta | beta |
| [Google Cloud Spanner Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/googlecloudspannerreceiver) | contrib | - | beta | - |
| [HAProxy Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/haproxyreceiver) | contrib | - | beta | - |
| [Host Metrics Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/hostmetricsreceiver) | contrib, core, K8s | - | beta | development |
| [HTTP Check Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/httpcheckreceiver) | contrib, K8s | - | alpha | - |
| [Huawei Cloud CES Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/huaweicloudcesreceiver) | contrib | - | alpha | - |
| [ICMP Check Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/icmpcheckreceiver) | contrib | - | development | - |
| [Microsoft IIS Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/iisreceiver) | contrib | - | beta | - |
| [InfluxDB Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/influxdbreceiver) | contrib | - | beta | - |
| [Jaeger Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/jaegerreceiver) | contrib, core, K8s | beta | - | - |
| [Journald Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/journaldreceiver) | contrib, K8s | - | - | alpha |
| [Kubernetes Cluster Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/k8sclusterreceiver) | contrib, K8s | - | beta | development |
| [Kubernetes Events Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/k8seventsreceiver) | contrib, K8s | - | - | alpha |
| [Kubernetes Objects Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/k8sobjectsreceiver) | contrib, K8s | - | - | beta |
| [Kafka Metrics Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/kafkametricsreceiver) | contrib | - | beta | - |
| [Kafka Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/kafkareceiver) | contrib, core | beta | beta | beta |
| [Kubelet Stats Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/kubeletstatsreceiver) | contrib, K8s | - | beta | - |
| [Libhoney Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/libhoneyreceiver) | contrib | alpha | - | alpha |
| [Loki Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/lokireceiver) | contrib | - | - | alpha |
| [macOS Unified Logging Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/macosunifiedloggingreceiver) | contrib | - | - | alpha |
| [Memcached Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/memcachedreceiver) | contrib | - | beta | - |
| [MongoDB Atlas Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/mongodbatlasreceiver) | contrib | - | beta | beta |
| [MongoDB Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/mongodbreceiver) | contrib | - | beta | development |
| [MySQL Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/mysqlreceiver) | contrib | - | beta | development |
| [Named Pipe Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/namedpipereceiver) ⚠️ | contrib | - | - | unmaintained |
| [NATS Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/natsreceiver) | contrib | development | development | development |
| [Netflow Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/netflowreceiver) | contrib | - | - | alpha |
| [NGINX Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/nginxreceiver) | contrib | - | beta | - |
| [No-op Receiver](https://github.com/open-telemetry/opentelemetry-collector/tree/v0.167.0/receiver/nopreceiver) | contrib, core | beta | beta | beta |
| [NSX-T Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/nsxtreceiver) | contrib | - | alpha | - |
| [NTP Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/ntpreceiver) | contrib | - | beta | - |
| [Oracle DB Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/oracledbreceiver) | contrib | - | alpha | development |
| [osquery Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/osqueryreceiver) | contrib | - | - | alpha |
| [Apache Arrow OTLP Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/otelarrowreceiver) | contrib, K8s | beta | beta | beta |
| [OTLP JSON File Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/otlpjsonfilereceiver) | contrib | alpha | alpha | alpha |
| [OTLP Receiver](https://github.com/open-telemetry/opentelemetry-collector/tree/v0.167.0/receiver/otlpreceiver) | contrib, core, K8s, otlp | stable | stable | stable |
| [Podman Stats Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/podmanreceiver) | contrib | - | alpha | - |
| [PostgreSQL Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/postgresqlreceiver) | contrib | - | beta | development |
| [Pprof Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/pprofreceiver) | contrib | - | - | - |
| [Prometheus Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/prometheusreceiver) | contrib, core, K8s | - | beta | - |
| [Prometheus Remote Write Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/prometheusremotewritereceiver) | contrib | - | alpha | - |
| [Pulsar Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/pulsarreceiver) | contrib | alpha | alpha | alpha |
| [Pure Storage FlashArray Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/purefareceiver) | contrib | - | alpha | - |
| [Pure Storage FlashBlade Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/purefbreceiver) | contrib | - | alpha | - |
| [RabbitMQ Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/rabbitmqreceiver) | contrib | - | beta | - |
| [Receiver Creator](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/receivercreator) | contrib, K8s | alpha | beta | alpha |
| [Redfish Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/redfishreceiver) | contrib | - | development | - |
| [Redis Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/redisreceiver) | contrib | - | beta | - |
| [Riak Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/riakreceiver) ⚠️ | contrib | - | unmaintained | - |
| [SAP HANA Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/saphanareceiver) | contrib | - | alpha | - |
| [Simple Prometheus Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/simpleprometheusreceiver) | contrib | - | beta | - |
| [SkyWalking Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/skywalkingreceiver) | contrib | beta | development | - |
| [SNMP Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/snmpreceiver) | contrib | - | alpha | development |
| [Snowflake Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/snowflakereceiver) | contrib | - | alpha | - |
| [Solace Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/solacereceiver) ⚠️ | contrib | unmaintained | - | - |
| [Splunk Enterprise Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/splunkenterprisereceiver) | contrib | - | alpha | - |
| [Splunk HEC Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/splunkhecreceiver) | contrib | - | beta | beta |
| [SQL Query Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/sqlqueryreceiver) | contrib | - | alpha | development |
| [Microsoft SQL Server Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/sqlserverreceiver) | contrib | - | beta | development |
| [SSH Check Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/sshcheckreceiver) | contrib | - | beta | - |
| [StatsD Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/statsdreceiver) | contrib | - | beta | - |
| [STEF Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/stefreceiver) | contrib | - | alpha | - |
| [Syslog Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/syslogreceiver) | contrib | - | - | beta |
| [Systemd Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/systemdreceiver) | contrib | - | alpha | - |
| [TCP Check Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/tcpcheckreceiver) | contrib | - | alpha | - |
| [TCP Log Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/tcplogreceiver) | contrib | - | - | alpha |
| [TLS Check Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/tlscheckreceiver) | contrib | - | alpha | - |
| [UDP Log Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/udplogreceiver) | contrib | - | - | alpha |
| [vCenter Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/vcenterreceiver) | contrib | - | alpha | - |
| [VCR Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/vcrreceiver) | contrib | development | development | development |
| [Webhook Event Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/webhookeventreceiver) | contrib | - | - | beta |
| [Windows Event Log Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/windowseventlogreceiver) | contrib | - | - | beta |
| [Windows Performance Counters Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/windowsperfcountersreceiver) | contrib | - | beta | - |
| [Windows Service Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/windowsservicereceiver) | contrib | - | alpha | - |
| [YANG gRPC Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/yanggrpcreceiver) | contrib | - | alpha | - |
| [Zipkin Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/zipkinreceiver) | contrib, core, K8s | beta | - | - |
| [Zookeeper Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.167.0/receiver/zookeeperreceiver) | contrib | - | alpha | - |
