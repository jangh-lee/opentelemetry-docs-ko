---
title: 시작하기
---

:::note
[Java 에이전트](/docs/zero-code/java/agent/)를 사용해 Spring Boot 애플리케이션을 계측할 수도 있다. 장단점은 [Java 제로 코드 계측](/docs/zero-code/java/spring-boot-starter/)을 참고한다.
:::

## 호환성

OpenTelemetry Spring Boot 스타터는 Spring Boot 2.6+와 3.1+, 그리고 Spring Boot 네이티브 이미지 애플리케이션에서 동작한다. [opentelemetry-java-examples/spring-native](https://github.com/open-telemetry/opentelemetry-java-examples/tree/main/spring-native) 리포지터리에는 OpenTelemetry Spring Boot 스타터로 계측한 Spring Boot Native 이미지 애플리케이션 예제가 있다.

<a id="dependency-management"></a>

## 의존성 관리

BOM(Bill of Material, [BOM](https://maven.apache.org/guides/introduction/introduction-to-dependency-mechanism.html#bill-of-materials-bom-poms))은 의존성(전이 의존성 포함)의 버전이 서로 맞도록 보장한다.

모든 OpenTelemetry 의존성의 버전을 맞추려면, OpenTelemetry 스타터를 사용할 때 `opentelemetry-instrumentation-bom` BOM을 import해야 한다.

:::note
Maven을 사용할 때는 프로젝트의 다른 BOM보다 OpenTelemetry BOM을 먼저 import한다. 예를 들어 `spring-boot-dependencies` BOM을 import한다면 OpenTelemetry BOM 뒤에 선언해야 한다.

Gradle은 여러 BOM이 같은 의존성을 정의하면 [최신 버전](https://docs.gradle.org/current/userguide/dependency_constraints_conflicts.html#sub:resolving-version-conflicts)을 선택하므로 BOM의 순서는 중요하지 않다.
:::

다음 예시는 Maven으로 OpenTelemetry BOM을 import하는 방법을 보여준다.

```xml
<dependencyManagement>
    <dependencies>
        <dependency>
            <groupId>io.opentelemetry.instrumentation</groupId>
            <artifactId>opentelemetry-instrumentation-bom</artifactId>
            <version>2.34.0</version>
            <type>pom</type>
            <scope>import</scope>
        </dependency>
    </dependencies>
</dependencyManagement>
```

Gradle과 Spring Boot를 사용할 때는 BOM을 import하는 방법이 두 가지다.

`dependencies`를 추가해 Gradle의 네이티브 BOM 지원을 사용할 수 있다.

```kotlin
import org.springframework.boot.gradle.plugin.SpringBootPlugin

plugins {
  id("java")
  id("org.springframework.boot") version "3.2.0"
}

dependencies {
  implementation(platform(SpringBootPlugin.BOM_COORDINATES))
  implementation(platform("io.opentelemetry.instrumentation:opentelemetry-instrumentation-bom:2.34.0"))
}
```

Gradle의 다른 방법은 `io.spring.dependency-management` 플러그인을 사용해 `dependencyManagement`에서 BOM을 import하는 것이다.

```kotlin
plugins {
  id("java")
  id("org.springframework.boot") version "3.2.0"
  id("io.spring.dependency-management") version "1.1.0"
}

dependencyManagement {
  imports {
    mavenBom("io.opentelemetry.instrumentation:opentelemetry-instrumentation-bom:2.34.0")
  }
}
```

:::note
Gradle의 서로 다른 구성 방식을 섞지 않도록 주의한다. 예를 들어 `io.spring.dependency-management` 플러그인과 함께 `implementation(platform("io.opentelemetry.instrumentation:opentelemetry-instrumentation-bom:2.34.0"))`를 사용하지 않는다.
:::

### OpenTelemetry 스타터 의존성

OpenTelemetry 스타터를 활성화하려면 아래 의존성을 추가한다.

OpenTelemetry 스타터는 OpenTelemetry Spring Boot [자동 구성](https://docs.spring.io/spring-boot/reference/using/auto-configuration.html)을 사용한다.

<div class="otel-tabs">
<input type="radio" name="tabs-138" id="tab-138-1" checked /><label for="tab-138-1">Maven (pom.xml)</label>
<section>

```xml
<dependency>
    <groupId>io.opentelemetry.instrumentation</groupId>
    <artifactId>opentelemetry-spring-boot-starter</artifactId>
</dependency>
```

</section>
<input type="radio" name="tabs-138" id="tab-138-2" /><label for="tab-138-2">Gradle (build.gradle)</label>
<section>

```kotlin
implementation("io.opentelemetry.instrumentation:opentelemetry-spring-boot-starter")
```

</section>
</div>
