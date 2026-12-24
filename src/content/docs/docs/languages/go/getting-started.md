---
title: 예제로 시작하기
description: 5분 안에 앱의 텔레메트리를 얻는다!
---

이 페이지는 Go에서 OpenTelemetry를 시작하는 방법을 설명한다.

간단한 애플리케이션을 수동으로 계측해 [트레이스](/docs/concepts/signals/traces/), [메트릭](/docs/concepts/signals/metrics/), [로그](/docs/concepts/signals/logs/)를 콘솔에 출력하는 방법을 알아본다.

## 사전 요구 사항

다음이 로컬에 설치되어 있는지 확인한다.

- [Go](https://go.dev/) 1.26 이상

## 예제 애플리케이션

다음 예시는 기본 [`net/http`](https://pkg.go.dev/net/http) 애플리케이션을 사용한다. `net/http`를 사용하지 않아도 괜찮다. Gin, Echo 같은 다른 웹 프레임워크에서도 OpenTelemetry Go를 사용할 수 있다. 지원 프레임워크용 라이브러리의 전체 목록은 [레지스트리](/ecosystem/registry/?component=instrumentation&language=go)를 참고한다.

더 정교한 예시는 [examples](https://github.com/open-telemetry/opentelemetry-go-contrib/tree/main/examples)를 참고한다.

### 설정

먼저 새 디렉터리에 `go.mod`를 설정한다.

```shell
go mod init dice
```

### HTTP 서버 만들고 실행하기

같은 폴더에 `app.go` 파일을 만들고 다음 코드를 추가한다.

<?code-excerpt "content-modules/opentelemetry-go-contrib/examples/dice/uninstrumented/app.go" from="package main"?>
```go
package main

import (
	"context"
	"encoding/json"
	"log"
	"net"
	"net/http"
	"os"
	"os/signal"
	"strconv"
	"time"
)

func main() {
	if err := run(); err != nil {
		log.Fatalln(err)
	}
}

func run() (err error) {
 // SIGINT(CTRL+C)를 정상적으로 처리한다.
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt)
	defer stop()

 // HTTP 서버를 시작한다.
	port := os.Getenv("APPLICATION_PORT")
	if port == "" {
		port = "8080"
	}

	srv := &http.Server{
		Addr:         ":" + port,
		BaseContext:  func(net.Listener) context.Context { return ctx },
		ReadTimeout:  time.Second,
		WriteTimeout: 10 * time.Second,
		Handler:      newHTTPHandler(),
	}
	srvErr := make(chan error, 1)
	go func() {
		log.Println("Running HTTP server...")
		srvErr <- srv.ListenAndServe()
	}()

 // 인터럽트를 기다린다.
	select {
	case err = <-srvErr:
  // HTTP 서버를 시작할 때 오류가 발생했다.
		return err
	case <-ctx.Done():
  // 첫 번째 CTRL+C를 기다린다.
  // 가능한 한 빨리 시그널 알림 수신을 중지한다.
		stop()
	}

 // Shutdown이 호출되면 ListenAndServe는 즉시 ErrServerClosed를 반환한다.
	err = srv.Shutdown(context.Background())
	return err
}

func newHTTPHandler() http.Handler {
	mux := http.NewServeMux()

	// Register handlers.
	mux.HandleFunc("/rolldice", handleRolldice)
	return mux
}

func handleRolldice(w http.ResponseWriter, r *http.Request) {
 // 쿼리 파라미터를 파싱한다.
	rollsParam := r.URL.Query().Get("rolls")
	player := r.URL.Query().Get("player")

 // 정의되지 않으면 rolls 기본값은 1이다.
	if rollsParam == "" {
		rollsParam = "1"
	}

 // rolls가 숫자인지 확인한다.
	rolls, err := strconv.Atoi(rollsParam)
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusBadRequest)
		msg := "Parameter rolls must be a positive integer"
		_ = json.NewEncoder(w).Encode(map[string]string{
			"status":  "error",
			"message": msg,
		})
		log.Printf("WARN: %s", msg)
		return
	}

	results, err := rolldice(rolls)
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusInternalServerError)
		log.Printf("ERROR: %v", err)
		return
	}

	if player == "" {
		log.Printf("DEBUG: anonymous player rolled %v", results)
	} else {
		log.Printf("DEBUG: player=%s rolled %v", strconv.Quote(player), results)
	}
	log.Printf("INFO: %s %s -> 200 OK", strconv.Quote(r.Method), strconv.Quote(r.URL.String()))

	if len(results) == 1 {
		writeJSON(w, results[0])
	} else {
		writeJSON(w, results)
	}
}

func writeJSON(w http.ResponseWriter, v any) {
	data, err := json.Marshal(v)
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusInternalServerError)
		log.Printf("ERROR: %v", err)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(data)
}
```

`library.go`라는 파일을 하나 더 만들고 다음 코드를 추가한다.

<?code-excerpt "content-modules/opentelemetry-go-contrib/examples/dice/uninstrumented/library.go" from="package main"?>
```go
package main

import (
	"errors"
	"math/rand/v2"
)

func rolldice(rolls int) ([]int, error) {
	const maxRolls = 1000 // Arbitrary limit to prevent Slice memory allocation with excessive size value.

	if rolls > maxRolls {
		return nil, errors.New("rolls parameter exceeds maximum allowed value")
	}

	if rolls <= 0 {
		return nil, errors.New("rolls must be positive")
	}

	if rolls == 1 {
		return []int{rollOnce()}, nil
	}

	results := make([]int, rolls)
	for i := range rolls {
		results[i] = rollOnce()
	}
	return results, nil
}

// rollOnce는 1에서 6 사이의 난수를 반환한다.
func rollOnce() int {
	roll := 1 + rand.IntN(6) //nolint:gosec // G404: Use of weak random number generator (math/rand instead of crypto/rand) is ignored as this is not security-sensitive.
	return roll
}
```

다음 명령으로 애플리케이션을 빌드하고 실행한다.

```shell
go run .
```

브라우저에서 <http://localhost:8080/rolldice>를 열어 주사위 하나를 굴린다. 이름을 지정한 플레이어로 주사위 세 개를 굴리려면 <http://localhost:8080/rolldice?player=Alice&rolls=3>을 연다. 계측을 추가하기 전에 Ctrl+C로 서버를 중지한다.

## OpenTelemetry 계측 추가하기

이제 샘플 앱에 OpenTelemetry 계측을 추가하는 방법을 살펴본다. 자신의 애플리케이션을 사용해도 따라 할 수 있지만, 코드가 조금 다를 수 있다.

### OpenTelemetry SDK 초기화

먼저 OpenTelemetry SDK를 초기화한다. 텔레메트리를 내보내는 모든 애플리케이션에 *필수*다.

OpenTelemetry SDK 부트스트래핑 코드를 담은 `otel.go`를 만든다.

<?code-excerpt path-base="content-modules/opentelemetry-go-contrib/examples/dice/instrumented"?>

<?code-excerpt "otel.go" from="package main"?>
```go
package main

import (
	"context"
	"errors"
	"time"

	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/exporters/stdout/stdoutlog"
	"go.opentelemetry.io/otel/exporters/stdout/stdoutmetric"
	"go.opentelemetry.io/otel/exporters/stdout/stdouttrace"
	"go.opentelemetry.io/otel/propagation"
	"go.opentelemetry.io/otel/sdk/log"
	"go.opentelemetry.io/otel/sdk/metric"
	"go.opentelemetry.io/otel/sdk/resource"
	"go.opentelemetry.io/otel/sdk/trace"

	"go.opentelemetry.io/contrib/bridges/otelslog"
)

var logger = otelslog.NewLogger(name)

// setupOTelSDK는 OpenTelemetry 파이프라인을 부트스트랩한다.
// 오류를 반환하지 않으면 올바른 정리를 위해 shutdown을 반드시 호출한다.
func setupOTelSDK(ctx context.Context) (func(context.Context) error, error) {
	var shutdownFuncs []func(context.Context) error
	var err error

 // shutdown은 shutdownFuncs로 등록한 정리 함수를 호출한다.
 // 호출에서 발생한 오류는 하나로 합친다.
 // 등록한 정리 함수는 각각 한 번만 호출된다.
	shutdown := func(ctx context.Context) error {
		var err error
		for _, fn := range shutdownFuncs {
			err = errors.Join(err, fn(ctx))
		}
		shutdownFuncs = nil
		return err
	}

 // handleErr는 정리를 위해 shutdown을 호출하고 모든 오류가 반환되게 한다.
	handleErr := func(inErr error) {
		err = errors.Join(inErr, shutdown(ctx))
	}

	res, resErr := resource.New(
		ctx,
		resource.WithFromEnv(), // Parses OTEL_SERVICE_NAME and OTEL_RESOURCE_ATTRIBUTES.
		resource.WithProcess(),
		resource.WithHost(),
		resource.WithTelemetrySDK(),
		resource.WithOS(),
		resource.WithContainer(),
	)
	if resErr != nil {
		handleErr(resErr)
		return shutdown, resErr
	}

 // 전파자를 설정한다.
	prop := newPropagator()
	otel.SetTextMapPropagator(prop)

 // 트레이스 프로바이더를 설정한다.
	tracerProvider, err := newTracerProvider(res)
	if err != nil {
		handleErr(err)
		return shutdown, err
	}
	shutdownFuncs = append(shutdownFuncs, tracerProvider.Shutdown)
	otel.SetTracerProvider(tracerProvider)

 // 미터 프로바이더를 설정한다.
	meterProvider, err := newMeterProvider(res)
	if err != nil {
		handleErr(err)
		return shutdown, err
	}
	shutdownFuncs = append(shutdownFuncs, meterProvider.Shutdown)
	otel.SetMeterProvider(meterProvider)

 // 로거 프로바이더를 설정한다.
	loggerProvider, err := newLoggerProvider(res)
	if err != nil {
		handleErr(err)
		return shutdown, err
	}
	shutdownFuncs = append(shutdownFuncs, loggerProvider.Shutdown)
	otel.SetLoggerProvider(loggerProvider)

	return shutdown, err
}

func newPropagator() propagation.TextMapPropagator {
	return propagation.NewCompositeTextMapPropagator(
		propagation.TraceContext{},
		propagation.Baggage{},
	)
}

func newTracerProvider(res *resource.Resource) (*trace.TracerProvider, error) {
	traceExporter, err := stdouttrace.New(
		stdouttrace.WithPrettyPrint(),
	)
	if err != nil {
		return nil, err
	}

	tracerProvider := trace.NewTracerProvider(
		trace.WithBatcher(traceExporter,
   // 기본값은 5s다. 시연을 위해 1s로 설정한다.
			trace.WithBatchTimeout(time.Second)),
		trace.WithResource(res),
	)
	return tracerProvider, nil
}

func newMeterProvider(res *resource.Resource) (*metric.MeterProvider, error) {
	metricExporter, err := stdoutmetric.New(stdoutmetric.WithPrettyPrint())
	if err != nil {
		return nil, err
	}

	meterProvider := metric.NewMeterProvider(
		metric.WithReader(metric.NewPeriodicReader(metricExporter,
   // 기본값은 1m이다. 시연을 위해 3s로 설정한다.
			metric.WithInterval(3*time.Second))),
		metric.WithResource(res),
	)
	return meterProvider, nil
}

func newLoggerProvider(res *resource.Resource) (*log.LoggerProvider, error) {
	logExporter, err := stdoutlog.New(stdoutlog.WithPrettyPrint())
	if err != nil {
		return nil, err
	}

	loggerProvider := log.NewLoggerProvider(
		log.WithProcessor(log.NewBatchProcessor(logExporter)),
		log.WithResource(res),
	)
	return loggerProvider, nil
}
```

:::tip
앞의 예시는 시연을 위해 콘솔(stdout) 익스포터를 사용한다. [`autoexport`](https://pkg.go.dev/go.opentelemetry.io/contrib/exporters/autoexport) 패키지를 사용하면 `OTEL_TRACES_EXPORTER`, `OTEL_METRICS_EXPORTER`, `OTEL_LOGS_EXPORTER`, `OTEL_EXPORTER_OTLP_ENDPOINT` 같은 환경 변수로 익스포터를 구성할 수 있다. 자세한 내용은 [익스포터](/docs/languages/go/exporters/)를 참고한다.
:::

트레이싱이나 메트릭 중 하나만 사용한다면 해당하지 않는 TracerProvider 또는 MeterProvider 초기화 코드는 생략할 수 있다.

### HTTP 서버 계측하기

이제 OpenTelemetry SDK를 초기화했으므로 HTTP 서버를 계측할 수 있다.

OpenTelemetry SDK를 초기화하고 `otelhttp` 계측 라이브러리로 HTTP 서버를 계측하도록 `app.go`를 교체한다. 핸들러는 OpenTelemetry 로그 브리지도 사용해 애플리케이션 로그를 콘솔에 보낸다.

<?code-excerpt "app.go" from="package main"?>
```go
package main

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"net"
	"net/http"
	"os"
	"os/signal"
	"strconv"
	"time"

	"go.opentelemetry.io/contrib/instrumentation/net/http/otelhttp"
)

func main() {
	if err := run(); err != nil {
		log.Fatalln(err)
	}
}

func run() error {
 // SIGINT(CTRL+C)를 정상적으로 처리한다.
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt)
	defer stop()

 // OpenTelemetry를 설정한다.
	otelShutdown, err := setupOTelSDK(ctx)
	if err != nil {
		return err
	}
 // 누수가 없도록 종료를 올바르게 처리한다.
	defer func() {
		err = errors.Join(err, otelShutdown(context.Background()))
	}()

 // HTTP 서버를 시작한다.
	port := os.Getenv("APPLICATION_PORT")
	if port == "" {
		port = "8080"
	}
	srv := &http.Server{
		Addr:         ":" + port,
		BaseContext:  func(net.Listener) context.Context { return ctx },
		ReadTimeout:  time.Second,
		WriteTimeout: 10 * time.Second,
		Handler:      newHTTPHandler(),
	}
	srvErr := make(chan error, 1)
	go func() {
		srvErr <- srv.ListenAndServe()
	}()

 // 인터럽트를 기다린다.
	select {
	case err = <-srvErr:
  // HTTP 서버를 시작할 때 오류가 발생했다.
		return err
	case <-ctx.Done():
  // 첫 번째 CTRL+C를 기다린다.
  // 가능한 한 빨리 시그널 알림 수신을 중지한다.
		stop()
	}

 // Shutdown이 호출되면 ListenAndServe는 즉시 ErrServerClosed를 반환한다.
	err = srv.Shutdown(context.Background())
	return err
}

func newHTTPHandler() http.Handler {
	mux := http.NewServeMux()

	// Register handlers.
	mux.Handle("/rolldice", http.HandlerFunc(handleRolldice))

 // 서버 전체에 HTTP 계측을 추가한다.
	handler := otelhttp.NewHandler(mux, "/")
	return handler
}

func handleRolldice(w http.ResponseWriter, r *http.Request) {
 // 쿼리 파라미터를 파싱한다.
	rollsParam := r.URL.Query().Get("rolls")
	player := r.URL.Query().Get("player")

 // 정의되지 않으면 rolls 기본값은 1이다.
	if rollsParam == "" {
		rollsParam = "1"
	}

 // rolls가 숫자인지 확인한다.
	rolls, err := strconv.Atoi(rollsParam)
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusBadRequest)
		msg := "Parameter rolls must be a positive integer"
		_ = json.NewEncoder(w).Encode(map[string]string{
			"status":  "error",
			"message": msg,
		})
		logger.WarnContext(r.Context(), msg)
		return
	}

	results, err := rollDice(r.Context(), rolls)
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusInternalServerError)
		logger.ErrorContext(r.Context(), err.Error())
		return
	}

	if player == "" {
		logger.DebugContext(r.Context(), "anonymous player rolled", "results", results)
	} else {
		logger.DebugContext(r.Context(), "player rolled dice", "player", player, "results", results)
	}
	logger.InfoContext(r.Context(), "Some player rolled a dice.", "method", r.Method, "path", r.URL.Path, "status", http.StatusOK)

	w.Header().Set("Content-Type", "application/json")
	if len(results) == 1 {
		writeJSON(r.Context(), w, results[0])
	} else {
		writeJSON(r.Context(), w, results)
	}
}

func writeJSON(ctx context.Context, w http.ResponseWriter, v any) {
	data, err := json.Marshal(v)
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusInternalServerError)
		logger.ErrorContext(ctx, "json encode failed", "error", err)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(data)
}
```

### 사용자 정의 계측 추가하기

계측 라이브러리는 인바운드·아웃바운드 HTTP 요청처럼 시스템 경계의 텔레메트리를 수집하지만, 애플리케이션 내부에서 일어나는 일은 수집하지 않는다. 그러려면 사용자 정의 [수동 계측](/docs/languages/go/instrumentation/)을 작성해야 한다.

`library.go`를 OpenTelemetry API로 계측한 주사위 로직으로 교체한다. 이 코드는 주사위 굴리기 작업과 주사위 하나하나에 대한 스팬을 추가하고, 굴린 주사위 수와 결과에 대한 메트릭을 기록한다.

<?code-excerpt "library.go" from="package main"?>
```go
package main

import (
	"context"
	"errors"
	"math/rand/v2"
	"sync/atomic"

	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/codes"
	"go.opentelemetry.io/otel/metric"
)

const name = "go.opentelemetry.io/contrib/examples/dice"

var (
	tracer = otel.Tracer(name)
	meter  = otel.Meter(name)

	rollCnt        metric.Int64Counter
	outcomeHist    metric.Int64Histogram
	lastRollsGauge metric.Int64ObservableGauge
	lastRolls      atomic.Int64
)

func init() {
	var err error
	rollCnt, err = meter.Int64Counter("dice.rolls",
		metric.WithDescription("Number of dice rolled"),
		metric.WithUnit("{roll}"))
	if err != nil {
		panic(err)
	}

	outcomeHist, err = meter.Int64Histogram(
		"dice.outcome",
		metric.WithDescription("Distribution of dice outcomes (1-6)"),
		metric.WithUnit("{count}"),
	)
	if err != nil {
		panic(err)
	}

	lastRollsGauge, err = meter.Int64ObservableGauge(
		"dice.last.rolls",
		metric.WithDescription("The most recent rolled value"),
	)
	if err != nil {
		panic(err)
	}

 // 게이지 콜백을 등록한다.
	_, err = meter.RegisterCallback(
		func(_ context.Context, o metric.Observer) error {
			o.ObserveInt64(lastRollsGauge, lastRolls.Load())
			return nil
		},
		lastRollsGauge,
	)
	if err != nil {
		panic(err)
	}
}

func rollDice(ctx context.Context, rolls int) ([]int, error) {
	const maxRolls = 1000 // Arbitrary limit to prevent Slice memory allocation with excessive size value.

	ctx, span := tracer.Start(ctx, "rollDice")
	defer span.End()

	rollsAttr := attribute.Int("rolls", rolls)
	span.SetAttributes(rollsAttr)

	if rolls > maxRolls {
		err := errors.New("rolls parameter exceeds maximum allowed value")
		span.RecordError(err) //nolint:forbidigo // RecordError is used here to demonstrate error recording in spans as required by the specification.
		span.SetStatus(codes.Error, err.Error())
		return nil, err
	}

	if rolls <= 0 {
		err := errors.New("rolls must be positive")
		span.RecordError(err) //nolint:forbidigo // RecordError is used here to demonstrate error recording in spans as required by the specification.
		span.SetStatus(codes.Error, err.Error())
		return nil, err
	}

	results := make([]int, rolls)
	for i := range results {
		results[i] = rollOnce(ctx)
		outcomeHist.Record(ctx, int64(results[i]))
	}

	rollCnt.Add(ctx, int64(rolls), metric.WithAttributes(rollsAttr))
	lastRolls.Store(int64(rolls))
	return results, nil
}

// rollOnce는 1에서 6 사이의 난수를 반환한다.
func rollOnce(ctx context.Context) int {
	_, span := tracer.Start(ctx, "rollOnce")
	defer span.End()

	roll := 1 + rand.IntN(6) //nolint:gosec // G404: Use of weak random number generator (math/rand instead of crypto/rand) is ignored as this is not security-sensitive.

	rollValueAttr := attribute.Int("roll.value", roll)
	span.SetAttributes(rollValueAttr)

	return roll
}
```

트레이싱이나 메트릭 중 하나만 사용한다면 다른 텔레메트리 유형을 계측하는 코드는 생략할 수 있다.

### 애플리케이션 실행하기

다음 명령으로 애플리케이션을 빌드하고 실행한다.

```sh
go mod tidy
export OTEL_RESOURCE_ATTRIBUTES="service.name=dice,service.version=0.1.0"
go run .
```

브라우저에서 <http://localhost:8080/rolldice?player=Alice&rolls=3>을 연다. 콘솔에는 HTTP 서버 스팬, `rollDice`라는 자식 스팬, 주사위마다 하나씩인 `rollOnce` 스팬이 표시된다. 애플리케이션은 플레이어 이름과 주사위 결과를 담은 `DEBUG` 로그 레코드와, 요청 메서드, 경로, 상태 코드를 담은 `INFO` 로그 레코드를 내보낸다.

다음 메트릭 내보내기 이후에는 굴린 주사위 수를 담은 `dice.rolls` 카운터, 개별 결과의 분포를 담은 `dice.outcome` 히스토그램, 가장 최근에 굴린 주사위 수를 담은 `dice.last.rolls` 게이지가 표시된다. HTTP 계측은 요청 메트릭도 기록한다.

<details>
<summary>콘솔 출력에서 선택한 필드 보기</summary>

주사위 값을 담은 `rollOnce` 스팬 하나:

```json
{
  "Name": "rollOnce",
  "Attributes": [{ "roll.value": 2 }]
}
```

플레이어 이름과 주사위 결과를 담은 `DEBUG` 로그 레코드:

```json
{
  "SeverityText": "DEBUG",
  "Body": "player rolled dice",
  "Attributes": [{ "player": "Alice" }, { "results": [1, 1, 2] }]
}
```

요청에 대한 `INFO` 로그 레코드:

```json
{
  "SeverityText": "INFO",
  "Body": "Some player rolled a dice.",
  "Attributes": [
    { "method": "GET" },
    { "path": "/rolldice" },
    { "status": 200 }
  ]
}
```

주사위 세 개를 굴리는 요청 한 번 뒤의 `dice.rolls` 카운터:

```json
{
  "Name": "dice.rolls",
  "Unit": "{roll}",
  "Data": {
    "Temporality": "CumulativeTemporality",
    "IsMonotonic": true,
    "DataPoints": [{ "Attributes": { "rolls": 3 }, "Value": 3 }]
  }
}
```

</details>

## 다음 단계

코드 계측에 관한 자세한 내용은 [수동 계측](/docs/languages/go/instrumentation/) 문서를 참고한다.

하나 이상의 텔레메트리 백엔드로 [텔레메트리 데이터를 내보내기](/docs/languages/go/exporters/) 위해 알맞은 익스포터도 구성해야 한다.

더 복잡한 예시를 살펴보고 싶다면 [OpenTelemetry Demo](/docs/demo/)를 확인한다. 여기에는 Go 기반의 [Checkout Service](/docs/demo/services/checkout/)와 [Product Catalog Service](/docs/demo/services/product-catalog/)가 포함되어 있다.
