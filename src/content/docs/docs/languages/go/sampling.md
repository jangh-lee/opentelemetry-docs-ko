---
title: 샘플링
---

[샘플링](/docs/concepts/sampling/)은 시스템이 생성하는 스팬의 양을 제한하는 과정이다. 어떤 샘플러를 사용할지는 구체적인 요구에 따라 다르지만, 일반적으로는 트레이스 시작 시점에 결정하고 그 샘플링 결정이 다른 서비스로 전파되게 해야 한다.

[`Sampler`][]는 다음과 같이 [`WithSampler`](https://pkg.go.dev/go.opentelemetry.io/otel/sdk/trace#WithSampler) 옵션으로 트레이서 프로바이더에 설정할 수 있다.

```go
provider := trace.NewTracerProvider(
    trace.WithSampler(trace.AlwaysSample()),
)
```

[`AlwaysSample`](https://pkg.go.dev/go.opentelemetry.io/otel/sdk/trace#AlwaysSample)과 [`NeverSample`](https://pkg.go.dev/go.opentelemetry.io/otel/sdk/trace#NeverSample)은 이름 그대로의 값이다. `AlwaysSample`은 모든 스팬을 샘플링하고, `NeverSample`은 어떤 스팬도 샘플링하지 않는다. 처음 시작할 때나 개발 환경에서는 `AlwaysSample`을 사용한다.

다른 샘플러는 다음과 같다.

- [`TraceIDRatioBased`](https://pkg.go.dev/go.opentelemetry.io/otel/sdk/trace#TraceIDRatioBased):
  샘플러에 지정한 비율에 따라 스팬의 일부를 샘플링한다. .5를 설정하면 전체
  스팬의 절반이 샘플링된다.
- [`ParentBased`](https://pkg.go.dev/go.opentelemetry.io/otel/sdk/trace#ParentBased):
  스팬의 부모에 따라 다르게 동작하는 샘플러 데코레이터다. 스팬에 부모가 없으면
  데코레이트한 샘플러로 샘플링을 결정한다. 기본적으로 `ParentBased`는 부모가
  샘플링된 스팬을 샘플링하고, 부모가 샘플링되지 않은 스팬은 샘플링하지 않는다.

기본적으로 트레이서 프로바이더는 `AlwaysSample` 샘플러를 가진 `ParentBased` 샘플러를 사용한다.

운영 환경에서는 `TraceIDRatioBased` 샘플러를 가진 `ParentBased` 샘플러 사용을 검토한다.

## 사용자 정의 샘플러

내장 샘플러가 요구에 맞지 않으면 [`Sampler`][] 인터페이스를 구현해 사용자 정의 샘플러를 만들 수 있다. 사용자 정의 샘플러는 두 메서드를 구현해야 한다.

- `ShouldSample(parameters SamplingParameters) SamplingResult`: 전달받은
  파라미터를 바탕으로 샘플링을 결정한다.
- `Description() string`: 샘플러에 대한 설명을 반환한다.

:::note[부모 tracestate 보존]
`ShouldSample`에서는 `SamplingResult`에 부모의 tracestate를 _반드시_ 보존해야 한다. 그러지 않으면 벤더별 또는 애플리케이션별 트레이스 데이터를 전달하는 데 tracestate에 의존하는 분산 시스템에서 컨텍스트 전파가 깨진다.

부모 스팬 컨텍스트에서 tracestate를 추출한다.

```go
psc := trace.SpanContextFromContext(parameters.ParentContext)
```

`SamplingResult`를 만들 때 `psc.TraceState()`를 그대로 전달한다.
:::

### 예시

다음 예시는 tracestate를 올바르게 보존하면서 속성 값을 기준으로 스팬을 샘플링하는 사용자 정의 샘플러를 보여준다.

```go
package sampler

import (
    sdktrace "go.opentelemetry.io/otel/sdk/trace"
    "go.opentelemetry.io/otel/trace"
)

// AttributeBasedSampler는 속성 값을 기준으로 스팬을 샘플링한다.
// "high.priority" 속성이 true인 스팬은 항상 샘플링한다.
type AttributeBasedSampler struct {
    fallback sdktrace.Sampler
}

// NewAttributeBasedSampler는 새 AttributeBasedSampler를 만든다.
func NewAttributeBasedSampler(fallback sdktrace.Sampler) *AttributeBasedSampler {
    return &AttributeBasedSampler{fallback: fallback}
}

func (s *AttributeBasedSampler) ShouldSample(p sdktrace.SamplingParameters) sdktrace.SamplingResult {
    // tracestate를 얻기 위해 항상 부모 스팬 컨텍스트를 추출한다.
    psc := trace.SpanContextFromContext(p.ParentContext)

    // 높은 우선순위를 나타내는 속성이 있는지 확인한다.
    for _, attr := range p.Attributes {
        if attr.Key == "high.priority" && attr.Value.AsBool() {
            return sdktrace.SamplingResult{
                Decision:   sdktrace.RecordAndSample,
                Attributes: p.Attributes,
                // 중요: 부모의 tracestate를 보존한다
                Tracestate: psc.TraceState(),
            }
        }
    }

    // 그 밖의 스팬에는 기본 샘플러를 사용한다.
    result := s.fallback.ShouldSample(p)

    // 대체 샘플러를 사용할 때도 tracestate가 보존되게 한다.
    // 내장 샘플러는 이미 처리하지만 확인하는 것이 좋다.
    return sdktrace.SamplingResult{
        Decision:   result.Decision,
        Attributes: result.Attributes,
        Tracestate: psc.TraceState(),
    }
}

func (s *AttributeBasedSampler) Description() string {
    return "AttributeBasedSampler"
}
```

### 사용자 정의 샘플러 사용하기

사용자 정의 샘플러는 트레이서 프로바이더와 함께 사용할 수 있다.

```go
sampler := NewAttributeBasedSampler(sdktrace.TraceIDRatioBased(0.1))

provider := sdktrace.NewTracerProvider(
    sdktrace.WithSampler(sampler),
)
```

`ParentBased` 샘플러와 조합할 수도 있다.

```go
provider := sdktrace.NewTracerProvider(
    sdktrace.WithSampler(
        sdktrace.ParentBased(
            NewAttributeBasedSampler(sdktrace.TraceIDRatioBased(0.1)),
        ),
    ),
)
```

### 추가 고려 사항

사용자 정의 샘플러를 구현할 때는 다음 사항에 유의한다.

1. **부모 샘플링 결정 무시**: 부모의 샘플링 결정을 따르려면 샘플러를
   `ParentBased`로 감싸거나 `psc.IsSampled()`를 직접
   확인한다.

2. **ShouldSample의 무거운 계산**: `ShouldSample` 함수는 스팬을 생성할 때마다
   동기적으로 호출된다. 성능에 영향을 줄 수 있는 네트워크 호출이나 복잡한 계산
   같은 비용이 큰 작업은 피한다.
