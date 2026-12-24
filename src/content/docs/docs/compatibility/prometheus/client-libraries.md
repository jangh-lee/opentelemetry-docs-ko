---
title: Prometheus 클라이언트 라이브러리와 OpenTelemetry 비교
sidebar:
  label: 클라이언트 라이브러리
---

<?code-excerpt path-base="content-modules/opentelemetry-java-examples/doc-snippets/prometheus-compatibility"?>

:::note
이 페이지는 Java와 Go를 다룬다. 다른 언어의 예제는 추가할 예정이다.
:::

이 가이드는 [Prometheus 클라이언트 라이브러리](https://prometheus.io/docs/instrumenting/clientlibs/)에 익숙하고, OpenTelemetry 메트릭 API와 SDK에서 대응하는 패턴을 알고 싶은 개발자를 위한 것이다. 가장 흔한 패턴을 다루지만 모든 것을 망라하지는 않는다.

## 개념 차이

코드를 보기 전에 두 시스템의 구조적 차이 몇 가지를 이해하면 도움이 된다. [Prometheus 및 OpenMetrics 호환성](/docs/specs/otel/compatibility/prometheus_and_openmetrics/) 명세는 두 시스템 사이의 전체 변환 규칙을 문서화한다. 이 절에서는 새 계측 코드를 작성할 때 가장 관련이 큰 차이를 다룬다.

### 레지스트리(MeterProvider)

Prometheus에서는 메트릭을 레지스트리에 등록하며, 기본값은 전역 레지스트리다. 코드 어디에서나 메트릭을 선언할 수 있고 등록하면 스크레이프할 수 있게 된다. 익스포터(HTTP 서버 또는 OTLP 푸시)는 별도의 독립된 단계에서 레지스트리에 연결한다.

OpenTelemetry에서 `MeterProvider`와 `Meter`는 메트릭 API의 일부다. `MeterProvider`에서 라이브러리나 컴포넌트 범위의 `Meter`를 얻고, 그 `Meter`로 측정 도구(instrument)를 만든다. 측정값을 어떻게 처리할지, 즉 어떤 익스포터가 받고, 어떻게 집계하고, 어떤 주기로 처리할지는 `MeterProvider`에 바인딩된 SDK와 그 구성이 결정한다. 이는 계측 코드 자체와 분리되어 있다([API와 SDK](#otel-api-and-sdk) 참고).

OpenTelemetry는 Prometheus처럼 전역 `MeterProvider`(계측 코드에서 명시적으로 연결할 필요가 없다)와, 이를 지원하는 라이브러리에 전달할 수 있는 명시적 `MeterProvider` 인스턴스를 모두 지원한다.

### 레이블 이름(속성)

Prometheus는 메트릭을 만들 때 레이블 *이름*을 선언해야 한다. 레이블 *값*은 기록 시점에 `labelValues(...)`로 바인딩한다.

OpenTelemetry에는 사전 레이블 선언이 없다. 속성 키와 값은 측정 시점에 `Attributes`로 함께 제공한다.

### 명명 규칙

Prometheus는 `snake_case` 메트릭 이름을 사용한다. 카운터 이름은 `_total`로 끝난다. 모든 메트릭이 평면적인 전역 네임스페이스를 공유하므로, 관례상 충돌을 피하려고 Prometheus 메트릭 이름 앞에 애플리케이션이나 라이브러리 이름을 붙인다(예: `smart_home_hvac_on_seconds_total`).

OpenTelemetry는 관례상 [점으로 구분한 이름](/docs/specs/semconv/general/naming/)을 사용한다. 소유 관계와 네임스페이스는 계측 범위(instrumentation scope, `Meter` 이름, 예: `smart.home`)에 담기므로 메트릭 이름 자체에는 접두사가 필요 없다(예: `hvac.on`). Prometheus로 내보낼 때 익스포터가 이름을 변환한다. 점은 밑줄이 되고, 단위 약어는 전체 단어로 확장되며(예: `s` → `seconds`), 카운터에는 `_total` 접미사가 붙는다. 단위가 `s`이고 이름이 `hvac.on`인 OpenTelemetry 카운터는 `hvac_on_seconds_total`로 내보내진다. 전체 이름 변환 규칙은 [호환성 명세](/docs/specs/otel/compatibility/prometheus_and_openmetrics/)를 참고한다. 변환 전략은 구성할 수 있다. 예를 들어 UTF-8 문자를 보존하거나 단위 및 타입 접미사를 생략할 수 있다. 자세한 내용은 [Prometheus 익스포터](/docs/specs/otel/metrics/sdk_exporters/prometheus/) 구성 레퍼런스를 참고한다.

### 상태 저장 및 콜백 측정 도구

두 시스템은 모두 두 가지 기록 방식을 지원한다.

- **Prometheus**는 누적값을 자체적으로 유지하는 _상태 저장_ 측정
  도구(`Counter`, `Gauge`)와, 스크레이프 시점에 콜백을 호출해 현재 값을
  반환하는 함수 기반 측정 도구를 구분한다. 명칭은 클라이언트 라이브러리마다
  다르다(Go는 `GaugeFunc`/`CounterFunc`, Java는
  `GaugeWithCallback`/`CounterWithCallback`).
- **OpenTelemetry**는 이를 _동기_(counter, histogram 등)와 _비동기_(등록한
  콜백으로 관측)라고 부른다. 의미는 같다.

또한 Prometheus의 `Gauge`는 OTel의 두 가지 측정 도구 타입을 아우른다. 온도처럼 비가산적인 값에는 `Gauge`, 활성 연결 수처럼 증감할 수 있는 가산적인 값에는 `UpDownCounter`를 쓴다. 자세한 내용은 [게이지](#gauge)를 참고한다.

<a id="otel-api-and-sdk"></a>

### OTel: API와 SDK

OpenTelemetry는 **API** 패키지와 **SDK** 패키지의 2계층 설계로 계측과 구성을 분리한다. API는 메트릭을 기록하는 데 사용하는 인터페이스를 정의한다. SDK는 구현, 즉 구체적인 프로바이더, 익스포터, 처리 파이프라인을 제공한다.

계측 코드는 API에만 의존해야 한다. SDK는 애플리케이션 시작 시 한 번 구성해 API 참조에 연결하고, 그 참조를 나머지 코드베이스에 전달한다. 이렇게 하면 계측 라이브러리 코드가 특정 SDK 버전에서 분리되고, 테스트할 때 no-op 구현으로 바꾸기 쉽다.

### OTel: 계측 범위

Prometheus 메트릭은 전역이다. 프로세스의 모든 메트릭이 같은 평면 네임스페이스를 공유하며 이름과 레이블로만 식별된다.

OpenTelemetry는 측정 도구 그룹마다 이름과 선택적 버전(예: `smart.home`)으로 식별되는 `Meter`에 범위를 지정한다. Prometheus로 내보낼 때는 범위 이름과 버전이 모든 메트릭 포인트에 `otel_scope_name`과 `otel_scope_version` 레이블로 추가된다. 그 밖의 범위 속성도 `otel_scope_[attr name]`이라는 이름의 레이블로 추가된다. 이 레이블은 자동으로 나타나므로 Prometheus 사용자에게는 낯설 수 있다. 익스포터의 `without_scope_info` 옵션으로 생략할 수 있다. 자세한 내용은 [Prometheus 익스포터](/docs/specs/otel/metrics/sdk_exporters/prometheus/) 구성 레퍼런스를 참고한다. 범위 정보 생략은 각 메트릭 이름이 단일 범위에서만 생성될 때에만 안전하다. 두 범위가 같은 이름의 메트릭을 내보내면 범위 레이블만이 둘을 구분한다. 이 레이블이 없으면 출처를 구분할 방법이 없는 중복 시계열이 생기고, Prometheus에서 잘못된 출력이 된다.

### OTel: 집계 시간성

Prometheus 메트릭은 항상 누적(cumulative) 방식이다. OpenTelemetry는 누적과 델타 집계 시간성(temporality)을 모두 지원하지만, Prometheus 익스포터는 모든 측정 도구에 누적을 강제한다. Prometheus에서 마이그레이션하는 개발자에게는 이 점이 드러나지 않으며, 이미 의존하던 동작이 유지된다.

### OTel: 리소스 속성

Prometheus는 `job`과 `instance` 레이블로 스크레이프 대상을 식별하며, 이 레이블은 Prometheus 서버가 스크레이프 시점에 추가한다.

OpenTelemetry에는 `Resource`가 있다. 프로세스의 모든 텔레메트리에 붙는 구조화된 메타데이터로, `service.name`이나 `service.instance.id` 같은 속성을 가진다. Prometheus로 내보낼 때 익스포터는 리소스 속성을 `job`과 `instance` 레이블에 매핑하고, 남은 속성은 `target_info` 메트릭으로 노출한다(`target_info`는 OpenMetrics 1.0 관례다. 현재 Prometheus에서 직접 내보내고 있다면 OTel에서는 리소스 속성을 설정하는 것이 대응 방법이다). 정확한 매핑 규칙은 [호환성 명세](/docs/specs/otel/compatibility/prometheus_and_openmetrics/)를 참고한다. `target_info` 메트릭은 `without_target_info`로 생략할 수 있고, 특정 리소스 속성은 `with_resource_constant_labels`로 메트릭 수준 레이블로 승격할 수 있다. 자세한 내용은 [Prometheus 익스포터](/docs/specs/otel/metrics/sdk_exporters/prometheus/) 구성 레퍼런스를 참고한다.

<a id="initialization"></a>

## 초기화

아래 예제는 Prometheus 스크레이프 엔드포인트 노출과 OTLP 엔드포인트로의 푸시라는 두 가지 주요 배포 패턴을 다룬다.

### Prometheus 스크레이프 엔드포인트 노출

<div class="otel-tabs">
<input type="radio" name="tabs-12" id="tab-12-1" checked /><label for="tab-12-1">Java</label>
<section>

Prometheus

<?code-excerpt "src/main/java/otel/PrometheusScrapeInit.java"?>

```java
package otel;

import io.prometheus.metrics.core.metrics.Counter;
import io.prometheus.metrics.exporter.httpserver.HTTPServer;
import java.io.IOException;

public class PrometheusScrapeInit {
  public static void main(String[] args) throws IOException, InterruptedException {
    // 카운터를 만들어 기본 PrometheusRegistry에 등록한다.
    Counter doorOpens =
        Counter.builder()
            .name("door_opens_total")
            .help("Total number of times a door has been opened")
            .labelNames("door")
            .register();

    // HTTP 서버를 시작한다. Prometheus가 http://localhost:9464/metrics를 스크레이프한다.
    HTTPServer server = HTTPServer.builder().port(9464).buildAndStart();
    Runtime.getRuntime().addShutdownHook(new Thread(server::close));

    doorOpens.labelValues("front").inc();

    Thread.currentThread().join(); // sleep forever
  }
}
```

OpenTelemetry

<?code-excerpt "src/main/java/otel/OtelScrapeInit.java"?>

```java
package otel;

import io.opentelemetry.api.OpenTelemetry;
import io.opentelemetry.api.common.AttributeKey;
import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.api.metrics.LongCounter;
import io.opentelemetry.api.metrics.Meter;
import io.opentelemetry.exporter.prometheus.PrometheusHttpServer;
import io.opentelemetry.sdk.OpenTelemetrySdk;
import io.opentelemetry.sdk.metrics.SdkMeterProvider;

public class OtelScrapeInit {
  // 속성 키를 미리 할당하고, 값이 정적이면 Attributes 객체 전체를 미리 할당한다.
  private static final AttributeKey<String> DOOR = AttributeKey.stringKey("door");
  private static final Attributes FRONT_DOOR = Attributes.of(DOOR, "front");

  public static void main(String[] args) throws InterruptedException {
    // SDK 구성: /metrics를 제공하는 Prometheus 리더를 등록한다.
    OpenTelemetrySdk sdk =
        OpenTelemetrySdk.builder()
            .setMeterProvider(
                SdkMeterProvider.builder()
                    .registerMetricReader(PrometheusHttpServer.builder().setPort(9464).build())
                    .build())
            .build();
    Runtime.getRuntime().addShutdownHook(new Thread(sdk::close));

    // 계측 코드는 SDK 타입이 아니라 OpenTelemetry API 타입을 직접 사용한다.
    OpenTelemetry openTelemetry = sdk;

    // 메트릭은 http://localhost:9464/metrics에서 제공된다.
    Meter meter = openTelemetry.getMeter("smart.home");
    LongCounter doorOpens =
        meter
            .counterBuilder("door.opens")
            .setDescription("Total number of times a door has been opened")
            .build();

    doorOpens.add(1, FRONT_DOOR);

    Thread.currentThread().join(); // sleep forever
  }
}
```

</section>
<input type="radio" name="tabs-12" id="tab-12-2" /><label for="tab-12-2">Go</label>
<section>

<?code-excerpt path-base="content-modules/opentelemetry-go-contrib/examples/prometheus-compatibility"?>

Prometheus

<?code-excerpt "prometheus_scrape_init.go"?>

```go
package main

import (
	"net/http"

	"github.com/prometheus/client_golang/prometheus"
	"github.com/prometheus/client_golang/prometheus/promhttp"
)

func main() {
 // 카운터를 만들어 사용자 정의 레지스트리에 등록한다.
	reg := prometheus.NewRegistry()
	doorOpens := prometheus.NewCounterVec(prometheus.CounterOpts{
		Name: "door_opens_total",
		Help: "Total number of times a door has been opened",
	}, []string{"door"})
	reg.MustRegister(doorOpens)

	// Prometheus scrapes http://localhost:9464/metrics.
	http.Handle("/metrics", promhttp.HandlerFor(reg, promhttp.HandlerOpts{}))
	go http.ListenAndServe(":9464", nil) //nolint:errcheck

	doorOpens.WithLabelValues("front").Inc()

	select {} // sleep forever
}
```

OpenTelemetry

<?code-excerpt "otel_scrape_init.go"?>

```go
package main

import (
	"context"
	"net/http"

	"github.com/prometheus/client_golang/prometheus/promhttp"
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/exporters/prometheus"
	"go.opentelemetry.io/otel/metric"
	sdkmetric "go.opentelemetry.io/otel/sdk/metric"
)

func main() {
	ctx := context.Background()
 // SDK 구성: /metrics를 제공하는 Prometheus 리더를 등록한다.
	exporter, err := prometheus.New()
	if err != nil {
		panic(err)
	}
	provider := sdkmetric.NewMeterProvider(sdkmetric.WithReader(exporter))
	defer provider.Shutdown(ctx) //nolint:errcheck

 // 메트릭은 http://localhost:9464/metrics에서 제공된다.
	http.Handle("/metrics", promhttp.Handler())
	go http.ListenAndServe(":9464", nil) //nolint:errcheck

 // 계측 코드는 SDK가 아니라 API를 직접 사용한다.
	meter := provider.Meter("smart.home")
	doorOpens, err := meter.Int64Counter("door.opens",
		metric.WithDescription("Total number of times a door has been opened"))
	if err != nil {
		panic(err)
	}

	doorOpens.Add(ctx, 1, metric.WithAttributes(attribute.String("door", "front")))

	select {} // sleep forever
}
```

</section>
</div>

### OTLP 엔드포인트로 메트릭 푸시

<div class="otel-tabs">
<input type="radio" name="tabs-13" id="tab-13-1" checked /><label for="tab-13-1">Java</label>
<section>

Prometheus

<?code-excerpt path-base="content-modules/opentelemetry-java-examples/doc-snippets/prometheus-compatibility"?>
<?code-excerpt "src/main/java/otel/PrometheusOtlpInit.java"?>

```java
package otel;

import io.prometheus.metrics.core.metrics.Counter;
import io.prometheus.metrics.exporter.opentelemetry.OpenTelemetryExporter;

public class PrometheusOtlpInit {
  public static void main(String[] args) throws Exception {
    // 카운터를 만들어 기본 PrometheusRegistry에 등록한다.
    Counter doorOpens =
        Counter.builder()
            .name("door_opens_total")
            .help("Total number of times a door has been opened")
            .labelNames("door")
            .register();

    // OTLP 익스포터를 시작한다. 기본 PrometheusRegistry에서 읽어
    // 고정 간격으로 구성한 엔드포인트에 메트릭을 푸시한다.
    OpenTelemetryExporter exporter =
        OpenTelemetryExporter.builder()
            .protocol("http/protobuf")
            .endpoint("http://localhost:4318")
            .intervalSeconds(60)
            .buildAndStart();
    Runtime.getRuntime().addShutdownHook(new Thread(exporter::close));

    doorOpens.labelValues("front").inc();

    Thread.currentThread().join(); // sleep forever
  }
}
```

OpenTelemetry

<?code-excerpt "src/main/java/otel/OtelOtlpInit.java"?>

```java
package otel;

import io.opentelemetry.api.OpenTelemetry;
import io.opentelemetry.api.metrics.LongCounter;
import io.opentelemetry.api.metrics.Meter;
import io.opentelemetry.exporter.otlp.http.metrics.OtlpHttpMetricExporter;
import io.opentelemetry.sdk.OpenTelemetrySdk;
import io.opentelemetry.sdk.metrics.SdkMeterProvider;
import io.opentelemetry.sdk.metrics.export.PeriodicMetricReader;
import java.time.Duration;

public class OtelOtlpInit {
  public static void main(String[] args) throws InterruptedException {
    // SDK 구성: 고정 간격으로 OTLP/HTTP를 통해 메트릭을 내보낸다.
    OpenTelemetrySdk sdk =
        OpenTelemetrySdk.builder()
            .setMeterProvider(
                SdkMeterProvider.builder()
                    .registerMetricReader(
                        PeriodicMetricReader.builder(
                                OtlpHttpMetricExporter.builder()
                                    .setEndpoint("http://localhost:4318")
                                    .build())
                            .setInterval(Duration.ofSeconds(60))
                            .build())
                    .build())
            .build();
    Runtime.getRuntime().addShutdownHook(new Thread(sdk::close));

    // 계측 코드는 SDK 타입이 아니라 OpenTelemetry API 타입을 직접 사용한다.
    OpenTelemetry openTelemetry = sdk;

    Meter meter = openTelemetry.getMeter("smart.home");
    LongCounter doorOpens =
        meter
            .counterBuilder("door.opens")
            .setDescription("Total number of times a door has been opened")
            .build();

    doorOpens.add(1);

    Thread.currentThread().join(); // sleep forever
  }
}
```

</section>
<input type="radio" name="tabs-13" id="tab-13-2" /><label for="tab-13-2">Go</label>
<section>

<?code-excerpt path-base="content-modules/opentelemetry-go-contrib/examples/prometheus-compatibility"?>

Prometheus

Prometheus Go 클라이언트 라이브러리에는 OTLP 푸시 익스포터가 없다.

OpenTelemetry

<?code-excerpt "otel_otlp_init.go"?>

```go
package main

import (
	"context"

	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/exporters/otlp/otlpmetric/otlpmetrichttp"
	"go.opentelemetry.io/otel/metric"
	sdkmetric "go.opentelemetry.io/otel/sdk/metric"
)

func main() {
	ctx := context.Background()
 // SDK 구성: 고정 간격으로 OTLP/HTTP를 통해 메트릭을 내보낸다.
 // 엔드포인트 기본값은 localhost:4318이며
 // OTEL_EXPORTER_OTLP_ENDPOINT 환경 변수로 구성할 수 있다.
	exporter, err := otlpmetrichttp.New(ctx)
	if err != nil {
		panic(err)
	}
	provider := sdkmetric.NewMeterProvider(
		sdkmetric.WithReader(sdkmetric.NewPeriodicReader(exporter)),
	)
	defer provider.Shutdown(ctx) //nolint:errcheck

	meter := provider.Meter("smart.home")
	doorOpens, err := meter.Int64Counter("door.opens",
		metric.WithDescription("Total number of times a door has been opened"))
	if err != nil {
		panic(err)
	}

	doorOpens.Add(ctx, 1, metric.WithAttributes(attribute.String("door", "front")))

	select {} // sleep forever
}
```

</section>
</div>

## 카운터

카운터는 단조 증가하는 값을 기록한다. Prometheus `Counter`는 OpenTelemetry `Counter` 측정 도구에 대응한다.

- **단위 인코딩**: Prometheus는 단위를 메트릭 이름에
  넣는다(`hvac_on_seconds_total`). OpenTelemetry는 이름(`hvac.on`)과
  단위(`s`)를 분리하며, Prometheus 익스포터가 단위 접미사를 자동으로 붙인다.

### 카운터

Prometheus `Counter`에는 OpenTelemetry에 대응 기능이 없는 시계열 관리 기능이 두 가지 있다.

- **시계열 사전 초기화**: Prometheus 클라이언트는 레이블 값 조합을 미리
  초기화해, 기록하기 전에도 스크레이프 출력에 값 0으로 나타나게 할 수 있다.
  OpenTelemetry에는 대응 기능이 없으며, 데이터 포인트는 첫 `add()` 호출에서
  처음 나타난다.
- **사전 바인딩 시계열**: Prometheus 클라이언트는 `labelValues()` 결과를 캐시해
  특정 레이블 값 조합에 미리 바인딩할 수 있다. 이후 호출은 내부 시계열 조회를
  건너뛰고 데이터 포인트로 바로 간다. OpenTelemetry에는 대응 기능이 없지만
  [논의 중이다](https://github.com/open-telemetry/opentelemetry-specification/issues/4126).

<div class="otel-tabs">
<input type="radio" name="tabs-14" id="tab-14-1" checked /><label for="tab-14-1">Java</label>
<section>

Prometheus

<?code-excerpt path-base="content-modules/opentelemetry-java-examples/doc-snippets/prometheus-compatibility"?>
<?code-excerpt "src/main/java/otel/PrometheusCounter.java"?>

```java
package otel;

import io.prometheus.metrics.core.metrics.Counter;

public class PrometheusCounter {
  public static void counterUsage() {
    Counter hvacOnTime =
        Counter.builder()
            .name("hvac_on_seconds_total")
            .help("Total time the HVAC system has been running, in seconds")
            .labelNames("zone")
            .register();

    // 레이블 값 집합에 사전 바인딩: 이후 호출은 내부 시계열 조회를 건너뛰고
    // 데이터 포인트로 바로 간다.
    var upstairs = hvacOnTime.labelValues("upstairs");
    var downstairs = hvacOnTime.labelValues("downstairs");

    upstairs.inc(127.5);
    downstairs.inc(3600.0);

    // 시작할 때 /metrics에 값 0으로 나타나도록 zone을 사전 초기화한다.
    hvacOnTime.initLabelValues("basement");
  }
}
```

OpenTelemetry

<?code-excerpt "src/main/java/otel/OtelCounter.java"?>

```java
package otel;

import io.opentelemetry.api.OpenTelemetry;
import io.opentelemetry.api.common.AttributeKey;
import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.api.metrics.DoubleCounter;
import io.opentelemetry.api.metrics.Meter;

public class OtelCounter {
  // 속성 키를 미리 할당하고, 값이 정적이면 Attributes 객체 전체를 미리 할당한다.
  private static final AttributeKey<String> ZONE = AttributeKey.stringKey("zone");
  private static final Attributes UPSTAIRS = Attributes.of(ZONE, "upstairs");
  private static final Attributes DOWNSTAIRS = Attributes.of(ZONE, "downstairs");

  public static void counterUsage(OpenTelemetry openTelemetry) {
    Meter meter = openTelemetry.getMeter("smart.home");
    // HVAC 가동 시간은 소수이므로 ofDoubles()를 사용해 DoubleCounter를 얻는다.
    // 사전 레이블 선언 없음: 속성은 기록 시점에 제공한다.
    DoubleCounter hvacOnTime =
        meter
            .counterBuilder("hvac.on")
            .setDescription("Total time the HVAC system has been running")
            .setUnit("s")
            .ofDoubles()
            .build();

    hvacOnTime.add(127.5, UPSTAIRS);
    hvacOnTime.add(3600.0, DOWNSTAIRS);
  }
}
```

주요 차이:

- `inc(value)` → `add(value)`. Prometheus와 달리 OpenTelemetry는 값을 명시해야
  한다. 인자 없는 `inc()` 축약형은 없다.
- OpenTelemetry는 `LongCounter`(정수, 기본값)와 `DoubleCounter`(`.ofDoubles()`로
  얻으며 소수 값용)를 구분한다. Prometheus는 `Counter` 타입 하나를 사용한다.
- 핫 패스에서 호출마다 할당하지 않도록 `AttributeKey` 인스턴스(항상)와
  `Attributes` 객체(값이 정적일 때)를 미리 할당한다.

</section>
<input type="radio" name="tabs-14" id="tab-14-2" /><label for="tab-14-2">Go</label>
<section>

<?code-excerpt path-base="content-modules/opentelemetry-go-contrib/examples/prometheus-compatibility"?>

Prometheus

<?code-excerpt "prometheus_counter.go"?>

```go
package main

import "github.com/prometheus/client_golang/prometheus"

var hvacOnTime = prometheus.NewCounterVec(prometheus.CounterOpts{
	Name: "hvac_on_seconds_total",
	Help: "Total time the HVAC system has been running, in seconds",
}, []string{"zone"})

func prometheusCounterUsage(reg *prometheus.Registry) {
	reg.MustRegister(hvacOnTime)

 // 레이블 값 집합에 사전 바인딩: 이후 호출은 시계열 조회를 피한다.
	upstairs := hvacOnTime.WithLabelValues("upstairs")
	downstairs := hvacOnTime.WithLabelValues("downstairs")

	upstairs.Add(127.5)
	downstairs.Add(3600.0)

 // /metrics에 값 0으로 나타나도록 시계열을 사전 초기화한다.
	hvacOnTime.WithLabelValues("basement")
}
```

OpenTelemetry

<?code-excerpt "otel_counter.go"?>

```go
package main

import (
	"context"

	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/metric"
)

// 호출마다 할당하지 않도록, 값이 정적이면 속성 옵션을 미리 할당한다.
var (
	zoneUpstairsOpts   = []metric.AddOption{metric.WithAttributes(attribute.String("zone", "upstairs"))}
	zoneDownstairsOpts = []metric.AddOption{metric.WithAttributes(attribute.String("zone", "downstairs"))}
)

func otelCounterUsage(ctx context.Context, meter metric.Meter) {
 // 사전 레이블 선언 없음: 속성은 기록 시점에 제공한다.
	hvacOnTime, err := meter.Float64Counter("hvac.on",
		metric.WithDescription("Total time the HVAC system has been running"),
		metric.WithUnit("s"))
	if err != nil {
		panic(err)
	}

	hvacOnTime.Add(ctx, 127.5, zoneUpstairsOpts...)
	hvacOnTime.Add(ctx, 3600.0, zoneDownstairsOpts...)
}
```

주요 차이:

- `Add(value)` → `Add(ctx, value, metric.WithAttributes(...))`. 모든 측정 도구
  호출은 첫 번째 인자로 `context.Context`가 필요하다.
- Go에서는 `meter.Float64Counter`와 `meter.Int64Counter`가 별도 메서드다.
  Prometheus는 `Counter` 타입 하나를 사용한다.
- 측정 도구 생성은 `(Instrument, error)`를 반환하며 오류를 처리해야 한다.

</section>
</div>

<a id="gauge"></a>

### 콜백(비동기) 카운터

합계를 장치나 런타임 같은 외부 소스가 관리하고, 직접 증가시키는 대신 수집 시점에 관측하려면 콜백 카운터(OpenTelemetry의 비동기 카운터)를 사용한다.

<div class="otel-tabs">
<input type="radio" name="tabs-15" id="tab-15-1" checked /><label for="tab-15-1">Java</label>
<section>

Prometheus

<?code-excerpt path-base="content-modules/opentelemetry-java-examples/doc-snippets/prometheus-compatibility"?>
<?code-excerpt "src/main/java/otel/PrometheusCounterCallback.java"?>

```java
package otel;

import io.prometheus.metrics.core.metrics.CounterWithCallback;

public class PrometheusCounterCallback {
  public static void counterCallbackUsage() {
    // 각 zone에는 누적 줄(joule) 합계를 추적하는 스마트 전력계가 있다.
    // 애플리케이션 코드에서 별도 카운터를 유지하지 않고
    // 콜백 카운터로 스크레이프 시점에 값을 보고한다.
    CounterWithCallback.builder()
        .name("energy_consumed_joules_total")
        .help("Total energy consumed in joules")
        .labelNames("zone")
        .callback(
            callback -> {
              callback.call(SmartHomeDevices.totalEnergyJoules("upstairs"), "upstairs");
              callback.call(SmartHomeDevices.totalEnergyJoules("downstairs"), "downstairs");
            })
        .register();
  }
}
```

OpenTelemetry

<?code-excerpt "src/main/java/otel/OtelCounterCallback.java"?>

```java
package otel;

import io.opentelemetry.api.OpenTelemetry;
import io.opentelemetry.api.common.AttributeKey;
import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.api.metrics.Meter;

public class OtelCounterCallback {
  private static final AttributeKey<String> ZONE = AttributeKey.stringKey("zone");
  private static final Attributes UPSTAIRS = Attributes.of(ZONE, "upstairs");
  private static final Attributes DOWNSTAIRS = Attributes.of(ZONE, "downstairs");

  public static void counterCallbackUsage(OpenTelemetry openTelemetry) {
    Meter meter = openTelemetry.getMeter("smart.home");
    // 각 zone에는 누적 줄(joule) 합계를 추적하는 스마트 전력계가 있다.
    // 애플리케이션 코드에서 별도 카운터를 유지하지 않고, MetricReader가
    // 메트릭을 수집할 때 비동기 카운터로 값을 보고한다.
    meter
        .counterBuilder("energy.consumed")
        .setDescription("Total energy consumed")
        .setUnit("J")
        .ofDoubles()
        .buildWithCallback(
            measurement -> {
              measurement.record(SmartHomeDevices.totalEnergyJoules("upstairs"), UPSTAIRS);
              measurement.record(SmartHomeDevices.totalEnergyJoules("downstairs"), DOWNSTAIRS);
            });
  }
}
```

주요 차이:

- OpenTelemetry는 정수 카운터와 부동 소수점 카운터를 구분한다. `.ofDoubles()`로
  부동 소수점 변형을 선택한다. Prometheus `CounterWithCallback`은 항상 부동
  소수점 값을 사용한다.

</section>
<input type="radio" name="tabs-15" id="tab-15-2" /><label for="tab-15-2">Go</label>
<section>

<?code-excerpt path-base="content-modules/opentelemetry-go-contrib/examples/prometheus-compatibility"?>

Prometheus

<?code-excerpt "prometheus_counter_callback.go"?>

```go
package main

import "github.com/prometheus/client_golang/prometheus"

type energyCollector struct{ desc *prometheus.Desc }

func newEnergyCollector() *energyCollector {
	return &energyCollector{desc: prometheus.NewDesc(
		"energy_consumed_joules_total",
		"Total energy consumed in joules",
		[]string{"zone"}, nil,
	)}
}

func (c *energyCollector) Describe(ch chan<- *prometheus.Desc) { ch <- c.desc }
func (c *energyCollector) Collect(ch chan<- prometheus.Metric) {
	ch <- prometheus.MustNewConstMetric(c.desc, prometheus.CounterValue, totalEnergyJoules("upstairs"), "upstairs")
	ch <- prometheus.MustNewConstMetric(c.desc, prometheus.CounterValue, totalEnergyJoules("downstairs"), "downstairs")
}

func prometheusCounterCallbackUsage(reg *prometheus.Registry) {
 // 각 zone에는 누적 줄(joule) 합계를 추적하는 스마트 전력계가 있다.
 // prometheus.Collector를 구현해 스크레이프 시점에 값을 보고한다.
	reg.MustRegister(newEnergyCollector())
}
```

OpenTelemetry

<?code-excerpt "otel_counter_callback.go"?>

```go
package main

import (
	"context"

	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/metric"
)

var (
	zoneUpstairs   = attribute.String("zone", "upstairs")
	zoneDownstairs = attribute.String("zone", "downstairs")
)

func otelCounterCallbackUsage(meter metric.Meter) {
 // 각 zone에는 누적 줄(joule) 합계를 추적하는 스마트 전력계가 있다.
 // 메트릭을 수집할 때 observable 카운터로 값을 보고한다.
	_, err := meter.Float64ObservableCounter("energy.consumed",
		metric.WithDescription("Total energy consumed"),
		metric.WithUnit("J"),
		metric.WithFloat64Callback(func(_ context.Context, o metric.Float64Observer) error {
			o.Observe(totalEnergyJoules("upstairs"), metric.WithAttributes(zoneUpstairs))
			o.Observe(totalEnergyJoules("downstairs"), metric.WithAttributes(zoneDownstairs))
			return nil
		}))
	if err != nil {
		panic(err)
	}
}
```

주요 차이:

- Prometheus 예제는 `Describe`와 `Collect` 메서드가 있는
  `prometheus.Collector`를 구현해 레이블이 붙은 카운터 값을 보고한다.
- OpenTelemetry는 `Float64ObservableCounter`와 `Int64ObservableCounter`를
  구분한다.

</section>
</div>

## 게이지

게이지는 증가하거나 감소할 수 있는 순간값을 기록한다. Prometheus는 이런 값에 모두 `Gauge` 타입 하나를 사용하지만, OpenTelemetry는 알맞은 측정 도구를 고를 때 **가산적** 값과 **비가산적** 값을 구분한다.

- **비가산적** 값은 인스턴스 간에 합산해도 의미가 없다. 예를 들어 온도가
  그렇다. 세 방의 센서 측정값을 더해도 유용한 숫자가 나오지 않는다. 이런 값은
  OTel `Gauge`와 `ObservableGauge`에 대응한다.
- **가산적** 값은 인스턴스 간에 합산하면 의미가 있다. 예를 들어 서비스
  인스턴스의 연결 장치 수를 합하면 유용한 총합이 된다. 이런 값은 OTel
  `UpDownCounter`와 `ObservableUpDownCounter`에 대응한다.

이 구분은 abs, inc와 dec, 콜백 변형 등 모든 게이지 패턴에 적용된다. 더 자세한 설명은 [측정 도구 선택 가이드](/docs/specs/otel/metrics/supplementary-guidelines/#instrument-selection)를 참고한다.

### 게이지: abs

구성값이나 장치 설정값처럼 절댓값으로 기록하는 값에 이 패턴을 사용한다. Prometheus `Gauge`는 OpenTelemetry `Gauge` 측정 도구에 대응한다.

<div class="otel-tabs">
<input type="radio" name="tabs-16" id="tab-16-1" checked /><label for="tab-16-1">Java</label>
<section>

Prometheus

<?code-excerpt path-base="content-modules/opentelemetry-java-examples/doc-snippets/prometheus-compatibility"?>
<?code-excerpt "src/main/java/otel/PrometheusGauge.java"?>

```java
package otel;

import io.prometheus.metrics.core.metrics.Gauge;

public class PrometheusGauge {
  public static void gaugeUsage() {
    Gauge thermostatSetpoint =
        Gauge.builder()
            .name("thermostat_setpoint_celsius")
            .help("Target temperature set on the thermostat")
            .labelNames("zone")
            .register();

    thermostatSetpoint.labelValues("upstairs").set(22.5);
    thermostatSetpoint.labelValues("downstairs").set(20.0);
  }
}
```

OpenTelemetry

<?code-excerpt "src/main/java/otel/OtelGauge.java"?>

```java
package otel;

import io.opentelemetry.api.OpenTelemetry;
import io.opentelemetry.api.common.AttributeKey;
import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.api.metrics.DoubleGauge;
import io.opentelemetry.api.metrics.Meter;

public class OtelGauge {
  // 속성 키를 미리 할당하고, 값이 정적이면 Attributes 객체 전체를 미리 할당한다.
  private static final AttributeKey<String> ZONE = AttributeKey.stringKey("zone");
  private static final Attributes UPSTAIRS = Attributes.of(ZONE, "upstairs");
  private static final Attributes DOWNSTAIRS = Attributes.of(ZONE, "downstairs");

  public static void gaugeUsage(OpenTelemetry openTelemetry) {
    Meter meter = openTelemetry.getMeter("smart.home");
    DoubleGauge thermostatSetpoint =
        meter
            .gaugeBuilder("thermostat.setpoint")
            .setDescription("Target temperature set on the thermostat")
            .setUnit("Cel")
            .build();

    thermostatSetpoint.set(22.5, UPSTAIRS);
    thermostatSetpoint.set(20.0, DOWNSTAIRS);
  }
}
```

주요 차이:

- `set(value)` → `set(value, attributes)`. 메서드 이름은 같다.
- OpenTelemetry는 `LongGauge`(정수, `.ofLongs()`로 얻는다)와
  `DoubleGauge`(기본값)를 구분한다. Prometheus는 `Gauge` 타입 하나를 사용한다.
- 핫 패스에서 호출마다 할당하지 않도록 `AttributeKey` 인스턴스(항상)와
  `Attributes` 객체(값이 정적일 때)를 미리 할당한다.

</section>
<input type="radio" name="tabs-16" id="tab-16-2" /><label for="tab-16-2">Go</label>
<section>

<?code-excerpt path-base="content-modules/opentelemetry-go-contrib/examples/prometheus-compatibility"?>

Prometheus

<?code-excerpt "prometheus_gauge.go"?>

```go
package main

import "github.com/prometheus/client_golang/prometheus"

var thermostatSetpoint = prometheus.NewGaugeVec(prometheus.GaugeOpts{
	Name: "thermostat_setpoint_celsius",
	Help: "Target temperature set on the thermostat",
}, []string{"zone"})

func prometheusGaugeUsage(reg *prometheus.Registry) {
	reg.MustRegister(thermostatSetpoint)

	thermostatSetpoint.WithLabelValues("upstairs").Set(22.5)
	thermostatSetpoint.WithLabelValues("downstairs").Set(20.0)
}
```

OpenTelemetry

<?code-excerpt "otel_gauge.go"?>

```go
package main

import (
	"context"

	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/metric"
)

// 호출마다 할당하지 않도록, 값이 정적이면 속성 옵션을 미리 할당한다.
var (
	zoneUpstairsGaugeOpts   = []metric.RecordOption{metric.WithAttributes(attribute.String("zone", "upstairs"))}
	zoneDownstairsGaugeOpts = []metric.RecordOption{metric.WithAttributes(attribute.String("zone", "downstairs"))}
)

func otelGaugeUsage(ctx context.Context, meter metric.Meter) {
	thermostatSetpoint, err := meter.Float64Gauge("thermostat.setpoint",
		metric.WithDescription("Target temperature set on the thermostat"),
		metric.WithUnit("Cel"))
	if err != nil {
		panic(err)
	}

	thermostatSetpoint.Record(ctx, 22.5, zoneUpstairsGaugeOpts...)
	thermostatSetpoint.Record(ctx, 20.0, zoneDownstairsGaugeOpts...)
}
```

주요 차이:

- `Set(value)` → `Record(ctx, value, metric.WithAttributes(...))`.
- Go에서는 `meter.Float64Gauge`와 `meter.Int64Gauge`가 별도 메서드다.
  Prometheus는 `Gauge` 타입 하나를 사용한다.

</section>
</div>

### 콜백 게이지: abs

센서 측정값처럼 비가산적인 값이 외부에서 관리되고, 직접 추적하는 대신 수집 시점에 관측하려면 콜백 게이지(OpenTelemetry의 비동기 게이지)를 사용한다.

<div class="otel-tabs">
<input type="radio" name="tabs-17" id="tab-17-1" checked /><label for="tab-17-1">Java</label>
<section>

Prometheus

<?code-excerpt path-base="content-modules/opentelemetry-java-examples/doc-snippets/prometheus-compatibility"?>
<?code-excerpt "src/main/java/otel/PrometheusGaugeCallback.java"?>

```java
package otel;

import io.prometheus.metrics.core.metrics.GaugeWithCallback;

public class PrometheusGaugeCallback {
  public static void gaugeCallbackUsage() {
    // 온도 센서는 펌웨어에 자체 측정값을 유지한다.
    // 애플리케이션 코드에서 별도 게이지를 유지하지 않고
    // 콜백 게이지로 스크레이프 시점에 값을 보고한다.
    GaugeWithCallback.builder()
        .name("room_temperature_celsius")
        .help("Current temperature in the room")
        .labelNames("room")
        .callback(
            callback -> {
              callback.call(SmartHomeDevices.livingRoomTemperatureCelsius(), "living_room");
              callback.call(SmartHomeDevices.bedroomTemperatureCelsius(), "bedroom");
            })
        .register();
  }
}
```

OpenTelemetry

<?code-excerpt "src/main/java/otel/OtelGaugeCallback.java"?>

```java
package otel;

import io.opentelemetry.api.OpenTelemetry;
import io.opentelemetry.api.common.AttributeKey;
import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.api.metrics.Meter;

public class OtelGaugeCallback {
  private static final AttributeKey<String> ROOM = AttributeKey.stringKey("room");
  private static final Attributes LIVING_ROOM = Attributes.of(ROOM, "living_room");
  private static final Attributes BEDROOM = Attributes.of(ROOM, "bedroom");

  public static void gaugeCallbackUsage(OpenTelemetry openTelemetry) {
    Meter meter = openTelemetry.getMeter("smart.home");
    // 온도 센서는 펌웨어에 자체 측정값을 유지한다.
    // 애플리케이션 코드에서 별도 게이지를 유지하지 않고, MetricReader가
    // 메트릭을 수집할 때 비동기 게이지로 값을 보고한다.
    meter
        .gaugeBuilder("room.temperature")
        .setDescription("Current temperature in the room")
        .setUnit("Cel")
        .buildWithCallback(
            measurement -> {
              measurement.record(SmartHomeDevices.livingRoomTemperatureCelsius(), LIVING_ROOM);
              measurement.record(SmartHomeDevices.bedroomTemperatureCelsius(), BEDROOM);
            });
  }
}
```

</section>
<input type="radio" name="tabs-17" id="tab-17-2" /><label for="tab-17-2">Go</label>
<section>

<?code-excerpt path-base="content-modules/opentelemetry-go-contrib/examples/prometheus-compatibility"?>

Prometheus

<?code-excerpt "prometheus_gauge_callback.go"?>

```go
package main

import "github.com/prometheus/client_golang/prometheus"

type temperatureCollector struct{ desc *prometheus.Desc }

func newTemperatureCollector() *temperatureCollector {
	return &temperatureCollector{desc: prometheus.NewDesc(
		"room_temperature_celsius",
		"Current temperature in the room",
		[]string{"room"}, nil,
	)}
}

func (c *temperatureCollector) Describe(ch chan<- *prometheus.Desc) { ch <- c.desc }
func (c *temperatureCollector) Collect(ch chan<- prometheus.Metric) {
	ch <- prometheus.MustNewConstMetric(c.desc, prometheus.GaugeValue, livingRoomTemperatureCelsius(), "living_room")
	ch <- prometheus.MustNewConstMetric(c.desc, prometheus.GaugeValue, bedroomTemperatureCelsius(), "bedroom")
}

func prometheusGaugeCallbackUsage(reg *prometheus.Registry) {
 // 온도 센서는 펌웨어에 자체 측정값을 유지한다.
 // prometheus.Collector를 구현해 스크레이프 시점에 값을 보고한다.
	reg.MustRegister(newTemperatureCollector())
}
```

OpenTelemetry

<?code-excerpt "otel_gauge_callback.go"?>

```go
package main

import (
	"context"

	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/metric"
)

var (
	roomLivingRoom = attribute.String("room", "living_room")
	roomBedroom    = attribute.String("room", "bedroom")
)

func otelGaugeCallbackUsage(meter metric.Meter) {
 // 온도 센서는 펌웨어에 자체 측정값을 유지한다.
 // 메트릭을 수집할 때 observable 게이지로 값을 보고한다.
	_, err := meter.Float64ObservableGauge("room.temperature",
		metric.WithDescription("Current temperature in the room"),
		metric.WithUnit("Cel"),
		metric.WithFloat64Callback(func(_ context.Context, o metric.Float64Observer) error {
			o.Observe(livingRoomTemperatureCelsius(), metric.WithAttributes(roomLivingRoom))
			o.Observe(bedroomTemperatureCelsius(), metric.WithAttributes(roomBedroom))
			return nil
		}))
	if err != nil {
		panic(err)
	}
}
```

주요 차이:

- Prometheus 예제는 `Describe`와 `Collect` 메서드가 있는
  `prometheus.Collector`를 구현해 레이블이 붙은 게이지 값을 보고한다.

</section>
</div>

### 게이지: inc와 dec

Prometheus `Gauge`는 연결된 장치 수나 활성 세션 수처럼 점진적으로 변하는 값의 증가와 감소를 지원한다. OpenTelemetry `Gauge`는 절댓값만 기록하므로, 이 패턴은 OpenTelemetry `UpDownCounter` 측정 도구에 대응한다.

<div class="otel-tabs">
<input type="radio" name="tabs-18" id="tab-18-1" checked /><label for="tab-18-1">Java</label>
<section>

Prometheus

<?code-excerpt path-base="content-modules/opentelemetry-java-examples/doc-snippets/prometheus-compatibility"?>
<?code-excerpt "src/main/java/otel/PrometheusUpDownCounter.java"?>

```java
package otel;

import io.prometheus.metrics.core.metrics.Gauge;

public class PrometheusUpDownCounter {
  public static void upDownCounterUsage() {
    // Prometheus는 증감할 수 있는 값에 Gauge를 사용한다.
    Gauge devicesConnected =
        Gauge.builder()
            .name("devices_connected")
            .help("Number of smart home devices currently connected")
            .labelNames("device_type")
            .register();

    // 장치가 연결되면 증가시키고 연결이 끊기면 감소시킨다.
    devicesConnected.labelValues("thermostat").inc();
    devicesConnected.labelValues("thermostat").inc();
    devicesConnected.labelValues("lock").inc();
    devicesConnected.labelValues("lock").dec();
  }
}
```

OpenTelemetry

<?code-excerpt "src/main/java/otel/OtelUpDownCounter.java"?>

```java
package otel;

import io.opentelemetry.api.OpenTelemetry;
import io.opentelemetry.api.common.AttributeKey;
import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.api.metrics.LongUpDownCounter;
import io.opentelemetry.api.metrics.Meter;

public class OtelUpDownCounter {
  // 속성 키를 미리 할당하고, 값이 정적이면 Attributes 객체 전체를 미리 할당한다.
  private static final AttributeKey<String> DEVICE_TYPE = AttributeKey.stringKey("device_type");
  private static final Attributes THERMOSTAT = Attributes.of(DEVICE_TYPE, "thermostat");
  private static final Attributes LOCK = Attributes.of(DEVICE_TYPE, "lock");

  public static void upDownCounterUsage(OpenTelemetry openTelemetry) {
    Meter meter = openTelemetry.getMeter("smart.home");
    LongUpDownCounter devicesConnected =
        meter
            .upDownCounterBuilder("devices.connected")
            .setDescription("Number of smart home devices currently connected")
            .build();

    // add()는 양수와 음수 값을 받는다.
    devicesConnected.add(1, THERMOSTAT);
    devicesConnected.add(1, THERMOSTAT);
    devicesConnected.add(1, LOCK);
    devicesConnected.add(-1, LOCK);
  }
}
```

주요 차이:

- `inc()` / `dec()` → `add(1)` / `add(-1)`. `add()`는 양수와 음수 값을 모두
  받는다.
- Prometheus 타입은 `Gauge`이고 OpenTelemetry 타입은
  `LongUpDownCounter`(또는 `.ofDoubles()`로 얻는 `DoubleUpDownCounter`)다.

</section>
<input type="radio" name="tabs-18" id="tab-18-2" /><label for="tab-18-2">Go</label>
<section>

<?code-excerpt path-base="content-modules/opentelemetry-go-contrib/examples/prometheus-compatibility"?>

Prometheus

<?code-excerpt "prometheus_up_down_counter.go"?>

```go
package main

import "github.com/prometheus/client_golang/prometheus"

// Prometheus는 증감할 수 있는 값에 Gauge를 사용한다.
var devicesConnected = prometheus.NewGaugeVec(prometheus.GaugeOpts{
	Name: "devices_connected",
	Help: "Number of smart home devices currently connected",
}, []string{"device_type"})

func prometheusUpDownCounterUsage(reg *prometheus.Registry) {
	reg.MustRegister(devicesConnected)

 // 장치가 연결되면 증가시키고 연결이 끊기면 감소시킨다.
	devicesConnected.WithLabelValues("thermostat").Inc()
	devicesConnected.WithLabelValues("thermostat").Inc()
	devicesConnected.WithLabelValues("lock").Inc()
	devicesConnected.WithLabelValues("lock").Dec()
}
```

OpenTelemetry

<?code-excerpt "otel_up_down_counter.go"?>

```go
package main

import (
	"context"

	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/metric"
)

// 호출마다 할당하지 않도록, 값이 정적이면 속성 옵션을 미리 할당한다.
var (
	deviceThermostatAddOpts = []metric.AddOption{metric.WithAttributes(attribute.String("device_type", "thermostat"))}
	deviceLockAddOpts       = []metric.AddOption{metric.WithAttributes(attribute.String("device_type", "lock"))}
)

func otelUpDownCounterUsage(ctx context.Context, meter metric.Meter) {
	devicesConnected, err := meter.Int64UpDownCounter("devices.connected",
		metric.WithDescription("Number of smart home devices currently connected"))
	if err != nil {
		panic(err)
	}

 // Add()는 양수와 음수 값을 받는다.
	devicesConnected.Add(ctx, 1, deviceThermostatAddOpts...)
	devicesConnected.Add(ctx, 1, deviceThermostatAddOpts...)
	devicesConnected.Add(ctx, 1, deviceLockAddOpts...)
	devicesConnected.Add(ctx, -1, deviceLockAddOpts...)
}
```

주요 차이:

- `Inc()` / `Dec()` → `Add(ctx, 1, ...)` / `Add(ctx, -1, ...)`. `Add()`는 양수와
  음수 값을 모두 받는다.
- Prometheus 타입은 `Gauge`이고 OpenTelemetry 타입은
  `Int64UpDownCounter`(또는 `meter.Float64UpDownCounter`로 만드는
  `Float64UpDownCounter`)다.

</section>
</div>

<a id="histogram"></a>

### 콜백 게이지: inc와 dec

`inc()`/`dec()`로 추적했을 가산적 개수가 장치 관리자나 연결 풀처럼 외부에서 관리되고 수집 시점에 관측하려면 콜백 게이지(OpenTelemetry의 비동기 up-down counter)를 사용한다.

<div class="otel-tabs">
<input type="radio" name="tabs-19" id="tab-19-1" checked /><label for="tab-19-1">Java</label>
<section>

Prometheus

<?code-excerpt path-base="content-modules/opentelemetry-java-examples/doc-snippets/prometheus-compatibility"?>
<?code-excerpt "src/main/java/otel/PrometheusUpDownCounterCallback.java"?>

```java
package otel;

import io.prometheus.metrics.core.metrics.GaugeWithCallback;

public class PrometheusUpDownCounterCallback {
  public static void upDownCounterCallbackUsage() {
    // 장치 관리자가 연결된 장치 수를 관리한다.
    // 콜백 게이지로 스크레이프 시점에 값을 보고한다.
    GaugeWithCallback.builder()
        .name("devices_connected")
        .help("Number of smart home devices currently connected")
        .labelNames("device_type")
        .callback(
            callback -> {
              callback.call(SmartHomeDevices.connectedDeviceCount("thermostat"), "thermostat");
              callback.call(SmartHomeDevices.connectedDeviceCount("lock"), "lock");
            })
        .register();
  }
}
```

OpenTelemetry

<?code-excerpt "src/main/java/otel/OtelUpDownCounterCallback.java"?>

```java
package otel;

import io.opentelemetry.api.OpenTelemetry;
import io.opentelemetry.api.common.AttributeKey;
import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.api.metrics.Meter;

public class OtelUpDownCounterCallback {
  private static final AttributeKey<String> DEVICE_TYPE = AttributeKey.stringKey("device_type");
  private static final Attributes THERMOSTAT = Attributes.of(DEVICE_TYPE, "thermostat");
  private static final Attributes LOCK = Attributes.of(DEVICE_TYPE, "lock");

  public static void upDownCounterCallbackUsage(OpenTelemetry openTelemetry) {
    Meter meter = openTelemetry.getMeter("smart.home");
    // 장치 관리자가 연결된 장치 수를 관리한다.
    // MetricReader가 메트릭을 수집할 때 비동기 up-down counter로
    // 값을 보고한다.
    meter
        .upDownCounterBuilder("devices.connected")
        .setDescription("Number of smart home devices currently connected")
        .buildWithCallback(
            measurement -> {
              measurement.record(SmartHomeDevices.connectedDeviceCount("thermostat"), THERMOSTAT);
              measurement.record(SmartHomeDevices.connectedDeviceCount("lock"), LOCK);
            });
  }
}
```

</section>
<input type="radio" name="tabs-19" id="tab-19-2" /><label for="tab-19-2">Go</label>
<section>

<?code-excerpt path-base="content-modules/opentelemetry-go-contrib/examples/prometheus-compatibility"?>

Prometheus

<?code-excerpt "prometheus_up_down_counter_callback.go"?>

```go
package main

import "github.com/prometheus/client_golang/prometheus"

type deviceCountCollector struct{ desc *prometheus.Desc }

func newDeviceCountCollector() *deviceCountCollector {
	return &deviceCountCollector{desc: prometheus.NewDesc(
		"devices_connected",
		"Number of smart home devices currently connected",
		[]string{"device_type"}, nil,
	)}
}

func (c *deviceCountCollector) Describe(ch chan<- *prometheus.Desc) { ch <- c.desc }
func (c *deviceCountCollector) Collect(ch chan<- prometheus.Metric) {
	ch <- prometheus.MustNewConstMetric(c.desc, prometheus.GaugeValue, float64(connectedDeviceCount("thermostat")), "thermostat")
	ch <- prometheus.MustNewConstMetric(c.desc, prometheus.GaugeValue, float64(connectedDeviceCount("lock")), "lock")
}

func prometheusUpDownCounterCallbackUsage(reg *prometheus.Registry) {
 // 장치 관리자가 연결된 장치 수를 관리한다.
 // prometheus.Collector를 구현해 스크레이프 시점에 값을 보고한다.
	reg.MustRegister(newDeviceCountCollector())
}
```

OpenTelemetry

<?code-excerpt "otel_up_down_counter_callback.go"?>

```go
package main

import (
	"context"

	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/metric"
)

var (
	deviceThermostat = attribute.String("device_type", "thermostat")
	deviceLock       = attribute.String("device_type", "lock")
)

func otelUpDownCounterCallbackUsage(meter metric.Meter) {
 // 장치 관리자가 연결된 장치 수를 관리한다.
 // 메트릭을 수집할 때 observable up-down counter로 값을 보고한다.
	_, err := meter.Int64ObservableUpDownCounter("devices.connected",
		metric.WithDescription("Number of smart home devices currently connected"),
		metric.WithInt64Callback(func(_ context.Context, o metric.Int64Observer) error {
			o.Observe(int64(connectedDeviceCount("thermostat")), metric.WithAttributes(deviceThermostat))
			o.Observe(int64(connectedDeviceCount("lock")), metric.WithAttributes(deviceLock))
			return nil
		}))
	if err != nil {
		panic(err)
	}
}
```

주요 차이:

- Prometheus 예제는 `Describe`와 `Collect` 메서드가 있는
  `prometheus.Collector`를 구현해 레이블이 붙은 게이지 값을 보고한다.
- `Int64ObservableUpDownCounter`는 `metric.WithInt64Callback`을 사용한다.

</section>
</div>

## 히스토그램

히스토그램은 측정값 집합의 분포를 기록하며, 관측 횟수, 합계, 구성 가능한 버킷 경계 안에 속하는 수를 추적한다.

Prometheus와 OpenTelemetry는 모두 클래식(명시적 버킷) 히스토그램과 네이티브(base2 지수) 히스토그램을 지원한다. Prometheus에는 OTel에 직접 대응하는 것이 없는 `Summary` 타입도 있다. 아래 [Summary](#summary)를 참고한다.

Prometheus `Histogram`은 OpenTelemetry `Histogram` 측정 도구에 대응한다.

### 클래식(명시적) 히스토그램

두 시스템은 모두 고정된 버킷 경계가 관측값을 개별 구간으로 나누는 클래식 히스토그램을 지원한다.

- **버킷 구성**: Prometheus는 측정 도구를 만들 때 버킷 경계를 선언한다.
  OpenTelemetry에서는 버킷 경계를 측정 도구에 힌트로 설정하며, SDK 수준에서
  구성한 뷰가 이를 재정의하거나 대체할 수 있다. 이 분리 덕분에 계측 코드가 수집
  구성에 독립적이다. 경계를 지정하지 않고 뷰도 구성하지 않으면 SDK는 밀리초 단위
  지연 시간에 맞춰 설계된 기본값
  (`[0, 5, 10, 25, 50, 75, 100, 250, 500, 750, 1000, 2500, 5000, 7500, 10000]`)을
  사용한다. 초 단위 측정에는 맞지 않을 가능성이 높다. 기존 히스토그램을
  마이그레이션할 때는 항상 경계를 제공하거나 뷰를 구성한다.

<div class="otel-tabs">
<input type="radio" name="tabs-20" id="tab-20-1" checked /><label for="tab-20-1">Java</label>
<section>

Prometheus

<?code-excerpt path-base="content-modules/opentelemetry-java-examples/doc-snippets/prometheus-compatibility"?>
<?code-excerpt "src/main/java/otel/PrometheusHistogram.java"?>

```java
package otel;

import io.prometheus.metrics.core.metrics.Histogram;

public class PrometheusHistogram {
  public static void histogramUsage() {
    Histogram deviceCommandDuration =
        Histogram.builder()
            .name("device_command_duration_seconds")
            .help("Time to receive acknowledgment from a smart home device")
            .labelNames("device_type")
            .classicUpperBounds(0.1, 0.25, 0.5, 1.0, 2.5, 5.0)
            .register();

    deviceCommandDuration.labelValues("thermostat").observe(0.35);
    deviceCommandDuration.labelValues("lock").observe(0.85);
  }
}
```

OpenTelemetry

<?code-excerpt "src/main/java/otel/OtelHistogram.java"?>

```java
package otel;

import io.opentelemetry.api.OpenTelemetry;
import io.opentelemetry.api.common.AttributeKey;
import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.api.metrics.DoubleHistogram;
import io.opentelemetry.api.metrics.Meter;
import java.util.List;

public class OtelHistogram {
  // 속성 키를 미리 할당하고, 값이 정적이면 Attributes 객체 전체를 미리 할당한다.
  private static final AttributeKey<String> DEVICE_TYPE = AttributeKey.stringKey("device_type");
  private static final Attributes THERMOSTAT = Attributes.of(DEVICE_TYPE, "thermostat");
  private static final Attributes LOCK = Attributes.of(DEVICE_TYPE, "lock");

  public static void histogramUsage(OpenTelemetry openTelemetry) {
    Meter meter = openTelemetry.getMeter("smart.home");
    // setExplicitBucketBoundariesAdvice()는 SDK에 대한 힌트로 기본 경계를 설정한다.
    // SDK 수준에서 구성한 뷰가 이 advice보다 우선한다.
    DoubleHistogram deviceCommandDuration =
        meter
            .histogramBuilder("device.command.duration")
            .setDescription("Time to receive acknowledgment from a smart home device")
            .setUnit("s")
            .setExplicitBucketBoundariesAdvice(List.of(0.1, 0.25, 0.5, 1.0, 2.5, 5.0))
            .build();

    deviceCommandDuration.record(0.35, THERMOSTAT);
    deviceCommandDuration.record(0.85, LOCK);
  }
}
```

주요 차이:

- `observe(value)` → `record(value, attributes)`.
- OpenTelemetry는 `LongHistogram`(정수, `.ofLongs()`로 얻는다)과
  `DoubleHistogram`(기본값)을 구분한다. Prometheus는 `Histogram` 타입 하나를
  사용한다.
- 핫 패스에서 호출마다 할당하지 않도록 `AttributeKey` 인스턴스(항상)와
  `Attributes` 객체(값이 정적일 때)를 미리 할당한다.
- SDK 뷰는 `setExplicitBucketBoundariesAdvice()`가 설정한 경계를 재정의할 수
  있으며, 속성 필터링, 최솟값/최댓값 기록, 측정 도구 이름 변경 같은 히스토그램
  수집의 다른 측면도 구성할 수 있다.

</section>
<input type="radio" name="tabs-20" id="tab-20-2" /><label for="tab-20-2">Go</label>
<section>

<?code-excerpt path-base="content-modules/opentelemetry-go-contrib/examples/prometheus-compatibility"?>

Prometheus

<?code-excerpt "prometheus_histogram.go"?>

```go
package main

import "github.com/prometheus/client_golang/prometheus"

var deviceCommandDuration = prometheus.NewHistogramVec(prometheus.HistogramOpts{
	Name:    "device_command_duration_seconds",
	Help:    "Time to receive acknowledgment from a smart home device",
	Buckets: []float64{0.1, 0.25, 0.5, 1.0, 2.5, 5.0},
}, []string{"device_type"})

func prometheusHistogramUsage(reg *prometheus.Registry) {
	reg.MustRegister(deviceCommandDuration)

	deviceCommandDuration.WithLabelValues("thermostat").Observe(0.35)
	deviceCommandDuration.WithLabelValues("lock").Observe(0.85)
}
```

OpenTelemetry

<?code-excerpt "otel_histogram.go"?>

```go
package main

import (
	"context"

	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/metric"
)

// 호출마다 할당하지 않도록, 값이 정적이면 속성 옵션을 미리 할당한다.
var (
	deviceThermostatOpts = []metric.RecordOption{metric.WithAttributes(attribute.String("device_type", "thermostat"))}
	deviceLockOpts       = []metric.RecordOption{metric.WithAttributes(attribute.String("device_type", "lock"))}
)

func otelHistogramUsage(ctx context.Context, meter metric.Meter) {
 // WithExplicitBucketBoundaries는 SDK에 대한 힌트로 기본 경계를 설정한다.
 // SDK 수준에서 구성한 뷰가 이 힌트보다 우선한다.
	deviceCommandDuration, err := meter.Float64Histogram("device.command.duration",
		metric.WithDescription("Time to receive acknowledgment from a smart home device"),
		metric.WithUnit("s"),
		metric.WithExplicitBucketBoundaries(0.1, 0.25, 0.5, 1.0, 2.5, 5.0))
	if err != nil {
		panic(err)
	}

	deviceCommandDuration.Record(ctx, 0.35, deviceThermostatOpts...)
	deviceCommandDuration.Record(ctx, 0.85, deviceLockOpts...)
}
```

주요 차이:

- `Observe(value)` → `Record(ctx, value, metric.WithAttributes(...))`.
- Go에서 `metric.WithExplicitBucketBoundaries(...)`는 가변 인자를 받는다(슬라이스가
  아니다). Prometheus는 `HistogramOpts`의 `Buckets` 필드를 사용한다.
- SDK 뷰는 `WithExplicitBucketBoundaries()`가 설정한 경계를 재정의할 수 있으며,
  속성 필터링, 최솟값/최댓값 기록, 측정 도구 이름 변경 같은 히스토그램 수집의
  다른 측면도 구성할 수 있다.

</section>
</div>

<a id="native-base2-exponential-histogram"></a>

<a id="summary"></a>

### 네이티브(base2 지수) 히스토그램

두 시스템은 모두 네이티브(base2 지수) 히스토그램을 지원한다. 수동 구성 없이 관측 범위를 포괄하도록 버킷 경계를 자동 조정한다.

- **형식 선택**: Prometheus 측정 도구는 클래식 형식만, 네이티브 형식만, 또는 두
  형식을 동시에 내보낼 수 있어 계측을 바꾸지 않고 점진적으로 마이그레이션할 수
  있다. OpenTelemetry에서는 형식 선택을 익스포터나 뷰처럼 계측 코드 밖에서
  구성하므로, 어느 쪽이든 계측 코드를 바꿀 필요가 없다.
- **계측 코드**: OpenTelemetry 계측 코드는 클래식 히스토그램과 네이티브
  히스토그램이 동일하다. 같은 `record()` 호출이 SDK 구성에 따라 어느 한 형식을
  만든다.

<div class="otel-tabs">
<input type="radio" name="tabs-21" id="tab-21-1" checked /><label for="tab-21-1">Java</label>
<section>

Prometheus

Prometheus에서는 측정 도구를 만들 때 히스토그램 형식을 제어한다. 아래 예제는 `.nativeOnly()`를 사용해 네이티브 형식으로 제한한다. 생략하면 클래식과 네이티브 형식을 동시에 내보낸다.

<?code-excerpt path-base="content-modules/opentelemetry-java-examples/doc-snippets/prometheus-compatibility"?>
<?code-excerpt "src/main/java/otel/PrometheusHistogramNative.java"?>

```java
package otel;

import io.prometheus.metrics.core.metrics.Histogram;

public class PrometheusHistogramNative {
  public static void nativeHistogramUsage() {
    Histogram deviceCommandDuration =
        Histogram.builder()
            .name("device_command_duration_seconds")
            .help("Time to receive acknowledgment from a smart home device")
            .labelNames("device_type")
            .nativeOnly()
            .register();

    deviceCommandDuration.labelValues("thermostat").observe(0.35);
    deviceCommandDuration.labelValues("lock").observe(0.85);
  }
}
```

</section>
<input type="radio" name="tabs-21" id="tab-21-2" /><label for="tab-21-2">Go</label>
<section>

<?code-excerpt path-base="content-modules/opentelemetry-go-contrib/examples/prometheus-compatibility"?>

Prometheus

Prometheus에서 `NativeHistogramBucketFactor`를 설정하면 클래식 버킷 구성과 함께 네이티브 히스토그램이 활성화되며, 두 형식이 동시에 보고된다.

<?code-excerpt "prometheus_histogram_native.go"?>

```go
package main

import "github.com/prometheus/client_golang/prometheus"

var nativeDeviceCommandDuration = prometheus.NewHistogramVec(prometheus.HistogramOpts{
	Name:                        "device_command_duration_seconds",
	Help:                        "Time to receive acknowledgment from a smart home device",
	NativeHistogramBucketFactor: 1.1,
}, []string{"device_type"})

func nativeHistogramUsage(reg *prometheus.Registry) {
	reg.MustRegister(nativeDeviceCommandDuration)

	nativeDeviceCommandDuration.WithLabelValues("thermostat").Observe(0.35)
	nativeDeviceCommandDuration.WithLabelValues("lock").Observe(0.85)
}
```

주요 차이:

- Go에서 네이티브 히스토그램을 활성화하려면 `NativeHistogramBucketFactor`를
  1.0보다 큰 값으로 설정해야 한다. 선택 사항이 아니다. 0(제로 값)으로 설정하면
  네이티브 히스토그램이 완전히 비활성화된다. 이 값은 연속한 버킷 경계 사이의 최대
  비율을 제어한다. 값이 작을수록 버킷이 늘어나는 대신 해상도가 더 세밀해진다.
  흔히 쓰는 값 `1.1`과 비슷한 버킷 밀도를 내려면
  `AggregationBase2ExponentialHistogram`에 `MaxScale: 3`을 설정한다.

</section>
</div>

OpenTelemetry에서는 계측 코드가 클래식 히스토그램의 경우와 동일하다. base2 지수 형식은 계측 계층 밖에서 따로 구성한다.

권장 방법은 메트릭 익스포터에 구성하는 것이다. 그러면 계측 코드를 건드리지 않고 해당 익스포터로 내보내는 모든 히스토그램에 적용된다.

<div class="otel-tabs">
<input type="radio" name="tabs-22" id="tab-22-1" checked /><label for="tab-22-1">Java</label>
<section>

<?code-excerpt path-base="content-modules/opentelemetry-java-examples/doc-snippets/prometheus-compatibility"?>
<?code-excerpt "src/main/java/otel/OtelHistogramExponentialExporter.java"?>

```java
package otel;

import io.opentelemetry.exporter.otlp.http.metrics.OtlpHttpMetricExporter;
import io.opentelemetry.sdk.metrics.Aggregation;
import io.opentelemetry.sdk.metrics.InstrumentType;
import io.opentelemetry.sdk.metrics.export.DefaultAggregationSelector;

public class OtelHistogramExponentialExporter {
  static OtlpHttpMetricExporter createExporter() {
    // 모든 히스토그램 측정 도구에 지수 히스토그램을 사용하도록 익스포터를 구성한다.
    // 권장 방법이며, 계측 코드를 수정하지 않고 전역으로 적용된다.
    return OtlpHttpMetricExporter.builder()
        .setEndpoint("http://localhost:4318")
        .setDefaultAggregationSelector(
            DefaultAggregationSelector.getDefault()
                .with(InstrumentType.HISTOGRAM, Aggregation.base2ExponentialBucketHistogram()))
        .build();
  }
}
```

</section>
<input type="radio" name="tabs-22" id="tab-22-2" /><label for="tab-22-2">Go</label>
<section>

<?code-excerpt path-base="content-modules/opentelemetry-go-contrib/examples/prometheus-compatibility"?>
<?code-excerpt "otel_histogram_exponential_exporter.go" region="createExponentialExporter"?>

```go
package main

import (
	"context"

	"go.opentelemetry.io/otel/exporters/otlp/otlpmetric/otlpmetrichttp"
	sdkmetric "go.opentelemetry.io/otel/sdk/metric"
)

func createExponentialExporter(ctx context.Context) (*otlpmetrichttp.Exporter, error) {
 // 모든 히스토그램 측정 도구에 지수 히스토그램을 사용하도록 익스포터를 구성한다.
 // 권장 방법이며, 계측 코드를 수정하지 않고 전역으로 적용된다.
	return otlpmetrichttp.New(ctx,
		otlpmetrichttp.WithAggregationSelector(func(ik sdkmetric.InstrumentKind) sdkmetric.Aggregation {
			if ik == sdkmetric.InstrumentKindHistogram {
				return sdkmetric.AggregationBase2ExponentialHistogram{}
			}
			return sdkmetric.DefaultAggregationSelector(ik)
		}),
	)
}
```

</section>
</div>

더 세밀하게 제어하려면 뷰를 구성한다. 예를 들어 특정 측정 도구에는 base2 지수 히스토그램을 사용하고 나머지는 명시적 버킷을 유지할 수 있다.

<div class="otel-tabs">
<input type="radio" name="tabs-23" id="tab-23-1" checked /><label for="tab-23-1">Java</label>
<section>

<?code-excerpt path-base="content-modules/opentelemetry-java-examples/doc-snippets/prometheus-compatibility"?>
<?code-excerpt "src/main/java/otel/OtelHistogramExponentialView.java"?>

```java
package otel;

import io.opentelemetry.sdk.metrics.Aggregation;
import io.opentelemetry.sdk.metrics.InstrumentSelector;
import io.opentelemetry.sdk.metrics.SdkMeterProvider;
import io.opentelemetry.sdk.metrics.View;

public class OtelHistogramExponentialView {
  static SdkMeterProvider createMeterProvider() {
    // 측정 도구별 제어에는 뷰를 사용한다. 이름으로 특정 측정 도구를 선택해
    // 지수 히스토그램을 사용하고, 나머지는 명시적 버킷을 유지한다.
    return SdkMeterProvider.builder()
        .registerView(
            InstrumentSelector.builder().setName("device.command.duration").build(),
            View.builder().setAggregation(Aggregation.base2ExponentialBucketHistogram()).build())
        .build();
  }
}
```

</section>
<input type="radio" name="tabs-23" id="tab-23-2" /><label for="tab-23-2">Go</label>
<section>

<?code-excerpt path-base="content-modules/opentelemetry-go-contrib/examples/prometheus-compatibility"?>
<?code-excerpt "otel_histogram_exponential.go" region="createExponentialView"?>

```go
func createExponentialView() sdkmetric.View {
 // 측정 도구별 제어에는 뷰를 사용한다. 이름으로 특정 측정 도구를 선택해
 // 지수 히스토그램을 사용하고, 나머지는 명시적 버킷을 유지한다.
	return sdkmetric.NewView(
		sdkmetric.Instrument{Name: "device.command.duration"},
		sdkmetric.Stream{Aggregation: sdkmetric.AggregationBase2ExponentialHistogram{}!},
	)
}
```

</section>
</div>

### Summary

Prometheus `Summary`는 스크레이프 시점에 클라이언트 측에서 분위수를 계산해 레이블이 붙은 시계열(예: `{quantile="0.95"}`)로 노출한다. OpenTelemetry에는 직접 대응하는 것이 없다.

분위수 추정에는 대체 수단으로 **base2 지수 히스토그램**을 권장한다. 관측 범위를 포괄하도록 버킷 경계를 자동 조정하며, PromQL의 `histogram_quantile()`로 조회 시점에 오차 범위가 제한된 분위수를 계산할 수 있다. `Summary`와 달리 결과를 인스턴스 간에 집계할 수 있다. [네이티브(base2 지수) 히스토그램](#native-base2-exponential-histogram)을 참고한다.

분위수가 아니라 count와 sum만 필요하다면, 명시적 버킷 경계가 없는 히스토그램이 최소한의 오버헤드로 이 통계를 수집한다. 아래 예제는 이 간단한 방법을 보여 준다.

<div class="otel-tabs">
<input type="radio" name="tabs-24" id="tab-24-1" checked /><label for="tab-24-1">Java</label>
<section>

Prometheus

<?code-excerpt path-base="content-modules/opentelemetry-java-examples/doc-snippets/prometheus-compatibility"?>
<?code-excerpt "src/main/java/otel/PrometheusSummary.java"?>

```java
package otel;

import io.prometheus.metrics.core.metrics.Summary;

public class PrometheusSummary {
  public static void summaryUsage() {
    Summary deviceCommandDuration =
        Summary.builder()
            .name("device_command_duration_seconds")
            .help("Time to receive acknowledgment from a smart home device")
            .labelNames("device_type")
            .quantile(0.5, 0.05)
            .quantile(0.95, 0.01)
            .quantile(0.99, 0.001)
            .register();

    deviceCommandDuration.labelValues("thermostat").observe(0.35);
    deviceCommandDuration.labelValues("lock").observe(0.85);
  }
}
```

OpenTelemetry

<?code-excerpt "src/main/java/otel/OtelHistogramAsSummary.java"?>

```java
package otel;

import io.opentelemetry.api.OpenTelemetry;
import io.opentelemetry.api.common.AttributeKey;
import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.api.metrics.DoubleHistogram;
import io.opentelemetry.api.metrics.Meter;
import java.util.List;

public class OtelHistogramAsSummary {
  private static final AttributeKey<String> DEVICE_TYPE = AttributeKey.stringKey("device_type");
  private static final Attributes THERMOSTAT = Attributes.of(DEVICE_TYPE, "thermostat");
  private static final Attributes LOCK = Attributes.of(DEVICE_TYPE, "lock");

  public static void summaryReplacement(OpenTelemetry openTelemetry) {
    Meter meter = openTelemetry.getMeter("smart.home");
    // 명시적 버킷 경계 없음: count와 sum을 수집하며, 대부분의 Summary 유스케이스를
    // 대신하기에 좋다. 분위수를 추정하려면 임곗값을 둘러싸는 경계를 추가한다.
    DoubleHistogram deviceCommandDuration =
        meter
            .histogramBuilder("device.command.duration")
            .setDescription("Time to receive acknowledgment from a smart home device")
            .setUnit("s")
            .setExplicitBucketBoundariesAdvice(List.of())
            .build();

    deviceCommandDuration.record(0.35, THERMOSTAT);
    deviceCommandDuration.record(0.85, LOCK);
  }
}
```

</section>
<input type="radio" name="tabs-24" id="tab-24-2" /><label for="tab-24-2">Go</label>
<section>

<?code-excerpt path-base="content-modules/opentelemetry-go-contrib/examples/prometheus-compatibility"?>

Prometheus

<?code-excerpt "prometheus_summary.go"?>

```go
package main

import "github.com/prometheus/client_golang/prometheus"

var summaryDeviceCommandDuration = prometheus.NewSummaryVec(prometheus.SummaryOpts{
	Name:       "device_command_duration_seconds",
	Help:       "Time to receive acknowledgment from a smart home device",
	Objectives: map[float64]float64{0.5: 0.05, 0.95: 0.01, 0.99: 0.001},
}, []string{"device_type"})

func summaryUsage(reg *prometheus.Registry) {
	reg.MustRegister(summaryDeviceCommandDuration)

	summaryDeviceCommandDuration.WithLabelValues("thermostat").Observe(0.35)
	summaryDeviceCommandDuration.WithLabelValues("lock").Observe(0.85)
}
```

OpenTelemetry

<?code-excerpt "otel_histogram_as_summary.go"?>

```go
package main

import (
	"context"

	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/metric"
)

// 호출마다 할당하지 않도록, 값이 정적이면 속성 옵션을 미리 할당한다.
var (
	summaryThermostatOpts = []metric.RecordOption{metric.WithAttributes(attribute.String("device_type", "thermostat"))}
	summaryLockOpts       = []metric.RecordOption{metric.WithAttributes(attribute.String("device_type", "lock"))}
)

func summaryReplacement(ctx context.Context, meter metric.Meter) {
 // 명시적 버킷 경계 없음: count와 sum만 수집한다.
 // 분위수를 추정하려면 대신 base2 지수 히스토그램을 우선 사용한다.
	deviceCommandDuration, err := meter.Float64Histogram("device.command.duration",
		metric.WithDescription("Time to receive acknowledgment from a smart home device"),
		metric.WithUnit("s"),
		metric.WithExplicitBucketBoundaries()) // no boundaries
	if err != nil {
		panic(err)
	}

	deviceCommandDuration.Record(ctx, 0.35, summaryThermostatOpts...)
	deviceCommandDuration.Record(ctx, 0.85, summaryLockOpts...)
}
```

</section>
</div>
