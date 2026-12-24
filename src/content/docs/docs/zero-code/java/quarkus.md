---
title: Quarkus 계측
sidebar:
  label: Quarkus
---

[Quarkus](https://quarkus.io/)는 소프트웨어 개발자가 JVM 애플리케이션과 Quarkus 네이티브 이미지 애플리케이션 모두에서 효율적인 클라우드 네이티브 애플리케이션을 만들 수 있도록 설계한 오픈 소스 프레임워크다.

Quarkus는 익스텐션을 사용해 다양한 라이브러리에 최적화된 지원을 제공한다. [Quarkus OpenTelemetry 익스텐션](https://quarkus.io/guides/opentelemetry)은 다음을 제공한다.

- 별도 작업 없이 바로 쓰는 계측
- [OpenTelemetry SDK](/docs/languages/java/configuration/)에 정의된 거의 모든
  시스템 속성을 지원하는 OpenTelemetry SDK 자동 구성
- [Vert.x](https://vertx.io/) 기반 OTLP 익스포터
- OpenTelemetry Java 에이전트가 지원하지 않는 네이티브 이미지 애플리케이션에서도
  같은 계측을 사용할 수 있다.

:::note
Quarkus OpenTelemetry 계측은 Quarkus에서 유지 관리하고 지원한다. 자세한 내용은 [Quarkus 커뮤니티 지원](https://quarkus.io/support/)을 참고한다.
:::

네이티브 이미지 애플리케이션을 실행하지 않는다면 [OpenTelemetry Java 에이전트](/docs/zero-code/java/agent/)로도 Quarkus를 계측할 수 있다.

## 시작하기

Quarkus 애플리케이션에서 OpenTelemetry를 활성화하려면 프로젝트에 `quarkus-opentelemetry` 익스텐션 의존성을 추가한다.

<div class="otel-tabs">
<input type="radio" name="tabs-135" id="tab-135-1" checked /><label for="tab-135-1">Maven (pom.xml)</label>
<section>

```xml
<dependency>
    <groupId>io.quarkus</groupId>
    <artifactId>quarkus-opentelemetry</artifactId>
</dependency>
```

</section>
<input type="radio" name="tabs-135" id="tab-135-2" /><label for="tab-135-2">Gradle (build.gradle)</label>
<section>

```kotlin
implementation("io.quarkus:quarkus-opentelemetry")
```

</section>
</div>

기본으로는 **트레이싱** 시그널만 활성화된다. **메트릭**과 **로그**를 활성화하려면 `application.properties` 파일에 다음 구성을 추가한다.

```properties
quarkus.otel.metrics.enabled=true
quarkus.otel.logs.enabled=true
```

OpenTelemetry 로깅은 Quarkus 3.16.0 이상에서 지원한다.

이 옵션과 그 밖의 구성 옵션에 대한 자세한 내용은 [OpenTelemetry 구성 레퍼런스](https://quarkus.io/guides/opentelemetry#configuration-reference)를 참고한다.

## 더 알아보기

- [Using OpenTelemetry](https://quarkus.io/guides/opentelemetry), 모든
  [구성](https://quarkus.io/guides/opentelemetry#configuration-reference)
  옵션을 다루는 일반 레퍼런스
- 시그널별 가이드
  - [트레이싱](https://quarkus.io/guides/opentelemetry-tracing)
  - [메트릭](https://quarkus.io/guides/opentelemetry-metrics)
  - [로그](https://quarkus.io/guides/opentelemetry-logging)
