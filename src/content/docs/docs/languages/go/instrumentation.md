---
title: 계측
description: OpenTelemetry Go 수동 계측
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

## 트레이스

### 트레이서 얻기

스팬을 만들려면 먼저 트레이서를 얻거나 초기화해야 한다.

알맞은 패키지가 설치되어 있는지 확인한다.

```sh
go get go.opentelemetry.io/otel \
  go.opentelemetry.io/otel/exporters/stdout/stdouttrace \
  go.opentelemetry.io/otel/sdk \
  go.opentelemetry.io/otel/trace
```

그런 다음 익스포터, 리소스, 트레이서 프로바이더를 초기화하고 마지막으로 트레이서를 초기화한다.

```go
package main

import (
	"context"
	"log"

	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/exporters/stdout/stdouttrace"
	"go.opentelemetry.io/otel/sdk/resource"
	sdktrace "go.opentelemetry.io/otel/sdk/trace"
	semconv "go.opentelemetry.io/otel/semconv/v1.45.0"
	"go.opentelemetry.io/otel/trace"
)

var tracer trace.Tracer

func newTracerProvider(exp sdktrace.SpanExporter) *sdktrace.TracerProvider {
 // 기본 SDK 리소스와 필수 서비스 이름이 설정되게 한다.
	r, err := resource.Merge(
		resource.Default(),
		resource.NewWithAttributes(
			semconv.SchemaURL,
			semconv.ServiceName("ExampleService"),
		),
	)

	if err != nil {
		panic(err)
	}

	return sdktrace.NewTracerProvider(
		sdktrace.WithBatcher(exp),
		sdktrace.WithResource(r),
	)
}

func main() {
	ctx := context.Background()

	exp, err := stdouttrace.New()
	if err != nil {
		log.Fatalf("failed to initialize exporter: %v", err)
	}

 // 배치 스팬 프로세서와 지정한 익스포터로 새 트레이서 프로바이더를 만든다.
	tp := newTracerProvider(exp)

 // 누수가 없도록 종료를 올바르게 처리한다.
	defer func() { _ = tp.Shutdown(ctx) }()

	otel.SetTracerProvider(tp)

 // 마지막으로 이 패키지에서 사용할 트레이서를 설정한다.
	tracer = tp.Tracer("example.io/package/name")
}
```

이제 `tracer`에 접근해 코드를 수동으로 계측할 수 있다.

:::caution
[OBI](/docs/zero-code/obi/)처럼 eBPF 기반 [Go 제로 코드 계측](/docs/zero-code/go/)과 함께 수동 스팬을 추가한다면, 전역 트레이서 프로바이더를 설정하지 않는다. 자세한 내용은 [Auto SDK](/docs/zero-code/go/autosdk/) 문서를 참고한다.
:::

### 스팬 만들기

스팬은 트레이서가 만든다. 초기화한 트레이서가 없다면 먼저 초기화해야 한다.

트레이서로 스팬을 만들려면 `context.Context` 인스턴스에 대한 핸들도 필요하다. 이는 보통 요청 객체 같은 것에서 얻으며, [계측 라이브러리](/docs/languages/go/libraries/)의 부모 스팬이 이미 들어 있을 수 있다.

```go
func httpHandler(w http.ResponseWriter, r *http.Request) {
	ctx, span := tracer.Start(r.Context(), "hello-span")
	defer span.End()

 // hello-span으로 추적할 작업을 수행한다
}
```

Go에서는 `context` 패키지를 사용해 활성 스팬을 저장한다. 스팬을 시작하면 생성된 스팬뿐 아니라, 그 스팬을 담은 수정된 컨텍스트의 핸들도 받는다.

스팬이 완료되면 변경할 수 없게 되며 더 이상 수정할 수 없다.

### 현재 스팬 가져오기

현재 스팬을 가져오려면 핸들을 가진 `context.Context`에서 꺼내야 한다.

```go
// 이 컨텍스트에는 추출하려는 활성 스팬이 들어 있어야 한다.
ctx := context.TODO()
span := trace.SpanFromContext(ctx)

// 현재 스팬으로 작업을 한다. 스팬을 끝내려면 `span.End()`를 선택적으로 호출한다
```

특정 시점에 현재 스팬에 정보를 추가하고 싶을 때 유용하다.

### 중첩 스팬 만들기

중첩 스팬을 만들어 중첩 작업의 작업을 추적할 수 있다.

핸들을 가진 현재 `context.Context` 안에 이미 스팬이 있으면, 새 스팬을 만들 때 중첩 스팬이 된다. 예를 들면 다음과 같다.

```go
func parentFunction(ctx context.Context) {
	ctx, parentSpan := tracer.Start(ctx, "parent")
	defer parentSpan.End()

 // 자식 함수를 호출해 그 안에서 중첩 스팬을 시작한다
	childFunction(ctx)

 // 작업을 더 수행한다. 이 함수가 끝나면 parentSpan이 완료된다.
}

func childFunction(ctx context.Context) {
 // `childFunction()`을 추적할 스팬을 만든다. 부모가 `parentSpan`인 중첩 스팬이다
	ctx, childSpan := tracer.Start(ctx, "child")
	defer childSpan.End()

 // 여기에서 작업한다. 이 함수가 반환되면 childSpan이 완료된다.
}
```

스팬이 완료되면 변경할 수 없게 되며 더 이상 수정할 수 없다.

### 스팬 속성

속성은 스팬에 메타데이터로 적용하는 키와 값이며, 트레이스를 집계, 필터링, 그룹화하는 데 유용하다. 속성은 스팬 생성 시점이나, 스팬이 완료되기 전 라이프사이클의 어느 시점에든 추가할 수 있다.

```go
// 생성 시점에 속성 설정...
ctx, span = tracer.Start(ctx, "attributesAtCreation", trace.WithAttributes(attribute.String("hello", "world")))
// ... 그리고 생성 이후에 설정
span.SetAttributes(attribute.Bool("isTrue", true), attribute.String("stringAttr", "hi!"))
```

속성 키를 미리 만들어 둘 수도 있다.

```go
var myKey = attribute.Key("myCoolAttribute")
span.SetAttributes(myKey.String("a value"))
```

#### 시맨틱 속성

시맨틱 속성은 HTTP 메서드, 상태 코드, 사용자 에이전트 같은 공통 개념에 대해 여러 언어, 프레임워크, 런타임에서 공유하는 속성 키 집합을 제공하기 위해 [OpenTelemetry 명세](/docs/specs/otel/)에 정의된 속성이다. 이 속성은 `go.opentelemetry.io/otel/semconv/v1.45.0` 패키지에서 사용할 수 있다.

자세한 내용은 [트레이스 시맨틱 컨벤션](/docs/specs/semconv/general/trace/)을 참고한다.

### 이벤트

이벤트는 스팬의 수명 동안 "어떤 일이 일어났음"을 나타내는, 사람이 읽을 수 있는 메시지다. 예를 들어 뮤텍스로 보호되는 리소스에 배타적으로 접근해야 하는 함수를 생각해 보자. 이벤트를 두 시점에 만들 수 있다. 리소스에 접근하려고 시도할 때 한 번, 뮤텍스를 획득할 때 한 번이다.

```go
span.AddEvent("Acquiring lock")
mutex.Lock()
span.AddEvent("Got lock, doing work...")
// do stuff
span.AddEvent("Unlocking")
mutex.Unlock()
```

이벤트의 유용한 특징은 타임스탬프가 스팬 시작 시점으로부터의 오프셋으로 표시되어, 이벤트 사이에 얼마나 시간이 지났는지 쉽게 볼 수 있다는 점이다.

이벤트는 자체 속성도 가질 수 있다 -

```go
span.AddEvent("Cancelled wait due to external signal", trace.WithAttributes(attribute.Int("pid", 4328), attribute.String("signal", "SIGHUP")))
```

### 스팬 상태 설정하기

[스팬](/docs/concepts/signals/traces/#spans)에는
[상태(Status)](/docs/concepts/signals/traces/#span-status)를 설정할 수 있으며, 보통
스팬이 성공적으로 완료되지 않았음을 나타내는 `Error`를 지정하는 데 사용한다.
기본적으로 모든 스팬은 `Unset`이며, 이는 스팬이 오류 없이 완료되었음을 뜻한다.
`Ok` 상태는 기본값 `Unset`("오류 없음")에 맡기지 않고 스팬을 성공으로 명시해야 할
때를 위한 것이다.

상태는 스팬이 끝나기 전 언제든지 설정할 수 있다.

```go
import (
	// ...
	"go.opentelemetry.io/otel/codes"
	// ...
)

// ...

result, err := operationThatCouldFail()
if err != nil {
	span.SetStatus(codes.Error, "operationThatCouldFail failed")
}
```

### 오류 기록하기

작업이 실패했고 발생한 오류를 수집하고 싶다면 그 오류를 기록할 수 있다.

```go
import (
	// ...
	"go.opentelemetry.io/otel/codes"
	// ...
)

// ...

result, err := operationThatCouldFail()
if err != nil {
	span.SetStatus(codes.Error, "operationThatCouldFail failed")
	span.RecordError(err)
}
```

실패한 작업을 추적하는 스팬을 오류 스팬으로 간주하지 않으려는 경우가 아니라면, `RecordError`를 사용할 때 스팬 상태도 `Error`로 설정할 것을 강력히 권장한다. `RecordError` 함수는 호출해도 스팬 상태를 자동으로 설정하지 **않는다**.

<a id="propagators-and-context"></a>

### 전파자와 컨텍스트

트레이스는 단일 프로세스를 넘어 확장될 수 있다. 이를 위해서는 트레이스의 식별자를 원격 프로세스로 보내는 메커니즘인 *컨텍스트 전파*가 필요하다.

트레이스 컨텍스트를 네트워크로 전파하려면 OpenTelemetry API에 전파자를 등록해야 한다.

```go
import (
  "go.opentelemetry.io/otel"
  "go.opentelemetry.io/otel/propagation"
)
...
otel.SetTextMapPropagator(propagation.TraceContext{})
```

> OpenTelemetry는 W3C TraceContext 표준을 지원하지 않는 기존 트레이싱
> 시스템과의 호환성을 위해 B3 헤더 형식(`go.opentelemetry.io/contrib/propagators/b3`)도
> 지원한다.

컨텍스트 전파를 구성한 뒤에는, 컨텍스트 직렬화를 실제로 관리하는 뒷단 작업을 처리하도록 자동 계측을 사용하게 될 가능성이 높다.

## 메트릭

[메트릭](/docs/concepts/signals/metrics/)을 생성하려면 `Meter`를 만들 수 있는 초기화된 `MeterProvider`가 필요하다. 미터로는 여러 종류의 메트릭을 만드는 데 사용하는 측정 도구(instrument)를 만든다. OpenTelemetry Go는 현재 다음 측정 도구를 지원한다.

- Counter: 음이 아닌 증가를 지원하는 동기 측정 도구
- Asynchronous Counter: 음이 아닌 증가를 지원하는 비동기 측정
  도구
- Histogram: 히스토그램, 요약, 백분위수처럼 통계적으로 의미 있는 임의의 값을
  지원하는 동기 측정 도구
- Synchronous Gauge: 실내 온도처럼 합산할 수 없는 값을 지원하는 동기 측정
  도구
- Asynchronous Gauge: 실내 온도처럼 합산할 수 없는 값을 지원하는 비동기 측정
  도구
- UpDownCounter: 활성 요청 수처럼 증가와 감소를 지원하는 동기 측정
  도구
- Asynchronous UpDownCounter: 증가와 감소를 지원하는 비동기 측정
  도구

동기 및 비동기 측정 도구와, 유스케이스에 가장 적합한 종류는 [보충 지침](/docs/specs/otel/metrics/supplementary-guidelines/)을 참고한다.

계측 라이브러리나 수동으로 `MeterProvider`를 만들지 않으면, OpenTelemetry 메트릭 API는 no-op 구현을 사용하며 데이터를 생성하지 못한다.

더 자세한 패키지 문서는 다음에서 볼 수 있다.

- 메트릭 API: [`go.opentelemetry.io/otel/metric`][]
- 메트릭 SDK: [`go.opentelemetry.io/otel/sdk/metric`][]

### 메트릭 초기화

:::note[라이브러리를 계측하는 경우에는 **이 단계를 건너뛴다**.]

:::

앱에서 [메트릭](/docs/concepts/signals/metrics/)을 활성화하려면 [`Meter`](/docs/concepts/signals/metrics/#meter)를 만들 수 있는 초기화된 [`MeterProvider`](/docs/concepts/signals/metrics/#meter-provider)가 필요하다.

`MeterProvider`를 만들지 않으면 메트릭용 OpenTelemetry API는 no-op 구현을 사용하며 데이터를 생성하지 못한다. 따라서 다음 패키지를 사용해 SDK 초기화 코드를 포함하도록 소스 코드를 수정해야 한다.

- [`go.opentelemetry.io/otel`][]
- [`go.opentelemetry.io/otel/sdk/metric`][]
- [`go.opentelemetry.io/otel/sdk/resource`][]
- [`go.opentelemetry.io/otel/exporters/stdout/stdoutmetric`][]

알맞은 Go 모듈이 설치되어 있는지 확인한다.

```sh
go get go.opentelemetry.io/otel \
  go.opentelemetry.io/otel/exporters/stdout/stdoutmetric \
  go.opentelemetry.io/otel/sdk \
  go.opentelemetry.io/otel/sdk/metric
```

그런 다음 리소스, 메트릭 익스포터, 메트릭 프로바이더를 초기화한다.

```go
package main

import (
	"context"
	"log"
	"time"

	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/exporters/stdout/stdoutmetric"
	"go.opentelemetry.io/otel/sdk/metric"
	"go.opentelemetry.io/otel/sdk/resource"
	semconv "go.opentelemetry.io/otel/semconv/v1.45.0"
)

func main() {
	// Create resource.
	res, err := newResource()
	if err != nil {
		panic(err)
	}

 // 미터 프로바이더를 만든다.
 // 계측 코드가 MeterProvider 인스턴스를 받는다면
 // 이 인스턴스를 직접 전달할 수 있다.
	meterProvider, err := newMeterProvider(res)
	if err != nil {
		panic(err)
	}

 // 누수가 없도록 종료를 올바르게 처리한다.
	defer func() {
		if err := meterProvider.Shutdown(context.Background()); err != nil {
			log.Println(err)
		}
	}()

 // otel.Meter로 사용하고 otel.GetMeterProvider로 접근할 수 있도록
 // 전역 미터 프로바이더로 등록한다.
 // 대부분의 계측 라이브러리는 전역 미터 프로바이더를 기본으로 사용한다.
 // 전역 미터 프로바이더를 설정하지 않으면 no-op 구현이
 // 사용되며 데이터를 생성하지 못한다.
	otel.SetMeterProvider(meterProvider)
}

func newResource() (*resource.Resource, error) {
	return resource.Merge(
    resource.Default(),
		resource.NewWithAttributes(
      semconv.SchemaURL,
			semconv.ServiceName("my-service"),
			semconv.ServiceVersion("0.1.0"),
		),
  )
}

func newMeterProvider(res *resource.Resource) (*metric.MeterProvider, error) {
	metricExporter, err := stdoutmetric.New()
	if err != nil {
		return nil, err
	}

	meterProvider := metric.NewMeterProvider(
		metric.WithResource(res),
		metric.WithReader(metric.NewPeriodicReader(metricExporter,
   // 기본값은 1m이다. 시연을 위해 3s로 설정한다.
			metric.WithInterval(3*time.Second))),
	)
	return meterProvider, nil
}
```

이제 `MeterProvider`를 구성했으므로 `Meter`를 얻을 수 있다.

### 미터 얻기

애플리케이션에서 수동 계측 코드가 있는 곳 어디에서든 [`otel.Meter`](https://pkg.go.dev/go.opentelemetry.io/otel#Meter)를 호출해 미터를 얻을 수 있다. 예를 들면 다음과 같다.

```go
import "go.opentelemetry.io/otel"

var meter = otel.Meter("example.io/package/name")
```

### 동기 및 비동기 측정 도구

OpenTelemetry 측정 도구는 동기 또는 비동기(관찰 가능)다.

동기 측정 도구는 호출될 때 측정값을 기록한다. 측정은 다른 함수 호출과 마찬가지로 프로그램 실행 중의 또 하나의 호출로 수행된다. 구성된 익스포터는 이 측정값의 집계를 주기적으로 내보낸다. 측정은 값 내보내기와 분리되어 있으므로, 한 번의 내보내기 주기에 집계된 측정값이 없거나 여러 개일 수 있다.

반면 비동기 측정 도구는 SDK가 요청할 때 측정값을 제공한다. SDK가 내보낼 때, 측정 도구를 만들 때 제공한 콜백이 호출된다. 이 콜백은 SDK에 측정값을 제공하며 이 값은 즉시 내보내진다. 비동기 측정 도구의 모든 측정은 내보내기 주기마다 한 번씩 수행된다.

비동기 측정 도구는 다음과 같은 여러 상황에서 유용하다.

- 카운터를 갱신하는 계산 비용이 적지 않고, 현재 실행 중인 스레드가 측정을
  기다리게 하고 싶지 않을 때
- 프로그램 실행과 무관한 주기로 관측해야 할 때(즉, 요청 라이프사이클에 묶으면
  정확히 측정할 수 없을 때)
- 측정값의 타임스탬프를 알 수 없을 때

이런 경우에는 일련의 델타를 후처리에서 집계하는 것(동기 예시)보다 누적값을 직접 관측하는 편이 대개 낫다.

### 동기 측정 도구의 성능 최적화

동기 측정 도구에서는 속성이나 값을 계산하는 비용이 큰 작업을 수행하기 전에 `Enabled` 메서드로 측정 도구가 활성화되어 있는지 확인할 수 있다.

```go
if apiCounter.Enabled(ctx) {
    // 속성 또는 값 계산
    apiCounter.Add(ctx, 1, metric.WithAttributes(attributes...))
}
```

이렇게 하면 MeterProvider가 구성되지 않았거나 메트릭을 버리도록 뷰가 구성된 경우에 계측이 성능 손실을 일으키지 않는다.

### 카운터 사용하기

카운터는 음이 아니며 증가하는 값을 측정하는 데 사용할 수 있다.

예를 들어 HTTP 핸들러의 호출 수는 다음과 같이 보고한다.

```go
import (
	"net/http"

	"go.opentelemetry.io/otel/metric"
)

func init() {
	apiCounter, err := meter.Int64Counter(
		"api.counter",
		metric.WithDescription("Number of API calls."),
		metric.WithUnit("{call}"),
	)
	if err != nil {
		panic(err)
	}
	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if apiCounter.Enabled(r.Context()) {
			apiCounter.Add(r.Context(), 1)
		}

  // API 호출에서 작업을 수행한다
	})
}
```

### UpDown 카운터 사용하기

UpDown 카운터는 증가와 감소가 가능하므로 오르내리는 누적값을 관측할 수 있다.

예를 들어 어떤 컬렉션의 항목 수는 다음과 같이 보고한다.

```go
import (
	"context"

	"go.opentelemetry.io/otel/metric"
)

var itemsCounter metric.Int64UpDownCounter

func init() {
	var err error
	itemsCounter, err = meter.Int64UpDownCounter(
		"items.counter",
		metric.WithDescription("Number of items."),
		metric.WithUnit("{item}"),
	)
	if err != nil {
		panic(err)
	}
}

func addItem() {
 // 컬렉션에 항목을 추가하는 코드

	ctx := context.Background()
	if itemsCounter.Enabled(ctx) {
		itemsCounter.Add(ctx, 1)
	}
}

func removeItem() {
 // 컬렉션에서 항목을 제거하는 코드

	ctx := context.Background()
	if itemsCounter.Enabled(ctx) {
		itemsCounter.Add(ctx, -1)
	}
}
```

### 게이지 사용하기

게이지는 변화가 발생할 때 합산할 수 없는 값을 측정하는 데 사용한다.

예를 들어 CPU 팬의 현재 속도는 다음과 같이 보고할 수 있다.

```go
import (
	"context"
	"math/rand/v2"
	"time"

	"go.opentelemetry.io/otel/metric"
)

var (
	fanSpeedSubscription chan int64
	speedGauge           metric.Int64Gauge
)

func init() {
	var err error
	speedGauge, err = meter.Int64Gauge(
		"cpu.fan.speed",
		metric.WithDescription("Speed of CPU fan"),
		metric.WithUnit("RPM"),
	)
	if err != nil {
		panic(err)
	}

	getCPUFanSpeed := func() int64 {
  // 시연을 위해 무작위 팬 속도를 생성한다.
  // 실제 애플리케이션에서는 실제 팬 속도를 가져오도록 바꾼다.
		return int64(1500 + rand.IntN(1000))
	}

	fanSpeedSubscription = make(chan int64, 1)
	go func() {
		defer close(fanSpeedSubscription)

		for idx := 0; idx < 5; idx++ {
   // 동기 게이지는 측정 주기가 외부 변화와
   // 동기적으로 일어날 때 사용한다.
			time.Sleep(time.Duration(rand.IntN(3)) * time.Second)
			fanSpeed := getCPUFanSpeed()
			fanSpeedSubscription <- fanSpeed
		}
	}()
}

func recordFanSpeed() {
	ctx := context.Background()
	for fanSpeed := range fanSpeedSubscription {
		if speedGauge.Enabled(ctx) {
			speedGauge.Record(ctx, fanSpeed)
		}
	}
}
```

### 히스토그램 사용하기

히스토그램은 시간에 따른 값의 분포를 측정하는 데 사용한다.

예를 들어 HTTP 핸들러의 응답 시간 분포는 다음과 같이 보고한다.

```go
import (
	"net/http"
	"time"

	"go.opentelemetry.io/otel/metric"
)

func init() {
	histogram, err := meter.Float64Histogram(
		"task.duration",
		metric.WithDescription("The duration of task execution."),
		metric.WithUnit("s"),
	)
	if err != nil {
		panic(err)
	}
	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()

  // API 호출에서 작업을 수행한다

		duration := time.Since(start)
		if histogram.Enabled(r.Context()) {
			histogram.Record(r.Context(), duration.Seconds())
		}
	})
}
```

### 관찰 가능(비동기) 카운터 사용하기

관찰 가능 카운터는 합산할 수 있고 음이 아니며 단조 증가하는 값을 측정하는 데 사용할 수 있다.

예를 들어 애플리케이션이 시작된 이후의 시간은 다음과 같이 보고한다.

```go
import (
	"context"
	"time"

	"go.opentelemetry.io/otel/metric"
)

func init() {
	start := time.Now()
	if _, err := meter.Float64ObservableCounter(
		"uptime",
		metric.WithDescription("The duration since the application started."),
		metric.WithUnit("s"),
		metric.WithFloat64Callback(func(_ context.Context, o metric.Float64Observer) error {
			o.Observe(float64(time.Since(start).Seconds()))
			return nil
		}),
	); err != nil {
		panic(err)
	}
}
```

### 관찰 가능(비동기) UpDown 카운터 사용하기

관찰 가능 UpDown 카운터는 증가와 감소가 가능하므로, 합산할 수 있고 음이 아니며 단조 증가하지 않는 누적값을 측정할 수 있다.

예를 들어 데이터베이스 메트릭은 다음과 같이 보고한다.

```go
import (
	"context"
	"database/sql"

	"go.opentelemetry.io/otel/metric"
)

// registerDBMetrics는 지정한 db에 대한 비동기 메트릭을 등록한다.
// 지정한 db를 닫기 전에 metric.Registration을 등록 해제해야 한다.
func registerDBMetrics(db *sql.DB, meter metric.Meter, poolName string) (metric.Registration, error) {
	max, err := meter.Int64ObservableUpDownCounter(
		"db.client.connections.max",
		metric.WithDescription("The maximum number of open connections allowed."),
		metric.WithUnit("{connection}"),
	)
	if err != nil {
		return nil, err
	}

	waitTime, err := meter.Int64ObservableUpDownCounter(
		"db.client.connections.wait_time",
		metric.WithDescription("The time it took to obtain an open connection from the pool."),
		metric.WithUnit("ms"),
	)
	if err != nil {
		return nil, err
	}

	reg, err := meter.RegisterCallback(
		func(_ context.Context, o metric.Observer) error {
			stats := db.Stats()
			o.ObserveInt64(max, int64(stats.MaxOpenConnections))
			o.ObserveInt64(waitTime, int64(stats.WaitDuration))
			return nil
		},
		max,
		waitTime,
	)
	if err != nil {
		return nil, err
	}
	return reg, nil
}
```

### 관찰 가능(비동기) 게이지 사용하기

관찰 가능 게이지는 합산할 수 없는 값을 측정할 때 사용해야 한다.

예를 들어 애플리케이션에서 사용하는 힙 객체의 메모리 사용량은 다음과 같이 보고한다.

```go
import (
	"context"
	"runtime"

	"go.opentelemetry.io/otel/metric"
)

func init() {
	if _, err := meter.Int64ObservableGauge(
		"memory.heap",
		metric.WithDescription(
			"Memory usage of the allocated heap objects.",
		),
		metric.WithUnit("By"),
		metric.WithInt64Callback(func(_ context.Context, o metric.Int64Observer) error {
			var m runtime.MemStats
			runtime.ReadMemStats(&m)
			o.Observe(int64(m.HeapAlloc))
			return nil
		}),
	); err != nil {
		panic(err)
	}
}
```

### 속성 추가하기

[`WithAttributeSet`](https://pkg.go.dev/go.opentelemetry.io/otel/metric#WithAttributeSet)이나 [`WithAttributes`](https://pkg.go.dev/go.opentelemetry.io/otel/metric#WithAttributes) 옵션으로 속성을 추가할 수 있다.

```go
import (
	"net/http"

	"go.opentelemetry.io/otel/metric"
	semconv "go.opentelemetry.io/otel/semconv/v1.45.0"
)

func init() {
	apiCounter, err := meter.Int64Counter(
		"api.finished.counter",
		metric.WithDescription("Number of finished API calls."),
		metric.WithUnit("{call}"),
	)
	if err != nil {
		panic(err)
	}
	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		statusCode := http.StatusOK
		w.WriteHeader(statusCode)
		apiCounter.Add(r.Context(), 1,
			metric.WithAttributes(semconv.HTTPResponseStatusCode(statusCode)))
	})
}
```

### 뷰 등록하기

뷰는 SDK 사용자가 SDK의 메트릭 출력을 유연하게 조정할 수 있게 한다. 어떤 메트릭 측정 도구를 처리하거나 무시할지 정할 수 있다. 집계 방식과 메트릭에 보고할 속성도 조정할 수 있다.

모든 측정 도구에는 기본 뷰가 있다. 기본 뷰는 원래 이름, 설명, 속성을 유지하며, 측정 도구 유형에 따른 기본 집계를 가진다. 등록한 뷰가 측정 도구와 일치하면 기본 뷰는 등록한 뷰로 대체된다. 그 측정 도구와 일치하는 등록 뷰가 추가로 있으면 누적 적용되어, 해당 측정 도구에서 여러 메트릭이 내보내진다.

[`NewView`](https://pkg.go.dev/go.opentelemetry.io/otel/sdk/metric#NewView) 함수로 뷰를 만들고 [`WithView`](https://pkg.go.dev/go.opentelemetry.io/otel/sdk/metric#WithView) 옵션으로 등록할 수 있다.

예를 들어 `http` 계측 라이브러리 `v0.34.0` 버전의 `latency` 측정 도구 이름을 `request.latency`로 바꾸는 뷰는 다음과 같이 만든다.

```go
view := metric.NewView(metric.Instrument{
	Name: "latency",
	Scope: instrumentation.Scope{
		Name:    "http",
		Version: "0.34.0",
	},
}, metric.Stream{Name: "request.latency"})

meterProvider := metric.NewMeterProvider(
	metric.WithView(view),
)
```

예를 들어 `http` 계측 라이브러리의 `latency` 측정 도구를 지수 히스토그램으로 보고하는 뷰는 다음과 같이 만든다.

```go
view := metric.NewView(
	metric.Instrument{
		Name:  "latency",
		Scope: instrumentation.Scope{Name: "http"},
	},
	metric.Stream{
		Aggregation: metric.AggregationBase2ExponentialHistogram{
			MaxSize:  160,
			MaxScale: 20,
		},
	},
)

meterProvider := metric.NewMeterProvider(
	metric.WithView(view),
)
```

SDK는 메트릭을 내보내기 전에 메트릭과 속성을 필터링한다. 예를 들어 뷰를 사용해 카디널리티가 높은 메트릭의 메모리 사용량을 줄이거나, 민감한 데이터를 담을 수 있는 속성을 버릴 수 있다.

`http` 계측 라이브러리의 `latency` 측정 도구를 버리는 뷰는 다음과 같이 만든다.

```go
view := metric.NewView(
  metric.Instrument{
    Name:  "latency",
    Scope: instrumentation.Scope{Name: "http"},
  },
  metric.Stream{Aggregation: metric.AggregationDrop{}},
)

meterProvider := metric.NewMeterProvider(
	metric.WithView(view),
)
```

`http` 계측 라이브러리의 `latency` 측정 도구가 기록하는 `http.request.method` 속성을 제거하는 뷰는 다음과 같이 만든다.

```go
view := metric.NewView(
  metric.Instrument{
    Name:  "latency",
    Scope: instrumentation.Scope{Name: "http"},
  },
  metric.Stream{AttributeFilter: attribute.NewDenyKeysFilter("http.request.method")},
)

meterProvider := metric.NewMeterProvider(
	metric.WithView(view),
)
```

criteria의 `Name` 필드는 와일드카드 패턴 매칭을 지원한다. `*` 와일드카드는 0개 이상의 문자와 일치하고, `?`는 정확히 한 문자와 일치한다. 예를 들어 `*` 패턴은 모든 측정 도구 이름과 일치한다.

다음 예시는 이름이 `.ms` 접미사로 끝나는 모든 측정 도구의 단위를 밀리초로 설정하는 뷰를 만드는 방법을 보여준다.

```go
view := metric.NewView(
  metric.Instrument{Name: "*.ms"},
  metric.Stream{Unit: "ms"},
)

meterProvider := metric.NewMeterProvider(
	metric.WithView(view),
)
```

`NewView` 함수는 뷰를 만드는 편리한 방법을 제공한다. `NewView`가 필요한 기능을 제공하지 못하면 사용자 정의 [`View`](https://pkg.go.dev/go.opentelemetry.io/otel/sdk/metric#View)를 직접 만들 수 있다.

예를 들어 정규 표현식 매칭을 사용해 모든 데이터 스트림 이름에 사용하는 단위의 접미사가 붙도록 하는 뷰는 다음과 같이 만든다.

```go
re := regexp.MustCompile(`[._](ms|byte)$`)
var view metric.View = func(i metric.Instrument) (metric.Stream, bool) {
 // 사용자 정의 View 함수에서는 이름, 설명,
 // 단위를 명시적으로 복사해야 한다.
	s := metric.Stream{Name: i.Name, Description: i.Description, Unit: i.Unit}
 // 단위 접미사는 정의되어 있지 않지만 차원 단위가 정의된
 // 측정 도구는 이름에 단위 접미사를 붙여 갱신한다.
	if re.MatchString(i.Name) {
		return s, false
	}
	switch i.Unit {
	case "ms":
		s.Name += ".ms"
	case "By":
		s.Name += ".byte"
	default:
		return s, false
	}
	return s, true
}

meterProvider := metric.NewMeterProvider(
	metric.WithView(view),
)
```

<a id="logs"></a>

## 로그

로그는 **사용자가 직접 사용하는 OpenTelemetry 로그 API가 없다**는 점에서 메트릭, 트레이스와 다르다. 대신 널리 쓰이는 기존 로그 패키지(slog, logrus, zap, logr 등)의 로그를 OpenTelemetry 생태계로 연결(bridge)하는 도구가 있다. 이 설계 결정의 근거는 [로깅 명세](/docs/specs/otel/logs/)를 참고한다.

아래에서 설명하는 두 가지 일반적인 워크플로는 서로 다른 애플리케이션 요구사항에 맞는다.

<a id="direct-to-collector"></a>

### 컬렉터로 직접 전송

컬렉터로 직접 전송하는 워크플로에서는 애플리케이션이 네트워크 프로토콜(예: OTLP)을 사용해 로그를 컬렉터로 직접 내보낸다. 이 워크플로는 추가 로그 전달 컴포넌트가 필요 없어 설정이 간단하며, 애플리케이션이 [로그 데이터 모델](/docs/specs/otel/logs/data-model/)을 따르는 구조화 로그를 쉽게 내보낼 수 있다. 하지만 애플리케이션이 로그를 큐에 넣고 네트워크 위치로 내보내는 데 드는 오버헤드가 모든 애플리케이션에 적합하지는 않을 수 있다.

이 워크플로를 사용하려면 다음과 같이 한다.

- 원하는 대상([컬렉터](https://github.com/open-telemetry/opentelemetry-collector)
  등)으로 로그 레코드를 내보내도록 OpenTelemetry [로그 SDK](#logs-sdk)를
  구성한다.
- 알맞은 [로그 브리지](#log-bridge)를 사용한다.

<a id="logs-sdk"></a>

#### 로그 SDK

로그 SDK는 [컬렉터로 직접 전송](#direct-to-collector)하는 워크플로를 사용할 때 로그를 처리하는 방식을 정한다. [로그 전달](#via-file-or-stdout) 워크플로를 사용할 때는 로그 SDK가 필요 없다.

일반적인 로그 SDK 구성은 OTLP 익스포터와 함께 배치 로그 레코드 프로세서를 설치한다. [Go OTLP 로그 익스포터](/docs/languages/go/exporters/#otlp-logs-over-http-experimental)는 실험적이다.

앱에서 [로그](/docs/concepts/signals/logs/)를 활성화하려면 [로그 브리지](#log-bridge)를 사용할 수 있게 해주는 초기화된 [`LoggerProvider`](/docs/concepts/signals/logs/#logger-provider)가 필요하다.

`LoggerProvider`를 만들지 않으면 로그용 OpenTelemetry API는 no-op 구현을 사용하며 데이터를 생성하지 못한다. 따라서 다음 패키지를 사용해 SDK 초기화 코드를 포함하도록 소스 코드를 수정해야 한다.

- [`go.opentelemetry.io/otel`][]
- [`go.opentelemetry.io/otel/sdk/log`][]
- [`go.opentelemetry.io/otel/sdk/resource`][]
- [`go.opentelemetry.io/otel/exporters/otlp/otlplog/otlploghttp`][]

알맞은 Go 모듈이 설치되어 있는지 확인한다.

```sh
go get go.opentelemetry.io/otel \
  go.opentelemetry.io/otel/exporters/otlp/otlplog/otlploghttp \
  go.opentelemetry.io/otel/sdk \
  go.opentelemetry.io/otel/sdk/log
```

그런 다음 로거 프로바이더를 초기화한다.

```go
package main

import (
	"context"
	"fmt"

	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/exporters/otlp/otlplog/otlploghttp"
	"go.opentelemetry.io/otel/sdk/log"
	"go.opentelemetry.io/otel/sdk/resource"
	semconv "go.opentelemetry.io/otel/semconv/v1.45.0"
)

func main() {
	ctx := context.Background()

	// Create resource.
	res, err := newResource()
	if err != nil {
		panic(err)
	}

 // 로거 프로바이더를 만든다.
 // 브리지를 만들 때 이 인스턴스를 직접 전달할 수 있다.
	loggerProvider, err := newLoggerProvider(ctx, res)
	if err != nil {
		panic(err)
	}

 // 누수가 없도록 종료를 올바르게 처리한다.
	defer func() {
		if err := loggerProvider.Shutdown(ctx); err != nil {
			fmt.Println(err)
		}
	}()

 // otel.GetLoggerProvider와 전역 프로바이더를 기본으로 사용하는
 // 로그 브리지가 사용할 전역 로거 프로바이더로 등록한다.
	otel.SetLoggerProvider(loggerProvider)
}

func newResource() (*resource.Resource, error) {
	return resource.Merge(
    resource.Default(),
		resource.NewWithAttributes(
      semconv.SchemaURL,
			semconv.ServiceName("my-service"),
			semconv.ServiceVersion("0.1.0"),
		),
  )
}

func newLoggerProvider(ctx context.Context, res *resource.Resource) (*log.LoggerProvider, error) {
	exporter, err := otlploghttp.New(ctx)
	if err != nil {
		return nil, err
	}
	processor := log.NewBatchProcessor(exporter)
	provider := log.NewLoggerProvider(
		log.WithResource(res),
		log.WithProcessor(processor),
	)
	return provider, nil
}
```

이제 `LoggerProvider`를 구성했으므로 이를 사용해 [로그 브리지](#log-bridge)를 설정할 수 있다.

<a id="log-bridge"></a>

#### 로그 브리지

로그 브리지는 [Logs Bridge API](/docs/specs/otel/logs/api/)를 사용해 기존 로그 패키지의 로그를 OpenTelemetry [로그 SDK](#logs-sdk)로 연결하는 컴포넌트다.

Go contrib 로그 브리지(`otelslog`, `otellogrus`, `otelzap`, `otellogr`)는 실험적이다.

사용할 수 있는 로그 브리지의 전체 목록은 [OpenTelemetry 레지스트리](/ecosystem/registry/?language=go&component=log-bridge)에서 볼 수 있다.

각 로그 브리지 패키지 문서에는 사용 예시가 있을 것이다.

<a id="via-file-or-stdout"></a>

### 파일 또는 stdout을 통한 전달

파일 또는 stdout 워크플로에서는 로그를 파일이나 표준 출력에 쓴다. 다른 컴포넌트(예: FluentBit)가 로그를 읽거나 추적(tail)하고, 더 구조화된 형식으로 파싱해 컬렉터 같은 대상으로 전달한다. 애플리케이션 요구사항상 [컬렉터로 직접 전송](#direct-to-collector)의 추가 오버헤드를 허용할 수 없는 상황에서는 이 워크플로가 더 적합할 수 있다. 다만 다운스트림에서 필요한 모든 로그 필드를 로그에 인코딩해야 하고, 로그를 읽는 컴포넌트가 데이터를 [로그 데이터 모델](/docs/specs/otel/logs/data-model/)로 파싱해야 한다. 로그 전달 컴포넌트의 설치와 구성은 이 문서의 범위를 벗어난다.

## 다음 단계

하나 이상의 텔레메트리 백엔드로 [텔레메트리 데이터를 내보내기](/docs/languages/go/exporters/) 위해 알맞은 익스포터도 구성해야 한다.
