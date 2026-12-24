---
title: 쿡북
---

이 페이지는 흔히 접하는 상황을 위한 쿡북이다.

## 새 스팬 만들기

```python
from opentelemetry import trace

tracer = trace.get_tracer("my.tracer")
with tracer.start_as_current_span("print") as span:
    print("foo")
    span.set_attribute("printed_string", "foo")
```

## 스팬 가져오기와 수정하기

```python
from opentelemetry import trace

current_span = trace.get_current_span()
current_span.set_attribute("hometown", "Seattle")
```

## 중첩 스팬 만들기

```python
from opentelemetry import trace
import time

tracer = trace.get_tracer("my.tracer")

# 작업을 추적할 새 스팬을 만든다
with tracer.start_as_current_span("parent"):
    time.sleep(1)

    # 중첩 작업을 추적할 중첩 스팬을 만든다
    with tracer.start_as_current_span("child"):
        time.sleep(2)
        # 중첩 스팬은 스코프를 벗어나면 닫힌다

    # 이제 부모 스팬이 다시 현재 스팬이 된다
    time.sleep(1)

    # 이 스팬도 스코프를 벗어나면 닫힌다
```

## 서로 다른 컨텍스트에서 배기지(baggage) 캡처하기

```python
from opentelemetry import trace, baggage

tracer = trace.get_tracer("my.tracer")
with tracer.start_as_current_span(name="root span") as root_span:
    parent_ctx = baggage.set_baggage("context", "parent")
    with tracer.start_as_current_span(
        name="child span", context=parent_ctx
    ) as child_span:
        child_ctx = baggage.set_baggage("context", "child")

print(baggage.get_baggage("context", parent_ctx))
print(baggage.get_baggage("context", child_ctx))
```

<a id="manually-setting-span-context"></a>

## 스팬 컨텍스트 수동 설정

보통은 애플리케이션이나 서빙 프레임워크가 트레이스 컨텍스트 전파를 알아서 처리한다. 하지만 경우에 따라서는 (`.inject`로) 트레이스 컨텍스트를 저장하고 다른 곳에서 (`.extract`로) 직접 복원해야 할 수 있다.

```python
from opentelemetry import trace, context
from opentelemetry.trace import NonRecordingSpan, SpanContext, TraceFlags
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import ConsoleSpanExporter, BatchSpanProcessor
from opentelemetry.trace.propagation.tracecontext import TraceContextTextMapPropagator

# 동작을 확인할 수 있도록 스팬을 콘솔에 출력하는 간단한 프로세서를 설정한다.
trace.set_tracer_provider(TracerProvider())
trace.get_tracer_provider().add_span_processor(BatchSpanProcessor(ConsoleSpanExporter()))

tracer = trace.get_tracer("my.tracer")

# TextMapPropagator는 기본적으로 dict 형태의 모든 객체를 Carrier로 사용할 수 있다. 사용자 정의 getter와 setter를 구현할 수도 있다.
with tracer.start_as_current_span('first-trace'):
    carrier = {}
    # 현재 컨텍스트를 carrier에 기록한다.
    TraceContextTextMapPropagator().inject(carrier)

# 아래 코드는 다른 스레드나 다른 머신 등에서 실행될 수 있다.
# 일반적으로는 다른 마이크로서비스에 있으며 carrier는
# HTTP 헤더로 전달된다.

# carrier에서 트레이스 컨텍스트를 추출한다.
# 위에서 주입한 일반적인 carrier는 다음과 같은 모습이다.
carrier = {'traceparent': '00-a9c3b99a95cc045e573e163c3ac80a77-d99d251a8caecd06-01'}
# 그런 다음 전파자를 사용해 컨텍스트를 얻는다.
ctx = TraceContextTextMapPropagator().extract(carrier=carrier)

# carrier에서 트레이스 컨텍스트를 추출하는 대신, SpanContext 객체가
# 이미 있다면 다음과 같이 트레이스 컨텍스트를 얻을 수 있다.
span_context = SpanContext(
    trace_id=2604504634922341076776623263868986797,
    span_id=5213367945872657620,
    is_remote=True,
    trace_flags=TraceFlags(0x01)
)
ctx = trace.set_span_in_context(NonRecordingSpan(span_context))

# 트레이스 컨텍스트를 활용하는 방법은 몇 가지가 있다.

# 스팬을 시작할 때 컨텍스트 객체를 전달할 수 있다.
with tracer.start_as_current_span('child', context=ctx) as span:
    span.set_attribute('primes', [2, 3, 5, 7])

# 또는 현재 컨텍스트로 만들면 다음 스팬이 이를 이어받는다.
# 반환된 토큰으로 이전 컨텍스트를 복원할 수 있다.
token = context.attach(ctx)
try:
    with tracer.start_as_current_span('child') as span:
        span.set_attribute('evens', [2, 4, 6, 8])
finally:
    context.detach(token)
```

## 트레이스 상태와 트레이스 플래그 설정

스팬의 [트레이스 상태](https://www.w3.org/TR/trace-context/#tracestate-header)는 [W3C Trace Context](https://www.w3.org/TR/trace-context/)의 벤더별 `tracestate` 헤더를 담는다. 트레이스 상태와 [트레이스 플래그](https://www.w3.org/TR/trace-context/#trace-flags)는 `start_span`이나 `start_as_current_span`의 파라미터가 아니다. 이 둘은 스팬을 시작할 때의 입력이 아니라 결과이므로 설정하는 방법은 두 가지뿐이다. 유효한 부모 스팬 컨텍스트에서 상속하거나 샘플러가 생성하게 하는 것이다.

트레이스 필드를 담은 일반 딕셔너리로 `Context`를 만드는 실수가 흔하다. 이 방법은 동작하지 않는다. `Context`는 `trace_id`와 `span_id` 필드를 가진 레코드가 아니라, 키가 실행 시점에 생성되는 불투명한 키-값 매핑이기 때문이다. 여기에 그런 이름을 써 넣으면 아무도 읽지 않는 값이 저장될 뿐이고, 스팬은 트레이스 상태가 비어 있는 루트 스팬으로 시작된다.

### 부모에게서 트레이스 상태 상속

트레이스 상태를 가진 부모 아래에서 스팬을 시작하려면 [스팬 컨텍스트 수동 설정](#manually-setting-span-context)에서처럼 부모 스팬 컨텍스트를 `NonRecordingSpan`으로 감싸 `Context`에 설정한다.

```python
from opentelemetry import trace
from opentelemetry.context import Context
from opentelemetry.trace import NonRecordingSpan, SpanContext, TraceFlags, TraceState
from opentelemetry.sdk.trace import TracerProvider

trace.set_tracer_provider(TracerProvider())
tracer: trace.Tracer = trace.get_tracer("my.tracer")

# 트레이스 ID와 스팬 ID는 유효해야 한다. 즉 0이 아니어야 한다. 모두 0인 ID로
# 만든 스팬 컨텍스트는 유효하지 않으므로 SDK는 이를 무시하고 루트 스팬을
# 시작하며, 오류 없이 트레이스 상태를 버린다.
parent_span_context: SpanContext = SpanContext(
    trace_id=0x0AF7651916CD43DD8448EB211C80319C,
    span_id=0x00F067AA0BA902B7,
    is_remote=True,
    trace_flags=TraceFlags(TraceFlags.SAMPLED),
    trace_state=TraceState([("vendor_key", "vendor_value")]),
)
ctx: Context = trace.set_span_in_context(NonRecordingSpan(parent_span_context))

with tracer.start_as_current_span("child", context=ctx) as span:
    # 출력: vendor_key=vendor_value
    print(span.get_span_context().trace_state.to_header())
```

보통은 부모 스팬 컨텍스트를 직접 만들지 않는다. [전파](/docs/languages/python/propagation/)에서 설명한 것처럼, 전파자가 들어오는 요청의 `traceparent`와 `tracestate` 헤더를 추출하면서 만들어 준다.

### 트레이스 상태에 항목 추가

`TraceState`는 불변이므로 `add`, `update`, `delete`는 원본을 수정하지 않고 새 인스턴스를 반환한다. 들어온 트레이스 상태에 자신의 항목을 추가하려면 받은 스팬 컨텍스트를 바탕으로 새 스팬 컨텍스트를 만든다.

```python
from opentelemetry import trace
from opentelemetry.context import Context
from opentelemetry.trace import NonRecordingSpan, SpanContext, TraceState
from opentelemetry.trace.propagation.tracecontext import TraceContextTextMapPropagator
from opentelemetry.sdk.trace import TracerProvider

trace.set_tracer_provider(TracerProvider())
tracer: trace.Tracer = trace.get_tracer("my.tracer")

carrier: dict[str, str] = {
    "traceparent": "00-0af7651916cd43dd8448eb211c80319c-00f067aa0ba902b7-01",
    "tracestate": "vendor_key=vendor_value",
}
incoming_ctx: Context = TraceContextTextMapPropagator().extract(carrier=carrier)
incoming: SpanContext = trace.get_current_span(incoming_ctx).get_span_context()

updated_trace_state: TraceState = incoming.trace_state.add("my_key", "my_value")

updated_span_context: SpanContext = SpanContext(
    trace_id=incoming.trace_id,
    span_id=incoming.span_id,
    is_remote=incoming.is_remote,
    trace_flags=incoming.trace_flags,
    trace_state=updated_trace_state,
)
updated_ctx: Context = trace.set_span_in_context(NonRecordingSpan(updated_span_context))

with tracer.start_as_current_span("child", context=updated_ctx) as span:
    # 출력: my_key=my_value,vendor_key=vendor_value
    print(span.get_span_context().trace_state.to_header())
```

W3C Trace Context 명세의 요구에 따라 새 항목은 맨 앞에 놓인다.

### 루트 스팬에 트레이스 상태 설정

루트 스팬은 상속받을 부모가 없으므로 트레이스 상태를 부여하는 방법은 샘플러뿐이다. SDK는 모든 새 스팬의 트레이스 상태를 샘플러가 반환하는 `SamplingResult`에서 가져온다. 이미 사용 중인 샘플러를 감싸서 샘플링 결정은 그대로 두고, 트레이스 상태가 없을 때만 제공하게 한다.

```python
from collections.abc import Sequence

from opentelemetry import trace
from opentelemetry.context import Context
from opentelemetry.trace import Link, SpanKind, TraceState
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.sampling import ALWAYS_ON, ParentBased, Sampler, SamplingResult
from opentelemetry.util.types import Attributes


class TraceStateSeedingSampler(Sampler):
    """Delegates the sampling decision and seeds a trace state onto root spans."""

    def __init__(self, delegate: Sampler, seed: TraceState) -> None:
        self._delegate: Sampler = delegate
        self._seed: TraceState = seed

    def should_sample(
        self,
        parent_context: Context | None,
        trace_id: int,
        name: str,
        kind: SpanKind | None = None,
        attributes: Attributes = None,
        links: Sequence[Link] | None = None,
        trace_state: TraceState | None = None,
    ) -> SamplingResult:
        result: SamplingResult = self._delegate.should_sample(
            parent_context, trace_id, name, kind, attributes, links, trace_state
        )
        if result.trace_state:
            return result
        return SamplingResult(result.decision, result.attributes, self._seed)

    def get_description(self) -> str:
        return f"TraceStateSeedingSampler{{{self._delegate.get_description()}}}"


# 루트 샘플러만 감싸므로, 부모가 있는 스팬은 계속
# 부모의 트레이스 상태를 상속한다.
provider: TracerProvider = TracerProvider(
    sampler=ParentBased(
        root=TraceStateSeedingSampler(ALWAYS_ON, TraceState([("vendor_key", "vendor_value")]))
    )
)
tracer: trace.Tracer = provider.get_tracer("my.tracer")

with tracer.start_as_current_span("root") as span:
    # 출력: vendor_key=vendor_value
    print(span.get_span_context().trace_state.to_header())
```

### 트레이스 플래그

생성하는 스팬의 `sampled` 비트는 직접 설정할 수 없다. SDK는 샘플링 결정에서 이 값을 도출한다. 샘플러가 기록하고 샘플링하는 결정을 반환할 때에만 스팬이 샘플링된 것으로 표시된다.

즉 트레이스 플래그는 샘플러를 선택해 제어한다. 기본 샘플러인 `ParentBased(root=ALWAYS_ON)`은 원격 부모의 결정을 따른다. 따라서 위에서 본 것처럼 `TraceFlags(TraceFlags.SAMPLED)`로 만든 부모 스팬 컨텍스트는 샘플링되고 기록되는 자식을 만들고, `TraceFlags(TraceFlags.DEFAULT)`로 만들면 둘 다 아닌 자식이 만들어진다. 두 경우 모두 트레이스 상태는 상속된다. 트레이스 상태 상속은 샘플링 결정에 의존하지 않기 때문이다.

## 서로 다른 Resource를 가진 여러 트레이서 프로바이더 사용

```python
from opentelemetry import trace
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.resources import Resource
from opentelemetry.sdk.trace.export import ConsoleSpanExporter, BatchSpanProcessor

# 한 번만 설정할 수 있는 전역 트레이서 프로바이더
trace.set_tracer_provider(
    TracerProvider(resource=Resource.create({"service.name": "service1"}))
)
trace.get_tracer_provider().add_span_processor(BatchSpanProcessor(ConsoleSpanExporter()))

tracer = trace.get_tracer("tracer.one")
with tracer.start_as_current_span("some-name") as span:
    span.set_attribute("key", "value")



another_tracer_provider = TracerProvider(
    resource=Resource.create({"service.name": "service2"})
)
another_tracer_provider.add_span_processor(BatchSpanProcessor(ConsoleSpanExporter()))

another_tracer = trace.get_tracer("tracer.two", tracer_provider=another_tracer_provider)
with another_tracer.start_as_current_span("name-here") as span:
    span.set_attribute("another-key", "another-value")
```
