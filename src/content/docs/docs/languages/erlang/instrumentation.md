---
title: 계측
description: OpenTelemetry Erlang/Elixir 계측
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

프로젝트에 다음 의존성을 추가한다.

- `opentelemetry_api`: 코드를 계측할 때 사용하는 인터페이스를 담고 있다.
  `Tracer.with_span`, `Tracer.set_attribute` 같은 것이 여기에
  정의되어 있다.
- `opentelemetry`: API에 정의된 인터페이스를 구현하는 SDK를 담고 있다. 이것이
  없으면 API의 모든 함수는 아무 동작도 하지 않는다(no-op).

```elixir
# mix.exs
def deps do
  [
    {:opentelemetry, "~> 1.3"},
    {:opentelemetry_api, "~> 1.2"},
  ]
end
```

## 트레이스

### 트레이싱 초기화

[트레이싱](/docs/concepts/signals/traces/)을 시작하려면 [`Tracer`](/docs/concepts/signals/traces/#tracer)를 생성하는 [`TracerProvider`](/docs/concepts/signals/traces/#tracer-provider)가 필요하다. OpenTelemetry SDK Application(`opentelemetry`)이 부팅되면 전역 `TracerProvider`를 시작하고 구성한다. `TracerProvider`가 시작되면 로드된 OTP Application마다 `Tracer`가 생성된다.

TracerProvider가 정상적으로 생성되지 않으면(예를 들어 `opentelemetry` 애플리케이션이 부팅되지 않았거나 부팅에 실패하면), 트레이싱용 OpenTelemetry API는 no-op 구현을 사용하며 데이터를 생성하지 않는다.

### 트레이서 얻기

`opentelemetry` Application이 부팅되면 각 OTP Application마다 `Tracer`가 생성된다. 각 `Tracer`의 이름과 버전은 `Tracer`를 사용하는 모듈이 속한 OTP Application의 이름, 버전과 같다. 예를 들어 대화형 셸에서처럼 모듈 안이 아닌 곳에서 `Tracer`를 사용하면, 이름과 버전이 빈 `Tracer`가 사용된다.

생성된 `Tracer`의 레코드는 OTP Application에 있는 모듈 이름으로 조회할 수 있다.

<div class="otel-tabs">
<input type="radio" name="tabs-37" id="tab-37-1" checked /><label for="tab-37-1">Erlang</label>
<section>

```erlang
opentelemetry:get_application_tracer(?MODULE)
```

</section>
<input type="radio" name="tabs-37" id="tab-37-2" /><label for="tab-37-2">Elixir</label>
<section>

```elixir
:opentelemetry.get_application_tracer(__MODULE__)
```

</section>
</div>

`Spans`를 시작하고 갱신하는 Erlang, Elixir 매크로는 이 방식으로 `Tracer`를 자동으로 가져오므로, 호출할 때마다 변수를 전달할 필요가 없다.

### 스팬 만들기

이제 [트레이서](/docs/concepts/signals/traces/#tracer)를 초기화했으므로 [스팬](/docs/concepts/signals/traces/#spans)을 만들 수 있다.

<div class="otel-tabs">
<input type="radio" name="tabs-38" id="tab-38-1" checked /><label for="tab-38-1">Erlang</label>
<section>

```erlang
?with_span(main, #{}, fun() ->
                        %% do work here.
                        %% when this function returns the Span ends
                      end).
```

</section>
<input type="radio" name="tabs-38" id="tab-38-2" /><label for="tab-38-2">Elixir</label>
<section>

```elixir
require OpenTelemetry.Tracer

...

OpenTelemetry.Tracer.with_span :main do
  # 여기에서 작업을 수행한다
  # 블록이 끝나면 스팬도 끝난다
end
```

</section>
</div>

위 코드 샘플은 가장 흔히 만드는 스팬인 활성 스팬을 만드는 방법을 보여준다.

### 중첩 스팬 만들기

<div class="otel-tabs">
<input type="radio" name="tabs-39" id="tab-39-1" checked /><label for="tab-39-1">Erlang</label>
<section>

```erlang
parent_function() ->
    ?with_span(parent, #{}, fun child_function/0).

child_function() ->
    %% this is the same process, so the span parent set as the active
    %% span in the with_span call above will be the active span in this function
    ?with_span(child, #{},
               fun() ->
                   %% do work here. when this function returns, child will complete.
               end).
```

</section>
<input type="radio" name="tabs-39" id="tab-39-2" /><label for="tab-39-2">Elixir</label>
<section>

```elixir
require OpenTelemetry.Tracer

def parent_function() do
    OpenTelemetry.Tracer.with_span :parent do
        child_function()
    end
end

def child_function() do
    # 같은 프로세스이므로 위 with_span 호출에서 활성 스팬으로 설정한
    # 스팬 :parent가 이 함수에서도 활성 스팬이다
    OpenTelemetry.Tracer.with_span :child do
        ## do work here. when this function returns, :child will complete.
    end
end
```

</section>
</div>

### 별도 프로세스의 스팬

이전 섹션의 예시는 같은 프로세스 안에서 자식-부모 관계를 가진 스팬이었으며, 자식 스팬을 만들 때 부모가 프로세스 딕셔너리에 있었다. 새 프로세스를 생성하거나 기존 프로세스에 메시지를 보내 프로세스를 넘나드는 경우에는 이렇게 프로세스 딕셔너리를 사용할 수 없다. 대신 컨텍스트를 변수로 직접 전달해야 한다.

프로세스를 넘어 스팬을 전달하려면 특정 프로세스에 연결되지 않은 스팬을 시작해야 한다. `start_span` 매크로를 사용하면 된다. `with_span`과 달리 `start_span` 매크로는 새 스팬을 프로세스 딕셔너리 컨텍스트의 현재 활성 스팬으로 설정하지 않는다.

새 프로세스의 자식에 스팬을 부모로 연결하려면, 컨텍스트를 연결(attach)하고 새 스팬을 프로세스의 현재 활성 스팬으로 설정한다. [배기지(baggage)](/docs/specs/otel/baggage/api/) 같은 다른 텔레메트리 데이터를 잃지 않으려면 전체 컨텍스트를 연결해야 한다.

<div class="otel-tabs">
<input type="radio" name="tabs-40" id="tab-40-1" checked /><label for="tab-40-1">Erlang</label>
<section>

```erlang
SpanCtx = ?start_span(child),

Ctx = otel_ctx:get_current(),

proc_lib:spawn_link(fun() ->
                        otel_ctx:attach(Ctx),
                        ?set_current_span(SpanCtx),

                        %% do work here

                        ?end_span(SpanCtx)
                    end),
```

</section>
<input type="radio" name="tabs-40" id="tab-40-2" /><label for="tab-40-2">Elixir</label>
<section>

```elixir
span_ctx = OpenTelemetry.Tracer.start_span(:child)
ctx = OpenTelemetry.Ctx.get_current()

task = Task.async(fn ->
                      OpenTelemetry.Ctx.attach(ctx)
                      OpenTelemetry.Tracer.set_current_span(span_ctx)
                      # 여기에서 작업을 수행한다

                      # 여기에서 스팬을 종료한다
                      OpenTelemetry.Tracer.end_span(span_ctx)
                  end)

_ = Task.await(task)
```

</section>
</div>

### 새 스팬에 링크 걸기

[스팬](/docs/concepts/signals/traces/#spans)은 다른 스팬과 인과적으로 연결하는 [스팬 링크](/docs/concepts/signals/traces/#span-links)를 0개 이상 지정해 만들 수 있다. 스팬 링크를 만들려면 스팬 컨텍스트가 필요하다.

<div class="otel-tabs">
<input type="radio" name="tabs-41" id="tab-41-1" checked /><label for="tab-41-1">Erlang</label>
<section>

```erlang
Parent = ?current_span_ctx,
proc_lib:spawn_link(fun() ->
                        %% a new process has a new context so the span created
                        %% by the following `with_span` will have no parent
                        Link = opentelemetry:link(Parent),
                        ?with_span('other-process', #{links => [Link]},
                                   fun() -> ok end)
                    end),
```

</section>
<input type="radio" name="tabs-41" id="tab-41-2" /><label for="tab-41-2">Elixir</label>
<section>

```elixir
parent = OpenTelemetry.Tracer.current_span_ctx()
task = Task.async(fn ->
                    # 새 프로세스에는 새 컨텍스트가 있으므로 다음 `with_span`이
                    # 만드는 스팬에는 부모가 없다
                    link = OpenTelemetry.link(parent)
                    Tracer.with_span :"my-task", %{links: [link]} do
                      :hello
                    end
                 end)
```

</section>
</div>

### 스팬에 속성 추가하기

[속성](/docs/concepts/signals/traces/#attributes)을 사용하면 스팬에 키/값 쌍을 붙여, 추적 중인 현재 작업에 관한 정보를 더 담을 수 있다.

다음 예시는 시작 옵션에서 속성을 설정하는 방법과, 스팬 작업 본문에서 `set_attributes`로 다시 설정하는 방법, 즉 스팬에 속성을 설정하는 두 가지 방법을 보여준다.

<div class="otel-tabs">
<input type="radio" name="tabs-42" id="tab-42-1" checked /><label for="tab-42-1">Erlang</label>
<section>

```erlang
?with_span(my_span, #{attributes => [{'start-opts-attr', <<"start-opts-value">>}]},
           fun() ->
               ?set_attributes([{'my-attribute', <<"my-value">>},
                                {another_attribute, <<"value-of-attribute">>}])
           end)
```

</section>
<input type="radio" name="tabs-42" id="tab-42-2" /><label for="tab-42-2">Elixir</label>
<section>

```elixir
Tracer.with_span :span_1, %{attributes: [{:"start-opts-attr", <<"start-opts-value">>}]} do
  Tracer.set_attributes([{:"my-attributes", "my-value"},
                         {:another_attribute, "value-of-attributes"}])
end
```

</section>
</div>

### 시맨틱 속성

시맨틱 속성은 HTTP 메서드, 상태 코드, 사용자 에이전트 같은 공통 개념에 대해 여러 언어, 프레임워크, 런타임에서 공유하는 속성 키 집합을 제공하기 위해 [OpenTelemetry 명세](/docs/specs/otel/)에 정의된 속성이다. 이 속성 키는 명세에서 생성되며 [opentelemetry_semantic_conventions](https://hex.pm/packages/opentelemetry_semantic_conventions)에서 제공한다.

예를 들어 HTTP 클라이언트나 서버의 계측에는 URL 스킴 같은 시맨틱 속성을 포함해야 한다.

<div class="otel-tabs">
<input type="radio" name="tabs-43" id="tab-43-1" checked /><label for="tab-43-1">Erlang</label>
<section>

```erlang
-include_lib("opentelemetry_semantic_conventions/include/trace.hrl").

?with_span(my_span, #{attributes => [{?HTTP_SCHEME, <<"https">>}]},
           fun() ->
             ...
           end)
```

</section>
<input type="radio" name="tabs-43" id="tab-43-2" /><label for="tab-43-2">Elixir</label>
<section>

```elixir
alias OpenTelemetry.SemanticConventions.Trace, as: Trace

Tracer.with_span :span_1, %{attributes: [{Trace.http_scheme(), <<"https">>}]} do

end
```

</section>
</div>

### 이벤트 추가하기

[스팬 이벤트](/docs/concepts/signals/traces/#span-events)는 [스팬](/docs/concepts/signals/traces/#spans)에 기록하는, 사람이 읽을 수 있는 메시지다. 지속 시간이 없고 타임스탬프 하나로 추적할 수 있는 개별 이벤트를 나타낸다. 원시적인 로그로 생각할 수 있다.

<div class="otel-tabs">
<input type="radio" name="tabs-44" id="tab-44-1" checked /><label for="tab-44-1">Erlang</label>
<section>

```erlang
?add_event(<<"Gonna try it">>),

%% Do the thing

?add_event(<<"Did it!">>),
```

</section>
<input type="radio" name="tabs-44" id="tab-44-2" /><label for="tab-44-2">Elixir</label>
<section>

```elixir
Tracer.add_event("Gonna try it")

%% Do the thing

Tracer.add_event("Did it!")
```

</section>
</div>

이벤트는 자체 속성도 가질 수 있다.

<div class="otel-tabs">
<input type="radio" name="tabs-45" id="tab-45-1" checked /><label for="tab-45-1">Erlang</label>
<section>

```erlang
?add_event(<<"Process exited with reason">>, [{pid, Pid)}, {reason, Reason}]))
```

</section>
<input type="radio" name="tabs-45" id="tab-45-2" /><label for="tab-45-2">Elixir</label>
<section>

```elixir
Tracer.add_event("Process exited with reason", pid: pid, reason: Reason)
```

</section>
</div>

### 스팬 상태 설정하기

[스팬](/docs/concepts/signals/traces/#spans)에는 [상태](/docs/concepts/signals/traces/#span-status)를 설정할 수 있다. 보통 스팬이 성공적으로 완료되지 않았음을 나타내는 `StatusCode.ERROR`를 지정하는 데 쓴다. 드문 경우에 Error 상태를 `StatusCode.OK`로 덮어쓸 수 있지만, 성공적으로 완료된 스팬에는 `StatusCode.OK`를 설정하지 않는다.

상태는 스팬이 끝나기 전 언제든지 설정할 수 있다.

<div class="otel-tabs">
<input type="radio" name="tabs-46" id="tab-46-1" checked /><label for="tab-46-1">Erlang</label>
<section>

```erlang
-include_lib("opentelemetry_api/include/opentelemetry.hrl").

?set_status(?OTEL_STATUS_ERROR, <<"this is not ok">>)
```

</section>
<input type="radio" name="tabs-46" id="tab-46-2" /><label for="tab-46-2">Elixir</label>
<section>

```elixir
Tracer.set_status(:error, "this is not ok")
```

</section>
</div>

## 메트릭

메트릭을 생성하려면 프로젝트에 `opentelemetry_experimental_api`와 `opentelemetry_experimental` 의존성을 추가해야 한다. `opentelemetry_experimental`의 Application environment 구성으로 `MeterProvider`를 구성하며, 이 프로바이더는 애플리케이션이 시작될 때 초기화된다. 미터는 부팅 시 `MeterProvider`로 자동 생성되고, 코드의 어느 위치에서 측정 도구(instrument)를 만드는지에 따라 알맞은 `Meter`가 측정 도구를 만드는 데 사용된다. OpenTelemetry Erlang은 현재 다음 측정 도구를 지원한다.

- Counter: 음이 아닌 증가를 지원하는 동기 측정 도구
- Asynchronous Counter: 음이 아닌 증가를 지원하는 비동기 측정
  도구
- Histogram: 히스토그램, 요약, 백분위수처럼 통계적으로 의미 있는 임의의 값을
  지원하는 동기 측정 도구
- Asynchronous Gauge: 실내 온도처럼 합산할 수 없는 값을 지원하는 비동기 측정
  도구
- UpDownCounter: 활성 요청 수처럼 증가와 감소를 지원하는 동기 측정
  도구
- Asynchronous UpDownCounter: 증가와 감소를 지원하는 비동기 측정
  도구

동기 및 비동기 측정 도구와, 유스케이스에 가장 적합한 종류는 [보충 지침](/docs/specs/otel/metrics/supplementary-guidelines/)을 참고한다.

### 메트릭 초기화

:::note[라이브러리를 계측하는 경우에는 **이 단계를 건너뛴다**.]

:::

애플리케이션에서 메트릭을 활성화하려면 `Reader`가 있는 초기화된 `MeterProvider`가 필요하다. `opentelemetry_experimental` 애플리케이션 구성으로 설정한다.

```erlang
{opentelemetry_experimental,
  [{readers, [#{module => otel_metric_reader,
                config => #{export_interval_ms => 1000,
                            exporter => {otel_exporter_metrics_otlp, #{}}}}]}]},
```

이 구성은 `Reader` 하나를 가진 `MetricProvider`를 만들도록 애플리케이션에 지시한다. `Reader`는 기본적으로 1초마다 `localhost:4318`의 컬렉터 같은 OTLP 리시버로 내보낸다. 엔드포인트를 바꾸려면 맵에 `endpoints => ["<host>:<port>"]`를 추가하고, 사용할 프로토콜은 `protocol => http_protobuf | grpc`로 구성한다.

메트릭을 콘솔에 출력하려면 `exporter => {otel_exporter_metrics_console, #{}}`를 사용한다.

### 미터 얻기

측정 도구는 `Meter`로 만든다. `Meter`를 수동으로 얻을 필요는 없으며, 측정 도구 생성 매크로를 사용하면 자동으로 처리된다.

### 동기 및 비동기 측정 도구

### 카운터 사용하기

카운터는 음이 아니며 증가하는 값을 측정하는 데 사용할 수 있다.

카운터는 `?create_counter` 매크로로 만들 수 있다.

```erlang
?create_counter(my_fun_counter, #{description => ~"Number of times this function
is called."})
```

카운터를 증가시키려면 `?counter_add` 매크로에 측정 도구 이름, 증가값, 속성 맵을 전달한다.

```erlang
?counter_add(my_fun_counter, 1, #{}),
```

### UpDown 카운터 사용하기

UpDown 카운터는 증가와 감소가 가능하므로 오르내리는 누적값을 관측할 수 있다.

예를 들어 어떤 컬렉션의 항목 수는 다음과 같이 보고한다.

```erlang
create_items_counter() ->
  ?create_counter('items.counter', #{description => ~"Number of items",
                                     unit => '{items}'})

add_item(Item) ->
  ...
  ?updown_counter_add('items.counter', 1),

remove_item(Item) ->
  ...
  ?updown_counter_add('items.counter', -1),
```

### 히스토그램 사용하기

히스토그램은 시간에 따른 값의 분포를 측정하는 데 사용한다.

```erlang
?create_histogram('task.duration', #{description => ~"Duration of a task",
                                     unit => 's'}),
```

그런 다음 `?histogram_record` 매크로로 측정값을 기록한다.

```erlang
{Microseconds, Result} = timer:tc(TaskFun),
?histogram_record('task.duration', Microseconds),
```

### 관찰 가능 카운터 사용하기

관찰 가능 카운터는 합산할 수 있고 음이 아니며 단조 증가하는 값을 측정하는 데 사용할 수 있다.

예를 들어 Erlang 노드가 시작된 이후의 시간은 다음과 같이 보고한다.

```erlang
?create_observable_counter('uptime', fun(_Args) ->
                                         Uptime = erlang:convert_time_unit(erlang:monotonic_time() - erlang:system_info(start_time), native, seconds),
                                         [{Uptime, #{}}]
                                     end,
                                     [],
                                     #{description => ~"The duration since the node started.",
                                       unit => 's'}),
```

### 관찰 가능 UpDown 카운터 사용하기

관찰 가능 UpDown 카운터는 증가와 감소가 가능하므로, 합산할 수 있고 음이 아니며 단조 증가하지 않는 누적값을 측정할 수 있다.

예를 들어 웹 서버의 활성 HTTP 연결 수는 다음과 같다.

```erlang
?create_observable_updown_counter('http.server.active_requests', fun(_Args) ->
                                         ActiveRequests = ....
                                         [{ActiveRequests, #{}}]
                                     end,
                                     [],
                                     #{description => ~"Number of active HTTP server requests.",
                                       unit => {request}'}),
```

### 관찰 가능 게이지 사용하기

관찰 가능 게이지는 합산할 수 없는 값을 측정할 때 사용해야 한다.

예를 들어 노드의 ETS 테이블 메모리 사용량은 다음과 같이 보고한다.

```erlang
?create_observable_gauge('memory.ets', fun(_Args) ->
                                         EtsMemory = erlang:memory(ets),
                                         [{EtsMemory, #{}}]
                                     end,
                                     [],
                                     #{description => ~"Memory used by ETS tables.",
                                       unit => 'By'}),
```

### 속성 추가하기

속성은 기록 매크로의 마지막 위치에 맵으로 전달해 모든 측정값에 추가할 수 있다.

```erlang
?updown_counter_add('items.counter', 1, #{~"key-1" => ~"value-1"}),
```

### 뷰 등록하기

뷰는 SDK 사용자가 SDK의 메트릭 출력을 유연하게 조정할 수 있게 한다. 어떤 메트릭 측정 도구를 처리하거나 무시할지 정할 수 있다. 집계 방식과 메트릭에 보고할 속성도 조정할 수 있다.

모든 측정 도구에는 기본 뷰가 있다. 기본 뷰는 원래 이름, 설명, 속성을 유지하며, 측정 도구 유형에 따른 기본 집계를 가진다. 등록한 뷰가 측정 도구와 일치하면 기본 뷰는 등록한 뷰로 대체된다. 그 측정 도구와 일치하는 등록 뷰가 추가로 있으면 누적 적용되어, 해당 측정 도구에서 여러 메트릭이 내보내진다.

`latency` 측정 도구의 이름을 `request.latency`로 바꾸는 뷰는 다음과 같이 만든다.

```erlang
{opentelemetry_experimental,
  [...
    {views, [#{name => request.latency',
               selector => #{instrument_name => 'latency'}}]}
  ]},
```

또는 지연 시간에 히스토그램을 사용하려면 다음과 같이 한다.

```erlang
{opentelemetry_experimental,
  [...
    {views, [#{selector => #{instrument_name => 'latency'},
               aggregation_module => otel_aggregation_histogram_explicit}]}
  ]},
```

SDK는 메트릭을 내보내기 전에 메트릭과 속성을 필터링한다. 예를 들어 뷰를 사용해 카디널리티가 높은 메트릭의 메모리 사용량을 줄이거나, 민감한 데이터를 담을 수 있는 속성을 버릴 수 있다.

latency를 버리는 뷰는 다음과 같이 만든다.

```erlang
{opentelemetry_experimental,
  [...
    {views, [#{selector => #{instrument_name => 'latency'},
               aggregation_module => otel_aggregation_drop}]}
  ]},
```

와일드카드를 사용하면 모든 측정 도구와 일치시킬 수 있다.

```erlang
{opentelemetry_experimental,
  [...
    {views, [#{selector => #{instrument_name => '*'},
               aggregation_module => otel_aggregation_drop}]}
  ]},
```

뷰는 누적 적용되므로, 뷰를 추가하면 특정 메트릭은 내보내면서 와일드카드 외에 일치하는 것이 없는 나머지는 모두 버릴 수 있다.

## 로그

[opentelemetry-erlang](https://github.com/open-telemetry/opentelemetry-erlang) 리포지터리의 `apps/opentelemetry_experimental_api`에 있는 로그 API는 현재 불안정하며, 문서는 추후 제공된다.

## 다음 단계

하나 이상의 텔레메트리 백엔드로 [텔레메트리 데이터를 내보내기](/docs/languages/erlang/exporters/) 위해 알맞은 익스포터도 구성해야 한다.
