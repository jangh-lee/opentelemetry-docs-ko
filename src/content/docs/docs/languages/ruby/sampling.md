---
title: 샘플링
---

[샘플링](/docs/concepts/sampling/)은 시스템이 생성하는 트레이스의 양을 제한하는 과정이다. Ruby SDK는 여러 [헤드 샘플러](/docs/concepts/sampling/#head-sampling)를 제공한다.

## 기본 동작

기본적으로 모든 스팬이 샘플링되므로 트레이스의 100%가 샘플링된다. 데이터 양을 관리할 필요가 없다면 샘플러를 설정하지 않아도 된다.

구체적으로 기본 샘플러는 [ParentBased](https://www.rubydoc.info/gems/opentelemetry-sdk/OpenTelemetry/SDK/Trace/Samplers/ParentBased)와 [ALWAYS_ON](https://www.rubydoc.info/gems/opentelemetry-sdk/OpenTelemetry/SDK/Trace/Samplers)을 조합한 것으로, 트레이스의 루트 스팬은 항상 샘플링하고 모든 자식 스팬은 부모의 샘플링 플래그에 따라 샘플링 결정을 내리게 한다. 따라서 기본적으로 트레이스의 모든 스팬이 샘플링된다.

## TraceIDRatioBased 샘플러

가장 흔히 쓰는 헤드 샘플러는 [TraceIdRatioBased](https://www.rubydoc.info/gems/opentelemetry-sdk/OpenTelemetry/SDK/Trace/Samplers/TraceIdRatioBased) 샘플러다. 이 샘플러는 파라미터로 전달한 비율만큼의 트레이스를 결정론적으로 샘플링한다.

### 환경 변수

환경 변수로 `TraceIdRatioBased` 샘플러를 구성할 수 있다.

```shell
export OTEL_TRACES_SAMPLER="traceidratio"
export OTEL_TRACES_SAMPLER_ARG="0.1"
```

이렇게 하면 SDK는 트레이스의 10%만 내보내도록 스팬을 샘플링한다.

### 코드에서 구성

코드에서 `TraceIdRatioBased` 샘플러를 구성할 수도 있지만 권장하지 않는다. 그렇게 하려면 올바른 구성 옵션을 모두 갖춘 트레이서 프로바이더를 직접 설정해야 하는데, `OpenTelemetry::SDK.configure`를 사용하는 것에 비해 제대로 하기 어렵다.

## 사용자 정의 샘플러

스팬의 이름, 속성 또는 다른 식별 기준에 따라 결정을 내리는 사용자 정의 [Sampler](https://www.rubydoc.info/gems/opentelemetry-sdk/OpenTelemetry/SDK/Trace/Samplers)를 만들 수 있다. 샘플러는 샘플링 결정에 필요한 정보가 스팬 시작 시점에 있을 때 적합하다. 결정에 필요한 정보가 스팬이 끝날 때까지 없다면 [Span Processor](https://www.rubydoc.info/gems/opentelemetry-sdk/OpenTelemetry/SDK/Trace/SpanProcessor) 사용을 고려한다.

아래는 `db.statement` 값이 `;`인 스팬을 모두 제외하는 사용자 정의 Sampler 클래스의 예시다.

이 쿼리는 Active Record와 PostgreSQL(`pg` gem)을 함께 사용하는 애플리케이션에서 흔히 나타난다. Active Record는 2초마다 활성 데이터베이스 연결을 확인하는데, 이때 `pg`에서 문(statement)이 `;`뿐인 쿼리를 실행한다. 이 때문에 원치 않는 스팬이 많이 생길 수 있다.

스팬이 이 기준에 맞으면 버린다. 맞지 않으면 샘플링 결정을 위임 샘플러에 맡긴다. 이 예시의 위임 샘플러는 `TraceIdRatioBased` 샘플러다.

```ruby
class CustomSampler
  def initialize(delegate)
    @delegate = delegate
  end

  def should_sample?(trace_id:, parent_context:, links:, name:, kind:, attributes:)
    if attributes && attributes["db.statement"] == ";"
      OpenTelemetry::SDK::Trace::Samplers::Result.new(
        decision: OpenTelemetry::SDK::Trace::Samplers::Decision::DROP,
        tracestate: OpenTelemetry::Trace.current_span(parent_context).context.tracestate
      )
    else
      @delegate.should_sample?(trace_id: trace_id, parent_context: parent_context,
        links: links, name: name, kind: kind, attributes: attributes)
    end
  end

  def description
    "CustomSampler{#{@delegate.description}}"
  end
end

# 그런 다음 OpenTelemetry::SDK.configure를 호출한 뒤에 샘플러를
# 기본 트레이서 프로바이더에 지정할 수 있다.

OpenTelemetry.tracer_provider.sampler = CustomSampler.new(
  OpenTelemetry::SDK::Trace::Samplers.trace_id_ratio_based(0.5))
```
