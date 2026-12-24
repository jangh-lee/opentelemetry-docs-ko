---
title: 전파
description: Python SDK의 컨텍스트 전파
---

전파는 서비스와 프로세스 사이에서 데이터를 옮기는 메커니즘이다. 트레이싱에만 국한되지 않지만, 전파 덕분에 프로세스와 네트워크 경계를 넘어 임의로 분산된 서비스 전반에서 트레이스가 시스템의 인과 정보를 구성할 수 있다.

OpenTelemetry는 [W3C Trace Context](https://www.w3.org/TR/trace-context/) HTTP 헤더를 사용해 원격 서비스로 컨텍스트를 전파하는 텍스트 기반 방식을 제공한다.

## 자동 컨텍스트 전파

Jinja2, Flask, Django, Celery 같은 널리 쓰이는 Python 프레임워크와 라이브러리용 계측 라이브러리는 서비스 간 컨텍스트를 대신 전파해 준다.

:::note
컨텍스트는 계측 라이브러리를 사용해 전파한다. 직접 전파할 수도 있지만 Python 자동 계측과 계측 라이브러리는 충분히 검증되었고 사용하기도 더 쉽다.
:::

<a id="manual-context-propagation"></a>

## 수동 컨텍스트 전파

다음 일반적인 예시는 트레이스 컨텍스트를 직접 전파하는 방법을 보여준다.

먼저 보내는 서비스에서 현재 `context`를 주입한다.

```python
from flask import Flask
import requests
from opentelemetry import trace, baggage
from opentelemetry.trace.propagation.tracecontext import TraceContextTextMapPropagator
from opentelemetry.baggage.propagation import W3CBaggagePropagator
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import ConsoleSpanExporter, BatchSpanProcessor

app = Flask(__name__)

trace.set_tracer_provider(TracerProvider())
trace.get_tracer_provider().add_span_processor(BatchSpanProcessor(ConsoleSpanExporter()))

tracer = trace.get_tracer(__name__)

@app.route('/')
def hello():
    with tracer.start_as_current_span("api1_span") as span:
        ctx = baggage.set_baggage("hello", "world")

        headers = {}
        W3CBaggagePropagator().inject(headers, ctx)
        TraceContextTextMapPropagator().inject(headers, ctx)
        print(headers)

        response = requests.get('http://127.0.0.1:5001/', headers=headers)
        return f"Hello from API 1! Response from API 2: {response.text}"

if __name__ == '__main__':
    app.run(port=5002)
```

받는 서비스에서는 예를 들어 파싱한 HTTP 헤더에서 `context`를 추출한 다음 현재 트레이스 컨텍스트로 설정한다.

```python
from flask import Flask, request
from opentelemetry import trace, baggage
from opentelemetry.trace.propagation.tracecontext import TraceContextTextMapPropagator
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import ConsoleSpanExporter, BatchSpanProcessor
from opentelemetry.baggage.propagation import W3CBaggagePropagator

app = Flask(__name__)

trace.set_tracer_provider(TracerProvider())
trace.get_tracer_provider().add_span_processor(BatchSpanProcessor(ConsoleSpanExporter()))

tracer = trace.get_tracer(__name__)

@app.route('/')
def hello():
    # 예시: API 2에서 요청으로 받은 헤더를 기록한다
    headers = dict(request.headers)
    print(f"Received headers: {headers}")
    # 전파자는 소문자 헤더 이름을 찾으므로, 키를 정규화한 뒤
    # carrier 전체를 넘긴다. 헤더를 하나씩 골라내면 들어온 tracestate가
    # 알림 없이 버려진다.
    carrier = {key.lower(): value for key, value in headers.items()}
    ctx = TraceContextTextMapPropagator().extract(carrier=carrier)
    print(f"Received context: {ctx}")

    ctx2 = W3CBaggagePropagator().extract(carrier, context=ctx)
    print(f"Received context2: {ctx2}")

    # 새 스팬 시작
    with tracer.start_span("api2_span", context=ctx2):
       # 전파받은 컨텍스트 사용
        print(baggage.get_baggage('hello', ctx2))
        return "Hello from API 2!"

if __name__ == '__main__':
    app.run(port=5001)
```

이제 역직렬화한 활성 컨텍스트가 있으면, 다른 서비스의 트레이스와 같은 트레이스에 속하는 스팬을 만들 수 있다.

### sqlcommenter

일부 Python 계측은 데이터베이스 쿼리 문에 컨텍스트 정보를 보강하는 sqlcommenter를 지원한다. sqlcommenter를 활성화한 상태에서 실행한 쿼리에는 구성 가능한 키-값 쌍이 덧붙는다. 예를 들면 다음과 같다.

```sql
"select * from auth_users; /*traceparent=00-01234567-abcd-01*/"
```

데이터베이스 로그 레코드를 활성화하면 데이터베이스 클라이언트와 서버 간의 컨텍스트 전파를 지원한다. 자세한 내용은 다음을 참고한다.

- [OpenTelemetry Python sqlcommenter 예시](https://github.com/open-telemetry/opentelemetry-python/tree/main/docs/examples/sqlcommenter/)
- [Semantic Conventions - Database Spans](/docs/specs/semconv/db/database-spans/#sql-commenter)
- [sqlcommenter](https://google.github.io/sqlcommenter/)

## 다음 단계

전파를 더 알아보려면 [Propagators API](/docs/specs/otel/context/api-propagators/)를 참고한다.
