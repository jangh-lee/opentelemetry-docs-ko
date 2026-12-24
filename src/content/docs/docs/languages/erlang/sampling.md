---
title: 샘플링
---

[샘플링](/docs/concepts/sampling/)은 시스템이 생성하는 트레이스의 양을 제한하는 과정이다. Erlang SDK는 여러 [헤드 샘플러](/docs/concepts/sampling/#head-sampling)를 제공한다.

## 기본 동작

기본적으로 모든 스팬이 샘플링되므로 트레이스의 100%가 샘플링된다. 데이터 양을 관리할 필요가 없다면 샘플러를 구성하지 않아도 된다.

## ParentBasedSampler

샘플링할 때 `ParentBasedSampler`는 [헤드 샘플링](/docs/concepts/sampling/#head-sampling)에 가장 많이 사용된다. 스팬의 부모의 샘플링 결정, 또는 부모가 없다는 사실을 바탕으로 어떤 보조 샘플러를 사용할지 정한다.

샘플러는 환경 변수 `OTEL_TRACES_SAMPLER`와 `OTEL_TRACES_SAMPLER_ARG`로 구성할 수 있다. Application 구성을 사용하면 스팬의 부모가 가질 수 있는 5가지 상태를 각각 구성할 수 있다.

- `root` - 부모 없음
- `remote_parent_sampled` - 부모가 샘플링된 원격 스팬이다
- `remote_parent_not_sampled` - 부모가 샘플링되지 않은 원격 스팬이다
- `local_parent_sampled` - 부모가 샘플링된 로컬 스팬이다
- `local_parent_not_sampled` - 부모가 샘플링되지 않은 로컬 스팬이다

### TraceIdRatioBasedSampler

`ParentBasedSampler` 안에서 가장 흔히 쓰는 것은 `TraceIdRatioBasedSampler`다. 파라미터로 전달한 비율만큼의 트레이스를 결정론적으로 샘플링한다.

#### 환경 변수

환경 변수로 `TraceIdRatioBasedSampler`를 구성할 수 있다.

```shell
export OTEL_TRACES_SAMPLER="parentbased_traceidratio"
export OTEL_TRACES_SAMPLER_ARG="0.1"
```

이렇게 하면 SDK가 트레이스의 10%만 생성되도록 스팬을 샘플링한다.

#### 애플리케이션 구성

트레이스의 10%를 샘플링하는 루트 샘플러를 두고 나머지 경우에는 부모의 결정을 사용하는 Application 구성 예시:

<div class="otel-tabs">
<input type="radio" name="tabs-51" id="tab-51-1" checked /><label for="tab-51-1">Erlang</label>
<section>

```erlang
%% config/sys.config.src
{opentelemetry, {sampler, {parent_based, #{root => {trace_id_ratio_based, 0.10},
                                          remote_parent_sampled => always_on,
                                          remote_parent_not_sampled => always_off,
                                          local_parent_sampled => always_on,
                                          local_parent_not_sampled => always_off}}}}
```

</section>
<input type="radio" name="tabs-51" id="tab-51-2" /><label for="tab-51-2">Elixir</label>
<section>

```elixir
# config/runtime.exs
config :opentelemetry, sampler: {:parent_based, %{root: {:trace_id_ratio_based, 0.10},
                                                  remote_parent_sampled: :always_on,
                                                  remote_parent_not_sampled: :always_off,
                                                  local_parent_sampled: :always_on,
                                                  local_parent_not_sampled: :always_off}}
```

</section>
</div>

### AlwaysOn 및 AlwaysOff 샘플러

나머지 두 내장 샘플러는 `AlwaysOnSampler`와 `AlwaysOffSampler`다.

#### 환경 변수

환경 변수 `OTEL_TRACES_SAMPLER`로 `ParentBasedSampler`가 `AlwaysOnSampler`나 `AlwaysOffSampler` 중 하나를 사용하도록 구성할 수 있다.

```shell
export OTEL_TRACES_SAMPLER="parentbased_always_on"
```

`AlwaysOffSampler`의 경우는 다음과 같다.

```shell
export OTEL_TRACES_SAMPLER="parentbased_always_off"
```

#### 애플리케이션 구성

항상 샘플링하는 루트 샘플러를 두고 나머지 경우에는 부모의 결정을 사용하는 Application 구성 예시는 다음과 같다.

<div class="otel-tabs">
<input type="radio" name="tabs-52" id="tab-52-1" checked /><label for="tab-52-1">Erlang</label>
<section>

```erlang
%% config/sys.config.src
{opentelemetry, {sampler, {parent_based, #{root => always_on,
                                          remote_parent_sampled => always_on,
                                          remote_parent_not_sampled => always_off,
                                          local_parent_sampled => always_on,
                                          local_parent_not_sampled => always_off}}}}
```

</section>
<input type="radio" name="tabs-52" id="tab-52-2" /><label for="tab-52-2">Elixir</label>
<section>

```elixir
# config/runtime.exs
config :opentelemetry, sampler: {:parent_based, %{root: :always_on,
                                                  remote_parent_sampled: :always_on,
                                                  remote_parent_not_sampled: :always_off,
                                                  local_parent_sampled: :always_on,
                                                  local_parent_not_sampled: :always_off}}
```

</section>
</div>

## 사용자 정의 샘플러

사용자 정의 샘플러는 [`otel_sampler` behaviour](https://hexdocs.pm/opentelemetry/1.3.0/otel_sampler.html#callbacks)를 구현해 만들 수 있다. 이 예시 샘플러는 다음과 같다.

<div class="otel-tabs">
<input type="radio" name="tabs-53" id="tab-53-1" checked /><label for="tab-53-1">Erlang</label>
<section>

```erlang
-module(attribute_sampler).

-behavior(otel_sampler).

-export([description/1,
         setup/1,
         should_sample/7]).

-include("otel_sampler.hrl").

setup(Attributes) when is_map(Attributes) ->
    Attributes;
setup(_) ->
    #{}.

description(_) ->
    <<"AttributeSampler">>.

should_sample(_Ctx, _TraceId, _Links, _SpanName, _SpanKind, Attributes, ConfigAttributes) ->
    AttributesSet = sets:from_list(maps:to_list(Attributes)),
    ConfigSet = sets:from_list(maps:to_list(ConfigAttributes)),
    case sets:is_disjoint(AttributesSet, ConfigSet) of
        true -> {?RECORD_AND_SAMPLE, [], []};
        _ -> {?DROP, [], []}
end.
```

</section>
<input type="radio" name="tabs-53" id="tab-53-2" /><label for="tab-53-2">Elixir</label>
<section>

```elixir
defmodule AttributesSampler do
  def setup(attributes) when is_map(attributes) do
    attributes
  end

  def setup(_) do
    %{}
  end

  def description(_) do
    "ExampleSampler"
  end

  def should_sample(_ctx, _trace_id, _links, _span_name, _span_kind, attributes, config_attributes) do
    no_match =
      Enum.into(attributes, %MapSet{})
      |> MapSet.disjoint?(Enum.into(config_attributes, %MapSet{}))

    if no_match, do: {:record_and_sample, [], []}, else: {:drop, [], []}
  end
end
```

</section>
</div>

샘플러 구성으로 전달한 속성과 일치하는 속성이 하나도 없는 스팬을 샘플링한다.

요청 URL이 `/healthcheck`라고 지정하는 속성을 가진 스팬은 샘플링하지 않는 구성 예시:

<div class="otel-tabs">
<input type="radio" name="tabs-54" id="tab-54-1" checked /><label for="tab-54-1">Erlang</label>
<section>

```erlang
{opentelemetry, {sampler, {attributes_sampler, #{'http.target' => <<"/healthcheck">>}}}}
```

</section>
<input type="radio" name="tabs-54" id="tab-54-2" /><label for="tab-54-2">Elixir</label>
<section>

```elixir
config :opentelemetry, sampler: {AttributesSampler, %{"http.target": "/healthcheck"}}
```

</section>
</div>
