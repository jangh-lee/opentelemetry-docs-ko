---
title: OpenTelemetry Distro
sidebar:
  label: Distro
---

유연성을 해치지 않으면서 OpenTelemetry와 자동 계측을 최대한 빠르게 사용할 수 있도록, OpenTelemetry 배포판은 흔히 쓰는 옵션 일부를 자동으로 구성하는 메커니즘을 제공한다. 사용자는 이를 활용해 필요에 맞게 컴포넌트를 구성할 수 있다. `opentelemetry-distro` 패키지는 처음 시작하는 사용자에게 몇 가지 기본값을 제공하며, 다음을 구성한다.

- SDK TracerProvider
- BatchSpanProcessor
- 데이터를 OpenTelemetry 컬렉터(Collector)로 보내는 OTLP `SpanExporter`

이 패키지는 다른 배포판을 만들려는 사람에게 출발점도 제공한다. 자동 계측은 `opentelemetry_distro`와 `opentelemetry_configurator` 진입점을 통해 패키지가 구현한 인터페이스를 로드하고, 다른 코드가 실행되기 전에 애플리케이션을 구성한다.

이 패키지를 설치하면 OpenTelemetry의 데이터를 OpenTelemetry 컬렉터로 자동으로 내보내는 데 필요한 진입점이 모두 설정된다.

```sh
pip install opentelemetry-distro[otlp] opentelemetry-instrumentation
```

데이터가 내보내지는 것을 확인할 수 있도록 로컬에서 컬렉터를 시작한다. 다음 파일을 작성한다.

```yaml
# /tmp/otel-collector-config.yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
      http:
        endpoint: 0.0.0.0:4318
exporters:
  # 참고: v0.86.0 이전에는 `debug` 대신 `logging`을 사용한다.
  debug:
    verbosity: detailed
service:
  pipelines:
    traces:
      receivers: [otlp]
      exporters: [debug]
```

그런 다음 도커 컨테이너를 시작한다.

```sh
docker run -p 4317:4317 \
    -v /tmp/otel-collector-config.yaml:/etc/otel-collector-config.yaml \
    otel/opentelemetry-collector:latest \
    --config=/etc/otel-collector-config.yaml
```

다음 코드는 아무 구성 없이 스팬을 만든다.

```python
# no_configuration.py
from opentelemetry import trace

with trace.get_tracer("my.tracer").start_as_current_span("foo"):
    with trace.get_tracer("my.tracer").start_as_current_span("bar"):
        print("baz")
```

마지막으로 자동 계측과 함께 `no_configuration.py`를 실행한다.

```sh
opentelemetry-instrument python no_configuration.py
```

결과 스팬은 컬렉터 출력에 나타나며 다음과 비슷한 모습이다.

```text
Resource labels:
     -> telemetry.sdk.language: STRING(python)
     -> telemetry.sdk.name: STRING(opentelemetry)
     -> telemetry.sdk.version: STRING(1.1.0)
     -> service.name: STRING(unknown_service)
InstrumentationLibrarySpans #0
InstrumentationLibrary __main__
Span #0
    Trace ID       : db3c99e5bfc50ef8be1773c3765e8845
    Parent ID      : 0677126a4d110cb8
    ID             : 3163b3022808ed1b
    Name           : bar
    Kind           : SPAN_KIND_INTERNAL
    Start time     : 2021-05-06 22:54:51.23063 +0000 UTC
    End time       : 2021-05-06 22:54:51.230684 +0000 UTC
    Status code    : STATUS_CODE_UNSET
    Status message :
Span #1
    Trace ID       : db3c99e5bfc50ef8be1773c3765e8845
    Parent ID      :
    ID             : 0677126a4d110cb8
    Name           : foo
    Kind           : SPAN_KIND_INTERNAL
    Start time     : 2021-05-06 22:54:51.230549 +0000 UTC
    End time       : 2021-05-06 22:54:51.230706 +0000 UTC
    Status code    : STATUS_CODE_UNSET
    Status message :
```
