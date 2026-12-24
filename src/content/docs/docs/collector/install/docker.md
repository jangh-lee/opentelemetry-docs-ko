---
title: Install the Collector with Docker
sidebar:
  label: Docker
---

The following commands pull a Docker image and run the Collector in a container.
Replace `0.167.0` with the version of the Collector you want to run.

<div class="otel-tabs">
<input type="radio" name="tabs-8" id="tab-8-1" checked /><label for="tab-8-1">DockerHub</label>
<section>

```sh
docker pull otel/opentelemetry-collector:0.167.0
docker run otel/opentelemetry-collector:0.167.0
```

</section>
<input type="radio" name="tabs-8" id="tab-8-2" /><label for="tab-8-2">ghcr.io</label>
<section>

```sh
docker pull ghcr.io/open-telemetry/opentelemetry-collector-releases/opentelemetry-collector:0.167.0
docker run ghcr.io/open-telemetry/opentelemetry-collector-releases/opentelemetry-collector:0.167.0
```

</section>
</div>

To load a custom configuration file from your working directory, mount the file
as a volume:

<div class="otel-tabs">
<input type="radio" name="tabs-9" id="tab-9-1" checked /><label for="tab-9-1">DockerHub</label>
<section>

```sh
docker run -v $(pwd)/config.yaml:/etc/otelcol/config.yaml otel/opentelemetry-collector:0.167.0
```

</section>
<input type="radio" name="tabs-9" id="tab-9-2" /><label for="tab-9-2">ghcr.io</label>
<section>

```sh
docker run -v $(pwd)/config.yaml:/etc/otelcol/config.yaml ghcr.io/open-telemetry/opentelemetry-collector-releases/opentelemetry-collector:0.167.0
```

</section>
</div>

## Docker Compose

You can also add the OpenTelemetry Collector to your existing
`docker-compose.yaml` file:

```yaml
otel-collector:
  image: otel/opentelemetry-collector
  volumes:
    - ./otel-collector-config.yaml:/etc/otelcol/config.yaml
  ports:
    - 1888:1888 # pprof extension
    - 8888:8888 # Prometheus metrics exposed by the Collector
    - 8889:8889 # Prometheus exporter metrics
    - 13133:13133 # health_check extension
    - 4317:4317 # OTLP gRPC receiver
    - 4318:4318 # OTLP http receiver
    - 55679:55679 # zpages extension
```

The `otel-collector-config.yaml` file is required for the Collector to start.
For more information, see
[Collector configuration](/docs/collector/configuration/).

Below is a minimal Collector configuration that logs all received telemetry.

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
      http:
        endpoint: 0.0.0.0:4318

exporters:
  debug:
    verbosity: detailed

service:
  pipelines:
    traces:
      receivers: [otlp]
      exporters: [debug]
    metrics:
      receivers: [otlp]
      exporters: [debug]
    logs:
      receivers: [otlp]
      exporters: [debug]
```
