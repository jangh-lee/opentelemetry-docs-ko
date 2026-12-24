---
title: 모범 사례
description: 메트릭에 OpenTelemetry .NET을 사용할 때의 모범 사례를 알아본다
---

메트릭에서 OpenTelemetry .NET을 최대한 활용하려면 다음 모범 사례를 따른다.

## 패키지 버전

사용 중인 .NET 런타임 버전과 관계없이 [System.Diagnostics.DiagnosticSource](https://www.nuget.org/packages/System.Diagnostics.DiagnosticSource/) 패키지 최신 안정 버전의 [System.Diagnostics.Metrics](https://learn.microsoft.com/dotnet/api/system.diagnostics.metrics) API를 사용한다.

- OpenTelemetry .NET SDK의 최신 안정 버전을 사용한다면
  `System.Diagnostics.DiagnosticSource` 패키지 버전은 신경 쓰지 않아도 된다.
  패키지 의존성으로 이미 처리되기 때문이다.
- .NET 런타임 팀은 주 버전이 올라가도 `System.Diagnostics.DiagnosticSource`의
  하위 호환성을 엄격하게 유지하므로, 호환성은 문제가 되지
  않는다.
- `System.Diagnostics.Metrics`에 관한 자세한 내용은
  [.NET 공식 문서](https://learn.microsoft.com/dotnet/core/diagnostics/compare-metric-apis#systemdiagnosticsmetrics)를
  참고한다.

<a id="metrics-api"></a>

## 메트릭 API

### 미터

[`System.Diagnostics.Metrics.Meter`](https://learn.microsoft.com/dotnet/api/system.diagnostics.metrics.meter)를 너무 자주 만들지 않는다. `Meter`는 비용이 꽤 크며 애플리케이션 전체에서 재사용하도록 만들어졌다. 대부분의 애플리케이션에서는 static readonly 필드나 의존성 주입을 통한 싱글턴으로 정의할 수 있다.

[`Meter.Name`](https://learn.microsoft.com/dotnet/api/system.diagnostics.metrics.meter.name)에는 점으로 구분한 [UpperCamelCase](https://en.wikipedia.org/wiki/Camel_case)를 사용한다. 많은 경우 정규화된 클래스 이름을 쓰는 것이 좋다. 예를 들면 다음과 같다.

```csharp
static readonly Meter MyMeter = new("MyCompany.MyProduct.MyLibrary", "1.0");
```

### 측정 도구(instrument)

측정 도구 유형을 이해하고 알맞은 것을 고른다.

:::note
.NET 런타임은 [OpenTelemetry 명세](/docs/specs/otel/metrics/api/#instrument)를 기반으로 여러 측정 도구 유형을 제공한다. 올바른 의미와 성능을 보장하려면 유스케이스에 맞는 측정 도구 유형을 고르는 것이 중요하다. 자세한 내용은 보충 지침의 [측정 도구 선택](/docs/specs/otel/metrics/supplementary-guidelines/#instrument-selection) 섹션을 확인한다.
:::

| OpenTelemetry 명세 | .NET 측정 도구 유형 |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| [Asynchronous Counter](/docs/specs/otel/metrics/api/#asynchronous-counter)             | [`ObservableCounter<T>`](https://learn.microsoft.com/dotnet/api/system.diagnostics.metrics.observablecounter-1)             |
| [Asynchronous Gauge](/docs/specs/otel/metrics/api/#asynchronous-gauge)                 | [`ObservableGauge<T>`](https://learn.microsoft.com/dotnet/api/system.diagnostics.metrics.observablegauge-1)                 |
| [Asynchronous UpDownCounter](/docs/specs/otel/metrics/api/#asynchronous-updowncounter) | [`ObservableUpDownCounter<T>`](https://learn.microsoft.com/dotnet/api/system.diagnostics.metrics.observableupdowncounter-1) |
| [Counter](/docs/specs/otel/metrics/api/#counter)                                       | [`Counter<T>`](https://learn.microsoft.com/dotnet/api/system.diagnostics.metrics.counter-1)                                 |
| [Gauge](/docs/specs/otel/metrics/api/#gauge)                                           | [`Gauge<T>`](https://learn.microsoft.com/dotnet/api/system.diagnostics.metrics.gauge-1)                                     |
| [Histogram](/docs/specs/otel/metrics/api/#histogram)                                   | [`Histogram<T>`](https://learn.microsoft.com/dotnet/api/system.diagnostics.metrics.histogram-1)                             |
| [UpDownCounter](/docs/specs/otel/metrics/api/#updowncounter)                           | [`UpDownCounter<T>`](https://learn.microsoft.com/dotnet/api/system.diagnostics.metrics.updowncounter-1)                     |

측정 도구(예: `Counter<T>`)를 너무 자주 만들지 않는다. 측정 도구는 비용이 꽤 크며 애플리케이션 전체에서 재사용하도록 만들어졌다. 대부분의 애플리케이션에서는 static readonly 필드나 의존성 주입을 통한 싱글턴으로 정의할 수 있다.

유효하지 않은 측정 도구 이름을 사용하지 않는다.

:::note
OpenTelemetry는 유효하지 않은 이름을 사용하는 측정 도구의 메트릭을 수집하지 않는다. 유효한 구문은 [OpenTelemetry 명세](/docs/specs/otel/metrics/api/#instrument-name-syntax)를 참고한다.
:::

측정값을 보고할 때 태그 순서를 바꾸지 않는다. 예를 들면 다음과 같다.

:::caution
아래 코드의 마지막 줄은 태그 순서가 일치하지 않아 성능이 나쁘다.
:::

```csharp
counter.Add(2, new("name", "apple"), new("color", "red"));
counter.Add(3, new("name", "lime"), new("color", "green"));
counter.Add(5, new("name", "lemon"), new("color", "yellow"));
counter.Add(8, new("color", "yellow"), new("name", "lemon")); // bad perf
```

최상의 성능을 내려면 TagList를 적절히 사용한다. 측정 도구 API에 태그를 전달하는 방법은 두 가지다.

- 측정 도구 API에 태그를 직접 전달한다.

  ```csharp
  counter.Add(100, new("Key1", "Value1"), new("Key2", "Value2"));
  ```

- [`TagList`](https://learn.microsoft.com/dotnet/api/system.diagnostics.taglist)를
  사용한다.

  ```csharp
  var tags = new TagList
  {
      { "DimName1", "DimValue1" },
      { "DimName2", "DimValue2" },
      { "DimName3", "DimValue3" },
      { "DimName4", "DimValue4" },
  };

  counter.Add(100, tags);
  ```

일반적인 규칙은 다음과 같다.

- 태그 3개 이하로 측정값을 보고할 때는 측정 도구 API에 태그를 직접
  전달한다.
- 태그 4개에서 8개(포함)로 측정값을 보고할 때, GC 부담을 피하는 것이 주된
  성능 목표라면
  [`TagList`](https://learn.microsoft.com/dotnet/api/system.diagnostics.taglist?#remarks)를
  사용해 힙 할당을 피한다. 메모리 할당 최적화보다 CPU 사용량 감소(예: 지연
  시간 감소, 배터리 절약 등)를 더 중요하게 여기는 고성능 코드라면, 프로파일러와
  스트레스 테스트로 어느 방식이 더 나은지 판단한다.
- 태그 8개를 초과해 측정값을 보고할 때는 두 방식의 CPU 성능과 힙 할당이 매우
  비슷하다. 가독성과 유지보수성이 더 좋은 `TagList`를
  권장한다.

:::note
태그 8개를 초과해 측정값을 보고하면 API가 핫 코드 경로에서 메모리를 할당한다. 태그 수는 8개 이하로 유지하도록 노력해야 한다(SHOULD). 이를 초과한다면, [여기](#metrics-enrichment)에 설명한 것처럼 일부 태그를 Resource로 정의할 수 있는지 확인한다.
:::

## MeterProvider 관리

`MeterProvider` 인스턴스를 너무 자주 만들지 않는다. `MeterProvider`는 비용이 꽤 크며 애플리케이션 전체에서 재사용하도록 만들어졌다. 대부분의 애플리케이션에서는 프로세스당 `MeterProvider` 인스턴스 하나면 충분하다. 예를 들면 다음과 같다.

```mermaid
graph LR

subgraph Meter A
  InstrumentX
end

subgraph Meter B
  InstrumentY
  InstrumentZ
end

subgraph Meter Provider 2
  MetricReader2
  MetricExporter2
  MetricReader3
  MetricExporter3
end

subgraph Meter Provider 1
  MetricReader1
  MetricExporter1
end

InstrumentX --> | Measurements | MetricReader1
InstrumentY --> | Measurements | MetricReader1 --> MetricExporter1
InstrumentZ --> | Measurements | MetricReader2 --> MetricExporter2
InstrumentZ --> | Measurements | MetricReader3 --> MetricExporter3
```

`MeterProvider` 인스턴스를 직접 만들었다면 라이프사이클을 관리한다.

일반적인 규칙은 다음과 같다.

- [의존성 주입(DI)](https://learn.microsoft.com/dotnet/core/extensions/dependency-injection)을
  사용하는 애플리케이션(예: [ASP.NET Core](https://learn.microsoft.com/aspnet/core),
  [.NET Worker](https://learn.microsoft.com/dotnet/core/extensions/workers))을
  만든다면, 대부분의 경우 `MeterProvider` 인스턴스를 생성하고 라이프사이클은
  DI가 관리하게 해야 한다. 자세한 내용은
  [OpenTelemetry .NET 메트릭 5분 시작하기 - ASP.NET Core 애플리케이션](/docs/languages/dotnet/metrics/getting-started-aspnetcore/)
  튜토리얼을 참고한다.
- DI 없이 애플리케이션을 만든다면 `MeterProvider` 인스턴스를 생성하고
  라이프사이클을 명시적으로 관리한다. 자세한 내용은
  [OpenTelemetry .NET 메트릭 5분 시작하기 - 콘솔 애플리케이션](/docs/languages/dotnet/metrics/getting-started-console/)
  튜토리얼을 참고한다.
- 애플리케이션이 끝나기 전에 `MeterProvider` 인스턴스를 해제(dispose)하지
  않으면, 제대로 플러시되지 않아 메트릭이 유실될 수 있다.
- `MeterProvider` 인스턴스를 너무 일찍 해제하면 이후의 측정값은 수집되지
  않는다.

## 메모리 관리

OpenTelemetry에서 [측정값](/docs/specs/otel/metrics/api/#measurement)은 메트릭 API로 보고한다. SDK는 좋은 성능과 효율을 얻기 위해 특정 알고리즘과 메모리 관리 전략으로 메트릭을 [집계](/docs/specs/otel/metrics/sdk/#aggregation)한다. OpenTelemetry .NET이 메트릭 집계 로직을 구현할 때 따르는 규칙은 다음과 같다.

1. [**사전 집계**](#pre-aggregation): 집계는 SDK 안에서 이루어진다.
2. [**카디널리티 한도**](#cardinality-limits): 집계 로직은
   [카디널리티 한도](/docs/specs/otel/metrics/sdk/#cardinality-limits)를
   지키므로, 카디널리티가 폭증해도 SDK가 메모리를 무한정 사용하지
   않는다.
3. [**메모리 사전 할당**](#memory-preallocation): 집계 로직이 사용하는 메모리는
   SDK 초기화 중에 할당되므로, SDK는 실행 중에 메모리를 할당할 필요가 없다.
   핫 코드 경로에서 가비지 컬렉션이 일어나지 않게 하기
   위해서다.

<a id="example"></a>

### 예시

다음 예시를 살펴보자.

- 시간 범위 (T0, T1] 동안:
  - value = 1, name = `apple`, color = `red`
  - value = 2, name = `lemon`, color = `yellow`
- 시간 범위 (T1, T2] 동안:
  - 들어온 과일이 없다
- 시간 범위 (T2, T3] 동안:
  - value = 5, name = `apple`, color = `red`
  - value = 2, name = `apple`, color = `green`
  - value = 4, name = `lemon`, color = `yellow`
  - value = 2, name = `lemon`, color = `yellow`
  - value = 1, name = `lemon`, color = `yellow`
  - value = 3, name = `lemon`, color = `yellow`

[누적 집계 시간성](/docs/specs/otel/metrics/data-model/#temporality)으로 메트릭을 집계해 내보내면 다음과 같다.

- (T0, T1]
  - attributes: {name = `apple`, color = `red`}, count: `1`
  - attributes: {verb = `lemon`, color = `yellow`}, count: `2`
- (T0, T2]
  - attributes: {name = `apple`, color = `red`}, count: `1`
  - attributes: {verb = `lemon`, color = `yellow`}, count: `2`
- (T0, T3]
  - attributes: {name = `apple`, color = `red`}, count: `6`
  - attributes: {name = `apple`, color = `green`}, count: `2`
  - attributes: {verb = `lemon`, color = `yellow`}, count: `12`

:::note[누적 시간성을 사용하는 동기 측정 도구의 경우]
한 번이라도 기록된 모든 속성 집합은 새 측정값이 보고되지 않아도 수집 주기마다 계속 내보낸다(위의 `(T0, T2]` 구간 참고). **관찰 가능(비동기) 측정 도구**(예: `ObservableGauge`, `ObservableCounter`)는 동작이 다르다. 현재 수집 주기에 콜백이 보고한 속성 집합만 내보낸다. 콜백이 특정 속성 집합의 보고를 멈추면 이후 내보내기에서 빠진다. 즉 콜백의 상태 관리는 사용자 책임이다. 시계열 내보내기를 멈추려면 보고를 멈추면 된다.
:::

[델타 집계 시간성](/docs/specs/otel/metrics/data-model/#temporality)으로 메트릭을 집계해 내보내면 다음과 같다.

- (T0, T1]
  - attributes: {name = `apple`, color = `red`}, count: `1`
  - attributes: {verb = `lemon`, color = `yellow`}, count: `2`
- (T1, T2]
  - 받은 측정값이 없으므로 아무것도 없다
- (T2, T3]
  - attributes: {name = `apple`, color = `red`}, count: `5`
  - attributes: {name = `apple`, color = `green`}, count: `2`
  - attributes: {verb = `lemon`, color = `yellow`}, count: `10`

<a id="pre-aggregation"></a>

### 사전 집계

[과일 예시](#example)에서 `(T2, T3]` 동안 보고된 측정값은 6개다. SDK는 개별 측정 이벤트를 모두 내보내는 대신 집계해 요약된 결과만 내보낸다. 다음 다이어그램에서 보는 이 방식을 사전 집계라고 한다.

```mermaid
graph LR

subgraph SDK
  Instrument --> | Measurements | Pre-Aggregation[Pre-Aggregation]
end

subgraph Collector
  Aggregation
end

Pre-Aggregation --> | Metrics | Aggregation
```

사전 집계에는 여러 이점이 있다.

1. 계산량은 같지만 사전 집계를 사용하면 전송하는 데이터 양을 크게 줄일 수
   있어 전체 효율이 높아진다.
2. 사전 집계를 사용하면 SDK 초기화 중에
   [카디널리티 한도](#cardinality-limits)를 적용할 수 있다.
   [메모리 사전 할당](#memory-preallocation)과 함께 쓰면 메트릭 데이터 수집
   동작을 더 예측하기 쉬워진다(예: 서비스 거부 공격을 받는 서버도 대량의 측정
   이벤트로 옵저버빌리티 시스템을 넘치게 하지 않고 일정한 양의 메트릭 데이터를
   생성한다).

다음 다이어그램처럼 사전 집계 대신 원시 측정 이벤트를 내보내고 싶은 경우도 있다. OpenTelemetry는 현재 이 시나리오를 지원하지 않는다. 관심이 있다면 이 [기능 요청](https://github.com/open-telemetry/opentelemetry-specification/issues/617)에 답글을 달아 논의에 참여한다.

```mermaid
graph LR

subgraph SDK
  Instrument
end

subgraph Collector
  Aggregation
end

Instrument --> | Measurements | Aggregation
```

<a id="cardinality-limits"></a>

### 카디널리티 한도

속성의 고유한 조합 수를 카디널리티라고 한다. [과일 예시](#example)에서 이름은 apple/lemon만, 색상은 red/yellow/green만 가능하다는 것을 안다면 카디널리티는 6이라고 할 수 있다. 사과와 레몬이 아무리 많아도 다음 표로 이름과 색상별 과일 총수를 항상 요약할 수 있다.

| Name | Color | Count |
| ----- | ------ | ----- |
| apple | red    | 6     |
| apple | yellow | 0     |
| apple | green  | 2     |
| lemon | red    | 0     |
| lemon | yellow | 12    |
| lemon | green  | 0     |

다시 말해 트래픽 패턴과 관계없이 이 메트릭을 수집하고 전송하는 데 필요한 저장 공간과 네트워크 양을 알 수 있다.

실제 애플리케이션에서는 카디널리티가 매우 높을 수 있다. 장시간 실행되는 서비스에서 속성 7개로 메트릭을 수집하고 각 속성이 30가지 값을 가질 수 있다고 해보자. 결국 21,870,000,000개 조합 전체를 기억해야 할 수도 있다! 이 카디널리티 폭증은 메트릭 분야에서 잘 알려진 난제다. 예를 들어 옵저버빌리티 시스템에서 예상 밖의 높은 비용을 발생시키거나, 해커가 서비스 거부 공격에 악용할 수도 있다.

[카디널리티 한도](/docs/specs/otel/metrics/sdk/#cardinality-limits)는 과도한 카디널리티가 발생해도, 그것이 악의적 공격 때문이든 개발자가 코드를 작성하다 실수한 것이든, 메트릭 수집 시스템이 예측 가능하고 안정적으로 동작하게 하는 스로틀링 메커니즘이다.

OpenTelemetry의 기본 카디널리티 한도는 메트릭당 `2000`이다. 이 한도는 [View API](/docs/specs/otel/metrics/sdk/#view)와 `MetricStreamConfiguration.CardinalityLimit` 설정으로 개별 메트릭 수준에서 구성할 수 있다.

`1.10.0`부터는 메트릭이 카디널리티 한도에 도달하면, 독립적으로 집계할 수 없는 새 측정값은 [오버플로 속성](/docs/specs/otel/metrics/sdk/#overflow-attribute)을 사용해 자동으로 집계된다.

:::note
SDK `1.6.0` - `1.9.0` 버전에서 오버플로 속성은 환경 변수 `OTEL_DOTNET_EXPERIMENTAL_METRICS_EMIT_OVERFLOW_ATTRIBUTE=true`를 설정해 활성화하는 실험적 기능이었다.
:::

`1.10.0`부터 [델타 집계 시간성](/docs/specs/otel/metrics/data-model/#temporality)을 사용하면 SDK가 사용하지 않는 메트릭 포인트를 회수하므로 더 작은 카디널리티 한도를 선택할 수 있다.

:::note
SDK `1.7.0` - `1.9.0` 버전에서 메트릭 포인트 회수는 환경 변수 `OTEL_DOTNET_EXPERIMENTAL_METRICS_RECLAIM_UNUSED_METRIC_POINTS=true`를 설정해 활성화하는 실험적 기능이었다.
:::

<a id="memory-preallocation"></a>

### 메모리 사전 할당

OpenTelemetry .NET SDK는 핫 코드 경로에서 메모리를 할당하지 않는 것을 목표로 한다. 여기에 [메트릭 API의 올바른 사용](#metrics-api)을 더하면 핫 코드 경로에서 힙 할당을 피할 수 있다.

핫 코드 경로의 메모리 할당을 측정해야 하며, 메트릭 API와 SDK를 사용할 때는 되도록 힙 할당이 전혀 없게 해야 한다. 특히 메트릭으로 애플리케이션 성능을 측정할 때 그렇다(예: 보통 10밀리초 걸리는 작업을 측정하면서 [가비지 컬렉션](https://learn.microsoft.com/dotnet/standard/garbage-collection/)에 2초를 쓰고 싶지는 않을 것이다).

<a id="metrics-correlation"></a>

## 메트릭 상관관계

:::caution[**메트릭에서 `TraceId`와 `SpanId`를 속성으로 사용하지 않는다.**]
트레이스 컨텍스트(`TraceId`, `SpanId`)를 메트릭 속성에 포함하면 메트릭과 트레이스를 직관적으로 연관 지을 수 있을 것처럼 보이지만, 이 방식은 효과가 없고 메트릭을 사실상 쓸 수 없게 만들 수 있다. 트레이스 컨텍스트를 속성에 포함하면 고유한 트레이스 컨텍스트마다 새 속성 조합이 생기므로 카디널리티 폭증이 일어난다. 그러면 메트릭이 [카디널리티 한도](#cardinality-limits)에 금세 도달해 측정값이 오버플로 버킷에 합쳐지고, 얻으려던 상관관계 정보가 사라진다.
:::

:::tip[**이그젬플러로 메트릭과 트레이스를 연관 짓는다.**]
[이그젬플러(exemplar)](/docs/specs/otel/metrics/sdk/#exemplar)는 특정 측정값을 샘플링하고 트레이스 컨텍스트를 첨부해 메트릭과 [트레이스](/docs/languages/dotnet/traces/)를 연관 짓는 메커니즘이다. 이 방식은 메트릭 카디널리티를 유지하면서 일부 측정값에 대해 트레이스 상관관계를 제공한다. 자세한 내용은 [이그젬플러](/docs/languages/dotnet/metrics/exemplars/) 튜토리얼을 확인한다.
:::

<a id="metrics-enrichment"></a>

## 메트릭 보강

수집한 메트릭은 보통 [시계열 데이터베이스](https://en.wikipedia.org/wiki/Time_series_database)에 저장된다. 저장과 소비 관점에서 메트릭은 다차원일 수 있다. [과일 예시](#example)에는 "name"과 "color" 두 차원이 있다. 기본 시나리오에서는 [메트릭 API](#metrics-api)를 호출할 때 모든 차원을 보고할 수 있지만, 덜 단순한 시나리오에서는 차원이 다음과 같은 여러 출처에서 올 수 있다.

- [메트릭 API](#metrics-api)로 보고하는
  [측정값](/docs/specs/otel/metrics/api/#measurement).
- 측정 도구를 만들 때 제공하는 추가 태그. 예:
  [`Meter.CreateCounter<T>(name, unit, description, tags)`](https://learn.microsoft.com/dotnet/api/system.diagnostics.metrics.meter.createcounter)
  오버로드.
- 미터를 만들 때 제공하는 추가 태그. 예:
  [`Meter(name, version, tags, scope)`](https://learn.microsoft.com/dotnet/api/system.diagnostics.metrics.meter.-ctor)
  오버로드.
- `MeterProvider` 수준에서 구성한
  [리소스](/docs/specs/otel/resource/sdk/).
- 익스포터나 컬렉터가 제공하는 추가 속성. 예: 프로메테우스의
  [job과 instance](https://prometheus.io/docs/concepts/jobs_instances/).

:::note
[OpenTelemetry 명세](/docs/specs/otel/metrics/api/#instrument)에서 지원하지 않으므로, 측정 도구 수준의 태그는 OpenTelemetry .NET에 아직 구현되지 않았다.
:::

일반적인 규칙은 다음과 같다.

- 차원이 프로세스 수명 동안 고정된 값이라면(예: 머신 이름, 데이터
  센터):
  - 모든 메트릭에 적용되는 차원이면 Resource로 정의한다. 가능하다면 컬렉터가
    이 차원을 추가하게 하는 것이 더 좋다(예: 같은 데이터 센터에서 실행되는
    컬렉터는 각 서비스 인스턴스가 데이터 센터 이름을 보고하는 것에 의존하거나
    이를 신뢰하지 않고도 데이터 센터 이름을 알 수
    있어야 한다).
  - 일부 메트릭에만 적용되는 차원이면(예: 클라이언트 라이브러리 버전) 미터
    수준 태그로 정의한다.
- 차원 값이 동적이면
  [메트릭 API](#metrics-api)로 보고한다.

:::note
측정값에 차원을 동적으로 추가하거나 제거할 수 있는 `MeasurementProcessor`라는 새 개념을 추가하자는 논의가 있었다. 이 아이디어는 복잡성과 성능 영향 때문에 지지를 얻지 못했다. 자세한 배경은 이 [풀 리퀘스트](https://github.com/open-telemetry/opentelemetry-specification/pull/1938)를 참고한다.
:::

## 메트릭이 누락되는 흔한 원인

- 측정 도구를 만드는 데 사용한 `Meter`를 `MeterProvider`에 추가하지 않았다.
  필요한 메트릭을 처리하려면 `AddMeter` 메서드를 사용한다.
