---
title: 계측
description: OpenTelemetry Python의 수동 계측
---

[계측](/docs/concepts/instrumentation/)은 앱에 옵저버빌리티 코드를 직접 추가하는
작업이다.

앱을 계측한다면 해당 언어의 OpenTelemetry SDK를 사용해야 한다. SDK로
OpenTelemetry를 초기화하고 API로 코드를 계측한다. 그러면 앱과, 설치한 라이브러리 중
계측이 함께 제공되는 것에서 텔레메트리가 내보내진다.

라이브러리를 계측한다면 해당 언어의 OpenTelemetry API 패키지만 설치한다.
라이브러리는 스스로 텔레메트리를 내보내지 않으며, OpenTelemetry SDK를 사용하는
앱의 일부일 때만 내보낸다. 라이브러리 계측에 대한 자세한 내용은
[라이브러리](/docs/concepts/instrumentation/libraries/)를 참고한다.

OpenTelemetry API와 SDK에 대한 자세한 내용은
[명세](/docs/specs/otel/)를 참고한다.

## 준비

먼저 API와 SDK 패키지가 설치되어 있는지 확인한다.

```shell
pip install opentelemetry-api
pip install opentelemetry-sdk
```

## 트레이스

### 트레이서 가져오기

트레이싱을 시작하려면 [`TracerProvider`](/docs/concepts/signals/traces/#tracer-provider)를 초기화하고, 선택적으로 전역 기본값으로 설정해야 한다.

```python
from opentelemetry import trace
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import (
    BatchSpanProcessor,
    ConsoleSpanExporter,
)

provider = TracerProvider()
processor = BatchSpanProcessor(ConsoleSpanExporter())
provider.add_span_processor(processor)

# 전역 기본 트레이서 프로바이더를 설정한다
trace.set_tracer_provider(provider)

# 전역 트레이서 프로바이더에서 트레이서를 만든다
tracer = trace.get_tracer("my.tracer.name")
```

### 스팬 만들기

[스팬](/docs/concepts/signals/traces/#spans)을 만들 때는 보통 현재 스팬으로 시작하게 한다.

```python
def do_work():
    with tracer.start_as_current_span("span-name") as span:
        # 'span'이 추적할 작업을 수행한다
        print("doing some work...")
        # 'with' 블록을 벗어나면 'span'은 자동으로 닫힌다
```

`start_span`을 사용하면 스팬을 현재 스팬으로 만들지 않고 생성할 수도 있다. 이는 보통 동시 작업이나 비동기 작업을 추적할 때 사용한다.

### 중첩 스팬 만들기

다른 작업의 일부로 추적하고 싶은 별개의 하위 작업이 있다면, 그 관계를 나타내는 [스팬](/docs/concepts/signals/traces/#spans)을 만들 수 있다.

```python
def do_work():
    with tracer.start_as_current_span("parent") as parent:
        # 'parent'가 추적하는 작업을 수행한다
        print("doing some work...")
        # 중첩 작업을 추적할 중첩 스팬을 만든다
        with tracer.start_as_current_span("child") as child:
            # 'child'가 추적하는 작업을 수행한다
            print("doing some nested work...")
            # 중첩 스팬은 스코프를 벗어나면 닫힌다

        # 이 스팬도 스코프를 벗어나면 닫힌다
```

트레이스 시각화 도구에서 스팬을 보면 `child`는 `parent` 아래에 중첩된 스팬으로 표시된다.

### 데코레이터로 스팬 만들기

[스팬](/docs/concepts/signals/traces/#spans) 하나로 함수 전체의 실행을 추적하는 경우가 흔하다. 이럴 때는 다음 데코레이터를 사용해 코드를 줄일 수 있다.

```python
@tracer.start_as_current_span("do_work")
def do_work():
    print("doing some work...")
```

데코레이터를 사용하는 것은 `do_work()` 안에서 스팬을 만들고 `do_work()`가 끝날 때 종료하는 것과 같다.

데코레이터를 사용하려면 함수 선언 시점에 전역으로 접근할 수 있는 `tracer` 인스턴스가 있어야 한다.

### 현재 스팬 가져오기

특정 시점의 현재 [스팬](/docs/concepts/signals/traces/#spans)에 접근해 정보를 더 추가하면 유용할 때가 있다.

```python
from opentelemetry import trace

current_span = trace.get_current_span()
# 'current_span'에 정보를 추가한다
```

### 스팬에 속성 추가

[속성](/docs/concepts/signals/traces/#attributes)을 사용하면 [스팬](/docs/concepts/signals/traces/#spans)에 키/값 쌍을 붙여, 추적 중인 현재 작업의 정보를 더 담을 수 있다.

```python
from opentelemetry import trace

current_span = trace.get_current_span()

current_span.set_attribute("operation.value", 1)
current_span.set_attribute("operation.name", "Saying hello!")
current_span.set_attribute("operation.other-stuff", [1, 2, 3])
```

### 시맨틱 속성 추가

[시맨틱 속성](/docs/specs/semconv/general/trace/)은 흔한 종류의 데이터에 잘 알려진 이름 규칙을 미리 정의한 [속성](/docs/concepts/signals/traces/#attributes)이다. 시맨틱 속성을 사용하면 이런 정보를 시스템 전반에서 표준화할 수 있다.

Python에서 시맨틱 속성을 사용하려면 시맨틱 컨벤션 패키지가 있어야 한다.

```shell
pip install opentelemetry-semantic-conventions
```

그러면 코드에서 사용할 수 있다.

```python
from opentelemetry import trace
from opentelemetry.semconv.trace import SpanAttributes

// ...

current_span = trace.get_current_span()
current_span.set_attribute(SpanAttributes.HTTP_METHOD, "GET")
current_span.set_attribute(SpanAttributes.HTTP_URL, "https://opentelemetry.io/")
```

### 이벤트 추가

[이벤트](/docs/concepts/signals/traces/#span-events)는 [스팬](/docs/concepts/signals/traces/#spans)의 수명 동안 "어떤 일이 일어났음"을 나타내는, 사람이 읽을 수 있는 메시지다. 원시적인 형태의 로그라고 생각하면 된다.

```python
from opentelemetry import trace

current_span = trace.get_current_span()

current_span.add_event("Gonna try it!")

# 작업 수행

current_span.add_event("Did it!")
```

### 링크 추가

[스팬](/docs/concepts/signals/traces/#spans)은 다른 스팬과 인과 관계로 연결하는 스팬 [링크](/docs/concepts/signals/traces/#span-links)를 0개 이상 가지고 생성할 수 있다. 링크를 만들려면 스팬 컨텍스트가 필요하다.

```python
from opentelemetry import trace

tracer = trace.get_tracer(__name__)

with tracer.start_as_current_span("span-1"):
    # 'span-1'이 추적하는 작업을 수행한다.
    ctx = trace.get_current_span().get_span_context()
    link_from_span_1 = trace.Link(ctx)

with tracer.start_as_current_span("span-2", links=[link_from_span_1]):
    # 'span-2'가 추적하는 작업을 수행한다.
    # 'span-2'의 링크는 'span-1'과 인과 관계로 연결하지만,
    # 자식 스팬은 아니다.
    pass
```

<a id="set-span-status"></a>

### 스팬 상태 설정하기

[스팬](/docs/concepts/signals/traces/#spans)에는
[상태(Status)](/docs/concepts/signals/traces/#span-status)를 설정할 수 있으며, 보통
스팬이 성공적으로 완료되지 않았음을 나타내는 `Error`를 지정하는 데 사용한다.
기본적으로 모든 스팬은 `Unset`이며, 이는 스팬이 오류 없이 완료되었음을 뜻한다.
`Ok` 상태는 기본값 `Unset`("오류 없음")에 맡기지 않고 스팬을 성공으로 명시해야 할
때를 위한 것이다.

상태는 스팬이 끝나기 전 언제든지 설정할 수 있다.

```python
from opentelemetry import trace
from opentelemetry.trace import Status, StatusCode

current_span = trace.get_current_span()

try:
    # 실패할 수 있는 작업
except:
    current_span.set_status(Status(StatusCode.ERROR))
```

### 스팬에 예외 기록

예외가 발생하면 기록해 두는 것이 좋다. [스팬 상태](#set-span-status) 설정과 함께 하는 것을 권장한다.

```python
from opentelemetry import trace
from opentelemetry.trace import Status, StatusCode

current_span = trace.get_current_span()

try:
    # 실패할 수 있는 작업

# 코드에서는 더 구체적인 예외를 잡는 것을 고려한다
except Exception as ex:
    current_span.set_status(Status(StatusCode.ERROR))
    current_span.record_exception(ex)
```

### 기본 전파 형식 변경

기본적으로 OpenTelemetry Python은 다음 전파 형식을 사용한다.

- W3C Trace Context
- W3C Baggage

기본값을 바꿔야 한다면 환경 변수나 코드로 바꿀 수 있다.

#### 환경 변수 사용

`OTEL_PROPAGATORS` 환경 변수에 쉼표로 구분한 목록을 설정할 수 있다. 허용되는 값은 다음과 같다.

- `"tracecontext"`: W3C Trace Context
- `"baggage"`: W3C Baggage
- `"b3"`: B3 Single
- `"b3multi"`: B3 Multi
- `"jaeger"`: Jaeger
- `"xray"`: AWS X-Ray(서드파티)
- `"ottrace"`: OT Trace(서드파티)
- `"none"`: 자동으로 구성되는 전파자가 없다.

기본 구성은 `OTEL_PROPAGATORS="tracecontext,baggage"`와 같다.

#### SDK API 사용

또는 코드에서 형식을 바꿀 수 있다.

예를 들어 Zipkin의 B3 전파 형식을 대신 사용해야 한다면 B3 패키지를 설치한다.

```shell
pip install opentelemetry-propagator-b3
```

그런 다음 트레이싱 초기화 코드에서 B3 전파자를 설정한다.

```python
from opentelemetry.propagate import set_global_textmap
from opentelemetry.propagators.b3 import B3Format

set_global_textmap(B3Format())
```

환경 변수는 코드에서 구성한 내용을 덮어쓴다는 점에 유의한다.

### 더 읽을거리

- [트레이스 개념](/docs/concepts/signals/traces/)
- [트레이스 명세](/docs/specs/otel/overview/#tracing-signal)
- [Python Trace API 문서](https://opentelemetry-python.readthedocs.io/en/latest/api/trace.html)
- [Python Trace SDK 문서](https://opentelemetry-python.readthedocs.io/en/latest/sdk/trace.html)

## 메트릭

메트릭 수집을 시작하려면 [`MeterProvider`](/docs/specs/otel/metrics/api/#meterprovider)를 초기화하고, 선택적으로 전역 기본값으로 설정해야 한다.

```python
from opentelemetry import metrics
from opentelemetry.sdk.metrics import MeterProvider
from opentelemetry.sdk.metrics.export import (
    ConsoleMetricExporter,
    PeriodicExportingMetricReader,
)

metric_reader = PeriodicExportingMetricReader(ConsoleMetricExporter())
provider = MeterProvider(metric_readers=[metric_reader])

# 전역 기본 미터 프로바이더를 설정한다
metrics.set_meter_provider(provider)

# 전역 미터 프로바이더에서 미터를 만든다
meter = metrics.get_meter("my.meter.name")
```

### 동기 측정 도구 만들기와 사용

측정 도구(instrument)는 애플리케이션을 측정하는 데 사용한다. [동기 측정 도구](/docs/specs/otel/metrics/api/#synchronous-and-asynchronous-instruments)는 요청을 처리하거나 다른 서비스를 호출할 때처럼 애플리케이션/비즈니스 처리 로직 안에서 함께 사용한다.

먼저 측정 도구를 만든다. 측정 도구는 일반적으로 모듈이나 클래스 수준에서 한 번 만든 뒤 비즈니스 로직 안에서 사용한다. 이 예시는 [Counter](/docs/specs/otel/metrics/api/#counter) 측정 도구로 완료한 작업 항목 수를 센다.

```python
work_counter = meter.create_counter(
    "work.counter", unit="1", description="Counts the amount of work done"
)
```

아래 코드는 Counter의 [add 연산](/docs/specs/otel/metrics/api/#add)을 사용해 작업 항목의 유형을 속성으로 하여 카운트를 1씩 늘린다.

```python
def do_work(work_item):
    # 수행 중인 작업 수를 센다
    work_counter.add(1, {"work.type": work_item.work_type})
    print("doing some work...")
```

### 비동기 측정 도구 만들기와 사용

[비동기 측정 도구](/docs/specs/otel/metrics/api/#synchronous-and-asynchronous-instruments)는 필요할 때 호출되어 측정하는 콜백 함수를 등록할 수 있게 해 준다. 직접 계측할 수 없는 값을 주기적으로 측정할 때 유용하다. 비동기 측정 도구는 메트릭 수집 중에 호출될 콜백을 0개 이상 지정해 만든다. 각 콜백은 SDK에서 옵션을 받고 관측값을 반환한다.

이 예시는 [Asynchronous Gauge](/docs/specs/otel/metrics/api/#asynchronous-gauge) 측정 도구로, HTTP 엔드포인트를 스크레이프해 구성 서버가 제공하는 현재 구성 버전을 보고한다. 먼저 관측을 수행할 콜백을 작성한다.

```python
from typing import Iterable
from opentelemetry.metrics import CallbackOptions, Observation


def scrape_config_versions(options: CallbackOptions) -> Iterable[Observation]:
    r = requests.get(
        "http://configserver/version_metadata", timeout=options.timeout_millis / 10**3
    )
    for metadata in r.json():
        yield Observation(
            metadata["version_num"], {"config.name": metadata["version_num"]}
        )
```

OpenTelemetry는 타임아웃이 담긴 옵션을 콜백에 전달한다. 콜백은 무한정 블로킹되지 않도록 이 타임아웃을 지켜야 한다. 마지막으로 콜백을 지정해 측정 도구를 만들어 등록한다.

```python
meter.create_observable_gauge(
    "config.version",
    callbacks=[scrape_config_versions],
    description="The active config version for each configuration",
)
```

### 더 읽을거리

- [메트릭 개념](/docs/concepts/signals/metrics/)
- [메트릭 명세](/docs/specs/otel/metrics/)
- [Python Metrics API 문서](https://opentelemetry-python.readthedocs.io/en/latest/api/metrics.html)
- [Python Metrics SDK 문서](https://opentelemetry-python.readthedocs.io/en/latest/sdk/metrics.html)

## 로그

로그 API와 SDK는 현재 개발 중이다. 로그 수집을 시작하려면 [`LoggerProvider`](/docs/specs/otel/logs/api/#loggerprovider)를 초기화하고, 선택적으로 전역 기본값으로 설정해야 한다. 그런 다음 Python의 내장 logging 모듈을 사용해 OpenTelemetry가 처리할 수 있는 로그 레코드를 만든다.

```python
import logging
from opentelemetry.sdk._logs import LoggerProvider, LoggingHandler
from opentelemetry.sdk._logs.export import BatchLogRecordProcessor, ConsoleLogRecordExporter # ConsoleLogExporter on versions earlier than 1.39.0
from opentelemetry._logs import set_logger_provider

provider = LoggerProvider()
processor = BatchLogRecordProcessor(ConsoleLogRecordExporter())
provider.add_log_record_processor(processor)
# 전역 기본 로거 프로바이더를 설정한다
set_logger_provider(provider)

handler = LoggingHandler(level=logging.INFO, logger_provider=provider)
logging.basicConfig(handlers=[handler], level=logging.INFO)

logging.getLogger(__name__).info("This is an OpenTelemetry log record!")
```

### 더 읽을거리

- [로그 개념](/docs/concepts/signals/logs/)
- [로그 명세](/docs/specs/otel/logs/)
- [Python Logs API 문서](https://opentelemetry-python.readthedocs.io/en/latest/api/logs.html)
- [Python Logs SDK 문서](https://opentelemetry-python.readthedocs.io/en/latest/sdk/logs.html)

## 시맨틱 컨벤션 안정성

Python [계측 라이브러리](/docs/languages/python/libraries/)는 `OTEL_SEMCONV_STABILITY_OPT_IN` 환경 변수를 지원한다. 마이그레이션하는 동안 계측이 안정 시맨틱 컨벤션, 이전의 실험적 컨벤션, 또는 둘 다를 내보낼지 이 변수로 제어한다.

HTTP와 데이터베이스 지원은 OpenTelemetry Python 1.44.0 / 0.65b0부터 사용할 수 있다. 이 변수는 쉼표로 구분한 값 목록을 받는다.

- `http`: 새 안정 HTTP 및 네트워킹 컨벤션을 내보내고, 계측이 이전에 내보내던
  실험적 HTTP 및 네트워킹 컨벤션은 더 이상 내보내지 않는다.
- `http/dup`: 이전 HTTP 및 네트워킹 컨벤션과 안정 컨벤션을 모두 내보내
  원활하게 전환할 수 있게 한다.
- `database`: 새 안정 데이터베이스 컨벤션을 내보내고, 계측이 이전에 내보내던
  실험적 데이터베이스 컨벤션은 더 이상 내보내지
  않는다.
- `database/dup`: 이전 데이터베이스 컨벤션과 안정 컨벤션을 모두 내보내
  원활하게 전환할 수 있게 한다.
- `gen_ai_latest_experimental`: 이전 GenAI 컨벤션 대신, 계측이 지원하는
  최신 실험적 GenAI 컨벤션을 내보낸다.

변수를 설정하지 않으면 계측은 기본적으로 이전의 실험적 컨벤션을 계속 내보낸다. 어떤 값과 그 `/dup` 변형이 모두 있으면 `/dup` 변형이 우선한다.

예를 들면 다음과 같다.

```shell
export OTEL_SEMCONV_STABILITY_OPT_IN=http/dup,database
```

패키지별 세부 사항은 [opentelemetry-python-contrib Read the Docs](https://opentelemetry-python-contrib.readthedocs.io/)의 개별 계측 문서를 참고한다.

## 다음 단계

[텔레메트리 데이터를 내보낼](/docs/languages/python/exporters/) 적절한 익스포터를 구성해 하나 이상의 텔레메트리 백엔드로 보내는 것도 좋다.
