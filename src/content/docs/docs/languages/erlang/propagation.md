---
title: 전파
---

컨텍스트 전파를 사용하면 [시그널](/docs/concepts/signals/)이 어디에서 생성되었는지와 관계없이 서로 연관 지을 수 있다. 컨텍스트 전파는 트레이싱에만 국한되지 않지만, 이를 통해 [트레이스](/docs/concepts/signals/traces/)는 프로세스와 네트워크 경계를 넘어 임의로 분산된 서비스 전반에 걸쳐 시스템의 인과 정보를 구축할 수 있다.

대부분의 유스케이스에서는 OpenTelemetry를 네이티브로 지원하는 라이브러리나 [계측 라이브러리](/docs/languages/erlang/libraries/)가 서비스 간 트레이스 컨텍스트를 자동으로 전파한다. 컨텍스트를 수동으로 전파해야 하는 경우는 드물다.

자세한 내용은 [컨텍스트 전파](/docs/concepts/context-propagation/)를 참고한다.

## 자동 컨텍스트 전파

분산 트레이스는 단일 서비스를 넘어 확장되므로, 스팬 간의 부모-자식 관계를 만들려면 일부 컨텍스트를 서비스 간에 전파해야 한다. 이를 위해서는 트레이스의 식별자를 원격 프로세스로 보내는 메커니즘인 서비스 간 [_컨텍스트 전파_](/docs/specs/otel/overview/#context-propagation)가 필요하다.

[Phoenix](https://github.com/open-telemetry/opentelemetry-erlang-contrib/tree/main/instrumentation/opentelemetry_phoenix), [Cowboy](https://github.com/open-telemetry/opentelemetry-erlang-contrib/tree/main/instrumentation/opentelemetry_cowboy), [Elli](https://github.com/open-telemetry/opentelemetry-erlang-contrib/tree/main/instrumentation/opentelemetry_elli) 같은 HTTP 프레임워크와 서버, [Tesla](https://github.com/open-telemetry/opentelemetry-erlang-contrib/tree/main/instrumentation/opentelemetry_tesla) 같은 클라이언트의 계측 라이브러리는 전역으로 등록된 전파자(propagator)를 사용해 컨텍스트를 자동으로 주입하거나 추출한다. 기본 전역 전파자는 W3C [Trace Context](https://w3c.github.io/trace-context/)와 [Baggage](https://www.w3.org/TR/baggage/) 형식이다.

OTP 애플리케이션 환경 변수 `text_map_propagators`로 전역 전파자를 구성할 수 있다.

<div class="otel-tabs">
<input type="radio" name="tabs-47" id="tab-47-1" checked /><label for="tab-47-1">Erlang</label>
<section>

```erlang
%% sys.config
...
{text_map_propagators, [baggage,
                        trace_context]},
...
```

</section>
<input type="radio" name="tabs-47" id="tab-47-2" /><label for="tab-47-2">Elixir</label>
<section>

```elixir
## runtime.exs
...
text_map_propagators: [:baggage, :trace_context],
...
```

</section>
</div>

환경 변수 `OTEL_PROPAGATORS`로 쉼표로 구분한 목록을 전달할 수도 있다. 두 구성 방식 모두 `trace_context`, `baggage`, [`b3`](https://github.com/openzipkin/b3-propagation), `b3multi` 값을 받는다.

<a id="manual-context-propagation"></a>

## 수동 컨텍스트 전파

컨텍스트를 수동으로 주입하거나 추출하려면 `otel_propagator_text_map` 모듈을 사용한다.

<div class="otel-tabs">
<input type="radio" name="tabs-48" id="tab-48-1" checked /><label for="tab-48-1">Erlang</label>
<section>

```erlang
%% uses the context from the process dictionary to add to an empty list of headers
Headers = otel_propagator_text_map:inject([]),

%% creates a context in the process dictionary from Headers
otel_propagator_text_map:extract(Headers),
```

</section>
<input type="radio" name="tabs-48" id="tab-48-2" /><label for="tab-48-2">Elixir</label>
<section>

```elixir
# 프로세스 딕셔너리의 컨텍스트를 사용해 빈 헤더 목록에 추가한다
headers = :otel_propagator_text_map.inject([])

# 헤더에서 프로세스 딕셔너리에 컨텍스트를 만든다
:otel_propagator_text_map.extract(headers)
```

</section>
</div>

`otel_propagator_text_map:inject/1`과 `otel_propagator_text_map:extract/1`은 전역으로 등록된 전파자를 사용한다. 특정 전파자를 사용하려면 호출할 전파자 모듈 이름을 첫 번째 인수로 전달해 `otel_propagator_text_map:inject/2`와 `otel_propagator_text_map:extract/2`를 사용할 수 있다.

## 다음 단계

전파에 관한 자세한 내용은 [Propagators API 명세](/docs/specs/otel/context/api-propagators/)를 참고한다.
