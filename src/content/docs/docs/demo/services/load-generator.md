---
title: Load Generator
---

load generator는 Python 부하 테스트 프레임워크인 [Locust](https://locust.io)를 기반으로 한다. 기본적으로 frontend의 여러 라우트를 요청하는 사용자를 시뮬레이션한다.

[Load generator 소스](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/load-generator/)

## 트레이스

### 트레이싱 초기화하기

이 서비스는 [locustfile](https://docs.locust.io/en/stable/writing-a-locustfile.html)이므로 import 문 다음에 OpenTelemetry SDK를 초기화한다. 이 코드는 트레이서 프로바이더를 생성하고 사용할 Span Processor를 설정한다. 내보내기 엔드포인트, 리소스 속성, 서비스 이름은 [OpenTelemetry 환경 변수](/docs/specs/otel/configuration/sdk-environment-variables/)로 자동 설정된다.

```python
tracer_provider = TracerProvider()
trace.set_tracer_provider(tracer_provider)
tracer_provider.add_span_processor(BatchSpanProcessor(OTLPSpanExporter(insecure=True)))
```

### 계측 라이브러리 추가하기

계측 라이브러리를 추가하려면 Python 코드에서 라이브러리마다 Instrumentor를 임포트해야 한다. Locust는 `Requests`, `URLLib3`, `Jinja2` 라이브러리를 사용하므로 이들의 Instrumentor를 임포트한다.

```python
from opentelemetry.instrumentation.jinja2 import Jinja2Instrumentor
from opentelemetry.instrumentation.requests import RequestsInstrumentor
from opentelemetry.instrumentation.urllib3 import URLLib3Instrumentor
```

Instrumentor는 `opentelemetry-instrument`를 거치지 않고 `instrument()`를 직접 호출해 초기화한다. Locust의 gevent 몽키 패칭 때문에 생기는 오류를 피하기 위해서다.

```python
Jinja2Instrumentor().instrument()
RequestsInstrumentor().instrument()
URLLib3Instrumentor().instrument()
```

초기화하고 나면 load generator의 모든 Locust 요청은 자체 트레이스를 가지며, `Requests`와 `URLLib3` 라이브러리마다 스팬이 하나씩 생긴다.

### 수동 스팬

시뮬레이션하는 각 사용자 동작(상품 둘러보기, 장바구니 보기, 결제 등)에도 `tracer.start_as_current_span`으로 만든 수동 스팬이 하나씩 생긴다. 필요에 따라 `demo.product.id`, `demo.ad.category`, `demo.cart.items.count` 같은 속성을 붙인다. 이 속성들은 [텔레메트리 스키마](https://github.com/open-telemetry/opentelemetry-demo/blob/main/telemetry-schema/services/load_generator.yaml)에 `service.load_generator`용으로 선언되어 있다.

## 메트릭

`MeterProvider`는 `PeriodicExportingMetricReader`와 OTLP 익스포터로 구성한다. `SystemMetricsInstrumentor`는 이를 사용해 load generator 자체의 프로세스 수준 시스템 메트릭(CPU, 메모리 등)을 보고한다.

## 로그

`LoggerProvider`는 로그 레코드를 배치로 묶어 OTLP로 내보낸다. 표준 라이브러리의 `logging` 모듈은 `LoggingHandler`를 통해 여기에 연결되며, `LoggingInstrumentor`가 각 로그 레코드에 활성 트레이스 ID와 스팬 ID를 주입한다. 그래서 locustfile 곳곳의 `logging.info(...)` 같은 호출이 해당 스팬과 연관되어 표시된다.

## 배기지

load generator는 OpenTelemetry 배기지(baggage)를 사용해 자신의 트레이스가 합성 생성된 것임을 나타낸다. `on_start` 함수에서 배기지 항목이 담긴 컨텍스트 객체를 만들고, 시뮬레이션한 사용자가 실행하는 모든 작업에 그 컨텍스트를 연결한다.

```python
ctx = baggage.set_baggage("session.id", session_id)
ctx = baggage.set_baggage("synthetic_request", "true", context=ctx)
context.attach(ctx)
```

컨텍스트는 어떤 스팬의 `with` 블록에도 속하지 않는 곳에서 연결한다. 스팬의 컨텍스트 매니저 안에서 연결하면 그 스팬이 종료될 때 배기지도 함께 분리되어, 사용자 세션의 나머지 동안 조용히 사라진다.

배기지만으로는 텔레메트리에 표시가 남지 않는다. 각 백엔드 서비스는 들어온 배기지에서 `synthetic_request` 항목을 읽어 자신의 스팬과 로그 레코드에 속성으로 복사하며, 텔레메트리가 합성 흐름에서 왔는지는 이 속성에 기록된다. frontend는 `demo.synthetic_request`를 설정하고, checkout과 payment 서비스는 `user_agent.synthetic.type`을 `test`로 설정한다. 표시가 텔레메트리 자체에 남으므로, 옵저버빌리티 백엔드의 어떤 쿼리에서든 load generator 트래픽을 포함하거나 제외할 수 있다.
