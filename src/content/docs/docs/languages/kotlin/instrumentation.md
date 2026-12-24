---
title: 계측
description: OpenTelemetry Kotlin 수동 계측
---

[계측](/docs/concepts/instrumentation/)은 앱에 옵저버빌리티 코드를 직접 추가하는
작업이다.

앱을 계측한다면 해당 언어의 OpenTelemetry SDK를 사용해야 한다. SDK로
OpenTelemetry를 초기화하고 API로 코드를 계측한다. 그러면 앱과, 설치한 라이브러리 중
계측이 함께 제공되는 것에서 텔레메트리가 내보내진다.

라이브러리를 계측한다면 해당 언어의 OpenTelemetry API 패키지만 설치한다.
라이브러리는 스스로 텔레메트리를 내보내지 않으며, OpenTelemetry SDK를 사용하는
앱의 일부일 때만 내보낸다. 라이브러리 계측에 대한 자세한 내용은
[라이브러리](/docs/concepts/instrumentation/libraries/)를 참고한다.

OpenTelemetry API와 SDK에 대한 자세한 내용은
[명세](/docs/specs/otel/)를 참고한다.

## 안정성

OpenTelemetry Kotlin API는 아직 안정 단계에 이르지 않았으며 호환성이 깨지는 변경이 있을 수 있다. 자세한 내용은 시작하기 가이드의 [API 안정성 절](/docs/languages/kotlin/getting-started/#api-stability)을 참고한다.

OpenTelemetry의 Tracing API와 Logging API는 사용할 수 있지만 Metrics API는 아직 지원하지 않는다.

API의 모든 타임스탬프는 나노초 단위이다.

## 준비

계측을 작성할 때는 [시작하기 가이드](/docs/languages/kotlin/getting-started/#setup-other-modules)에 설명한 대로 API와 noop 모듈에만 의존해야 한다. `OpenTelemetry` 인터페이스는 애플리케이션의 호출 지점에 파라미터나 프로퍼티로 주입해야 한다. 이것이 계측을 작성하는 주요 진입점이다.

유용한 패턴은 Kotlin의 기본 파라미터로 no-op 구현을 제공하는 것이다. 선택 사항이지만, SDK 초기화를 담당하지 않거나 OpenTelemetry를 조건부로 활성화할 때 도움이 된다.

```kotlin
fun example(otel: OpenTelemetry = NoopOpenTelemetry) {
    // OpenTelemetry 인스턴스에서 tracer를 가져온다
    val tracer = otel.getTracer("com.example.myclient")
}
```

## Logging API 사용

### Logger 가져오기

먼저 `OpenTelemetry` 인스턴스에서 `Logger`를 가져온다. 전달하는 이름은 [계측 범위(instrumentation scope)](/docs/specs/otel/common/instrumentation-scope/)를 식별한다.

```kotlin
val logger = otel.loggerProvider.getLogger("com.example.myclient")

// 또는 간편 문법을 사용한다
val logger = otel.getLogger("com.example.myclient")
```

`version`, `schemaUrl`, `attributes`는 선택적으로 지정할 수 있으며 수집한 텔레메트리에 연결된다.

```kotlin
val logger = otel.loggerProvider.getLogger(
    name = "com.example.myclient",
    version = "1.4.2",
    schemaUrl = "https://opentelemetry.io/schemas/1.30.0",
) {
    setStringAttribute("scope.team", "payments")
}
```

### 간단한 로그 레코드 생성

`Logger` 참조를 사용하면 다음과 같이 간단한 로그 레코드를 생성할 수 있다.

```kotlin
logger.emit(
    body = "Hello, World!"
)
```

### 로그 레코드 사용자 정의

`emit`은 로그 레코드를 수집할 때 다른 여러 파라미터도 받는다. 자세한 내용은 [Logger API 명세](/docs/specs/otel/logs/api/#emit-a-logrecord)에 설명되어 있다.

#### 심각도 지정

로그 레코드의 심각도를 바꾸려면 `severityNumber`와 `severityText`를 지정한다.

```kotlin
logger.emit(
    body = "Hello, World!",
    severityNumber = SeverityNumber.INFO,
    severityText = "INFO",
)
```

#### 타임스탬프 지정

로그 레코드의 타임스탬프를 바꾸려면 `timestamp`와 `observedTimestamp`를 지정한다.

```kotlin
logger.emit(
    body = "Hello, World!",
    timestamp = 100,
    observedTimestamp = 90,
)
```

#### 예외 지정

이벤트에 연결된 `Throwable`이 있으면 `exception`을 지정한다.

```kotlin
fun example(logger: Logger) {
    try {
        performFoo()
    } catch (exc: IllegalStateException) {
        logger.emit(
            body = "Hello, World!",
            exception = exc,
        )
    }
}
```

#### 이벤트 이름 지정

로그 레코드가 OpenTelemetry [이벤트](/docs/specs/otel/logs/data-model/#field-eventname)이면 `eventName`을 지정한다.

```kotlin
logger.emit(
    body = "Hello, World!",
    eventName = "event_name",
)
```

#### 컨텍스트 지정

로그 레코드를 특정 컨텍스트와 연결하려면 `context`를 지정한다. 지정하지 않으면 현재 컨텍스트를 사용한다.

```kotlin
fun example(logger: Logger, ctx: Context) {
    logger.emit(
        body = "Hello, World!",
        context = ctx,
    )
}
```

컨텍스트가 무엇이고 어떻게 사용하는지 자세히 알아보려면 [컨텍스트 절](#context)을 참고한다.

#### 속성 지정

개별 로그 레코드에 특정 속성을 연결하려면 `attributes` 파라미터를 지정한다.

```kotlin
logger.emit("Hello, World!") {
    setStringAttribute("checkout.id", id)
    setLongAttribute("checkout.duration_ms", duration)
}
```

속성이 무엇이고 어떻게 사용하는지 자세히 알아보려면 [속성 절](#attributes)을 참고한다.

## Tracing API 사용

### Tracer 가져오기

먼저 `OpenTelemetry` 인스턴스에서 `Tracer`를 가져온다. 전달하는 이름은 [계측 범위(instrumentation scope)](/docs/specs/otel/common/instrumentation-scope/)를 식별한다.

```kotlin
val tracer = otel.tracerProvider.getTracer("com.example.checkout")

// 또는 간편 문법을 사용한다
val tracer = otel.getTracer("com.example.checkout")
```

`version`, `schemaUrl`, `attributes`는 선택적으로 지정할 수 있으며 수집한 텔레메트리에 연결된다.

```kotlin
val tracer = otel.tracerProvider.getTracer(
    name = "com.example.checkout",
    version = "1.4.2",
    schemaUrl = "https://opentelemetry.io/schemas/1.30.0",
) {
    setStringAttribute("scope.team", "payments")
}
```

### 간단한 스팬 시작

`Tracer` 참조를 사용하면 다음과 같이 간단한 스팬을 시작하고 종료할 수 있다.

```kotlin
val span: Span = tracer.startSpan(name = "my_span")
```

### 스팬 종료

스팬은 `end()`를 호출해 완료해야 한다. 호출한 뒤에는 `Span`에 대한 작업이 아무 효과도 없다.

```kotlin
span.end()
```

종료 시각을 명시하려면 `timestamp`를 전달한다. 기본적으로 OpenTelemetry Kotlin은 자체 clock으로 종료 타임스탬프를 채운다.

```kotlin
span.end(timestamp = endTimeNanos)
```

### 속성 지정

개별 스팬에 특정 속성을 연결하려면 `attributes` 파라미터를 지정한다.

```kotlin
val span: Span = tracer.startSpan("my_span") {
    setStringAttribute("checkout.id", id)
}
```

스팬을 시작한 뒤에도 속성을 설정할 수 있다.

```kotlin
span.setStringAttribute("checkout.id", id)
```

속성이 무엇이고 어떻게 사용하는지 자세히 알아보려면 [속성 절](#attributes)을 참고한다.

### 스팬 상태 설정

스팬의 기본 상태는 `Unset`이다. 스팬을 `Ok` 또는 `Error`로 명시적으로 표시하고, 작업 중 무엇이 잘못되었는지 설명을 붙일 수 있다.

다음은 스팬을 `Ok`로 표시한다.

```kotlin
span.setStatus(StatusData.Ok)
```

다음은 선택적 설명과 함께 스팬을 `Error`로 표시한다.

```kotlin
span.setStatus(StatusData.Error("Something went wrong"))
```

### 스팬이 기록 중인지 확인

스팬이 기록 중인지는 다음과 같이 확인할 수 있다.

```kotlin
if (span.isRecording()) {
    // 데이터를 추가한다
}
```

스팬이 기록 중이 아니면 함수를 호출해도 no-op이 된다.

### SpanKind 지정

[SpanKind](/docs/specs/otel/trace/api/#spankind)는 다음과 같이 `Span`에 설정할 수 있다.

```kotlin
val span: Span = tracer.startSpan(
    name = "my_span",
    spanKind = SpanKind.CLIENT,
)
```

기본 `SpanKind`는 `INTERNAL`이다.

### startTimestamp 지정

`Span`의 시작 타임스탬프를 명시적으로 설정할 수 있다.

```kotlin
val span: Span = tracer.startSpan(
    name = "my_span",
    startTimestamp = startTimeNanos,
)
```

OpenTelemetry가 초기화되기 전에 일어난 작업의 스팬을 기록해야 할 때 유용하다.

### parentContext 지정

스팬을 특정 컨텍스트와 연결하려면 `parentContext`를 지정한다. 지정하지 않으면 현재 컨텍스트를 사용한다.

```kotlin
fun example(tracer: Tracer, ctx: Context) {
    tracer.startSpan(
        name = "my_span",
        parentContext = ctx,
    )
}
```

컨텍스트가 무엇이고 어떻게 사용하는지 자세히 알아보려면 [컨텍스트 절](#context)을 참고한다.

### 스팬 링크 지정

[두 스팬을 서로 링크](/docs/specs/otel/trace/api/#add-link)하고 싶을 때가 있다. 초기화할 때 다음과 같이 할 수 있다.

```kotlin
val span: Span = tracer.startSpan("my_span") {
    addLink(otherSpan.spanContext)
}
```

스팬을 시작한 뒤에도 링크를 추가할 수 있다. 스팬 링크에 속성을 연결하는 `attributes` 파라미터도 사용할 수 있다.

```kotlin
span.addLink(otherSpan) {
    setStringAttribute("checkout.id", id)
}
```

### 작업을 스팬으로 감싸기

스팬으로 기록할 동기 작업이 있으면 `wrapOperation`을 사용해 작업이 끝날 때 스팬을 종료할 수 있다.

```kotlin
val span = tracer.startSpan("my_operation")
span.wrapOperation {
    performFoo()
    span.setName(updatedName)
    StatusData.Ok
}
```

`wrapOperation`은 람다에서 임의의 작업을 수행한 뒤 스팬을 종료하므로 리소스 누수를 걱정하지 않아도 된다. 작업의 성공 여부를 나타내는 `StatusData`를 반환해야 한다.

또한 `wrapOperation` 안에서 예외가 발생하면 자동으로 기록되고, 스팬 상태가 `Error`로 설정되며, 예외가 다시 던져진다.

<a id="attributes"></a>

## 속성

속성을 받는 모든 인터페이스는 문법이 같다. 타입이 지정된 setter를 사용할 수 있다.

```kotlin
tracer.startSpan("my_span") {
    setStringAttribute("string_key", "my_string")
    setBooleanAttribute("bool_key", true)
    setLongAttribute("long_key", 5L)
    setDoubleAttribute("double_key", 3.14)
    setByteArrayAttribute("byte_array_key", ByteArray(0))
    setStringListAttribute("string_list_key", listOf("my_string"))
    setBooleanListAttribute("bool_list_key", listOf(true))
    setLongListAttribute("long_list_key", listOf(5L))
    setDoubleListAttribute("double_list_key", listOf(3.14))
}
```

또는 `Map<String, Any>`를 전달할 수도 있다.

```kotlin
tracer.startSpan("my_span") {
    setAttributes(mapOf(
        "string_key" to "my_string",
        "bool_key" to true,
        "long_key" to 5L,
        "double_key" to 3.14,
        "byte_array_key" to ByteArray(0),
        "string_list_key" to listOf("my_string"),
        "bool_list_key" to listOf(true),
        "long_list_key" to listOf(5L),
        "double_list_key" to listOf(3.14),
    ))
}
```

마지막으로 [`AnyValue` 타입](/docs/specs/otel/common/#anyvalue)의 객체를 제공할 수 있다. 복잡한 값을 표현할 때 유용하다.

```kotlin
tracer.startSpan("my_span") {
    setAnyValueAttribute("my_key", AnyValue.StringValue("my_value"))
}
```

<a id="context"></a>

## 컨텍스트

[`Context`](/docs/specs/otel/context/)는 API와 프로세스 경계를 넘어 값을 전파하는 OpenTelemetry의 방식이다. 더 구체적으로는 메트릭, 트레이스, 로그를 서로 연결해 특정 작업 시점에 무슨 일이 있었는지 파악하게 해 준다.

예를 들어 REST API의 흔한 패턴은 요청마다 스팬을 시작하고 종료하는 것이다. 이 스팬이 `Context` 객체와 연결되어 있다면, 요청 중에 생성하는 모든 로그 레코드에 그 객체를 전달해야 한다.

`Context` 객체는 스팬을 생성할 때 부모-자식 관계를 모델링하는 데도 사용할 수 있다. REST API 예시라면 요청 본문 역직렬화나 DB 쿼리 같은 하위 작업을 측정할 수 있다.

컨텍스트를 관리하는 방식에는 명시적 방식과 현재(암묵적 방식이라고도 한다) 방식, 두 가지가 있다.

### 명시적 컨텍스트 사용

명시적 컨텍스트 관리에서는 로그나 스팬을 생성할 때마다 올바른 `Context` 참조를 지정해야 한다.

#### Context 객체에 스팬 저장

먼저 `Context` 객체의 참조를 얻어야 한다. `root()`를 호출하면 된다.

```kotlin
val rootCtx: Context = otel.context.root()
```

`storeSpan`을 호출해 `Span`을 `Context`에 저장한다. 그러면 스팬 메타데이터를 담은 새 불변 `Context` 객체가 생성된다.

```kotlin
val rootCtx: Context = otel.context.root()
val parentCtx: Context = rootCtx.storeSpan(parentSpan)
```

#### 명시적 컨텍스트를 텔레메트리에 전달

그런 다음 새 컨텍스트 객체를 `startSpan`에 전달해야 한다. 반환되는 `Span`은 `Context`에 저장된 스팬의 자식이며 같은 traceId를 공유한다.

```kotlin
val rootCtx: Context = otel.context.root()
val parentCtx: Context = rootCtx.storeSpan(parentSpan)

val childSpan = tracer.startSpan(
    name = "child-span",
    parentContext = parentCtx,
)
```

로그 레코드도 비슷한 방식으로 `Context`와 연결할 수 있다.

```kotlin
val rootCtx: Context = otel.context.root()
val newCtx: Context = rootCtx.storeSpan(parentSpan)

logger.emit(
    body = "Hello, World!",
    context = newCtx,
)
```

#### Context 객체에서 스팬 추출

`Context` 객체에서 스팬을 추출하려면 `extractSpan()`을 호출한다.

```kotlin
val parentSpan: Span = parentCtx.extractSpan()
```

`Context`에 `Span`이 없으면 no-op 객체가 반환된다. `SpanContext`로 확인할 수 있다.

```kotlin
if (parentSpan.spanContext.isValid) {
    // span은 유효한 객체이다
}
```

#### Context에 다른 값 설정

`createContextKey`로 키를 만들고 `set`과 `get` 함수를 호출하면 `Context`에 임의의 값을 설정할 수 있다.

```kotlin
val key: ContextKey<MyObject> = createContextKey("my-unique-key")
val root: Context = otel.context.root()
val newCtx: Context = root.set(key, MyObject())
val ref: MyObject? = newCtx.get(key)
```

내부적으로 `Span`과 `Baggage`도 정확히 이 방식으로 `Context`에 저장된다.

<a id="using-current-context"></a>

### 현재 컨텍스트 사용

현재 컨텍스트 관리에서는 로그나 스팬을 생성할 때마다 SDK가 미리 정한 규칙에 따라 올바른 `Context`를 선택한다.

#### 현재 컨텍스트의 위험

모든 호출 지점에서 `Context` 객체를 명시적으로 전달하면 인지 부담이 생긴다. OpenTelemetry에는 '현재' 컨텍스트, 즉 현재 실행 단위에 연결된 컨텍스트라는 개념이 있다.

현재 컨텍스트는 파라미터를 일일이 넘기는 인지 부담을 줄여 주지만, 현재 실행 단위라고 생각하는 것과 일치하는지 주의해야 한다. 예를 들어 Kotlin 애플리케이션은 스레드 로컬과 코루틴을 동시에 사용할 수 있다. 스레드 로컬 방식으로 현재 컨텍스트를 저장하는데 코루틴에서 실행 중이면, 현재 컨텍스트는 쓸모없고 오해를 일으키게 된다.

현재 컨텍스트 관리는 합리적인 기본값을 제공할 뿐이다. 자신의 애플리케이션에서는 이 기본값을 명시적 컨텍스트 관리로 보완하기를 강력히 권장한다.

#### 현재 컨텍스트 얻기

현재 컨텍스트를 얻으려면 `current()`를 호출한다.

```kotlin
val currentCtx: Context = otel.context.current()
```

설정된 현재 `Context`가 없으면 루트 컨텍스트가 기본값이다.

#### 현재 컨텍스트 설정

먼저 `Span`을 저장한 새 `Context` 객체를 생성한다. 그런 다음 `asCurrentContext()`를 호출한다. 그러면 작업 범위 동안 `Context`가 자동으로 attach되고 완료되면 detach된다.

```kotlin
val ctx: Context = otel.context.current().storeSpan(span)
ctx.asCurrentContext {
    performFoo()
}
```

현재 `Context`를 세밀하게 제어하려면 `attach()`와 `detach()`를 직접 호출할 수 있다. 다만 `attach/detach` 호출의 짝을 맞추고 오류를 적절히 처리하는 것이 매우 중요하다. 주의하지 않으면 현재 컨텍스트에 예상치 못한 값이 남을 수 있다.

```kotlin
val ctx: Context = otel.context.current().storeSpan(span)
val scope: Scope = ctx.attach()
try {
    performFoo()
} finally {
    scope.detach()
}
```
