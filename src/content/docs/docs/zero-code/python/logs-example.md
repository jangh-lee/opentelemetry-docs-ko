---
title: 로그 자동 계측 예시
sidebar:
  label: 로그 예시
---

이 페이지는 OpenTelemetry에서 Python 로그 자동 계측을 사용하는 방법을 보여 준다.

트레이스나 메트릭과 달리 이에 해당하는 Logs API는 없고 SDK만 있다. Python에서는 Python `logger` 라이브러리를 사용하며, OTel SDK가 루트 로거에 OTLP 핸들러를 연결해 Python 로거를 OTLP 로거로 만든다. 한 가지 방법은 [OpenTelemetry Python 리포지터리](https://github.com/open-telemetry/opentelemetry-python/tree/main/docs/examples/logs)의 로그 예시에 설명되어 있다.

또 다른 방법은 Python의 로그 자동 계측 지원을 사용하는 것이다. 아래 예시는 [OpenTelemetry Python 리포지터리](https://github.com/open-telemetry/opentelemetry-python/tree/main/docs/examples/logs)의 로그 예시를 바탕으로 한다.

> Logs Bridge API가 있지만, 애플리케이션 개발자가 로그를 만드는 데 쓰는 것이
> 아니므로 트레이스 API나 메트릭 API와는 다르다. 대신 언어별 표준 로깅 라이브러리에
> 로그 어펜더를 설정하는 데 이 브리지 API를 사용한다. 자세한 내용은
> [Logs API](/docs/specs/otel/logs/api/)를 참고한다.

먼저 예시 디렉터리와 예시 Python 파일을 만든다.

```sh
mkdir python-logs-example
cd python-logs-example
touch example.py
```

다음 내용을 `example.py`에 붙여 넣는다.

```python
import logging

from opentelemetry import trace

tracer = trace.get_tracer_provider().get_tracer(__name__)

# 트레이스 컨텍스트 상관관계
with tracer.start_as_current_span("foo"):
    # Do something
    current_span = trace.get_current_span()
    current_span.add_event("This is a span event")
    logging.getLogger().error("This is a log message")
```

[otel-collector-config.yaml](https://github.com/open-telemetry/opentelemetry-python/blob/main/docs/examples/logs/otel-collector-config.yaml) 예시를 열어 복사한 뒤 `python-logs-example/otel-collector-config.yaml`로 저장한다

## 준비

다음 예시를 실행하며, 가상 환경 사용을 권장한다. 다음 명령을 실행해 로그 자동 계측을 준비한다.

```sh
mkdir python_logs_example
virtualenv python_logs_example
source python_logs_example/bin/activate
```

## 설치

다음 명령은 필요한 패키지를 설치한다. `opentelemetry-distro` 패키지는 몇 가지 다른 패키지에 의존한다. 예를 들어 직접 작성한 코드의 사용자 정의 계측을 위한 `opentelemetry-sdk`와, 프로그램을 자동 계측하는 데 도움이 되는 여러 명령을 제공하는 `opentelemetry-instrumentation`이 있다.

```sh
pip install opentelemetry-distro
pip install opentelemetry-exporter-otlp
pip install opentelemetry-instrumentation-logging
```

이어지는 예시는 계측 결과를 콘솔로 보낸다. OpenTelemetry 컬렉터 같은 다른 대상으로 텔레메트리를 보내려면 [OpenTelemetry Distro](/docs/languages/python/distro/) 설치와 구성 방법을 알아본다.

> **참고**: `opentelemetry-instrument`로 자동 계측을 사용하려면 환경 변수나
> 커맨드라인으로 구성해야 한다. 에이전트는 이 방법 외에는 수정할 수 없는 텔레메트리
> 파이프라인을 만든다. 텔레메트리 파이프라인을 더 사용자 정의해야 하면 에이전트를
> 쓰지 말고 OpenTelemetry SDK와 계측 라이브러리를 코드에 임포트해 거기에서
> 구성해야 한다. OpenTelemetry API를 임포트해 자동 계측을 확장할 수도 있다. 자세한
> 내용은 [API 레퍼런스](https://opentelemetry-python.readthedocs.io/en/latest/index.html)를
> 참고한다.

## 실행

이 섹션에서는 자동 계측한 로그를 실행하는 과정을 안내한다.

새 터미널 창을 열고 OTel 컬렉터를 시작한다.

```sh
docker run -it --rm -p 4317:4317 -p 4318:4318 \
  -v $(pwd)/otel-collector-config.yaml:/etc/otelcol-config.yml \
  --name otelcol \
  otel/opentelemetry-collector:0.167.0 \
  "--config=/etc/otelcol-config.yml"
```

다른 터미널을 열고 Python 프로그램을 실행한다.

```sh
source python_logs_example/bin/activate

opentelemetry-instrument \
  --traces_exporter console,otlp \
  --metrics_exporter console,otlp \
  --logs_exporter console,otlp \
  --service_name python-logs-example \
  python $(pwd)/example.py
```

> OpenTelemetry Python 1.40.0 이전에는
> `export OTEL_PYTHON_LOGGING_AUTO_INSTRUMENTATION_ENABLED=true`로 로그 계측을
> 활성화해야 했다

출력 예시:

```text
...
ScopeSpans #0
ScopeSpans SchemaURL:
InstrumentationScope __main__
Span #0
    Trace ID       : 389d4ac130a390d3d99036f9cd1db75e
    Parent ID      :
    ID             : f318281c4654edc5
    Name           : foo
    Kind           : Internal
    Start time     : 2023-08-18 17:04:05.982564 +0000 UTC
    End time       : 2023-08-18 17:04:05.982667 +0000 UTC
    Status code    : Unset
    Status message :
Events:
SpanEvent #0
     -> Name: This is a span event
     -> Timestamp: 2023-08-18 17:04:05.982586 +0000 UTC

...

ScopeLogs #0
ScopeLogs SchemaURL:
InstrumentationScope opentelemetry.sdk._logs._internal
LogRecord #0
ObservedTimestamp: 1970-01-01 00:00:00 +0000 UTC
Timestamp: 2023-08-18 17:04:05.982605056 +0000 UTC
SeverityText: ERROR
SeverityNumber: Error(17)
Body: Str(This is a log message)
Attributes:
     -> otelSpanID: Str(f318281c4654edc5)
     -> otelTraceID: Str(389d4ac130a390d3d99036f9cd1db75e)
     -> otelTraceSampled: Bool(true)
     -> otelServiceName: Str(python-logs-example)
Trace ID: 389d4ac130a390d3d99036f9cd1db75e
Span ID: f318281c4654edc5
...
```

스팬 이벤트와 로그의 SpanID가 같다(`f318281c4654edc5`). 로깅 SDK는 텔레메트리를 더 잘 연관 지을 수 있도록 기록하는 모든 이벤트에 현재 스팬의 SpanID를 덧붙인다.
