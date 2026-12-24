---
title: 도커로 컬렉터 설치하기
sidebar:
  label: 도커
---

다음 명령은 도커 이미지를 풀(pull)하고 컨테이너에서 컬렉터를 실행한다. `0.167.0`은 실행하려는 컬렉터 버전으로 바꾼다.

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

작업 디렉터리의 사용자 정의 구성 파일을 불러오려면 파일을 볼륨으로 마운트한다.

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

기존 `docker-compose.yaml` 파일에 OpenTelemetry 컬렉터를 추가할 수도 있다.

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

컬렉터를 시작하려면 `otel-collector-config.yaml` 파일이 필요하다. 자세한 내용은 [컬렉터 구성](/docs/collector/configuration/)을 참고한다.

다음은 받은 모든 텔레메트리를 로그로 남기는 최소 컬렉터 구성이다.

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
