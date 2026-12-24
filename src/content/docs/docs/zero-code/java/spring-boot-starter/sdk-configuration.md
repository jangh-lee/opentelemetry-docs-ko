---
title: SDK 구성
---

<?code-excerpt path-base="content-modules/opentelemetry-java-examples/doc-snippets/spring-starter"?>

이 Spring 스타터는 [구성 메타데이터](https://docs.spring.io/spring-boot/docs/current/reference/html/configuration-metadata.html)를 지원한다. 따라서 IDE에서 사용할 수 있는 모든 속성을 확인하고 자동 완성할 수 있다.

## 일반 구성

OpenTelemetry 스타터는 모든 [SDK 자동 구성](/docs/zero-code/java/agent/configuration/#sdk-configuration)을 지원한다(2.2.0부터).

`application.properties`나 `application.yaml` 파일의 속성 또는 환경 변수로 구성을 변경할 수 있다.

<div class="otel-tabs">
<input type="radio" name="tabs-150" id="tab-150-1" checked /><label for="tab-150-1">Properties</label>
<section>

`application.yaml` 예시:

```yaml
otel:
  propagators:
    - tracecontext
    - b3
  resource:
    attributes:
      deployment.environment: dev
      service:
        name: cart
        namespace: shop
```

환경 변수 예시:

```shell
export OTEL_PROPAGATORS="tracecontext,b3"
export OTEL_RESOURCE_ATTRIBUTES="deployment.environment=dev,service.name=cart,service.namespace=shop"
```

</section>
<input type="radio" name="tabs-150" id="tab-150-2" /><label for="tab-150-2">Declarative Configuration</label>
<section>

SDK 수준 설정(리소스, 전파자, 익스포터)은 `application.yaml`에서 직접 표준 [선언적 구성 스키마](/docs/languages/sdk-configuration/declarative-configuration/)를 사용한다. 시스템 속성과 환경 변수로 값을 재정의하는 것도 여전히 가능하다. [환경 변수 재정의](/docs/zero-code/java/spring-boot-starter/declarative-configuration/#environment-variable-overrides)를 참고한다.

```yaml
otel:
  file_format: '1.0'

  resource:
    attributes:
      - name: deployment.environment
        value: dev
      - name: service.name
        value: cart
      - name: service.namespace
        value: shop

  propagator:
    composite:
      - tracecontext:
      - b3:
```

</section>
</div>

## 리소스 속성 재정의

Spring Boot에서 일반적으로 하듯이 `application.properties`와 `application.yaml` 파일의 속성을 환경 변수로 재정의할 수 있다.

예를 들어 표준 `OTEL_RESOURCE_ATTRIBUTES` 환경 변수를 설정해 `deployment.environment` 리소스 속성을 설정하거나 재정의할 수 있다(`service.name`이나 `service.namespace`는 바뀌지 않는다).

```shell
export OTEL_RESOURCE_ATTRIBUTES="deployment.environment=prod"
```

또는 `OTEL_RESOURCE_ATTRIBUTES_DEPLOYMENT_ENVIRONMENT` 환경 변수를 사용해 리소스 속성 하나를 설정하거나 재정의할 수 있다.

```shell
export OTEL_RESOURCE_ATTRIBUTES_DEPLOYMENT_ENVIRONMENT="prod"
```

두 번째 방법은 [SpEL](https://docs.spring.io/spring-framework/docs/3.2.x/spring-framework-reference/html/expressions.html) 표현식을 지원한다.

`DEPLOYMENT_ENVIRONMENT`는 Spring Boot의 [Relaxed Binding](https://docs.spring.io/spring-boot/docs/current/reference/html/features.html#features.external-config.typesafe-configuration-properties.relaxed-binding.environment-variables)에 따라 `deployment.environment`로 변환된다는 점에 유의한다.

## OpenTelemetry 스타터 비활성화

<div class="otel-tabs">
<input type="radio" name="tabs-151" id="tab-151-1" checked /><label for="tab-151-1">Properties</label>
<section>

테스트 등의 목적으로 스타터를 비활성화하려면 `otel.sdk.disabled`를 `true`로 설정한다.

```yaml
otel:
  sdk:
    disabled: true
```

</section>
<input type="radio" name="tabs-151" id="tab-151-2" /><label for="tab-151-2">Declarative Configuration</label>
<section>

테스트 등의 목적으로 스타터를 비활성화하려면 `otel.disabled`를 `true`로 설정한다.

참고: [선언적 구성](/docs/zero-code/java/spring-boot-starter/declarative-configuration/)에서 속성 이름은 `otel.sdk.disabled`가 아니라 `otel.disabled`다.

```yaml
otel:
  file_format: '1.0'
  disabled: true
```

</section>
</div>

<a id="programmatic-configuration"></a>

## 프로그래밍 방식 구성

[프로그래밍 방식 구성](/docs/zero-code/java/spring-boot-starter/programmatic-configuration/)을 참고한다.

<a id="resource-providers"></a>

## 리소스 프로바이더

<div class="otel-tabs">
<input type="radio" name="tabs-152" id="tab-152-1" checked /><label for="tab-152-1">Properties</label>
<section>

OpenTelemetry 스타터에는 Java 에이전트와 같은 리소스 프로바이더가 포함되어 있다.

- [공통 리소스 프로바이더](https://github.com/open-telemetry/opentelemetry-java-instrumentation/tree/main/instrumentation/resources/library)
- [기본으로 비활성화된 리소스 프로바이더](/docs/zero-code/java/agent/configuration/#enable-resource-providers-that-are-disabled-by-default)

또한 OpenTelemetry 스타터에는 다음과 같은 Spring Boot 전용 리소스 프로바이더가 포함되어 있다.

### 배포판 리소스 프로바이더

FQN:
`io.opentelemetry.instrumentation.spring.autoconfigure.resources.DistroVersionResourceProvider`

| 속성 | 값 |
| -------------------------- | ----------------------------------- |
| `telemetry.distro.name`    | `opentelemetry-spring-boot-starter` |
| `telemetry.distro.version` | 스타터 버전 |

### Spring 리소스 프로바이더

FQN:
`io.opentelemetry.instrumentation.spring.autoconfigure.resources.SpringResourceProvider`

| 속성 | 값 |
| ----------------- | ---------------------------------------------------------------------------------------------------------- |
| `service.name` | `spring.application.name` 또는 `build-info.properties`의 `build.name`([서비스 이름](#service-name) 참고) |
| `service.version` | `build.version` from `build-info.properties`                                                               |

</section>
<input type="radio" name="tabs-152" id="tab-152-2" /><label for="tab-152-2">Declarative Configuration</label>
<section>

[선언적 구성](/docs/zero-code/java/spring-boot-starter/declarative-configuration/)에서는 리소스 프로바이더를 `resource.detection/development.detectors` 아래에 감지기(detector)로 명시해 구성한다. 나열한 감지기만 활성화되며, SPI로 자동 탐색되는 것은 없다.

```yaml
otel:
  resource:
    detection/development:
      detectors:
        - container: # container.id
        - host: # host.name, host.arch
        - host_id: # host.id
        - os: # os.type, os.description
        - process: # process.pid, process.executable.path, process.command_line
        - process_runtime: # process.runtime.name/version/description
        - service: # service.name, service.instance.id
        - spring: # service.name (from spring.application.name), service.version (from build-info)
```

`telemetry.distro.name`과 `telemetry.distro.version` 속성은 문제 해결을 위해 스타터가 항상 자동으로 추가한다.

</section>
</div>

<a id="service-name"></a>

## 서비스 이름

이 리소스 프로바이더를 사용하면 서비스 이름은 OpenTelemetry [명세](/docs/languages/sdk-configuration/general/#otel_service_name)에 따라 다음 우선순위 규칙으로 결정된다.

<div class="otel-tabs">
<input type="radio" name="tabs-153" id="tab-153-1" checked /><label for="tab-153-1">Properties</label>
<section>

1. `otel.service.name` spring 속성 또는 `OTEL_SERVICE_NAME` 환경 변수
   (가장 높은 우선순위)
2. `otel.resource.attributes` 시스템/spring 속성 또는
   `OTEL_RESOURCE_ATTRIBUTES` 환경 변수의 `service.name`
3. `spring.application.name` spring 속성
4. `build-info.properties`
5. META-INF/MANIFEST.MF의 `Implementation-Title`
6. 기본값은 `unknown_service:java`(가장 낮은 우선순위)

</section>
<input type="radio" name="tabs-153" id="tab-153-2" /><label for="tab-153-2">Declarative Configuration</label>
<section>

서비스 이름은 어떤 리소스 감지기를 포함하는지에 따라 달라진다([리소스 프로바이더](#resource-providers) 참고).

1. `otel.resource.attributes`의 `service.name`(가장 높은 우선순위):

   ```yaml
   otel:
     resource:
       attributes:
         - name: service.name
           value: my-spring-app
   ```

2. `service` 감지기: 포함하면 `OTEL_SERVICE_NAME`에서 자동으로 감지한다.

   ```yaml
   otel:
     resource:
       detection/development:
         detectors:
           - service:
   ```

3. `spring` 감지기: 포함하면 `spring.application.name`과
   `build-info.properties`에서 감지한다.

   ```yaml
   otel:
     resource:
       detection/development:
         detectors:
           - spring:
   ```

4. 기본값은 `unknown_service:java`(가장 낮은 우선순위)

</section>
</div>

> Java 에이전트는 다중 문서 `application.properties` 파일을 읽을 때, 활성 Spring 프로파일과 관계없이 마지막 `spring.application.name` 값을 사용한다. 이를 재정의하려면 `OTEL_SERVICE_NAME`이나 `-Dotel.service.name`을 설정한다.

`build-info.properties` 파일을 생성하려면 pom.xml 파일에 다음 코드를 사용한다.

<div class="otel-tabs">
<input type="radio" name="tabs-154" id="tab-154-1" checked /><label for="tab-154-1">Maven (pom.xml)</label>
<section>

```xml
<build>
    <finalName>${project.artifactId}</finalName>
    <plugins>
        <plugin>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-maven-plugin</artifactId>
            <executions>
                <execution>
                    <goals>
                        <goal>build-info</goal>
                        <goal>repackage</goal>
                    </goals>
                </execution>
            </executions>
        </plugin>
    </plugins>
</build>
```

</section>
<input type="radio" name="tabs-154" id="tab-154-2" /><label for="tab-154-2">Gradle (build.gradle)</label>
<section>

```kotlin
springBoot {
  buildInfo {
  }
}
```

</section>
</div>
