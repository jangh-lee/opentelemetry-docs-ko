---
title: Ad 서비스
sidebar:
  label: Ad
---

이 서비스는 컨텍스트 키를 바탕으로 사용자에게 제공할 광고를 결정한다. 광고 대상은 상점에서 구매할 수 있는 상품이다.

[Ad 서비스 소스](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/ad/)

## 자동 계측

이 서비스는 OpenTelemetry Java 에이전트를 사용해 gRPC 같은 라이브러리를 자동 계측하고 OpenTelemetry SDK를 구성한다. 에이전트는 `-javaagent` 커맨드라인 인자로 프로세스에 전달된다. 커맨드라인 인자는 `Dockerfile`의 `JAVA_TOOL_OPTIONS`로 추가되며, 자동 생성된 Gradle 시작 스크립트에서 사용된다.

```dockerfile
ENV JAVA_TOOL_OPTIONS="-javaagent:/usr/src/app/opentelemetry-javaagent.jar -Xmx128m -Xss512k -XX:TieredStopAtLevel=1"
```

<a id="declarative-configuration"></a>

### 선언적 구성

Java 에이전트는 `OTEL_*` 환경 변수 대신 [선언적 구성 파일](/docs/zero-code/java/agent/declarative-configuration/)로 구성한다. 이 파일은 데모 리포지터리 루트의 `otel-config.yml`이다. Docker Compose는 이 파일을 컨테이너에 마운트하고 `OTEL_CONFIG_FILE`로 에이전트에 파일 위치를 알려 준다.

```yaml
ad:
  environment:
    - OTEL_CONFIG_FILE=/otel-config.yml
  volumes:
    - ./otel-config.yml:/otel-config.yml
```

이 파일은 `OTEL_EXPORTER_OTLP_ENDPOINT`, `OTEL_RESOURCE_ATTRIBUTES` 같은 환경 변수를 참조하고, `service` 리소스 감지기는 `OTEL_SERVICE_NAME`을 읽는다. 따라서 이 변수들은 여전히 설정해야 한다. 파일의 `instrumentation/development.java` 섹션에는 Java 에이전트 전용 설정이 들어 있다.

```yaml
instrumentation/development:
  java:
    log4j_appender:
      mdc_attributes/development:
        included:
          - demo.ad.request_type
          - demo.ad.response_type
    otel_sdk:
      internal_telemetry_version: latest
```

- `log4j_appender`는 나열한 Log4j 컨텍스트(MDC) 항목을 로그 레코드 속성으로 수집한다. [로그](#logs)를 참고한다.
- `otel_sdk.internal_telemetry_version`은 실험적 SDK 자체 옵저버빌리티 메트릭(`otel.sdk.*`)을 활성화한다.

## 트레이스

### 자동 계측된 스팬에 속성 추가하기

자동 계측된 코드가 실행되는 동안에는 컨텍스트에서 현재 스팬을 가져올 수 있다.

```java
Span span = Span.current();
```

스팬에 속성을 추가하려면 스팬 객체의 `setAttribute`를 사용한다. `getAds` 함수에서는 스팬에 여러 속성을 추가한다.

```java
span.setAttribute("demo.ad.context_keys", req.getContextKeysList().toString());
span.setAttribute("demo.ad.context_keys.count", req.getContextKeysCount());
```

### 스팬 이벤트 추가하기

스팬에 이벤트를 추가하려면 스팬 객체의 `addEvent`를 사용한다. `getAds` 함수에서는 예외를 잡으면 속성이 있는 이벤트를 추가한다.

```java
span.addEvent("Error", Attributes.of(AttributeKey.stringKey("exception.message"), e.getMessage()));
```

### 스팬 상태 설정하기

작업 결과가 오류이면 스팬 객체의 `setStatus`를 사용해 스팬 상태를 그에 맞게 설정해야 한다. `getAds` 함수에서는 예외를 잡으면 스팬 상태를 설정한다.

```java
span.setStatus(StatusCode.ERROR);
```

### 새 스팬 생성하기

새 스팬은 `Tracer.spanBuilder("spanName").startSpan()`으로 생성하고 시작할 수 있다. 새로 만든 스팬은 `Span.makeCurrent()`를 사용해 컨텍스트에 설정해야 한다. `getRandomAds` 함수는 새 스팬을 생성해 컨텍스트에 설정하고, 작업을 수행한 뒤 마지막에 스팬을 종료한다.

```java
// 새 스팬을 직접 생성하고 시작한다
Tracer tracer = GlobalOpenTelemetry.getTracer("ad");
Span span = tracer.spanBuilder("getRandomAds").startSpan();

// 스팬을 컨텍스트에 넣어, 자식 스팬이 시작되면 부모가 올바르게 설정되게 한다
try (Scope ignored = span.makeCurrent()) {

  Collection<Ad> allAds = adsMap.values();
  for (int i = 0; i < MAX_ADS_TO_SERVE; i++) {
    ads.add(Iterables.get(allAds, random.nextInt(allAds.size())));
  }
  span.setAttribute("demo.ad.count", ads.size());

} finally {
  span.end();
}
```

## 메트릭

### 메트릭 초기화하기

스팬을 만들 때와 마찬가지로, 메트릭을 만드는 첫 단계는 `GlobalOpenTelemetry.getMeter("ad")`처럼 `Meter` 인스턴스를 초기화하는 것이다. 그런 다음 `Meter` 인스턴스의 여러 빌더 메서드를 사용해 원하는 메트릭 측정 도구(instrument)를 생성한다. 예시는 다음과 같다.

```java
meter
  .counterBuilder("demo.ad.requests")
  .setDescription("Counts ad requests by request and response type")
  .build();
```

<a id="bridging-non-otel-custom-metrics-prometheus-client-library"></a>

### OTel 이외의 사용자 정의 메트릭 연결하기(Prometheus 클라이언트 라이브러리)

Ad 서비스는 OpenTelemetry SDK가 아닌 [Prometheus Java 클라이언트 라이브러리](https://github.com/prometheus/client_java)를 사용해 소수의 사용자 정의 메트릭도 노출한다. 이 메트릭은 별도의 HTTP 엔드포인트(`AD_PROMETHEUS_PORT`의 `/metrics`, 기본값 `9465`)에서 노출되며, OpenTelemetry 컬렉터(Collector)의 [`prometheus` 리시버](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/receiver/prometheusreceiver)가 스크레이프해 OTel SDK 메트릭과 같은 파이프라인으로 전달한다.

```java
private static final Counter adsServedCounter =
    Counter.builder()
        .name("demo_ad_served_total")
        .help("Total number of ads served, labeled by category")
        .labelNames("category")
        .register();

HTTPServer prometheusServer =
    HTTPServer.builder().port(prometheusPort).buildAndStart();
```

:::note
이는 **OTel 도입 과정의 흔한 패턴**을 보여 주려고 일부러 포함한 것이다. 조직은 라이브러리, 서드파티 익스포터, 레거시 서비스에 이미 상당한 Prometheus 계측을 갖춘 경우가 많고, 처음부터 모두 다시 작성하지 않고 그 메트릭을 OpenTelemetry 네이티브 파이프라인으로 수집하려 한다. 컬렉터의 `prometheus` 리시버가 이를 가능하게 하는 연결 고리다.
:::

이를 연결하는 컬렉터 구성은 다음과 같다.

```yaml
receivers:
  prometheus/ad:
    config:
      scrape_configs:
        - job_name: ad
          scrape_interval: 10s
          static_configs:
            - targets: ['ad:${env:AD_PROMETHEUS_PORT}']
```

Prometheus 리시버가 스크레이프한 메트릭에는 스크레이프 잡에서 온 `service.name` 값 `ad`는 있지만 `service.namespace`는 없다. 컬렉터의 `transform/scraped_metrics_resource` 프로세서가 이 메트릭에 `service.namespace`를 설정하므로, 서비스가 OTLP로 보내는 메트릭과 같은 `opentelemetry-demo/ad` Prometheus 잡을 공유한다.

```yaml
transform/scraped_metrics_resource:
  error_mode: ignore
  metric_statements:
    - context: resource
      conditions:
        - (attributes["service.name"] == "ad" or attributes["service.name"] ==
          "flagd") and attributes["service.namespace"] == nil
      statements:
        - set(attributes["service.namespace"], "${env:OTEL_SERVICE_NAMESPACE}")
```

:::tip
**권장 사항**: 이 방식은 _과도기_ 패턴으로 취급한다. 새 사용자 정의 메트릭에는 OpenTelemetry SDK를 직접 사용한다. 기존 Prometheus 클라이언트 메트릭은 주변 코드를 손댈 때 점진적으로 옮기거나, 범위를 좁힌 리팩터링으로 마이그레이션한다.

OpenTelemetry 텔레메트리와 Prometheus 텔레메트리를 함께 사용할 때 흔히 겪는 문제는 다음과 같다.

- **식별 정보 불일치**: `service.name`과 `service.instance.id`가 두 파이프라인에서 일치하지 않을 수 있다.
- **이중 멘탈 모델**: Prometheus와 OTel은 서로 다른 개념(레이블 대 속성, 서로 다른 시맨틱 컨벤션)을 사용하며, API와 수집 파이프라인이 별개이고 보강 규칙도 다를 수 있다.
- **일관성 없는 코드**: 오래된 메트릭에는 Prometheus 클라이언트 호출을, 새 메트릭에는 OTel API 호출을 섞어 쓰면 코드베이스에 하나의 관용적 스타일이 남지 않는다.
:::

### 현재 생성되는 메트릭

아래의 모든 메트릭 이름은 Prometheus/Grafana에서 `.` 문자가 `_`로 바뀌어 표시된다.

#### 사용자 정의 메트릭

현재 제공되는 사용자 정의 메트릭은 다음과 같다.

- `demo.ad.requests`(OpenTelemetry SDK): 광고 요청 카운터. 요청이 컨텍스트 키로 타기팅되었는지 여부와, 응답이 타기팅 광고인지 무작위 광고인지를 나타내는 차원이 있다.
- `demo_ad_served_total`(Prometheus 클라이언트 라이브러리, 컬렉터가 스크레이프): 제공한 광고의 카운터. `category` 레이블(예: `telescopes`, `binoculars`, `random`)이 붙는다. 위의 [OTel 이외의 사용자 정의 메트릭 연결하기](#bridging-non-otel-custom-metrics-prometheus-client-library)를 참고한다.

#### 자동 계측 메트릭

이 애플리케이션에서는 다음 자동 계측 메트릭을 사용할 수 있다.

- [JVM 런타임 메트릭](/docs/specs/semconv/runtime/jvm-metrics/).
- [RPC 지연 시간 메트릭](/docs/specs/semconv/rpc/rpc-metrics/#rpc-server)
- [선언적 구성](#declarative-configuration)으로 활성화한 SDK 자체 옵저버빌리티 메트릭(`otel.sdk.*`).

<a id="logs"></a>

## 로그

Ad 서비스는 Log4J를 사용하며, OTel Java 에이전트가 이를 자동으로 구성한다.

에이전트는 로그 레코드에 트레이스 컨텍스트를 포함해 로그와 트레이스를 연관 지을 수 있게 한다.

광고를 제공할 때 `getAds` 함수는 로그를 남기기 전에 요청 타입과 응답 타입을 Log4j 컨텍스트에 넣는다.

```java
try (CloseableThreadContext.Instance ignored =
    CloseableThreadContext.put("demo.ad.request_type", adRequestType.name())
        .put("demo.ad.response_type", adResponseType.name())) {
  if (adResponseType == AdResponseType.TARGETED) {
    logger.info("Served {} ads for context keys {} in {} ms", allAds.size(), req.getContextKeysList(), durationMs);
  } else if (adRequestType == AdRequestType.TARGETED) {
    logger.info("Served {} random ads for unmatched context keys {} in {} ms", allAds.size(), req.getContextKeysList(), durationMs);
  } else {
    logger.info("Served {} random ads in {} ms", allAds.size(), durationMs);
  }
}
```

Java 에이전트는 [선언적 구성](#declarative-configuration)의 `log4j_appender` 섹션을 통해 이 컨텍스트 항목을 로그 레코드 속성으로 수집하도록 구성되어 있다.
