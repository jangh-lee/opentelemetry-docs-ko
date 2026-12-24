---
title: 익스포터
---

텔레메트리를 [OpenTelemetry 컬렉터](/docs/collector/)로 보내 올바르게 내보내지는지 확인한다. 프로덕션 환경에서는 컬렉터를 사용하는 것이 모범 사례다. 텔레메트리를 시각화하려면 [Jaeger](https://jaegertracing.io/), [Zipkin](https://zipkin.io/), [Prometheus](https://prometheus.io/) 같은 백엔드나 [벤더 전용](/ecosystem/vendors/) 백엔드로 내보낸다.

## 사용할 수 있는 익스포터

레지스트리에는 [Go용 익스포터 목록](/ecosystem/registry/?component=exporter&language=go)이 있다.

익스포터 가운데 [OpenTelemetry Protocol(OTLP)](/docs/specs/otlp/) 익스포터는 OpenTelemetry 데이터 모델을 염두에 두고 설계되어 정보 손실 없이 OTel 데이터를 내보낸다. 또한 텔레메트리 데이터를 다루는 많은 도구가 OTLP를 지원하므로([Prometheus](https://prometheus.io/docs/prometheus/2.55/feature_flags/#otlp-receiver), [Jaeger](/blog/2022/jaeger-native-otlp/), 대부분의 [벤더](/ecosystem/vendors/) 등) 필요할 때 높은 유연성을 얻을 수 있다. OTLP에 대해 더 알아보려면 [OTLP 명세](/docs/specs/otlp/)를 참고한다.

이 페이지는 주요 OpenTelemetry Go 익스포터와 설정 방법을 다룬다.

## 환경 변수를 이용한 익스포터 자동 구성

[`go.opentelemetry.io/contrib/exporters/autoexport`](https://pkg.go.dev/go.opentelemetry.io/contrib/exporters/autoexport) 패키지를 사용하면 [표준 OpenTelemetry 환경 변수](/docs/specs/otel/configuration/sdk-environment-variables/)로 익스포터를 자동 구성할 수 있다.

이 패키지는 **익스포터 선택** 환경 변수를 읽어 런타임에 알맞은 익스포터를 선택하고 초기화하는 팩토리 함수를 제공한다.

| 함수 | 환경 변수 | 설명 |
| -------------------------------------------------------------------------------------------------------- | ----------------------- | ------------------------ |
| [`NewSpanExporter`](https://pkg.go.dev/go.opentelemetry.io/contrib/exporters/autoexport#NewSpanExporter) | `OTEL_TRACES_EXPORTER` | 트레이스 익스포터를 생성한다 |
| [`NewMetricReader`](https://pkg.go.dev/go.opentelemetry.io/contrib/exporters/autoexport#NewMetricReader) | `OTEL_METRICS_EXPORTER` | 메트릭 리더를 생성한다 |
| [`NewLogExporter`](https://pkg.go.dev/go.opentelemetry.io/contrib/exporters/autoexport#NewLogExporter) | `OTEL_LOGS_EXPORTER` | 로그 익스포터를 생성한다 |

선택 변수에 지원되는 값은 `otlp`(기본값), `console`, `none`이다. `OTEL_METRICS_EXPORTER`는 `prometheus`도 지원한다. [SDK 구성](/docs/languages/sdk-configuration/general/#otel_traces_exporter)에 나열된 `zipkin` 같은 다른 값은 `autoexport`가 기본으로 처리하지 않지만, `RegisterSpanExporter`, `RegisterMetricReader`, `RegisterLogExporter` 함수로 추가할 수 있다. 지원 값의 공식 목록은 [`autoexport` 패키지 문서](https://pkg.go.dev/go.opentelemetry.io/contrib/exporters/autoexport)를 참고한다.

익스포터를 선택하면 그 구성(엔드포인트, 헤더, 타임아웃, 프로토콜 등)은 하부의 OTLP 익스포터 패키지가 표준 [OTLP 익스포터 환경 변수](/docs/languages/sdk-configuration/otlp-exporter/)에서 읽는다.

사용 예시:

```go
package main

import (
	"context"
	"log"

	"go.opentelemetry.io/contrib/exporters/autoexport"
	"go.opentelemetry.io/otel"
	sdkmetric "go.opentelemetry.io/otel/sdk/metric"
	sdktrace "go.opentelemetry.io/otel/sdk/trace"
)

func main() {
	ctx := context.Background()

 // 환경 변수를 사용해 트레이스 익스포터 생성
	spanExporter, err := autoexport.NewSpanExporter(ctx)
	if err != nil {
		log.Print(err)
		return
	}

 // 익스포터를 사용해 트레이스 프로바이더 생성
	tracerProvider := sdktrace.NewTracerProvider(
		sdktrace.WithBatcher(spanExporter),
	)
	defer func() {
		if err := tracerProvider.Shutdown(ctx); err != nil {
			log.Print(err)
		}
	}()
	otel.SetTracerProvider(tracerProvider)

 // 환경 변수를 사용해 메트릭 리더 생성
	metricReader, err := autoexport.NewMetricReader(ctx)
	if err != nil {
		log.Print(err)
		return
	}

 // 리더를 사용해 미터 프로바이더 생성
	meterProvider := sdkmetric.NewMeterProvider(
		sdkmetric.WithReader(metricReader),
	)
	defer func() {
		if err := meterProvider.Shutdown(ctx); err != nil {
			log.Print(err)
		}
	}()
	otel.SetMeterProvider(meterProvider)

 // 이 프로바이더들로 애플리케이션을 실행한다.
}
```

:::note
표준 OTLP 익스포터 패키지(`otlptracegrpc`, `otlptracehttp` 등)는 `OTEL_EXPORTER_OTLP_ENDPOINT`, `OTEL_EXPORTER_OTLP_HEADERS`, `OTEL_EXPORTER_OTLP_TIMEOUT`, `OTEL_EXPORTER_OTLP_COMPRESSION` 같은 대부분의 OTLP 환경 변수를 이미 읽는다.

`autoexport` 패키지는 _어떤_ 익스포터 구현을 사용할지 고르는 **익스포터 선택 변수**(`OTEL_TRACES_EXPORTER`, `OTEL_METRICS_EXPORTER`, `OTEL_LOGS_EXPORTER`) 지원을 추가한다.

`OTEL_SDK_DISABLED`는 현재 Go SDK에서 지원하지 않는다는 점에도 유의한다.
:::

Go SDK와 contrib 패키지가 지원하는 환경 변수의 전체 개요는 [OpenTelemetry 명세 준수 현황표](https://github.com/open-telemetry/opentelemetry-specification/blob/main/spec-compliance-matrix.md)를 참고한다.

## 콘솔

콘솔 익스포터는 테스트와 디버깅용으로 간단히 설정할 수 있다. 출력 형식은 릴리스마다 바뀔 수 있다.

### 콘솔 트레이스

[`go.opentelemetry.io/otel/exporters/stdout/stdouttrace`](https://pkg.go.dev/go.opentelemetry.io/otel/exporters/stdout/stdouttrace) 패키지에는 콘솔 트레이스 익스포터 구현이 있다.

### 콘솔 메트릭

[`go.opentelemetry.io/otel/exporters/stdout/stdoutmetric`](https://pkg.go.dev/go.opentelemetry.io/otel/exporters/stdout/stdoutmetric) 패키지에는 콘솔 메트릭 익스포터 구현이 있다.

<a id="console-logs"></a>

### 콘솔 로그

[`go.opentelemetry.io/otel/exporters/stdout/stdoutlog`](https://pkg.go.dev/go.opentelemetry.io/otel/exporters/stdout/stdoutlog) 패키지에는 콘솔 로그 익스포터가 있다.

## OTLP

트레이스 데이터를 OTLP 엔드포인트([컬렉터](/docs/collector/)나 Jaeger >= v1.35.0 등)로 보내려면, 해당 엔드포인트로 보내는 OTLP 익스포터를 구성해야 한다.

### HTTP를 통한 OTLP 트레이스

[`go.opentelemetry.io/otel/exporters/otlp/otlptrace/otlptracehttp`](https://pkg.go.dev/go.opentelemetry.io/otel/exporters/otlp/otlptrace/otlptracehttp)에는 바이너리 protobuf 페이로드를 HTTP로 보내는 OTLP 트레이스 익스포터 구현이 있다.

### gRPC를 통한 OTLP 트레이스

[`go.opentelemetry.io/otel/exporters/otlp/otlptrace/otlptracegrpc`](https://pkg.go.dev/go.opentelemetry.io/otel/exporters/otlp/otlptrace/otlptracegrpc)에는 gRPC를 사용하는 OTLP 트레이스 익스포터 구현이 있다.

### Jaeger

OTLP 익스포터를 시험해 보려면, v1.35.0부터 도커 컨테이너에서 [Jaeger](https://www.jaegertracing.io/)를 OTLP 엔드포인트 겸 트레이스 시각화 도구로 실행할 수 있다.

```shell
docker run -d --name jaeger \
  -p 16686:16686 \
  -p 4317:4317 \
  -p 4318:4318 \
  jaegertracing/jaeger:latest
```

### HTTP를 통한 OTLP 메트릭

[`go.opentelemetry.io/otel/exporters/otlp/otlpmetric/otlpmetrichttp`](https://pkg.go.dev/go.opentelemetry.io/otel/exporters/otlp/otlpmetric/otlpmetrichttp)에는 바이너리 protobuf 페이로드를 HTTP로 보내는 OTLP 메트릭 익스포터 구현이 있다.

### gRPC를 통한 OTLP 메트릭

[`go.opentelemetry.io/otel/exporters/otlp/otlpmetric/otlpmetricgrpc`](https://pkg.go.dev/go.opentelemetry.io/otel/exporters/otlp/otlpmetric/otlpmetricgrpc)에는 gRPC를 사용하는 OTLP 메트릭 익스포터 구현이 있다.

<a id="otlp-logs-over-http-experimental"></a>

### HTTP를 통한 OTLP 로그(실험적)

[`go.opentelemetry.io/otel/exporters/otlp/otlplog/otlploghttp`](https://pkg.go.dev/go.opentelemetry.io/otel/exporters/otlp/otlplog/otlploghttp)에는 바이너리 protobuf 페이로드를 HTTP로 보내는 OTLP 로그 익스포터 구현이 있다.

### gRPC를 통한 OTLP 로그(실험적)

[`go.opentelemetry.io/otel/exporters/otlp/otlplog/otlploggrpc`](https://pkg.go.dev/go.opentelemetry.io/otel/exporters/otlp/otlplog/otlploggrpc)에는 gRPC를 사용하는 OTLP 로그 익스포터 구현이 있다.

## 프로메테우스(실험적)

Prometheus 익스포터는 프로메테우스 스크레이프 HTTP 엔드포인트로 메트릭을 보고하는 데 사용한다.

[`go.opentelemetry.io/otel/exporters/prometheus`](https://pkg.go.dev/go.opentelemetry.io/otel/exporters/prometheus)에는 프로메테우스 메트릭 익스포터 구현이 있다.

Prometheus 익스포터 사용법을 더 알아보려면 [prometheus 예제](https://github.com/open-telemetry/opentelemetry-go-contrib/tree/main/examples/prometheus)를 살펴본다
