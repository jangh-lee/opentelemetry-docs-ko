---
title: 시작하기
description: OpenTelemetry Kotlin SDK를 시작한다
---

OpenTelemetry Kotlin은 [OpenTelemetry 명세](/docs/specs/otel/)를 [Kotlin Multiplatform](https://kotlinlang.org/multiplatform/)으로 구현한 것이다.

## OpenTelemetry Kotlin SDK

### 지원 플랫폼

OpenTelemetry Kotlin은 현재 Kotlin 2.0 이상이 필요하다. 현재 지원하는 플랫폼과 사전 요구 사항은 다음과 같다.

| 플랫폼 | 사전 요구 사항 |
| ---------- | ------------ |
| Android    | minSdk >=21  |
| JVM        | JDK >= 11    |
| iOS        | 16.0         |
| JavaScript | ES5          |

:::note
iOS와 JavaScript 타깃에서는 프로젝트가 OpenTelemetry Kotlin을 빌드한 버전 이상의 Kotlin 버전을 사용해야 한다. 자세한 내용은 [KT-76131](https://youtrack.jetbrains.com/issue/KT-76131)을 참고한다.
:::

<a id="api-stability"></a>

### API 안정성

현재 API는 예고 없이 호환성이 깨지는 변경이 있을 수 있으며, 대부분의 심볼은 opt-in이 필요하다. 호출 지점마다 `@OptIn(ExperimentalApi::class)`를 추가해 개별적으로 opt-in할 수 있다.

또는 Kotlin 컴파일러 인자를 수정해 모듈이나 프로젝트 전체에서 opt-in할 수 있다.

```kotlin
kotlin.compilerOptions {
    optIn.add("io.opentelemetry.kotlin.ExperimentalApi")
}
```

### 지원 모드

OpenTelemetry Kotlin API는 두 가지 모드로 동작한다.

- 일반 모드: Kotlin Multiplatform(KMP) 구현으로 텔레메트리를 수집한다. 모든 타깃에서 사용할 수 있다.
- 호환 모드: [OpenTelemetry Java SDK](https://github.com/open-telemetry/opentelemetry-java)의 퍼사드 역할을 한다. JVM/Android 타깃에서만 사용할 수 있다.

## OpenTelemetry Kotlin 설치

먼저 아래의 일반 모드와 호환 모드 가이드 중 어느 것을 따를지 선택한다.

최신 버전은 [GitHub 릴리스 페이지](https://github.com/open-telemetry/opentelemetry-kotlin/releases)에서 확인할 수 있다.

### 일반 모드 사용

1. SDK를 초기화하는 모듈의 `build.gradle`에 다음 의존성을 추가한다.

```kotlin
dependencies {
    val otelKotlinVersion = "<replace-with-latest-version>"
    implementation("io.opentelemetry.kotlin:core:$otelKotlinVersion")
    implementation("io.opentelemetry.kotlin:implementation:$otelKotlinVersion")
}
```

1. 애플리케이션 라이프사이클 초기에 SDK를 초기화한다.

```kotlin
val otelKotlin: OpenTelemetry = createOpenTelemetry {
    // 여기서 SDK를 구성한다
}
```

1. 앱에서 Kotlin API를 사용한다.

### 호환 모드 사용

호환 모드를 사용하면 내부적으로 OpenTelemetry Java SDK를 사용하는 Kotlin API를 쓸 수 있다. 이미 Java 구현을 사용 중이거나 Kotlin 구현을 사용하고 싶지 않을 때 유용하다.

1. SDK를 초기화하는 모듈의 `build.gradle`에 다음 의존성을 추가한다.

```kotlin
dependencies {
    val otelKotlinVersion = "<replace-with-latest-version>"
    implementation("io.opentelemetry.kotlin:core:$otelKotlinVersion")
    implementation("io.opentelemetry.kotlin:compat:$otelKotlinVersion")
}
```

1. 기존 [OpenTelemetry Java](https://github.com/open-telemetry/opentelemetry-java) 인스턴스를 감싼다. 이를 위해 모듈이 `io.opentelemetry:opentelemetry-sdk`에 의존해야 한다.

```kotlin
val otelJava = io.opentelemetry.sdk.OpenTelemetrySdk.builder().build()
val otelKotlin: OpenTelemetry = otelJava.toOtelKotlinApi()

// 또는 내부적으로 opentelemetry-java를 사용하는 인스턴스를 생성한다
val otelKotlin: OpenTelemetry = createCompatOpenTelemetry {
    // 여기서 SDK를 구성한다
}
```

1. 앱에서 Java API와 함께 또는 Java API 대신 Kotlin API를 사용한다.

<a id="setup-other-modules"></a>

### 다른 모듈 설정

다음으로 계측하려는 모든 모듈의 `build.gradle`에 `api`와 `noop` 의존성을 추가한다.

```kotlin
dependencies {
    val otelKotlinVersion = "<replace-with-latest-version>"
    implementation("io.opentelemetry.kotlin:api:$otelKotlinVersion")
    implementation("io.opentelemetry.kotlin:noop:$otelKotlinVersion")
}
```

:::note
SDK를 초기화해야 하는 경우가 아니라면 모듈에 `core`, `compat`, `implementation` 의존성을 추가하지 않는다. 이렇게 하면 OpenTelemetry의 [Instrumentation API](/docs/specs/otel/overview/#api)만을 대상으로 계측을 작성하게 된다.
:::

#### 앱은 어떻게 계측할까?

로그 하나와 트레이스 하나를 생성하는 최소 예제는 다음과 같다.

```kotlin
fun example(otel: OpenTelemetry = NoopOpenTelemetry) {
    // emits a log
    val logger = otel.loggerProvider.getLogger("my_logger")
    logger.emit(body = "Hello, World!")

    // 스팬을 시작한 뒤 종료한다
    val tracer = otel.tracerProvider.getTracer("my_tracer")
    tracer.startSpan("my_span").end()
}
```

텔레메트리를 생성하려면 no-op 대신 실제 `OpenTelemetry` 인스턴스를 파라미터로 전달한다. 라이브러리 작성자라면 이 패턴이 매우 유용하다. 라이브러리 사용자가 라이브러리의 텔레메트리 수집을 선택할 수 있기 때문이다.

### 동작 확인

백엔드를 설정하기 전에 텔레메트리를 stdout에 출력해 수집되는지 확인할 수 있다. stdout 익스포터로 SDK를 구성한다.

```kotlin
val otel: OpenTelemetry = createOpenTelemetry {
    serviceName = "my-service"
    tracerProvider {
        export {
            simpleSpanProcessor(stdoutSpanExporter())
        }
    }
    loggerProvider {
        export {
            simpleLogRecordProcessor(stdoutLogRecordExporter())
        }
    }
}
example(otel)
```

현재 프로세서는 텔레메트리를 비동기로 내보낸다. `main` 함수처럼 수명이 짧은 프로세스에서는 텔레메트리가 전달될 때까지 블로킹해야 할 수 있다.

```kotlin
runBlocking {
    (otel as? OpenTelemetrySdk)?.shutdown()
}
```

그러면 다음과 비슷한 출력을 볼 수 있다.

```text
LogRecord [UNKNOWN]
  Body: Hello, World!
  ...
Span: my_span [INTERNAL]
  TraceId: 9f2ac10dc87ab58aa6b0b5eed29af32d
  ...
```

### OpenTelemetry 컬렉터로 내보내기

마지막 단계로, OpenTelemetry 컬렉터나 OTLP를 받는 백엔드에 [OTLP/HTTP](/docs/specs/otel/protocol/)로 텔레메트리를 내보내도록 구성해야 할 것이다. SDK를 초기화한 모듈에 `exporters-otlp` 의존성을 추가한다.

```kotlin
dependencies {
    val otelKotlinVersion = "<replace-with-latest-version>"
    implementation("io.opentelemetry.kotlin:exporters-otlp:$otelKotlinVersion")
}
```

그런 다음 배치 프로세서와 함께 OTLP 익스포터를 구성한다.

```kotlin
val otel: OpenTelemetry = createOpenTelemetry {
    serviceName = "my-service"
    tracerProvider {
        export {
            batchSpanProcessor(
                otlpHttpSpanExporter {
                    endpoint = "http://localhost:4318"
                }
            )
        }
    }
    loggerProvider {
        export {
            batchLogRecordProcessor(
                otlpHttpLogRecordExporter {
                    endpoint = "http://localhost:4318"
                }
            )
        }
    }
}
```

`http://localhost:4318`이 기본 엔드포인트이므로 컬렉터가 로컬에서 실행 중이면 `endpoint`를 생략할 수 있다. Android 에뮬레이터에서는 `http://10.0.2.2:4318`로 호스트 머신에 접속하며, 앱의 [네트워크 보안 구성](https://developer.android.com/privacy-and-security/security-config)에서 이 주소의 평문 트래픽을 허용해야 한다.

---

축하한다! OpenTelemetry Kotlin SDK 설치 단계를 마쳤다.
