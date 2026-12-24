---
title: 익스포터
description: 텔레메트리 데이터를 처리하고 내보낸다
---

텔레메트리를 [OpenTelemetry 컬렉터](/docs/collector/)로 보내 올바르게 내보내지는지 확인한다. 프로덕션 환경에서는 컬렉터를 사용하는 것이 모범 사례다. 텔레메트리를 시각화하려면 [Jaeger](https://jaegertracing.io/), [Zipkin](https://zipkin.io/), [Prometheus](https://prometheus.io/) 같은 백엔드나 [벤더 전용](/ecosystem/vendors/) 백엔드로 내보낸다.

## 사용할 수 있는 익스포터

레지스트리에는 [Python용 익스포터 목록](/ecosystem/registry/?component=exporter&language=python)이 있다.

익스포터 가운데 [OpenTelemetry Protocol(OTLP)](/docs/specs/otlp/) 익스포터는 OpenTelemetry 데이터 모델을 염두에 두고 설계되어 정보 손실 없이 OTel 데이터를 내보낸다. 또한 텔레메트리 데이터를 다루는 많은 도구가 OTLP를 지원하므로([Prometheus](https://prometheus.io/docs/prometheus/2.55/feature_flags/#otlp-receiver), [Jaeger](/blog/2022/jaeger-native-otlp/), 대부분의 [벤더](/ecosystem/vendors/) 등) 필요할 때 높은 유연성을 얻을 수 있다. OTLP에 대해 더 알아보려면 [OTLP 명세](/docs/specs/otlp/)를 참고한다.

이 페이지에서는 주요 OpenTelemetry Python 익스포터와 설정 방법을 다룬다.

:::note
[제로 코드 계측](/docs/zero-code/python/)을 사용한다면 [구성 가이드](/docs/zero-code/python/configuration/)를 따라 익스포터 설정 방법을 알아볼 수 있다.
:::

<a id="otlp"></a>

## OTLP

<a id="collector-setup"></a>

### 컬렉터 설정

:::note
이미 OTLP 컬렉터나 백엔드를 설정했다면 이 절을 건너뛰고 애플리케이션의
[OTLP 익스포터 의존성을 설정](#otlp-dependencies)해도 된다.
:::

OTLP 익스포터를 시험하고 검증하려면, 텔레메트리를 콘솔에 바로 출력하는 컬렉터를
도커 컨테이너로 실행할 수 있다.

빈 디렉터리에 다음 내용으로 `collector-config.yaml` 파일을 만든다.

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

이제 컬렉터를 도커 컨테이너로 실행한다.

```shell
docker run -p 4317:4317 -p 4318:4318 --rm -v $(pwd)/collector-config.yaml:/etc/otelcol/config.yaml otel/opentelemetry-collector
```

이제 이 컬렉터는 OTLP로 텔레메트리를 받을 수 있다. 나중에 텔레메트리를
옵저버빌리티 백엔드로 보내도록
[컬렉터를 구성](/docs/collector/configuration/)할 수도 있다.

<a id="otlp-dependencies"></a>

## 의존성

텔레메트리 데이터를 OTLP 엔드포인트([OpenTelemetry 컬렉터](#collector-setup),
[Jaeger](#jaeger), [Prometheus](#prometheus) 등)로 보내려면 데이터를 전송할
프로토콜을 두 가지 중에서 선택할 수 있다.

- [HTTP/protobuf](https://pypi.org/project/opentelemetry-exporter-otlp-proto-http/)
- [gRPC](https://pypi.org/project/opentelemetry-exporter-otlp-proto-grpc/)

먼저 해당 익스포터 패키지를 프로젝트 의존성으로 설치한다.

<div class="otel-tabs">
<input type="radio" name="tabs-113" id="tab-113-1" checked /><label for="tab-113-1">HTTP/Proto</label>
<section>

```shell
pip install opentelemetry-exporter-otlp-proto-http
```

</section>
<input type="radio" name="tabs-113" id="tab-113-2" /><label for="tab-113-2">gRPC</label>
<section>

```shell
pip install opentelemetry-exporter-otlp-proto-grpc
```

</section>
</div>

## 사용법

다음으로, 코드에서 익스포터가 OTLP 엔드포인트를 가리키도록 구성한다.

<div class="otel-tabs">
<input type="radio" name="tabs-114" id="tab-114-1" checked /><label for="tab-114-1">HTTP/Proto</label>
<section>

```python
from opentelemetry.sdk.resources import SERVICE_NAME, Resource

from opentelemetry import trace
from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor

from opentelemetry import metrics
from opentelemetry.exporter.otlp.proto.http.metric_exporter import OTLPMetricExporter
from opentelemetry.sdk.metrics import MeterProvider
from opentelemetry.sdk.metrics.export import PeriodicExportingMetricReader

# 대부분의 백엔드에는 서비스 이름이 필요하다
resource = Resource.create(attributes={
    SERVICE_NAME: "your-service-name"
})

tracerProvider = TracerProvider(resource=resource)
processor = BatchSpanProcessor(OTLPSpanExporter(endpoint="<traces-endpoint>/v1/traces"))
tracerProvider.add_span_processor(processor)
trace.set_tracer_provider(tracerProvider)

reader = PeriodicExportingMetricReader(
    OTLPMetricExporter(endpoint="<traces-endpoint>/v1/metrics")
)
meterProvider = MeterProvider(resource=resource, metric_readers=[reader])
metrics.set_meter_provider(meterProvider)
```

</section>
<input type="radio" name="tabs-114" id="tab-114-2" /><label for="tab-114-2">gRPC</label>
<section>

```python
from opentelemetry.sdk.resources import SERVICE_NAME, Resource

from opentelemetry import trace
from opentelemetry.exporter.otlp.proto.grpc.trace_exporter import OTLPSpanExporter
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor

from opentelemetry import metrics
from opentelemetry.exporter.otlp.proto.grpc.metric_exporter import OTLPMetricExporter
from opentelemetry.sdk.metrics import MeterProvider
from opentelemetry.sdk.metrics.export import PeriodicExportingMetricReader

# 대부분의 백엔드에는 서비스 이름이 필요하다
resource = Resource.create(attributes={
    SERVICE_NAME: "your-service-name"
})

tracerProvider = TracerProvider(resource=resource)
processor = BatchSpanProcessor(OTLPSpanExporter(endpoint="your-endpoint-here"))
tracerProvider.add_span_processor(processor)
trace.set_tracer_provider(tracerProvider)

reader = PeriodicExportingMetricReader(
    OTLPMetricExporter(endpoint="localhost:5555")
)
meterProvider = MeterProvider(resource=resource, metric_readers=[reader])
metrics.set_meter_provider(meterProvider)
```

</section>
</div>

## 콘솔

개발 중에 계측을 디버깅하거나 값을 로컬에서 확인하려면 텔레메트리 데이터를
콘솔(stdout)에 쓰는 익스포터를 사용할 수 있다.

`ConsoleSpanExporter`와 `ConsoleMetricExporter`는 `opentelemetry-sdk` 패키지에 포함되어 있다.

```python
from opentelemetry.sdk.resources import SERVICE_NAME, Resource

from opentelemetry import trace
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor, ConsoleSpanExporter

from opentelemetry import metrics
from opentelemetry.sdk.metrics import MeterProvider
from opentelemetry.sdk.metrics.export import PeriodicExportingMetricReader, ConsoleMetricExporter

# 대부분의 백엔드에는 서비스 이름이 필요하다.
# 콘솔 내보내기에는 꼭 필요하지 않지만,
# 그래도 서비스 이름을 설정해 두는 것이 좋다.
resource = Resource.create(attributes={
    SERVICE_NAME: "your-service-name"
})

tracerProvider = TracerProvider(resource=resource)
processor = BatchSpanProcessor(ConsoleSpanExporter())
tracerProvider.add_span_processor(processor)
trace.set_tracer_provider(tracerProvider)

reader = PeriodicExportingMetricReader(ConsoleMetricExporter())
meterProvider = MeterProvider(resource=resource, metric_readers=[reader])
metrics.set_meter_provider(meterProvider)
```

:::note
계측 종류별로 집계 시간성(temporality) 프리셋이 있다. 이 프리셋은 다음처럼 `OTEL_EXPORTER_OTLP_METRICS_TEMPORALITY_PREFERENCE` 환경 변수로 설정할 수 있다.

```sh
export OTEL_EXPORTER_OTLP_METRICS_TEMPORALITY_PREFERENCE="DELTA"
```

`OTEL_EXPORTER_OTLP_METRICS_TEMPORALITY_PREFERENCE`의 기본값은 `"CUMULATIVE"`다.

이 환경 변수에 사용할 수 있는 값과 각 값에 해당하는 설정은 다음과 같다.

- `CUMULATIVE`
  - `Counter`: `CUMULATIVE`
  - `UpDownCounter`: `CUMULATIVE`
  - `Histogram`: `CUMULATIVE`
  - `ObservableCounter`: `CUMULATIVE`
  - `ObservableUpDownCounter`: `CUMULATIVE`
  - `ObservableGauge`: `CUMULATIVE`
- `DELTA`
  - `Counter`: `DELTA`
  - `UpDownCounter`: `CUMULATIVE`
  - `Histogram`: `DELTA`
  - `ObservableCounter`: `DELTA`
  - `ObservableUpDownCounter`: `CUMULATIVE`
  - `ObservableGauge`: `CUMULATIVE`
- `LOWMEMORY`
  - `Counter`: `DELTA`
  - `UpDownCounter`: `CUMULATIVE`
  - `Histogram`: `DELTA`
  - `ObservableCounter`: `CUMULATIVE`
  - `ObservableUpDownCounter`: `CUMULATIVE`
  - `ObservableGauge`: `CUMULATIVE`

`OTEL_EXPORTER_OTLP_METRICS_TEMPORALITY_PREFERENCE`를 `CUMULATIVE`, `DELTA`, `LOWMEMORY` 이외의 값으로 설정하면 경고를 기록하고 이 환경 변수를 `CUMULATIVE`로 설정한다.
:::

<a id="jaeger"></a>

## Jaeger

<a id="jaeger-backend-setup"></a>

### 백엔드 설정

[Jaeger](https://www.jaegertracing.io/)는 트레이스 데이터를 받는 OTLP를
네이티브로 지원한다. 16686 포트에서 UI에 접속할 수 있고 4317, 4318 포트에서 OTLP가
활성화된 Jaeger를 도커 컨테이너로 실행할 수 있다.

```shell
docker run --rm \
  -p 16686:16686 \
  -p 4317:4317 \
  -p 4318:4318 \
  -p 9411:9411 \
  jaegertracing/jaeger:latest
```

<a id="jaeger-usage"></a>

### 사용법

이제 안내에 따라 [OTLP 익스포터](#otlp-dependencies)를 설정한다.

<a id="prometheus"></a>

## 프로메테우스

메트릭 데이터를 [Prometheus](https://prometheus.io/)로 보내려면 다음 중 하나를
선택할 수 있다.

- [Prometheus의 OTLP 리시버를 활성화](https://prometheus.io/docs/guides/opentelemetry/#enable-the-otlp-receiver)하고
  [OTLP 익스포터](#otlp)를 사용한다(모범 사례). 또는
- Prometheus 익스포터를 사용한다. 이는 HTTP 서버를 시작해 메트릭을 수집하고 요청
  시 Prometheus 텍스트 형식으로 직렬화하는 `MetricReader`다.

<a id="prometheus-setup"></a>

### 백엔드 설정

Prometheus 서버 백엔드를 실행하고 메트릭 스크레이프를 시작하려면
[Prometheus 시작하기 가이드](https://prometheus.io/docs/prometheus/latest/getting_started/)를
참고한다.

OTLP 리시버를 활성화하려면
[OTLP 리시버 활성화를 위한 Prometheus 가이드](https://prometheus.io/docs/guides/opentelemetry/#enable-the-otlp-receiver)를
참고한다.

<a id="prometheus-dependencies"></a>

## 의존성

[익스포터 패키지](https://pypi.org/project/opentelemetry-exporter-prometheus/)를 애플리케이션의 의존성으로 설치한다.

```sh
pip install opentelemetry-exporter-prometheus
```

익스포터를 사용해 Prometheus 백엔드로 데이터를 보내도록 OpenTelemetry 구성을 수정한다.

```python
from prometheus_client import start_http_server

from opentelemetry import metrics
from opentelemetry.exporter.prometheus import PrometheusMetricReader
from opentelemetry.sdk.metrics import MeterProvider
from opentelemetry.sdk.resources import SERVICE_NAME, Resource

# 대부분의 백엔드에는 서비스 이름이 필요하다
resource = Resource.create(attributes={
    SERVICE_NAME: "your-service-name"
})

# Prometheus 클라이언트 시작
start_http_server(port=9464, addr="localhost")
# 스크레이프 요청에 응답하기 위해 필요할 때 SDK에서 메트릭을
# 가져오는 PrometheusMetricReader를 초기화한다
reader = PrometheusMetricReader()
provider = MeterProvider(resource=resource, metric_readers=[reader])
metrics.set_meter_provider(provider)
```

위와 같이 하면 <http://localhost:9464/metrics>에서 메트릭에 접근할 수 있다.
Prometheus나 Prometheus 리시버가 있는 OpenTelemetry 컬렉터가 이 엔드포인트에서
메트릭을 스크레이프할 수 있다.

## Zipkin

<a id="zipkin-setup"></a>

### 백엔드 설정

:::note
이미 Zipkin이나 Zipkin 호환 백엔드를 설정했다면 이 절을 건너뛰고 애플리케이션의
[Zipkin 익스포터 의존성](#zipkin-dependencies)을 설정해도 된다.
:::

다음 명령을 실행해 도커 컨테이너에서 [Zipkin](https://zipkin.io/)을 실행할 수
있다.

```shell
docker run --rm -d -p 9411:9411 --name zipkin openzipkin/zipkin
```

<a id="zipkin-dependencies"></a>

## 의존성

트레이스 데이터를 [Zipkin](https://zipkin.io/)으로 보낼 때는 데이터 전송에 사용할 프로토콜을 두 가지 중에서 선택할 수 있다.

- [HTTP/protobuf](https://pypi.org/project/opentelemetry-exporter-zipkin-proto-http/)
- [Thrift](https://pypi.org/project/opentelemetry-exporter-zipkin-json/)

익스포터 패키지를 애플리케이션 의존성으로 설치한다.

<div class="otel-tabs">
<input type="radio" name="tabs-115" id="tab-115-1" checked /><label for="tab-115-1">HTTP/Proto</label>
<section>

```shell
pip install opentelemetry-exporter-zipkin-proto-http
```

</section>
<input type="radio" name="tabs-115" id="tab-115-2" /><label for="tab-115-2">Thrift</label>
<section>

```shell
pip install opentelemetry-exporter-zipkin-json
```

</section>
</div>

익스포터를 사용해 Zipkin 백엔드로 데이터를 보내도록 OpenTelemetry 구성을 수정한다.

<div class="otel-tabs">
<input type="radio" name="tabs-116" id="tab-116-1" checked /><label for="tab-116-1">HTTP/Proto</label>
<section>

```python
from opentelemetry import trace
from opentelemetry.exporter.zipkin.proto.http import ZipkinExporter
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor
from opentelemetry.sdk.resources import SERVICE_NAME, Resource

resource = Resource.create(attributes={
    SERVICE_NAME: "your-service-name"
})

zipkin_exporter = ZipkinExporter(endpoint="http://localhost:9411/api/v2/spans")

provider = TracerProvider(resource=resource)
processor = BatchSpanProcessor(zipkin_exporter)
provider.add_span_processor(processor)
trace.set_tracer_provider(provider)
```

</section>
<input type="radio" name="tabs-116" id="tab-116-2" /><label for="tab-116-2">Thrift</label>
<section>

```python
from opentelemetry import trace
from opentelemetry.exporter.zipkin.json import ZipkinExporter
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor
from opentelemetry.sdk.resources import SERVICE_NAME, Resource

resource = Resource.create(attributes={
    SERVICE_NAME: "your-service-name"
})

zipkin_exporter = ZipkinExporter(endpoint="http://localhost:9411/api/v2/spans")

provider = TracerProvider(resource=resource)
processor = BatchSpanProcessor(zipkin_exporter)
provider.add_span_processor(processor)
trace.set_tracer_provider(provider)
```

</section>
</div>

## 사용자 정의 익스포터

마지막으로 익스포터를 직접 작성할 수도 있다. 자세한 내용은 [API 문서의 SpanExporter 인터페이스](https://opentelemetry-python.readthedocs.io/en/latest/sdk/trace.export.html#opentelemetry.sdk.trace.export.SpanExporter)를 참고한다.

## 스팬과 로그 레코드의 배치 처리

OpenTelemetry SDK는 스팬을 하나씩("simple") 또는 배치로 내보낼 수 있는 기본 스팬
및 로그 레코드 프로세서 집합을 제공한다. 배치 처리를 권장하지만, 스팬이나 로그
레코드를 배치로 처리하지 않으려면 다음과 같이 simple 프로세서를 대신 사용할 수
있다.

```python
from opentelemetry.exporter.otlp.proto.grpc.trace_exporter import OTLPSpanExporter
from opentelemetry.sdk.trace.export import SimpleSpanProcessor

processor = SimpleSpanProcessor(OTLPSpanExporter(endpoint="your-endpoint-here"))
```
