---
title: OpenTelemetry Kotlin 구성하기
sidebar:
  label: SDK 구성
---

OpenTelemetry Kotlin SDK는 초기화할 때 DSL 파라미터로 구성한다. `createOpenTelemetry`와 `createCompatOpenTelemetry`는 같은 DSL을 사용하며, 전체 예시는 다음과 같다.

```kotlin
val otel: OpenTelemetry = createOpenTelemetry {
    // 여기서 SDK를 구성한다
}
```

다음 절에서는 SDK 동작의 여러 측면을 구성하는 방법을 보여준다. SDK를 구성하는 모든 방법을 나열한 것은 아니며, 가장 흔한 유스케이스를 중심으로 소개한다.

## 내보내기

### OTLP로 텔레메트리 내보내기

OpenTelemetry Kotlin은 바이너리 인코딩을 사용하는 HTTP 기반 [OTLP](/docs/specs/otel/protocol/exporter/) 내보내기를 지원한다. 로그와 트레이스는 다음 구성으로 내보낼 수 있으며, 데이터는 [OpenTelemetry 컬렉터(Collector)](/docs/collector/)의 기본 포트로 전송된다.

```kotlin
val baseUrl = "http://localhost:4318"
val otel: OpenTelemetry = createOpenTelemetry {
    tracerProvider {
        export {
            batchSpanProcessor(
                otlpHttpSpanExporter {
                    endpoint = baseUrl
                }
            )
        }
    }
    loggerProvider {
        export {
            batchLogRecordProcessor(
                otlpHttpLogRecordExporter {
                    endpoint = baseUrl
                }
            )
        }
    }
}
```

`endpoint`를 설정하지 않으면 익스포터는 `OTEL_EXPORTER_OTLP_ENDPOINT` 환경 변수(또는 시그널별 `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT`, `OTEL_EXPORTER_OTLP_LOGS_ENDPOINT`)를 읽고, 그것도 없으면 `http://localhost:4318`을 기본값으로 사용한다.

## 리소스

[리소스](/docs/concepts/resources/)를 전역으로 구성하면 모든 시그널에 속성을 추가할 수 있다.

```kotlin
val otel: OpenTelemetry = createOpenTelemetry {
    serviceName = "checkout"

    resource(schemaUrl = "https://opentelemetry.io/schemas/1.30.0") {
        setStringAttribute("service.namespace", "payments")
        setBooleanAttribute("feature.experimental_checkout", true)
        setLongAttribute("service.instance.replica", 3)
        setDoubleAttribute("rollout.percentage", 0.25)
        setStringListAttribute("service.tags", listOf("checkout", "v2"))
    }

    tracerProvider {
        resource {}
    }
}
```

리소스 범위를 시그널 하나로 한정할 수도 있다. 이 리소스는 전역 구성과 병합되며, 로컬 설정이 우선한다.

```kotlin
val otel: OpenTelemetry = createOpenTelemetry {
    tracerProvider {
        resource {
            setStringAttribute("service.namespace", "payments")
        }
    }
}
```

간편 문법을 사용하면 `Map<String, Any>`로도 리소스를 설정할 수 있다.

```kotlin
val otel: OpenTelemetry = createOpenTelemetry {
    resource(mapOf("service.namespace" to "payments"))
}
```

SDK는 기본적으로 `service.name`, `service.version`, `telemetry.sdk.*`를 항상 설정한다. 직접 값을 지정하면 재정의할 수 있다.

## 제한

<a id="attribute-limits"></a>

### 속성 제한

[속성 제한](/docs/specs/otel/common/#attribute-limits)은 속성의 수와 속성 값의 문자 길이를 제한한다. 다음과 같이 전역으로 구성할 수 있다.

```kotlin
val otel: OpenTelemetry = createOpenTelemetry {
    attributeLimits {
        attributeCountLimit = 200
        attributeValueLengthLimit = 256
    }
}
```

### 로그 제한

[로그 제한](/docs/specs/otel/logs/sdk/#logrecord-limits)은 [속성 제한](#attribute-limits) 절과 비슷하게 동작하지만 로그 레코드에만 적용된다.

```kotlin
val otel: OpenTelemetry = createOpenTelemetry {
    loggerProvider {
        logLimits {
            attributeCountLimit = 200
            attributeValueLengthLimit = 256
        }
    }
}
```

### 스팬 제한

[스팬 제한](/docs/specs/otel/trace/sdk/#span-limits)은 앞의 [속성 제한](#attribute-limits) 절에서 본 것과 같은 제한을 제공하며, 수집하는 링크와 이벤트 수를 제한하는 구성도 제공한다.

```kotlin
val otel: OpenTelemetry = createOpenTelemetry {
    tracerProvider {
        spanLimits {
            linkCountLimit = 200
            eventCountLimit = 250
            attributeCountPerEventLimit = 50
            attributeCountPerLinkLimit = 20
            attributeCountLimit = 200
            attributeValueLengthLimit = 256
        }
    }
}
```

## 현재 컨텍스트 저장소

[현재 컨텍스트 계측 가이드](/docs/languages/kotlin/instrumentation/#using-current-context)에서 설명한 대로, 현재 컨텍스트를 저장하는 기본 메커니즘을 바꿀 수 있다. 기본적으로는 프로세스 전체의 전역 메커니즘에 저장하지만 `storageMode`로 스레드 로컬로 바꿀 수 있다.

```kotlin
val otel: OpenTelemetry = createOpenTelemetry {
    context {
        storageMode = CurrentContextStorageMode.THREAD_LOCAL
    }
}
```

사용자 정의 저장 메커니즘을 구현할 수도 있다. `storage` 함수는 루트 `Context`를 제공하는 `rootSupplier`를 받는다. 아래 예제는 OpenTelemetry Kotlin의 기본 전역 컨텍스트 저장 방식과 같은 동작을 구현한다.

```kotlin
val otel: OpenTelemetry = createOpenTelemetry {
    context {
        storage { rootSupplier -> MyCustomStorage(rootSupplier) }
    }
}

class MyCustomStorage(
    private val rootSupplier: () -> Context,
) : CurrentContextStorage {

    @Volatile
    private var current: Context? = null

    override fun current(): Context = current ?: rootSupplier()

    override fun attach(context: Context): Scope {
        val previous = current
        current = context
        return object : Scope {
            override fun detach(): Boolean {
                current = previous
                return true
            }
        }
    }
}
```
