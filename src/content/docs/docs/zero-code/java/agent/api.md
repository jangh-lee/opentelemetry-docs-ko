---
title: API로 계측 확장
description: Java 에이전트와 함께 OpenTelemetry API를 사용해 자동 생성 텔레메트리를 사용자 정의 스팬과 메트릭으로 확장한다
sidebar:
  label: API로 확장
---

## 소개

기본 제공 계측 외에도 OpenTelemetry API를 사용한 사용자 정의 수동 계측으로 Java 에이전트를 확장할 수 있다. 이렇게 하면 코드를 많이 바꾸지 않고 자신의 코드에 [스팬](/docs/concepts/signals/traces/#spans)과 [메트릭](/docs/concepts/signals/metrics/)을 만들 수 있다.

## 의존성

`opentelemetry-api` 라이브러리 의존성을 추가한다.

### Maven

```xml
<dependencies>
  <dependency>
    <groupId>io.opentelemetry</groupId>
    <artifactId>opentelemetry-api</artifactId>
    <version>1.69.1</version>
  </dependency>
</dependencies>
```

### Gradle

```groovy
dependencies {
    implementation('io.opentelemetry:opentelemetry-api:1.69.1')
}
```

## OpenTelemetry

Java 에이전트는 에이전트가 `GlobalOpenTelemetry`를 설정하는 특수한 경우이다. `GlobalOpenTelemetry.getOrNoop()`을 호출해 `OpenTelemetry` 인스턴스에 접근하기만 하면 된다.

## 스팬

:::note
가장 흔한 유스케이스에는 수동 계측 대신 `@WithSpan` 어노테이션을 사용한다. 자세한 내용은 [어노테이션](/docs/zero-code/java/agent/annotations/)을 참고한다.
:::

```java
import io.opentelemetry.api.GlobalOpenTelemetry;
import io.opentelemetry.api.trace.Tracer;

Tracer tracer = GlobalOpenTelemetry.getTracer("application");
```

[스팬](/docs/languages/java/api/#span) 섹션의 설명대로 `Tracer`를 사용해 스팬을 만든다.

전체 예제는 [예제 리포지터리](https://github.com/open-telemetry/opentelemetry-java-examples/tree/main/javaagent)에서 볼 수 있다.

## 미터

```java
import io.opentelemetry.api.GlobalOpenTelemetry;
import io.opentelemetry.api.metrics.Meter;

Meter meter = GlobalOpenTelemetry.getMeter("application");
```

[미터](/docs/languages/java/api/#meter) 섹션의 설명대로 `Meter`를 사용해 카운터, 게이지, 히스토그램을 만든다.

전체 예제는 [예제 리포지터리](https://github.com/open-telemetry/opentelemetry-java-examples/tree/main/javaagent)에서 볼 수 있다.
