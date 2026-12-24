---
title: 테스트
---

옵저버빌리티를 OpenTelemetry에 의존한다면, 특정 스팬이 생성되고 속성이 올바르게 설정되는지 테스트하는 것이 중요할 수 있다. 예를 들어 최종적으로 SLO의 근거가 되는 데이터에 올바른 메타데이터를 붙이고 있다고 확신할 수 있는가? 이 문서는 이런 검증을 위한 한 가지 방법을 다룬다.

## 준비

Elixir/Erlang에서 테스트하는 데는 `opentelemetry`와 `opentelemetry_api` 라이브러리만 필요하다.

<div class="otel-tabs">
<input type="radio" name="tabs-55" id="tab-55-1" checked /><label for="tab-55-1">Erlang</label>
<section>

```erlang
{deps, [{opentelemetry_api, "~> 1.4"},
        {opentelemetry, "~> 1.5"}]}.
```

</section>
<input type="radio" name="tabs-55" id="tab-55-2" /><label for="tab-55-2">Elixir</label>
<section>

```elixir
def deps do
  [
    {:opentelemetry_api, "~> 1.4"},
    {:opentelemetry, "~> 1.5"}
  ]
end
```

</section>
</div>

`exporter`를 `:none`으로, 스팬 프로세서를 `:otel_simple_processor`로 설정한다. 이렇게 하면 테스트가 실제로 데이터를 어떤 대상으로 내보내지 않으며, 스팬이 처리된 뒤에 분석할 수 있다.

<div class="otel-tabs">
<input type="radio" name="tabs-56" id="tab-56-1" checked /><label for="tab-56-1">Erlang</label>
<section>

```erlang
%% config/sys.config.src
{opentelemetry,
  [{traces_exporter, none},
   {processors,
     [{otel_simple_processor, #{}}]}]}
```

</section>
<input type="radio" name="tabs-56" id="tab-56-2" /><label for="tab-56-2">Elixir</label>
<section>

```elixir
# config/test.exs
import Config

config :opentelemetry,
    traces_exporter: :none

config :opentelemetry, :processors, [
  {:otel_simple_processor, %{}}
]
```

</section>
</div>

[시작하기](/docs/languages/erlang/getting-started/) 가이드의 `hello` 함수를 수정한 버전을 테스트 케이스로 사용한다.

<div class="otel-tabs">
<input type="radio" name="tabs-57" id="tab-57-1" checked /><label for="tab-57-1">Erlang</label>
<section>

```erlang
%% apps/otel_getting_started/src/otel_getting_started.erl
-module(otel_getting_started).

-export([hello/0]).

-include_lib("opentelemetry_api/include/otel_tracer.hrl").

hello() ->
    %% start an active span and run a local function
    ?with_span(<<"operation">>, #{}, fun nice_operation/1).

nice_operation(_SpanCtx) ->
    ?set_attributes([{a_key, <<"a value">>}]),
    world
```

</section>
<input type="radio" name="tabs-57" id="tab-57-2" /><label for="tab-57-2">Elixir</label>
<section>

```elixir
# lib/otel_getting_started.ex
defmodule OtelGettingStarted do
  require OpenTelemetry.Tracer, as: Tracer

  def hello do
    Tracer.with_span "operation" do
      Tracer.set_attributes([{:a_key, "a value"}])
      :world
    end
  end
end
```

</section>
</div>

## 테스트하기

<div class="otel-tabs">
<input type="radio" name="tabs-58" id="tab-58-1" checked /><label for="tab-58-1">Erlang</label>
<section>

```erlang
-module(otel_getting_started_SUITE).

-compile(export_all).

-include_lib("stdlib/include/assert.hrl").
-include_lib("common_test/include/ct.hrl").

-include_lib("opentelemetry/include/otel_span.hrl").

-define(assertReceive(SpanName),
        receive
            {span, Span=#span{name=SpanName}} ->
                Span
        after
            1000 ->
                ct:fail("Did not receive the span after 1s")
        end).

all() ->
    [greets_the_world].

init_per_suite(Config) ->
    application:load(opentelemetry),
    application:set_env(opentelemetry, processors, [{otel_simple_processor, #{}}]),
    {ok, _} = application:ensure_all_started(opentelemetry),
    Config.

end_per_suite(_Config) ->
    _ = application:stop(opentelemetry),
    _ = application:unload(opentelemetry),
    ok.

init_per_testcase(greets_the_world, Config) ->
    otel_simple_processor:set_exporter(otel_exporter_pid, self()),
    Config.

end_per_testcase(greets_the_world, _Config) ->
    otel_simple_processor:set_exporter(none),
    ok.

greets_the_world(_Config) ->
    otel_getting_started:hello(),

    ExpectedAttributes = otel_attributes:new(#{a_key => <<"a_value">>}, 128, infinity),
    #span{attributes=ReceivedAttributes} = ?assertReceive(<<"operation">>),

    %% use an assertMatch instead of matching in the `receive'
    %% so we get a nice error message if it fails
    ?assertMatch(ReceivedAttributes, ExpectedAttributes),

    ok.
```

</section>
<input type="radio" name="tabs-58" id="tab-58-2" /><label for="tab-58-2">Elixir</label>
<section>

```elixir
defmodule OtelGettingStartedTest do
  use ExUnit.Case

  # Record 모듈을 사용해 opentelemetry 의존성에서 Span 레코드의 필드를 추출한다.
  require Record
  @fields Record.extract(:span, from: "deps/opentelemetry/include/otel_span.hrl")
  # `Span`용 매크로를 정의한다.
  Record.defrecordp(:span, @fields)

  test "greets the world" do
    # 익스포터를 :otel_exporter_pid로 설정한다. 이 익스포터는 스팬을
    # {:span, span} 형식으로 지정한 프로세스(여기서는 self())에 보낸다
    :otel_simple_processor.set_exporter(:otel_exporter_pid, self())

    # 테스트할 함수를 호출한다.
    OtelGettingStarted.hello()

    # Erlang의 `:otel_attributes` 모듈로 비교 대상 속성을 만든다.
    # 이벤트 테스트는 `:otel_events` 모듈을 참고한다.
    attributes = :otel_attributes.new([a_key: "a value"], 128, :infinity)

    # OtelGettingStarted.hello/0이 내보낸 스팬을 받았고 원하는 속성이 들어 있는지 단언한다.
    assert_receive {:span,
                    span(
                      name: "operation",
                      attributes: ^attributes
                    )}
  end
end
```

</section>
</div>
