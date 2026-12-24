---
title: Go 계측 Auto SDK
description: Auto SDK로 수동 스팬을 제로 코드 eBPF 스팬과 통합한다.
sidebar:
  label: Auto SDK
---

[OBI](/docs/zero-code/obi/) 같은 도구가 사용하는 OpenTelemetry Go eBPF 계측 프레임워크는 Auto SDK를 통해 수동으로 계측한 OpenTelemetry 스팬과의 통합을 지원한다.

## Auto SDK란 무엇인가?

Auto SDK는 Go eBPF 자동 계측과 호환되도록 설계한, 완전히 구현된 사용자 정의 OpenTelemetry Go SDK다. 이를 통해 자동으로 계측되는 패키지(예: `net/http`)가 수동 스팬과의 컨텍스트 전파를 지원할 수 있다.

## 언제 사용해야 하는가?

OpenTelemetry Go eBPF 계측은 현재 제한된 수의 패키지만 지원한다. 이 계측을 확장해 코드 안에 사용자 정의 스팬을 만들고 싶을 수 있다. Auto SDK는 자동 스팬도 함께 사용하는 공유 트레이스 컨텍스트로 사용자 정의 스팬을 계측해 이를 가능하게 한다.

## 어떻게 사용하는가?

[OpenTelemetry Go v1.36.0](https://github.com/open-telemetry/opentelemetry-go/releases/tag/v1.36.0) 릴리스부터 Auto SDK는 표준 Go API의 간접 의존성으로 자동으로 가져온다. 프로젝트에 Auto SDK가 있는지는 `go.mod`에서 `go.opentelemetry.io/auto/sdk`를 확인하면 된다.

Auto SDK로 수동 스팬을 만드는 것은 표준 [Go 계측](/docs/languages/go/instrumentation/)으로 스팬을 만드는 것과 본질적으로 같다.

Auto SDK가 있으면 `tracer.Start()`로 수동 스팬을 만들기만 하면 된다.

```go
package main

import (
	"log"
	"net/http"

	"go.opentelemetry.io/otel"
)

func main() {
	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		// Get tracer
		tracer := otel.Tracer("example-server")

  // 수동 스팬을 시작한다
		_, span := tracer.Start(r.Context(), "manual-span")
		defer span.End()

  // 설명용 속성을 추가한다
		span.SetAttributes()
		span.AddEvent("Request handled")
	})

	log.Println("Server running at :8080")
	log.Fatal(http.ListenAndServe(":8080", nil))
}
```

이 예제에서 eBPF 프레임워크는 들어오는 HTTP 요청을 자동으로 계측한 다음, 수동 스팬을 HTTP 라이브러리에서 계측한 것과 같은 트레이스에 연결한다. 이 샘플에는 초기화한 TracerProvider가 없다는 점에 유의한다. Auto SDK는 SDK를 활성화하는 데 필수적인 자체 TracerProvider를 등록한다.

본질적으로 Auto SDK를 활성화하려면 Go 제로 코드 에이전트가 계측하는 애플리케이션에서 수동 스팬을 만드는 것 외에는 할 일이 없다. 전역 TracerProvider를 직접 등록하지 않는 한 Auto SDK는 자동으로 활성화된다.

:::caution
전역 TracerProvider를 직접 설정하면 Auto SDK와 충돌해 수동 스팬이 eBPF 기반 스팬과 올바르게 연관되지 않는다. eBPF로도 계측되는 Go 애플리케이션에서 수동 스팬을 만든다면 자체 전역 TracerProvider를 초기화하지 않는다.
:::

### Auto SDK TracerProvider

:::note
OBI를 사용할 때는 전역 `TracerProvider`를 설정하지 않은 채로 둔다. Auto SDK 프로바이더를 지정하는 경우를 포함해 `otel.SetTracerProvider`를 호출하면 OBI가 Auto SDK를 활성화하지 못한다. [OBI의 Go Trace API 통합](/docs/zero-code/obi/distributed-traces/#instrument-applications-that-use-the-go-trace-api)을 참고한다.
:::

대부분의 경우 Auto SDK에 내장된 TracerProvider를 직접 다룰 필요가 없다. 다만 일부 고급 유스케이스에서는 Auto SDK의 TracerProvider를 직접 구성하고 싶을 수 있다. [`auto.TracerProvider()`](https://pkg.go.dev/go.opentelemetry.io/auto/sdk) 함수로 접근할 수 있다.

```go
import (
	"go.opentelemetry.io/otel"
    autosdk "go.opentelemetry.io/auto/sdk"
)

func main() {
	tp := autosdk.TracerProvider()
	otel.SetTracerProvider(tp)
}
```

## Auto SDK는 어떻게 동작하는가?

OpenTelemetry eBPF가 애플리케이션을 계측할 때, eBPF 프로그램은 애플리케이션에 `go.opentelemetry.io/auto/sdk` 의존성이 있는지 찾는다(이 의존성은 `go.opentelemetry.io/otel`에 기본으로 포함되므로 명시적으로 import할 필요가 없다). 의존성을 찾으면 eBPF 프로그램은 전역 OpenTelemetry SDK의 불리언 값을 활성화해 OpenTelemetry가 Auto SDK TracerProvider를 사용하도록 지시한다.

그러면 Auto SDK는 명세가 요구하는 모든 기능을 구현하며 다른 SDK와 매우 비슷하게 동작한다. 주된 차이는 다른 eBPF 계측 라이브러리와 컨텍스트 전파를 통합하기 위해 Auto SDK 자체도 eBPF로 자동 계측된다는 점이다.

본질적으로 Auto SDK는 OpenTelemetry eBPF가 다른 패키지와 마찬가지로 OpenTelemetry 함수 심볼을 계측해, 표준 OpenTelemetry API와의 컨텍스트 전파를 식별하고 조율하는 방법이다.
