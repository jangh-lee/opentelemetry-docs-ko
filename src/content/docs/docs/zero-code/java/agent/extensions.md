---
title: 익스텐션
description: 익스텐션은 별도 배포판을 만들지 않고도 에이전트에 기능을 추가한다.
---

<?code-excerpt path-base="content-modules/opentelemetry-java-examples/doc-snippets/extensions-minimal"?>

## 소개

익스텐션을 사용하면 별도 배포판(에이전트 전체의 맞춤 버전)을 만들지 않고도 OpenTelemetry Java 에이전트에 새 기능을 추가할 수 있다. 익스텐션은 에이전트의 동작 방식을 바꾸는 플러그인이라고 보면 된다.

익스텐션으로 할 수 있는 일은 다음과 같다.

- 아직 지원하지 않는 라이브러리용 계측 추가
- 기존 계측 동작의 사용자 정의
- 사용자 정의 SDK 컴포넌트(샘플러, 익스포터, 전파자(propagator)) 구현
- 환경 변수나 선언적 구성으로 처리할 수 없는 경우를 위한 프로그래밍 방식의
  구성 사용자 정의
- 텔레메트리 데이터 수집 및 처리 방식 수정

## 빠른 시작

다음은 시작하는 데 도움이 되도록 사용자 정의 스팬 프로세서를 추가하는 최소한의 익스텐션이다.

Gradle 프로젝트를 생성한다(build.gradle.kts).

<?code-excerpt "build.gradle.kts"?>
```kotlin
plugins {
    id("java")
    id("com.gradleup.shadow")
}

java {
    toolchain {
        languageVersion.set(JavaLanguageVersion.of(8))
    }
}

dependencies {
    // BOM으로 OpenTelemetry 의존성 버전을 관리한다
    compileOnly(platform("io.opentelemetry:opentelemetry-bom:1.64.0"))

    // OpenTelemetry SDK 자동 구성 SPI(에이전트가 제공)
    compileOnly("io.opentelemetry:opentelemetry-sdk-extension-autoconfigure-spi")

    // OpenTelemetry SDK(SpanProcessor와 트레이스 클래스에 필요)
    compileOnly("io.opentelemetry:opentelemetry-sdk")

    // SPI 자동 등록을 위한 어노테이션 프로세서
    compileOnly("com.google.auto.service:auto-service:1.1.1")
    annotationProcessor("com.google.auto.service:auto-service:1.1.1")

    // 외부 의존성은 'implementation' 스코프로 추가한다
    // implementation("org.apache.commons:commons-lang3:3.19.0")
}

tasks.assemble {
    dependsOn(tasks.shadowJar)
}
```

`SpanProcessor` 구현을 생성한다.

<?code-excerpt "src/main/java/otel/MySpanProcessor.java" from="public"?>
```java
public class MySpanProcessor implements SpanProcessor {

  @Override
  public void onStart(Context parentContext, ReadWriteSpan span) {
    // 스팬이 시작될 때 사용자 정의 속성을 추가한다
    span.setAttribute("custom.processor", "active");
  }

  @Override
  public boolean isStartRequired() {
    return true;
  }

  @Override
  public void onEnd(ReadableSpan span) {
    // 스팬이 끝날 때 처리한다(선택 사항)
  }

  @Override
  public boolean isEndRequired() {
    return false;
  }

  @Override
  public CompletableResultCode shutdown() {
    return CompletableResultCode.ofSuccess();
  }
}
```

`AutoConfigurationCustomizerProvider` SPI를 사용하는 익스텐션 클래스를 생성한다.

<?code-excerpt "src/main/java/otel/MyExtensionProvider.java" from="@AutoService"?>
```java
@AutoService(AutoConfigurationCustomizerProvider.class)
public class MyExtensionProvider implements AutoConfigurationCustomizerProvider {

  @Override
  public void customize(AutoConfigurationCustomizer config) {
    config.addTracerProviderCustomizer(this::configureTracer);
  }

  private SdkTracerProviderBuilder configureTracer(
      SdkTracerProviderBuilder tracerProvider, ConfigProperties config) {
    return tracerProvider
        .setSpanLimits(SpanLimits.builder().setMaxNumberOfAttributes(1024).build())
        .addSpanProcessor(new MySpanProcessor());
  }
}
```

익스텐션을 빌드한다.

```bash
./gradlew shadowJar
```

익스텐션을 사용한다.

```bash
java -javaagent:opentelemetry-javaagent.jar \
     -Dotel.javaagent.extensions=build/libs/my-extension-all.jar \
     -jar myapp.jar
```

<a id="using-extensions"></a>

## 익스텐션 사용

Java 에이전트에서 익스텐션을 사용하는 방법은 두 가지다.

- **별도 JAR 파일로 로드** - 개발과 테스트에 유연하다
- **에이전트에 내장** - 프로덕션용 단일 JAR 배포

| 방식 | 장점 | 단점 | 적합한 용도 |
| ------------------- | ---------------------------------------------------- | ------------------------------------- | ------------------------ |
| **런타임 로드** | 익스텐션 교체가 쉽고 다시 빌드할 필요가 없음 | 추가 커맨드라인 플래그 필요 | 개발, 테스트 |
| **내장** | 단일 JAR, 더 간단한 배포, 로드를 빠뜨릴 수 없음 | 익스텐션을 바꾸려면 다시 빌드해야 함 | 프로덕션, 배포 |

### 런타임에 익스텐션 로드

익스텐션은 `otel.javaagent.extensions` 시스템 속성이나 `OTEL_JAVAAGENT_EXTENSIONS` 환경 변수를 사용해 런타임에 로드할 수 있다. 이 구성 옵션은 익스텐션 JAR 파일이나 익스텐션 JAR이 들어 있는 디렉터리의 경로를 쉼표로 구분해 받는다.

#### 단일 익스텐션

```bash
java -javaagent:path/to/opentelemetry-javaagent.jar \
     -Dotel.javaagent.extensions=/path/to/my-extension.jar \
     -jar myapp.jar
```

#### 여러 익스텐션

```bash
java -javaagent:path/to/opentelemetry-javaagent.jar \
     -Dotel.javaagent.extensions=/path/to/extension1.jar,/path/to/extension2.jar \
     -jar myapp.jar
```

#### 익스텐션 디렉터리

여러 익스텐션 JAR이 들어 있는 디렉터리를 지정할 수 있으며, 그 디렉터리의 모든 JAR이 로드된다.

```bash
java -javaagent:path/to/opentelemetry-javaagent.jar \
     -Dotel.javaagent.extensions=/path/to/extensions-directory \
     -jar myapp.jar
```

#### 경로 혼합

개별 JAR 파일과 디렉터리를 함께 지정할 수 있다.

```bash
java -javaagent:path/to/opentelemetry-javaagent.jar \
     -Dotel.javaagent.extensions=/path/to/extension1.jar,/opt/extensions,/tmp/custom.jar \
     -jar myapp.jar
```

#### 익스텐션 로드 방식

런타임에 익스텐션을 로드하면 에이전트는 다음을 수행한다.

1. 익스텐션 JAR에 OpenTelemetry API를 패키징하지 않아도 익스텐션에서 사용할 수
   있게 한다
2. Java의
   [ServiceLoader](https://docs.oracle.com/en/java/javase/11/docs/api/java.base/java/util/ServiceLoader.html)
   메커니즘(예: 코드의 `@AutoService` 어노테이션)으로 익스텐션의 컴포넌트를 탐색한다

### 에이전트에 익스텐션 내장

또 다른 배포 방법은 OpenTelemetry Java 에이전트와 익스텐션을 모두 담은 단일 JAR 파일을 만드는 것이다. 이 방식은 배포를 단순하게 하고(관리할 JAR 파일이 하나뿐이다) `-Dotel.javaagent.extensions` 커맨드라인 옵션이 필요 없어지므로, 실수로 익스텐션 로드를 빠뜨리기 어려워진다.

#### 동작 원리

에이전트는 에이전트 JAR 파일 내부의 특수한 `extensions/` 디렉터리에서 익스텐션을 자동으로 찾는다. 따라서 Gradle 빌드 태스크로 다음을 수행할 수 있다.

1. OpenTelemetry Java 에이전트 JAR 다운로드
2. 내용물 압축 해제
3. `extensions/` 디렉터리에 익스텐션 JAR 추가
4. 전체를 단일 JAR로 다시 패키징

#### `extendedAgent` Gradle 태스크

익스텐션 프로젝트의 `build.gradle.kts` 파일에 다음을 추가한다.

```kotlin
plugins {
    id("java")

    // Shadow 플러그인: 익스텐션의 모든 코드와 의존성을 하나의 JAR로 합친다
    // 익스텐션은 단일 JAR 파일로 패키징해야 하므로 필요하다
    id("com.gradleup.shadow") version "9.2.2"
}

group = "com.example"
version = "1.0"

configurations {
    // 에이전트 JAR을 다운로드할 임시 configuration을 만든다
    // 익스텐션 의존성과 분리된 "다운로드 슬롯"이라고 보면 된다
    create("otel")
}

dependencies {
    // 공식 OpenTelemetry Java 에이전트를 'otel' configuration에 다운로드한다
    "otel"("io.opentelemetry.javaagent:opentelemetry-javaagent:2.34.0")

    /*
      Interfaces and SPIs that we implement. We use `compileOnly` dependency because during
      runtime all necessary classes are provided by javaagent itself.
     */
    compileOnly("io.opentelemetry:opentelemetry-sdk-extension-autoconfigure-spi:1.69.1")
    compileOnly("io.opentelemetry:opentelemetry-sdk:1.69.1")
    compileOnly("io.opentelemetry:opentelemetry-api:1.69.1")

    // 사용자 정의 계측에 필요
    compileOnly("io.opentelemetry.javaagent:opentelemetry-javaagent-extension-api:2.34.0-alpha")
    compileOnly("io.opentelemetry.instrumentation:opentelemetry-instrumentation-api-incubator:2.34.0-alpha")
    compileOnly("net.bytebuddy:byte-buddy:1.15.10")

    // SPI 구현 등록을 훨씬 쉽게 해 주는 @AutoService 어노테이션을 제공한다
    compileOnly("com.google.auto.service:auto-service:1.1.1")
    annotationProcessor("com.google.auto.service:auto-service:1.1.1")
}

// 태스크: 확장 에이전트 JAR 생성(에이전트 + 익스텐션)
val extendedAgent by tasks.registering(Jar::class) {
    dependsOn(configurations["otel"])
    archiveFileName.set("opentelemetry-javaagent.jar")

    // 1단계: 공식 에이전트 JAR의 압축을 푼다
    from(zipTree(configurations["otel"].singleFile))

    // 2단계: "extensions/" 디렉터리에 익스텐션 JAR을 추가한다
    from(tasks.shadowJar.get().archiveFile) {
        into("extensions")
    }

    // 3단계: 에이전트의 시작 구성(MANIFEST.MF)을 유지한다
    doFirst {
        manifest.from(
            zipTree(configurations["otel"].singleFile).matching {
                include("META-INF/MANIFEST.MF")
            }.singleFile
        )
    }
}

tasks {
    // 일반 빌드 과정에서 shadow JAR이 빌드되도록 한다
    assemble {
        dependsOn(shadowJar)
    }
}
```

전체 예제는 [익스텐션 예제](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/examples/extension/build.gradle.kts)의 gradle 파일을 참고한다.

#### 확장 에이전트 빌드 및 사용

`build.gradle.kts`에 `extendedAgent` 태스크를 추가한 뒤에는 다음과 같이 한다.

```bash
# 1. 익스텐션을 빌드하고 확장 에이전트를 생성한다
./gradlew extendedAgent

# 2. build/libs/에서 결과물을 확인한다
ls build/libs/opentelemetry-javaagent.jar

# 3. 애플리케이션에 사용한다(-Dotel.javaagent.extensions 불필요)
java -javaagent:build/libs/opentelemetry-javaagent.jar -jar myapp.jar
```

#### 여러 익스텐션 내장

여러 익스텐션을 내장하려면 `extendedAgent` 태스크가 여러 익스텐션 JAR을 포함하도록 수정한다.

```kotlin
val extendedAgent by tasks.registering(Jar::class) {
  dependsOn(configurations["otel"])
  archiveFileName.set("opentelemetry-javaagent.jar")

  from(zipTree(configurations["otel"].singleFile))

  // 여러 익스텐션을 추가한다
  from(tasks.shadowJar.get().archiveFile) {
    into("extensions")
  }
  from(file("../other-extension/build/libs/other-extension-all.jar")) {
    into("extensions")
  }

  doFirst {
    manifest.from(
      zipTree(configurations["otel"].singleFile).matching {
        include("META-INF/MANIFEST.MF")
      }.singleFile
    )
  }
}
```

## 익스텐션 작성

익스텐션을 만들려면 하나 이상의 서비스 프로바이더 인터페이스(SPI) 클래스를 구현하고, JAR 파일로 패키징한 뒤, 애플리케이션을 실행할 때 에이전트가 그 JAR을 가리키게 한다([익스텐션 사용](#using-extensions) 참고).

:::tip
아래에서 설명하는 각 SPI를 다루는 실행 가능한 전체 예제는 Java 계측 리포지터리의 [익스텐션 예제 프로젝트](https://github.com/open-telemetry/opentelemetry-java-instrumentation/tree/main/examples/extension)를 참고한다.
:::

<a id="project-setup-and-dependencies"></a>

### 프로젝트 설정과 의존성

익스텐션은 에이전트 및 애플리케이션과의 충돌을 피하도록 의존성을 신중하게 관리해야 한다. 에이전트가 클래스 로더 사이에서 익스텐션을 격리하는 방법은 [Java 에이전트 구조](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/docs/contributing/javaagent-structure.md)를 참고한다.

#### 에이전트가 제공하는 의존성(`compileOnly` 사용)

다음 API는 런타임에 에이전트에서 제공한다.

```kotlin
compileOnly("io.opentelemetry:opentelemetry-sdk-extension-autoconfigure-spi")
compileOnly("io.opentelemetry.instrumentation:opentelemetry-instrumentation-api")
compileOnly("io.opentelemetry.instrumentation:opentelemetry-instrumentation-api-incubator")
compileOnly("io.opentelemetry.javaagent:opentelemetry-javaagent-extension-api")
```

#### 애플리케이션 클래스패스의 의존성(`compileOnly` 사용)

계측을 만들 때는 대상 애플리케이션의 클래스를 참조해야 한다. 이것도 `compileOnly`여야 한다.

```kotlin
// 계측 중 Advice 클래스에서만 접근할 수 있다
compileOnly("javax.servlet:javax.servlet-api:3.0.1")
```

#### 외부 런타임 의존성(`implementation` 사용)

익스텐션이 런타임에 필요로 하는 외부 라이브러리는 반드시 `implementation` 스코프를 사용해야 하며, shadow JAR에 패키징된다.

```kotlin
implementation("org.apache.commons:commons-lang3:3.19.0")
implementation("com.google.guava:guava:33.0.0-jre")
```

:::note[중요]
익스텐션은 별도의 JAR 파일에서 의존성을 로드할 수 없다. 모든 의존성을 하나의 shadow JAR로 병합해야 한다.
:::

### 확장 지점 개요

OpenTelemetry Java 에이전트는 SPI 인터페이스로 여러 확장 지점을 제공한다. 가장 흔히 쓰는 것은 다음과 같다.

:::note
아래의 구성 관련 SPI(`AutoConfigurationCustomizerProvider` 등)는 환경 변수나 시스템 속성으로 SDK를 구성할 때 적용된다. [선언적 구성](/docs/zero-code/java/agent/declarative-configuration/)을 사용할 때는 다르게 동작하거나 적용되지 않는다. 자세한 내용은 아래의 각 확장 지점 레퍼런스를 참고한다.
:::

| 확장 지점 | 패키지 | 용도 |
| ------------------------------------- | ------------------------------------------------------------- | -------------------------------------- |
| `AutoConfigurationCustomizerProvider` | `io.opentelemetry.sdk.autoconfigure.spi` | SDK 사용자 정의의 주 진입점 |
| `ConfigurablePropagatorProvider` | `io.opentelemetry.sdk.autoconfigure.spi` | 사용자 정의 전파자 등록 |
| `ConfigurableSamplerProvider` | `io.opentelemetry.sdk.autoconfigure.spi.traces` | 사용자 정의 샘플러 등록 |
| `ResourceProvider` | `io.opentelemetry.sdk.autoconfigure.spi` | 사용자 정의 리소스 속성 추가 |
| `InstrumenterCustomizerProvider` | `io.opentelemetry.instrumentation.api.incubator.instrumenter` | 기존 계측 사용자 정의 |
| `InstrumentationModule` | `io.opentelemetry.javaagent.extension.instrumentation` | 새 계측 생성 |

내장 구현과 커뮤니티 구현을 포함한 자동 구성 SPI의 전체 레퍼런스는 [SPI(서비스 프로바이더 인터페이스)](/docs/languages/java/configuration/#spi-service-provider-interface)를 참고한다.

### 익스텐션의 구성

익스텐션은 동작을 사용자 정의하기 위해 구성을 읽고 제공할 수 있다.

#### 익스텐션에서 구성 접근

많은 SPI 메서드는 구성을 읽을 수 있는 `ConfigProperties` 파라미터를 받는다.

```java
@Override
public Sampler createSampler(ConfigProperties config) {
  // 기본값과 함께 구성을 읽는다
  String endpoint = config.getString("otel.exporter.otlp.endpoint", "http://localhost:4317");
  int threshold = config.getInt("otel.instrumentation.myext.threshold", 100);
  boolean enabled = config.getBoolean("otel.instrumentation.myext.enabled", true);
  return new MySampler(endpoint, threshold, enabled);
}
```

#### 기본 구성 제공

익스텐션은 재정의하지 않으면 사용되는 기본 구성 값을 제공할 수 있다.

```java
@Override
public void customize(AutoConfigurationCustomizer config) {
  config.addPropertiesSupplier(() -> {
    Map<String, String> props = new HashMap<>();
    props.put("otel.exporter.otlp.endpoint", "http://my-backend:8080");
    props.put("otel.service.name", "my-service");
    props.put("otel.instrumentation.myext.enabled", "true");
    return props;
  });
}
```

#### 구성 명명 규칙

구성 파라미터 이름은 다음 규칙을 따른다.

표준 OpenTelemetry 속성은 `otel.*` 접두사를 사용한다.

- `otel.service.name`
- `otel.traces.sampler`
- `otel.exporter.otlp.endpoint`

계측별 속성은 `otel.instrumentation.<name>.*`을 사용한다.

- `otel.instrumentation.cassandra.enabled`
- `otel.instrumentation.jdbc.statement-sanitizer.enabled`

익스텐션별 속성도 같은 패턴을 따른다.

- `otel.instrumentation.myextension.enabled`
- `otel.instrumentation.myextension.threshold`
- `otel.instrumentation.myextension.custom-value`

### @AutoService 사용

`@AutoService` 어노테이션은 SPI 등록에 필요한 `META-INF/services/` 파일을 자동으로 생성한다. 사용 방법은 다음과 같다.

의존성을 추가한다.

```kotlin
compileOnly("com.google.auto.service:auto-service:1.1.1")
annotationProcessor("com.google.auto.service:auto-service:1.1.1")
```

그런 다음 SPI 구현에 다음과 같이 어노테이션을 붙인다.

```java
import com.google.auto.service.AutoService;

@AutoService(AutoConfigurationCustomizerProvider.class)
public class MyExtension implements AutoConfigurationCustomizerProvider {
  // Implementation
}
```

이는 클래스 이름을 적은 `META-INF/services/io.opentelemetry.sdk.autoconfigure.spi.AutoConfigurationCustomizerProvider` 파일을 직접 만드는 것과 같다.

## 확장 지점 레퍼런스

### AutoConfigurationCustomizerProvider

:::note
[선언적 구성](/docs/zero-code/java/agent/declarative-configuration/)을 사용하는 상황에서는 동작하지 않는다.
:::

SDK 구성을 사용자 정의하는 주 진입점이다. 다음 작업을 할 수 있다.

- 트레이서 프로바이더 사용자 정의
- 스팬 프로세서와 익스포터 추가
- 기본 구성 속성 제공
- 그 밖의 SDK 컴포넌트 사용자 정의

**예시:**

<?code-excerpt path-base="content-modules/opentelemetry-java-instrumentation/examples/extension"?>
<?code-excerpt "src/main/java/com/example/javaagent/DemoAutoConfigurationCustomizerProvider.java" from="@AutoService"?>
```java
@AutoService(AutoConfigurationCustomizerProvider.class)
public class DemoAutoConfigurationCustomizerProvider
    implements AutoConfigurationCustomizerProvider {

  @Override
  public void customize(AutoConfigurationCustomizer autoConfiguration) {
    autoConfiguration
        .addTracerProviderCustomizer(this::configureSdkTracerProvider)
        .addPropertiesSupplier(this::getDefaultProperties);
  }

  private SdkTracerProviderBuilder configureSdkTracerProvider(
      SdkTracerProviderBuilder tracerProvider, ConfigProperties config) {

    return tracerProvider
        .setIdGenerator(new DemoIdGenerator())
        .setSpanLimits(SpanLimits.builder().setMaxNumberOfAttributes(1024).build())
        .addSpanProcessor(new DemoSpanProcessor())
        .addSpanProcessor(SimpleSpanProcessor.create(new DemoSpanExporter()));
  }

  private Map<String, String> getDefaultProperties() {
    Map<String, String> properties = new HashMap<>();
    properties.put("otel.exporter.otlp.endpoint", "http://backend:8080");
    properties.put("otel.exporter.otlp.insecure", "true");
    properties.put("otel.config.max.attrs", "16");
    properties.put("otel.traces.sampler", "demo");
    return properties;
  }
}
```

### InstrumenterCustomizerProvider

코드를 수정하지 않고 기존 계측을 사용자 정의한다. 내장 계측에 속성이나 메트릭을 추가하거나 동작을 수정할 때 권장하는 방법이다.

**예시:**

<?code-excerpt path-base="content-modules/opentelemetry-java-instrumentation/examples/extension"?>
<?code-excerpt "src/main/java/com/example/javaagent/DemoInstrumenterCustomizerProvider.java" from="/**"?>
```java
/**
 * This example demonstrates how to use the InstrumenterCustomizerProvider SPI to customize
 * instrumentation behavior without modifying the core instrumentation code.
 *
 * <p>This customizer adds:
 *
 * <ul>
 *   <li>Custom attributes to HTTP server spans (based on instrumentation name)
 *   <li>Custom attributes to HTTP client spans (based on instrumentation type)
 *   <li>Custom metrics for HTTP operations
 *   <li>Request correlation IDs via context customization
 *   <li>Custom span name transformation
 * </ul>
 *
 * <p>The customizer will be automatically applied to instrumenters that match the specified
 * instrumentation name or type.
 *
 * @see InstrumenterCustomizerProvider
 * @see InstrumenterCustomizer
 */
@AutoService(InstrumenterCustomizerProvider.class)
public class DemoInstrumenterCustomizerProvider implements InstrumenterCustomizerProvider {

  @Override
  public void customize(InstrumenterCustomizer customizer) {
    String instrumentationName = customizer.getInstrumentationName();
    if (isHttpServerInstrumentation(instrumentationName)) {
      customizeHttpServer(customizer);
    }

    if (customizer.hasType(InstrumenterCustomizer.InstrumentationType.HTTP_CLIENT)) {
      customizeHttpClient(customizer);
    }
  }

  private boolean isHttpServerInstrumentation(String instrumentationName) {
    return instrumentationName.contains("servlet")
        || instrumentationName.contains("jetty")
        || instrumentationName.contains("tomcat")
        || instrumentationName.contains("undertow")
        || instrumentationName.contains("spring-webmvc");
  }

  private void customizeHttpServer(InstrumenterCustomizer customizer) {
    customizer.addAttributesExtractor(new DemoAttributesExtractor());
    customizer.addOperationMetrics(new DemoMetrics());
    customizer.addContextCustomizer(new DemoContextCustomizer());
    customizer.setSpanNameExtractorCustomizer(
        unused -> (SpanNameExtractor<Object>) object -> "CustomHTTP/" + object.toString());
  }

  private void customizeHttpClient(InstrumenterCustomizer customizer) {
    // HTTP 클라이언트 계측에 대한 간단한 사용자 정의
    customizer.addAttributesExtractor(new DemoHttpClientAttributesExtractor());
  }

  /** Custom attributes extractor for HTTP client instrumentations. */
  private static class DemoHttpClientAttributesExtractor
      implements AttributesExtractor<Object, Object> {
    private static final AttributeKey<String> CLIENT_ATTR =
        AttributeKey.stringKey("demo.client.type");

    @Override
    public void onStart(AttributesBuilder attributes, Context context, Object request) {
      attributes.put(CLIENT_ATTR, "demo-http-client");
    }

    @Override
    public void onEnd(
        AttributesBuilder attributes,
        Context context,
        Object request,
        Object response,
        Throwable error) {}
  }

  /** Custom attributes extractor that adds demo-specific attributes. */
  private static class DemoAttributesExtractor implements AttributesExtractor<Object, Object> {
    private static final AttributeKey<String> CUSTOM_ATTR = AttributeKey.stringKey("demo.custom");
    private static final AttributeKey<String> ERROR_ATTR = AttributeKey.stringKey("demo.error");

    @Override
    public void onStart(AttributesBuilder attributes, Context context, Object request) {
      attributes.put(CUSTOM_ATTR, "demo-extension");
    }

    @Override
    public void onEnd(
        AttributesBuilder attributes,
        Context context,
        Object request,
        Object response,
        Throwable error) {
      if (error != null) {
        attributes.put(ERROR_ATTR, error.getClass().getSimpleName());
      }
    }
  }

  /** Custom metrics that track request counts. */
  private static class DemoMetrics implements OperationMetrics {
    @Override
    public OperationListener create(Meter meter) {
      LongCounter requestCounter =
          meter
              .counterBuilder("demo.requests")
              .setDescription("Number of requests")
              .setUnit("requests")
              .build();

      return new OperationListener() {
        @Override
        public Context onStart(Context context, Attributes attributes, long startNanos) {
          requestCounter.add(1, attributes);
          return context;
        }

        @Override
        public void onEnd(Context context, Attributes attributes, long endNanos) {
          // 필요하면 여기에 지속 시간 메트릭을 추가할 수 있다
        }
      };
    }
  }

  /** Context customizer that adds request correlation IDs and custom context data. */
  private static class DemoContextCustomizer implements ContextCustomizer<Object> {
    private static final AtomicLong requestIdCounter = new AtomicLong(1);
    private static final ContextKey<String> REQUEST_ID_KEY = ContextKey.named("demo.request.id");

    @Override
    public Context onStart(Context context, Object request, Attributes startAttributes) {
      // 상관관계 분석용 고유 요청 ID를 생성한다
      String requestId = "req-" + requestIdCounter.getAndIncrement();

      // 요청 라이프사이클 전체에서 접근할 수 있는 사용자 정의 컨텍스트 데이터를 추가한다
      context = context.with(REQUEST_ID_KEY, requestId);
      return context;
    }
  }
}
```

### ConfigurablePropagatorProvider

`otel.propagators` 구성에서 이름으로 참조할 수 있는 사용자 정의 전파자를 등록한다.

**예시:**

<?code-excerpt path-base="content-modules/opentelemetry-java-instrumentation/examples/extension"?>
<?code-excerpt "src/main/java/com/example/javaagent/DemoPropagatorProvider.java" from="@AutoService"?>
```java
@AutoService(ConfigurablePropagatorProvider.class)
public class DemoPropagatorProvider implements ConfigurablePropagatorProvider {
  @Override
  public TextMapPropagator getPropagator(ConfigProperties config) {
    return new DemoPropagator();
  }

  @Override
  public String getName() {
    return "demo";
  }
}
```

### ConfigurableSamplerProvider

`otel.traces.sampler` 구성에서 참조할 수 있는 사용자 정의 샘플러를 등록한다.

**예시(`otel.traces.sampler=demo`):**

<?code-excerpt path-base="content-modules/opentelemetry-java-instrumentation/examples/extension"?>
<?code-excerpt "src/main/java/com/example/javaagent/DemoConfigurableSamplerProvider.java" from="@AutoService"?>
```java
@AutoService(ConfigurableSamplerProvider.class)
public class DemoConfigurableSamplerProvider implements ConfigurableSamplerProvider {

  @Override
  public Sampler createSampler(ConfigProperties config) {
    return new DemoSampler();
  }

  @Override
  public String getName() {
    return "demo";
  }
}
```

### ResourceProvider

다른 리소스 프로바이더와 자동으로 병합되는 사용자 정의 리소스 속성을 추가한다.

**예시:**

<?code-excerpt path-base="content-modules/opentelemetry-java-instrumentation/examples/extension"?>
<?code-excerpt "src/main/java/com/example/javaagent/DemoResourceProvider.java" from="@AutoService"?>
```java
@AutoService(ResourceProvider.class)
public class DemoResourceProvider implements ResourceProvider {
  @Override
  public Resource createResource(ConfigProperties config) {
    Attributes attributes = Attributes.builder().put("custom.resource", "demo").build();
    return Resource.create(attributes);
  }
}
```

## 사용자 정의 계측 작성

사용자 정의 계측을 사용하면 특정 메서드에 바이트코드를 주입해, 에이전트가 아직 지원하지 않는 라이브러리에 옵저버빌리티를 추가하거나 기존 계측을 보강할 수 있다.

### 사용자 정의 계측을 사용해야 하는 경우

다음이 필요할 때 사용자 정의 계측을 사용한다.

- 에이전트가 지원하지 않는 라이브러리나 프레임워크에 트레이싱, 메트릭, 로그,
  이벤트 추가
- 특정 메서드 실행 전후에 코드 실행
- `order()` 메서드로 기존 계측의 동작 수정

더 단순한 유스케이스(스팬 속성 수정, 사용자 정의 샘플러 등)에는 이 가이드 앞부분에서 설명한 SDK 사용자 정의(`SpanProcessor`, `Sampler`)를 사용한다.

### 사용자 정의 계측의 구성 요소

사용자 정의 계측은 보통 다음 컴포넌트로 이루어진다.

1. **InstrumentationModule** - 무엇을 언제 계측할지 정의한다
2. **TypeInstrumentation** - 대상 클래스와 메서드를 지정한다
3. **Advice** - 주입할 코드를 담는다(대상 메서드 전후에 실행)
4. **Instrumenter** - 스팬 생성, 컨텍스트 전파, 속성을 관리한다

### 필수 의존성

사용자 정의 계측에는 익스텐션 작성에 필요한 **모든** 의존성과 함께 바이트코드 조작용 추가 의존성이 필요하다.

[프로젝트 설정과 의존성](#project-setup-and-dependencies) 절을 아직 읽지 않았다면 먼저 읽고 의존성 스코프(`compileOnly`와 `implementation`)를 이해한다.

특히 사용자 정의 계측에서는 `build.gradle.kts`에 다음 내용이 있어야 한다.

```kotlin
plugins {
  id("java")
  id("com.gradleup.shadow") version "9.2.2"

  // Muzzle 플러그인 - 모든 사용자 정의 계측에 필요
  id("io.opentelemetry.instrumentation.muzzle-generation") version "2.34.0-alpha"
  id("io.opentelemetry.instrumentation.muzzle-check") version "2.34.0-alpha"
}

dependencies {
  // 알파 계측 BOM은 javaagent와 계측 아티팩트는 물론
  // opentelemetry-bom의 모든 항목을 관리하므로, 아래의 OpenTelemetry
  // compileOnly 의존성에는 버전이 필요 없다
  compileOnly(platform("io.opentelemetry.instrumentation:opentelemetry-instrumentation-bom-alpha:2.34.0-alpha"))

  // 핵심 익스텐션 의존성(런타임에 에이전트가 제공)
  compileOnly("io.opentelemetry:opentelemetry-sdk-extension-autoconfigure-spi")
  compileOnly("io.opentelemetry:opentelemetry-sdk")
  compileOnly("io.opentelemetry:opentelemetry-api")

  // 사용자 정의 계측용 추가 의존성
  compileOnly("io.opentelemetry.javaagent:opentelemetry-javaagent-extension-api")
  compileOnly("io.opentelemetry.instrumentation:opentelemetry-instrumentation-api-incubator")
  compileOnly("net.bytebuddy:byte-buddy:1.15.10")

  // @AutoService 어노테이션용 Auto-service
  compileOnly("com.google.auto.service:auto-service:1.1.1")
  annotationProcessor("com.google.auto.service:auto-service:1.1.1")

  // 계측 대상 라이브러리(예시)
  compileOnly("javax.servlet:javax.servlet-api:3.0.1")

  // Muzzle 코드 생성과 도구(위의 BOM은 이 configuration에는
  // 적용되지 않으므로 버전을 명시해야 한다)
  add("codegen", "io.opentelemetry.javaagent:opentelemetry-javaagent-tooling:2.34.0-alpha")
  add("muzzleBootstrap", "io.opentelemetry.instrumentation:opentelemetry-instrumentation-annotations-support:2.34.0-alpha")
  add("muzzleTooling", "io.opentelemetry.javaagent:opentelemetry-javaagent-extension-api:2.34.0-alpha")
  add("muzzleTooling", "io.opentelemetry.javaagent:opentelemetry-javaagent-tooling:2.34.0-alpha")
}

// Muzzle 구성 - 계측이 호환되는 라이브러리 버전을
// 지정한다
muzzle {
  pass {
    group.set("javax.servlet")
    module.set("javax.servlet-api")
    versions.set("[3.0,)")
    assertInverse.set(true)
  }
}
```

### Instrumenter API

OpenTelemetry Java Instrumentation 프로젝트는 사용자 정의 계측 작성을 단순하게 해 주는 `Instrumenter` API를 제공한다. `Instrumenter`는 다음 로직을 캡슐화한다.

- 스팬 생성 및 관리
- 스팬 속성 추출 및 적용
- 컨텍스트 전파(분산 트레이싱용)
- 작업 메트릭 기록
- 스팬 상태와 오류 조건 처리

#### 여러 instrumenter 생성

작업마다 텔레메트리 처리 방식이 달라야 하면 하나의 계측 모듈이 `Instrumenter` 인스턴스를 여러 개 만들 수 있다. 흔한 패턴은 다음과 같다.

- **서로 다른 작업**: 예를 들어 JDBC는 문장 실행과 트랜잭션 관리에 별도의
  instrumenter를 만든다
- **서로 다른 메시징 패턴**: 예를 들어 많은 메시징 계측은 메시지 생산, 수신,
  처리에 별도의 instrumenter를 사용한다
- **서로 다른 스팬 종류**: `buildClientInstrumenter()`,
  `buildServerInstrumenter()`, `buildProducerInstrumenter()`,
  `buildConsumerInstrumenter()`를 사용해 각각 CLIENT, SERVER, PRODUCER,
  CONSUMER 스팬을 생성하는 instrumenter를 만든다

### 사용자 정의 계측의 기본 구조

#### InstrumentationModule 생성

`InstrumentationModule`은 관련된 `TypeInstrumentation` 구현을 하나로 묶는다. 반드시 `@AutoService`로 등록해야 한다.

```java
@AutoService(InstrumentationModule.class)
public class MyCustomInstrumentationModule extends InstrumentationModule {

  public MyCustomInstrumentationModule() {
    super("my-custom-library");
  }

  @Override
  public List<TypeInstrumentation> typeInstrumentations() {
    return Collections.singletonList(new MyTypeInstrumentation());
  }
}
```

#### TypeInstrumentation 생성

`TypeInstrumentation`은 어떤 클래스를 계측하고 어떤 변환을 적용할지 정의한다.

```java
public class MyTypeInstrumentation implements TypeInstrumentation {

  @Override
  public ElementMatcher<TypeDescription> typeMatcher() {
    return named("com.example.MyClass");
  }

  @Override
  public void transform(TypeTransformer transformer) {
    transformer.applyAdviceToMethod(
      named("myMethod")
        .and(isPublic())
        .and(takesArguments(1))
        .and(returns(String.class)),
      this.getClass().getName() + "$MyMethodAdvice");
  }
}
```

`applyAdviceToMethod()`의 두 번째 인자는 Advice 클래스의 정규화된 이름이다. `$MyMethodAdvice` 접미사는 중첩 클래스를 가리키며, 이 클래스는 [Advice 클래스 생성](#create-an-advice-class)에서 정의한다.

#### Instrumenter 생성

싱글턴 `Instrumenter` 인스턴스를 생성한다. `Instrumenter`는 `REQUEST`와 `RESPONSE` 타입으로 파라미터화된다.

- `REQUEST` - 작업의 입력을 나타낸다(예: HTTP 요청, 데이터베이스
  쿼리)
- `RESPONSE` - 작업의 출력을 나타낸다(예: HTTP 응답, 쿼리 결과). 수집할 의미
  있는 응답 객체가 없으면 `Void`를 사용한다

```java
public final class MySingletons {

  private static final Instrumenter<MyRequest, MyResponse> INSTRUMENTER;

  static {
    INSTRUMENTER = Instrumenter.<MyRequest, MyResponse>builder(
        GlobalOpenTelemetry.get(),
        "io.opentelemetry.my-custom-library",
        request -> request.getOperationName())
      .addAttributesExtractor(new MyAttributesExtractor())
      .buildInstrumenter(); // Creates INTERNAL spans
  }

  public static Instrumenter<MyRequest, MyResponse> instrumenter() {
    return INSTRUMENTER;
  }

  private MySingletons() {}
}
```

<a id="create-an-advice-class"></a>

#### Advice 클래스 생성

Advice 클래스는 대상 메서드에 인라인되는 코드를 담는다. 실제로 `Instrumenter`를 호출하는 곳이 여기다. 메서드에 진입할 때 스팬을 시작하고(그 컨텍스트를 현재 컨텍스트로 만들고), 메서드가 종료될 때 스팬을 끝낸다. `applyAdviceToMethod()`의 `$MyMethodAdvice` 참조가 해석되도록 `TypeInstrumentation`의 중첩 클래스로 추가한다.

Advice 메서드에는 Byte Buddy의 `@Advice.OnMethodEnter`와 `@Advice.OnMethodExit` 어노테이션을 붙인다. 진입 메서드와 종료 메서드 사이의 값 전달에는 `@Advice.Local` 필드를 사용한다.

```java
public class MyTypeInstrumentation implements TypeInstrumentation {

  // typeMatcher()와 transform()은 위에 나온 것과 같다

  @SuppressWarnings("unused")
  public static class MyMethodAdvice {

    @Advice.OnMethodEnter(suppress = Throwable.class)
    public static void onEnter(
        @Advice.Argument(0) Object argument,
        @Advice.Local("otelRequest") MyRequest request,
        @Advice.Local("otelContext") Context context,
        @Advice.Local("otelScope") Scope scope) {

      // Java 8에서 실행되는 애플리케이션에서도 advice가 동작하도록
      // Context.current() 대신 Java8BytecodeBridge를 사용한다.
      Context parentContext = Java8BytecodeBridge.currentContext();
      request = new MyRequest(argument);

      if (!instrumenter().shouldStart(parentContext, request)) {
        return;
      }

      context = instrumenter().start(parentContext, request);
      scope = context.makeCurrent();
    }

    @Advice.OnMethodExit(onThrowable = Throwable.class, suppress = Throwable.class)
    public static void onExit(
        @Advice.Return Object returnValue,
        @Advice.Thrown Throwable throwable,
        @Advice.Local("otelRequest") MyRequest request,
        @Advice.Local("otelContext") Context context,
        @Advice.Local("otelScope") Scope scope) {

      if (scope == null) {
        // shouldStart()가 false를 반환했으므로 아무것도 시작하지 않았다.
        return;
      }
      scope.close();

      MyResponse response = new MyResponse(returnValue);
      instrumenter().end(context, request, response, throwable);
    }
  }
}
```

`instrumenter()`는 `MySingletons.instrumenter()`를 static import한 것이므로, 위에서 만든 동일한 싱글턴 `Instrumenter`가 계측 대상 메서드를 호출할 때마다 재사용된다.

:::note
Advice 코드는 일반 메서드처럼 호출되지 않고 대상 클래스에 복사(인라인)되므로 몇 가지 제약이 있다. `Context.current()`/`Span.current()` 대신 `Java8BytecodeBridge`를 사용하고, 로직을 최소한으로 유지하며, 단순하지 않은 작업은 `Instrumenter` 같은 헬퍼 클래스에 위임한다. 실행 가능한 전체 계측 예제는 [`InstrumentationModule` 예제](https://github.com/open-telemetry/opentelemetry-java-instrumentation/tree/main/examples/extension)와 [계측 라이브러리](https://github.com/open-telemetry/opentelemetry-java-instrumentation/tree/main/instrumentation)의 여러 계측을 참고한다.
:::

## 익스텐션 예제

더 많은 익스텐션 예제는 Java 계측 리포지터리의 [익스텐션 프로젝트](https://github.com/open-telemetry/opentelemetry-java-instrumentation/tree/main/examples/extension)를 참고한다.
