---
title: Recommendation 서비스
sidebar:
  label: Recommendation
---

이 서비스는 사용자가 둘러보는 기존 상품 ID를 바탕으로 추천 상품 목록을 가져온다.

[Recommendation 서비스 소스](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/recommendation/)

## 계측

이 서비스는 통신에 Spring gRPC를 사용하는 Spring Boot 4 애플리케이션이다. Java 에이전트의 대안을 보여 주려고 [OpenTelemetry Spring Boot 스타터](/docs/zero-code/java/spring-boot-starter/)를 사용한다. 이 스타터는 OpenTelemetry SDK를 구성하고 `OpenTelemetry` 빈으로 제공한다. 내보내기 엔드포인트, 리소스 속성, 서비스 이름은 표준 `OTEL_*` 환경 변수에서 가져온다.

Spring Boot 애플리케이션의 기본 선택은 여전히 Java 에이전트이며, [ad 서비스](/docs/demo/services/ad/)가 이를 사용한다. 스타터가 더 적합한 경우는 스타터 페이지에서 설명한다.

```groovy
implementation platform("io.opentelemetry.instrumentation:opentelemetry-instrumentation-bom:${opentelemetryInstrumentationVersion}")
implementation "io.opentelemetry.instrumentation:opentelemetry-spring-boot-starter"
```

## 트레이스

### gRPC 스팬

스타터는 gRPC를 계측하지 않으므로, 서비스는 [gRPC 계측 라이브러리](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/instrumentation/grpc-1.6/library/README.md)를 추가하고 인터셉터를 Spring gRPC 전역 인터셉터로 등록한다. 이렇게 하면 `ListRecommendations` 서버 스팬과 `ListProducts` 클라이언트 스팬이 생성되고, 트레이스 컨텍스트가 product catalog 서비스로 전파된다.

```java
@Bean
GrpcTelemetry grpcTelemetry(OpenTelemetry openTelemetry) {
  return GrpcTelemetry.create(openTelemetry);
}

@Bean
@GlobalServerInterceptor
ServerInterceptor grpcTelemetryServerInterceptor(GrpcTelemetry grpcTelemetry) {
  return grpcTelemetry.createServerInterceptor();
}

@Bean
@GlobalClientInterceptor
ClientInterceptor grpcTelemetryClientInterceptor(GrpcTelemetry grpcTelemetry) {
  return grpcTelemetry.createClientInterceptor();
}
```

### 현재 스팬에 속성 추가하기

gRPC 핸들러 안에서 현재 스팬은 인터셉터가 생성한 서버 스팬이다. `listRecommendations`에서 여기에 속성을 추가한다.

```java
Span.current().setAttribute("demo.product.recommended.count", productIds.size());
```

### 새 스팬 생성하기

서비스는 `OpenTelemetry` 빈에서 `Tracer`를 가져온다. `getProductList` 메서드는 `spanBuilder`로 `get_product_list` 스팬을 생성하고, `makeCurrent`로 컨텍스트에 넣은 뒤, `finally` 블록에서 종료한다. 예외가 발생하면 스팬에 기록하고 상태를 오류로 설정한다. 추천 상품은 문자열 배열 속성 `demo.product.filtered.list`로 기록한다.

```java
Tracer tracer = openTelemetry.getTracer("recommendation");

Span span = tracer.spanBuilder("get_product_list").startSpan();
try (Scope ignored = span.makeCurrent()) {
  ...
  span.setAttribute(FILTERED_LIST, recommended);
} catch (RuntimeException e) {
  span.recordException(e);
  span.setStatus(StatusCode.ERROR);
  throw e;
} finally {
  span.end();
}
```

## 메트릭

### 메트릭 초기화하기

서비스는 같은 `OpenTelemetry` 빈에서 `Meter`를 가져와 카운터를 만든다.

```java
LongCounter recommendations =
    openTelemetry
        .getMeter("recommendation")
        .counterBuilder("demo.recommendation.requests")
        .setDescription("Counts the total number of given recommendations")
        .setUnit("{recommendation}")
        .build();
```

요청마다 추천한 상품 수를 더한다.

```java
recommendations.add(productIds.size(), CATALOG_RECOMMENDATION);
```

### 현재 생성되는 메트릭

아래의 모든 메트릭 이름은 Prometheus/Grafana에서 `.` 문자가 `_`로 바뀌어 표시된다.

#### 사용자 정의 메트릭

- `demo.recommendation.requests`: 추천한 상품의 카운터. `recommendation.type` 속성은 `catalog`로 설정된다.

#### 자동 계측 메트릭

- [JVM 런타임 메트릭](/docs/specs/semconv/runtime/jvm-metrics/): 스타터에서 제공한다. `recommendationCacheFailure` 기능 플래그가 켜져 있을 때 메모리 증가를 보여 준다.
- [RPC 지연 시간 메트릭](/docs/specs/semconv/rpc/rpc-metrics/): gRPC 계측 라이브러리에서 제공하며, 서버 호출과 클라이언트 호출 모두에 대한 것이다.
- [SDK 자체 옵저버빌리티 메트릭](/docs/specs/semconv/otel/sdk-metrics/): 서비스가 `OTEL_EXPERIMENTAL_SDK_TELEMETRY_VERSION=latest`를 설정하기 때문이다. [자체 옵저버빌리티 대시보드](/docs/demo/self-observability-dashboard/)를 참고한다.

## 로그

서비스는 Spring Boot 기본값인 SLF4J와 Logback으로 로그를 남긴다. 스타터가 OpenTelemetry Logback appender를 직접 설치하므로 서비스에는 로깅 구성이 필요 없다. 로그 레코드는 활성 스팬의 트레이스 ID와 스팬 ID를 담아 OTLP로 내보낸다.

```java
logger.info("Receive ListRecommendations for product ids:{}", productIds);
```
