---
title: API로 계측 확장
description: OpenTelemetry API를 Spring Boot 스타터와 함께 사용해, 자동 생성되는 텔레메트리를 사용자 정의 스팬과 메트릭으로 확장한다
sidebar:
  label: API로 확장
---

## 소개

기본 제공 계측 외에도 OpenTelemetry API를 사용한 사용자 정의 수동 계측으로 Spring 스타터를 확장할 수 있다. 이렇게 하면 코드를 많이 바꾸지 않고 자체 코드에 대한 [스팬](/docs/concepts/signals/traces/#spans)과 [메트릭](/docs/concepts/signals/metrics/)을 만들 수 있다.

필요한 의존성은 이미 Spring Boot 스타터에 포함되어 있다.

## OpenTelemetry

Spring Boot 스타터는 `OpenTelemetry`를 Spring 빈으로 사용할 수 있는 특별한 경우다. Spring 컴포넌트에 `OpenTelemetry`를 주입하기만 하면 된다.

## 스팬

:::note
가장 흔한 유스케이스에는 수동 계측 대신 `@WithSpan` 어노테이션을 사용한다. 자세한 내용은 [어노테이션](/docs/zero-code/java/spring-boot-starter/annotations/)을 참고한다.
:::

```java
import io.opentelemetry.api.OpenTelemetry;
import io.opentelemetry.api.trace.Tracer;

@Controller
public class MyController {
  private final Tracer tracer;

  public MyController(OpenTelemetry openTelemetry) {
    this.tracer = openTelemetry.getTracer("application");
  }
}
```

[스팬](/docs/languages/java/api/#span) 섹션의 설명대로 `Tracer`를 사용해 스팬을 만든다.

전체 예제는 [예제 리포지터리](https://github.com/open-telemetry/opentelemetry-java-examples/tree/main/spring-native)에서 확인할 수 있다.

## 미터

```java
import io.opentelemetry.api.OpenTelemetry;
import io.opentelemetry.api.metrics.Meter;

@Controller
public class MyController {
  private final Meter meter;

  public MyController(OpenTelemetry openTelemetry) {
    this.meter = openTelemetry.getMeter("application");
  }
}
```

[미터](/docs/languages/java/api/#meter) 섹션의 설명대로 `Meter`를 사용해 카운터, 게이지, 히스토그램을 만든다.

전체 예제는 [예제 리포지터리](https://github.com/open-telemetry/opentelemetry-java-examples/tree/main/spring-native)에서 확인할 수 있다.
