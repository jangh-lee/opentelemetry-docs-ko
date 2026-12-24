---
title: API로 텔레메트리 기록하기
---

<?code-excerpt path-base="content-modules/opentelemetry-java-examples/doc-snippets/api"?>

API는 주요 옵저버빌리티 시그널의 텔레메트리를 기록하는 클래스와 인터페이스의 모음이다. [SDK](/docs/languages/java/sdk/)는 API의 내장 참조 구현이며, 텔레메트리를 처리하고 내보내도록 [구성한다](/docs/languages/java/configuration/). 이 페이지는 API의 개념을 개괄하며, 설명, 관련 Javadoc 링크, 아티팩트 좌표, API 사용 예제를 담는다.

API는 다음 최상위 컴포넌트로 구성된다.

- [Context](#context-api): 트레이스 컨텍스트와 배기지(baggage)를 포함한 컨텍스트를 애플리케이션 전체와 애플리케이션 경계 너머로 전파하는 독립형 API이다.
- [TracerProvider](#tracerprovider): 트레이스의 API 진입점이다.
- [MeterProvider](#meterprovider): 메트릭의 API 진입점이다.
- [LoggerProvider](#loggerprovider): 로그의 API 진입점이다.
- [OpenTelemetry](#opentelemetry): 계측에 전달하기 편하도록 최상위 API 컴포넌트(즉, `TracerProvider`, `MeterProvider`, `LoggerProvider`, `ContextPropagators`)를 담는 객체이다.

API는 여러 구현을 지원하도록 설계되었다. OpenTelemetry는 두 가지 구현을 제공한다.

- [SDK](/docs/languages/java/sdk/) 참조 구현. 대부분의 사용자에게 알맞은 선택이다.
- [No-op](#no-op-implementation) 구현. 사용자가 인스턴스를 설치하지 않았을 때 계측이 기본으로 사용하는, 의존성이 전혀 없는 최소한의 구현이다.

API는 라이브러리, 프레임워크, 애플리케이션 소유자가 직접 의존성으로 가져다 쓰도록 설계되었다. [강력한 하위 호환성 보장](https://github.com/open-telemetry/opentelemetry-java/blob/main/VERSIONING.md#compatibility-requirements)을 제공하고, 전이 의존성이 전혀 없으며, [Java 8+를 지원한다](https://github.com/open-telemetry/opentelemetry-java/blob/main/VERSIONING.md#language-version-compatibility). 라이브러리와 프레임워크는 API에만 의존하고 API의 메서드만 호출해야 하며, 애플리케이션이나 최종 사용자가 SDK 의존성을 추가하고 구성된 인스턴스를 설치하도록 안내해야 한다.

:::note[Javadoc]
모든 OpenTelemetry Java 컴포넌트의 Javadoc 레퍼런스는 [javadoc.io/doc/io.opentelemetry](https://javadoc.io/doc/io.opentelemetry)를 참고한다.
:::

## API 컴포넌트

다음 절에서는 OpenTelemetry API를 설명한다. 컴포넌트별 절은 다음 내용을 담는다.

- 간단한 설명과 Javadoc 타입 레퍼런스 링크.
- API 메서드와 인자를 이해하는 데 도움이 되는 관련 자료 링크.
- API 사용법을 간단히 살펴보는 예제.

<a id="context-api"></a>

## Context API

`io.opentelemetry:opentelemetry-api-context:1.69.1` 아티팩트는 컨텍스트를 애플리케이션 전체와 애플리케이션 경계 너머로 전파하는 독립형 API를 담고 있다(즉, [OpenTelemetry API](#opentelemetry-api)와 별도로 패키징된다).

다음으로 구성된다.

- [Context](#context): 애플리케이션 전체에 암묵적 또는 명시적으로 전파되는 불변의 키-값 쌍 묶음이다.
- [ContextStorage](#contextstorage): 현재 컨텍스트를 저장하고 가져오는 메커니즘이며, 기본값은 스레드 로컬이다.
- [ContextPropagators](#context): `Context`를 애플리케이션 경계 너머로 전파하기 위해 등록된 전파자(propagator)를 담는 컨테이너이다.

`io.opentelemetry:opentelemetry-extension-kotlint:1.69.1`은 컨텍스트를 코루틴으로 전파하는 도구를 담은 익스텐션이다.

<a id="context"></a>

### Context

[Context](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-context/latest/io/opentelemetry/context/Context.html)는 불변의 키-값 쌍 묶음이며, 애플리케이션 전체와 스레드 간에 암묵적으로 전파하는 유틸리티를 갖추고 있다. 암묵적 전파란 컨텍스트를 인자로 명시적으로 넘기지 않고도 접근할 수 있다는 뜻이다. Context는 OpenTelemetry API에서 반복해서 등장하는 개념이다.

- 현재 활성 [Span](#span)은 컨텍스트에 저장되며, 기본적으로 스팬의 부모는 현재 컨텍스트에 있는 스팬으로 지정된다.
- [메트릭 측정 도구(instrument)](#meter)에 기록하는 측정값은 컨텍스트 인자를 받는다. 이 인자는 [이그젬플러(exemplar)](/docs/specs/otel/metrics/data-model/#exemplars)로 측정값을 스팬에 연결하는 데 쓰이며, 기본값은 현재 컨텍스트에 있는 스팬이다.
- [LogRecord](#logrecordbuilder)는 컨텍스트 인자를 받는다. 이 인자는 로그 레코드를 스팬에 연결하는 데 쓰이며, 기본값은 현재 컨텍스트에 있는 스팬이다.

다음 코드 조각은 `Context` API 사용법을 보여준다.

<?code-excerpt "src/main/java/otel/ContextUsage.java"?>
```java
package otel;

import io.opentelemetry.context.Context;
import io.opentelemetry.context.ContextKey;
import io.opentelemetry.context.Scope;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

public class ContextUsage {
  public static void contextUsage() throws Exception {
    // 예제용 컨텍스트 키를 정의한다
    ContextKey<String> exampleContextKey = ContextKey.named("example-context-key");

    // 키를 추가하기 전에는 컨텍스트에 키가 없다
    // Context.current()로 현재 컨텍스트에 접근한다
    // output => current context value: null
    System.out.println("current context value: " + Context.current().get(exampleContextKey));

    // 컨텍스트에 항목을 추가한다
    Context context = Context.current().with(exampleContextKey, "value");

    // 지역 context 변수에는 추가한 값이 들어 있다
    // output => context value: value
    System.out.println("context value: " + context.get(exampleContextKey));
    // 현재 컨텍스트에는 아직 값이 없다
    // output => current context value: null
    System.out.println("current context value: " + Context.current().get(exampleContextKey));

    // context.makeCurrent()를 호출하면 스코프가 닫힐 때까지 Context.current()가 이 컨텍스트로
    // 설정되고, 닫히면 Context.current()는 context.makeCurrent()를 호출하기 전 상태로
    // 복원된다. 반환되는 Scope는 AutoCloseable을 구현하며 보통 try-with-resources 블록에서
    // 사용한다. Scope.close()를 호출하지 않으면 오류이며
    // 메모리 누수나 다른 문제를 일으킬 수 있다.
    try (Scope scope = context.makeCurrent()) {
      // 이제 현재 컨텍스트에 추가한 값이 들어 있다
      // output => context value: value
      System.out.println("context value: " + Context.current().get(exampleContextKey));
    }

    // 지역 context 변수에는 추가한 값이 여전히 들어 있다
    // output => context value: value
    System.out.println("context value: " + context.get(exampleContextKey));
    // 현재 컨텍스트에는 더 이상 값이 없다
    // output => current context value: null
    System.out.println("current context value: " + Context.current().get(exampleContextKey));

    ExecutorService executorService = Executors.newSingleThreadExecutor();
    ScheduledExecutorService scheduledExecutorService = Executors.newScheduledThreadPool(1);

    // Context 인스턴스는 애플리케이션 코드에서 명시적으로 넘길 수도 있지만,
    // Context.makeCurrent()를 호출하고 Context.current()로 접근하는 암묵적 컨텍스트가 더 편리하다.
    // Context는 암묵적 컨텍스트 전파를 위한 여러 유틸리티를 제공한다. 이 유틸리티는
    // Scheduler, ExecutorService, ScheduledExecutorService, Runnable,
    // Callable, Consumer, Supplier, Function 같은 유틸리티 클래스를 감싸서
    // 실행 전에 Context.makeCurrent()를 호출하도록 동작을 바꾼다.
    context.wrap(ContextUsage::callable).call();
    context.wrap(ContextUsage::runnable).run();
    context.wrap(executorService).submit(ContextUsage::runnable);
    context.wrap(scheduledExecutorService).schedule(ContextUsage::runnable, 1, TimeUnit.SECONDS);
    context.wrapConsumer(ContextUsage::consumer).accept(new Object());
    context.wrapConsumer(ContextUsage::biConsumer).accept(new Object(), new Object());
    context.wrapFunction(ContextUsage::function).apply(new Object());
    context.wrapSupplier(ContextUsage::supplier).get();
  }

  /** Example {@link java.util.concurrent.Callable}. */
  private static Object callable() {
    return new Object();
  }

  /** Example {@link Runnable}. */
  private static void runnable() {}

  /** Example {@link java.util.function.Consumer}. */
  private static void consumer(Object object) {}

  /** Example {@link java.util.function.BiConsumer}. */
  private static void biConsumer(Object object1, Object object2) {}

  /** Example {@link java.util.function.Function}. */
  private static Object function(Object object) {
    return object;
  }

  /** Example {@link java.util.function.Supplier}. */
  private static Object supplier() {
    return new Object();
  }
}
```

<a id="contextstorage"></a>

### ContextStorage

[ContextStorage](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-context/latest/io/opentelemetry/context/ContextStorage.html)는 현재 `Context`를 저장하고 가져오는 메커니즘이다.

기본 `ContextStorage` 구현은 `Context`를 스레드 로컬에 저장한다.

<a id="contextpropagators"></a>

### ContextPropagators

[ContextPropagators](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-context/latest/io/opentelemetry/context/propagation/ContextPropagators.html)는 `Context`를 애플리케이션 경계 너머로 전파하기 위해 등록된 전파자를 담는 컨테이너이다. 컨텍스트는 애플리케이션을 벗어날 때(즉, 외부로 나가는 HTTP 요청) 캐리어에 주입되고, 애플리케이션에 들어올 때(즉, HTTP 요청을 처리할 때) 캐리어에서 추출된다.

전파자 구현은 [SDK TextMapPropagators](/docs/languages/java/sdk/#textmappropagator)를 참고한다.

다음 코드 조각은 주입에 쓰는 `ContextPropagators` API를 보여준다.

<?code-excerpt "src/main/java/otel/InjectContextUsage.java"?>
```java
package otel;

import io.opentelemetry.api.baggage.propagation.W3CBaggagePropagator;
import io.opentelemetry.api.trace.propagation.W3CTraceContextPropagator;
import io.opentelemetry.context.Context;
import io.opentelemetry.context.propagation.ContextPropagators;
import io.opentelemetry.context.propagation.TextMapPropagator;
import io.opentelemetry.context.propagation.TextMapSetter;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

public class InjectContextUsage {
  private static final TextMapSetter<HttpRequest.Builder> TEXT_MAP_SETTER = new HttpRequestSetter();

  public static void injectContextUsage() throws Exception {
    // w3c 트레이스 컨텍스트와 w3c 배기지를 전파하는 ContextPropagators 인스턴스를 생성한다
    ContextPropagators propagators =
        ContextPropagators.create(
            TextMapPropagator.composite(
                W3CTraceContextPropagator.getInstance(), W3CBaggagePropagator.getInstance()));

    // HttpRequest 빌더를 생성한다
    HttpClient httpClient = HttpClient.newBuilder().build();
    HttpRequest.Builder requestBuilder =
        HttpRequest.newBuilder().uri(new URI("http://127.0.0.1:8080/resource")).GET();

    // ContextPropagators 인스턴스로 현재 컨텍스트를 HTTP 요청 캐리어에 주입한다
    propagators.getTextMapPropagator().inject(Context.current(), requestBuilder, TEXT_MAP_SETTER);

    // 컨텍스트를 주입한 요청을 보낸다
    httpClient.send(requestBuilder.build(), HttpResponse.BodyHandlers.discarding());
  }

  /** {@link TextMapSetter} with a {@link HttpRequest.Builder} carrier. */
  private static class HttpRequestSetter implements TextMapSetter<HttpRequest.Builder> {
    @Override
    public void set(HttpRequest.Builder carrier, String key, String value) {
      if (carrier == null) {
        return;
      }
      carrier.setHeader(key, value);
    }
  }
}
```

다음 코드 조각은 추출에 쓰는 `ContextPropagators` API를 보여준다.

<?code-excerpt "src/main/java/otel/ExtractContextUsage.java"?>
```java
package otel;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;
import io.opentelemetry.api.baggage.propagation.W3CBaggagePropagator;
import io.opentelemetry.api.trace.propagation.W3CTraceContextPropagator;
import io.opentelemetry.context.Context;
import io.opentelemetry.context.Scope;
import io.opentelemetry.context.propagation.ContextPropagators;
import io.opentelemetry.context.propagation.TextMapGetter;
import io.opentelemetry.context.propagation.TextMapPropagator;
import io.opentelemetry.context.propagation.TextMapSetter;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;

public class ExtractContextUsage {
  private static final TextMapGetter<HttpExchange> TEXT_MAP_GETTER = new HttpRequestGetter();

  public static void extractContextUsage() throws Exception {
    // w3c 트레이스 컨텍스트와 w3c 배기지를 전파하는 ContextPropagators 인스턴스를 생성한다
    ContextPropagators propagators =
        ContextPropagators.create(
            TextMapPropagator.composite(
                W3CTraceContextPropagator.getInstance(), W3CBaggagePropagator.getInstance()));

    // 전파자를 사용해 요청에서 컨텍스트를 추출하는 서버를 생성한다
    HttpServer server = HttpServer.create(new InetSocketAddress(8080), 0);
    server.createContext("/path", new Handler(propagators));
    server.setExecutor(null);
    server.start();
  }

  private static class Handler implements HttpHandler {
    private final ContextPropagators contextPropagators;

    private Handler(ContextPropagators contextPropagators) {
      this.contextPropagators = contextPropagators;
    }

    @Override
    public void handle(HttpExchange exchange) throws IOException {
      // 요청에서 컨텍스트를 추출하고 현재 컨텍스트로 설정한다
      Context extractedContext =
          contextPropagators
              .getTextMapPropagator()
              .extract(Context.current(), exchange, TEXT_MAP_GETTER);
      try (Scope scope = extractedContext.makeCurrent()) {
        // 추출한 컨텍스트로 작업을 수행한다
      } finally {
        String response = "success";
        exchange.sendResponseHeaders(200, response.length());
        OutputStream os = exchange.getResponseBody();
        os.write(response.getBytes(StandardCharsets.UTF_8));
        os.close();
      }
    }
  }

  /** {@link TextMapSetter} with a {@link HttpExchange} carrier. */
  private static class HttpRequestGetter implements TextMapGetter<HttpExchange> {
    @Override
    public Iterable<String> keys(HttpExchange carrier) {
      return carrier.getRequestHeaders().keySet();
    }

    @Override
    public String get(HttpExchange carrier, String key) {
      if (carrier == null) {
        return null;
      }
      List<String> headers = carrier.getRequestHeaders().get(key);
      if (headers == null || headers.isEmpty()) {
        return null;
      }
      return headers.get(0);
    }
  }
}
```

<a id="opentelemetry-api"></a>

## OpenTelemetry API

`io.opentelemetry:opentelemetry-api:1.69.1` 아티팩트는 트레이스, 메트릭, 로그, no-op 구현, 배기지, 주요 `TextMapPropagator` 구현을 포함한 OpenTelemetry API와 [context API](#context-api) 의존성을 담고 있다.

<a id="providers-and-scopes"></a>

### 프로바이더와 스코프

프로바이더와 스코프는 OpenTelemetry API에서 반복해서 등장하는 개념이다. 스코프는 텔레메트리가 연결되는 애플리케이션 내의 논리적 단위이다. 프로바이더는 특정 스코프를 기준으로 텔레메트리를 기록하는 컴포넌트를 제공한다.

- [TracerProvider](#tracerprovider)는 스팬을 기록하는 스코프별 [Tracer](#tracer)를 제공한다.
- [MeterProvider](#meterprovider)는 메트릭을 기록하는 스코프별 [Meter](#meter)를 제공한다.
- [LoggerProvider](#loggerprovider)는 로그를 기록하는 스코프별 [Logger](#logger)를 제공한다.

:::caution
`LoggerProvider` / `Logger` API는 대응하는 트레이스, 메트릭 API와 구조가 비슷하지만 용도가 다르다. 현재 `LoggerProvider` / `Logger`와 관련 클래스는 [Log Bridge API](/docs/specs/otel/logs/api/)를 나타낸다. 이 API는 다른 로그 API나 프레임워크로 기록한 로그를 OpenTelemetry로 잇는 로그 어펜더를 작성하기 위한 것이다. Log4j / SLF4J / Logback 등을 대체하는 최종 사용자용 API가 아니다.
:::

스코프는 (name, version, schemaUrl) 세 값의 조합으로 식별한다. 스코프 식별자가 고유하도록 주의해야 한다. 일반적으로는 스코프 이름을 패키지 이름이나 정규화된 클래스 이름으로, 스코프 버전을 라이브러리 버전으로 설정한다. 여러 시그널(즉, 메트릭과 트레이스)의 텔레메트리를 생성한다면 같은 스코프를 사용해야 한다. 자세한 내용은 [계측 범위(instrumentation scope)](/docs/concepts/instrumentation-scope/)를 참고한다.

다음 코드 조각은 프로바이더와 스코프 API 사용법을 보여준다.

<?code-excerpt "src/main/java/otel/ProvidersAndScopes.java"?>
```java
package otel;

import io.opentelemetry.api.OpenTelemetry;
import io.opentelemetry.api.logs.Logger;
import io.opentelemetry.api.logs.LoggerProvider;
import io.opentelemetry.api.metrics.Meter;
import io.opentelemetry.api.metrics.MeterProvider;
import io.opentelemetry.api.trace.Tracer;
import io.opentelemetry.api.trace.TracerProvider;

public class ProvidersAndScopes {

  private static final String SCOPE_NAME = "fully.qualified.name";
  private static final String SCOPE_VERSION = "1.0.0";
  private static final String SCOPE_SCHEMA_URL = "https://example";

  public static void providersUsage(OpenTelemetry openTelemetry) {
    // OpenTelemetry 인스턴스에서 프로바이더에 접근한다
    TracerProvider tracerProvider = openTelemetry.getTracerProvider();
    MeterProvider meterProvider = openTelemetry.getMeterProvider();
    // 참고: LoggerProvider는 특수한 경우이며, 다른 로깅 API나 프레임워크의 로그를
    // OpenTelemetry로 잇는 용도로만 사용해야 한다.
    LoggerProvider loggerProvider = openTelemetry.getLogsBridge();

    // 특정 스코프의 텔레메트리를 기록하기 위해 프로바이더에서 tracer, meter, logger에 접근한다
    Tracer tracer =
        tracerProvider
            .tracerBuilder(SCOPE_NAME)
            .setInstrumentationVersion(SCOPE_VERSION)
            .setSchemaUrl(SCOPE_SCHEMA_URL)
            .build();
    Meter meter =
        meterProvider
            .meterBuilder(SCOPE_NAME)
            .setInstrumentationVersion(SCOPE_VERSION)
            .setSchemaUrl(SCOPE_SCHEMA_URL)
            .build();
    Logger logger =
        loggerProvider
            .loggerBuilder(SCOPE_NAME)
            .setInstrumentationVersion(SCOPE_VERSION)
            .setSchemaUrl(SCOPE_SCHEMA_URL)
            .build();

    // ...스코프 버전과 schemaUrl을 알 수 없으면 선택적으로 축약 버전을
    // 사용할 수 있다
    tracer = tracerProvider.get(SCOPE_NAME);
    meter = meterProvider.get(SCOPE_NAME);
    logger = loggerProvider.get(SCOPE_NAME);
  }
}
```

### 속성

[Attributes](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/common/Attributes.html)는 [속성 정의](/docs/specs/otel/common/#attribute)를 나타내는 키-값 쌍 묶음이다. `Attributes`는 OpenTelemetry API에서 반복해서 등장하는 개념이다.

- [Span](#span), 스팬 이벤트, 스팬 링크에는 속성이 있다.
- [메트릭 측정 도구(instrument)](#meter)에 기록하는 측정값에는 속성이 있다.
- [LogRecord](#logrecordbuilder)에는 속성이 있다.

시맨틱 컨벤션에서 생성한 속성 상수는 [시맨틱 속성](#semantic-attributes)을 참고한다.

속성 이름 짓는 방법은 [속성 명명](/docs/specs/semconv/general/naming/)을 참고한다.

다음 코드 조각은 `Attributes` API 사용법을 보여준다.

<?code-excerpt "src/main/java/otel/AttributesUsage.java"?>
```java
package otel;

import io.opentelemetry.api.common.AttributeKey;
import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.api.common.AttributesBuilder;
import java.util.Map;

public class AttributesUsage {
  // 속성 키를 static 상수로 만들어 재사용하면 메모리 할당을 피할 수 있다
  private static final AttributeKey<String> SHOP_ID = AttributeKey.stringKey("com.acme.shop.id");
  private static final AttributeKey<String> SHOP_NAME =
      AttributeKey.stringKey("com.acme.shop.name");
  private static final AttributeKey<Long> CUSTOMER_ID =
      AttributeKey.longKey("com.acme.customer.id");
  private static final AttributeKey<String> CUSTOMER_NAME =
      AttributeKey.stringKey("com.acme.customer.name");

  public static void attributesUsage() {
    // varargs 초기화 방식과 미리 할당한 속성 키를 사용한다. 속성을 만드는 가장 효율적인
    // 방법이다.
    Attributes attributes =
        Attributes.of(
            SHOP_ID,
            "abc123",
            SHOP_NAME,
            "opentelemetry-demo",
            CUSTOMER_ID,
            123L,
            CUSTOMER_NAME,
            "Jack");

    // ...또는 빌더를 사용한다.
    attributes =
        Attributes.builder()
            .put(SHOP_ID, "abc123")
            .put(SHOP_NAME, "opentelemetry-demo")
            .put(CUSTOMER_ID, 123)
            .put(CUSTOMER_NAME, "Jack")
            // 선택적으로 속성 키를 그때그때 초기화한다
            .put(AttributeKey.stringKey("com.acme.string-key"), "value")
            .put(AttributeKey.booleanKey("com.acme.bool-key"), true)
            .put(AttributeKey.longKey("com.acme.long-key"), 1L)
            .put(AttributeKey.doubleKey("com.acme.double-key"), 1.1)
            .put(AttributeKey.stringArrayKey("com.acme.string-array-key"), "value1", "value2")
            .put(AttributeKey.booleanArrayKey("come.acme.bool-array-key"), true, false)
            .put(AttributeKey.longArrayKey("come.acme.long-array-key"), 1L, 2L)
            .put(AttributeKey.doubleArrayKey("come.acme.double-array-key"), 1.1, 2.2)
            // 선택적으로 AttributeKey 초기화를 생략한다
            .put("com.acme.string-key", "value")
            .put("com.acme.bool-key", true)
            .put("come.acme.long-key", 1L)
            .put("come.acme.double-key", 1.1)
            .put("come.acme.string-array-key", "value1", "value2")
            .put("come.acme.bool-array-key", true, false)
            .put("come.acme.long-array-key", 1L, 2L)
            .put("come.acme.double-array-key", 1.1, 2.2)
            .build();

    // Attributes는 데이터를 조작하고 읽는 다양한 메서드를 제공한다.
    // 속성 키를 읽는다.
    String shopIdValue = attributes.get(SHOP_ID);
    // Inspect size:
    int size = attributes.size();
    boolean isEmpty = attributes.isEmpty();
    // 맵 표현으로 변환한다.
    Map<AttributeKey<?>, Object> map = attributes.asMap();
    // 항목을 순회하며 다음 형식으로 출력한다: <key> (<type>): <value>\n
    attributes.forEach(
        (attributeKey, value) ->
            System.out.printf(
                "%s (%s): %s%n", attributeKey.getKey(), attributeKey.getType(), value));
    // 빌더로 변환해 com.acme.customer.id와 키가 com.acme.shop으로 시작하는 항목을
    // 모두 제거한 뒤 새 인스턴스를 만든다.
    AttributesBuilder builder = attributes.toBuilder();
    builder.remove(CUSTOMER_ID);
    builder.removeIf(attributeKey -> attributeKey.getKey().startsWith("com.acme.shop"));
    Attributes trimmedAttributes = builder.build();
  }
}
```

<a id="opentelemetry"></a>

### OpenTelemetry

:::note[Spring Boot Starter]
Spring Boot 스타터는 `OpenTelemetry`를 Spring 빈으로 사용할 수 있는 특수한 경우이다. Spring 컴포넌트에 `OpenTelemetry`를 주입하기만 하면 된다.

자세한 내용은 [사용자 정의 수동 계측으로 Spring Boot 스타터 확장하기](/docs/zero-code/java/spring-boot-starter/api/)를 참고한다.
:::

[OpenTelemetry](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/OpenTelemetry.html)는 계측에 전달하기 편하도록 최상위 API 컴포넌트를 담는 객체이다.

`OpenTelemetry`는 다음으로 구성된다.

- [TracerProvider](#tracerprovider): 트레이스의 API 진입점이다.
- [MeterProvider](#meterprovider): 메트릭의 API 진입점이다.
- [LoggerProvider](#loggerprovider): 로그의 API 진입점이다.
- [ContextPropagators](#contextpropagators): 컨텍스트 전파의 API 진입점이다.

다음 코드 조각은 `OpenTelemetry` API 사용법을 보여준다.

<?code-excerpt "src/main/java/otel/OpenTelemetryUsage.java"?>
```java
package otel;

import io.opentelemetry.api.OpenTelemetry;
import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.api.logs.LoggerProvider;
import io.opentelemetry.api.metrics.MeterProvider;
import io.opentelemetry.api.trace.TracerProvider;
import io.opentelemetry.context.propagation.ContextPropagators;

public class OpenTelemetryUsage {
  private static final Attributes WIDGET_RED_CIRCLE = Util.WIDGET_RED_CIRCLE;

  public static void openTelemetryUsage(OpenTelemetry openTelemetry) {
    // TracerProvider, MeterProvider, LoggerProvider, ContextPropagators에 접근한다
    TracerProvider tracerProvider = openTelemetry.getTracerProvider();
    MeterProvider meterProvider = openTelemetry.getMeterProvider();
    LoggerProvider loggerProvider = openTelemetry.getLogsBridge();
    ContextPropagators propagators = openTelemetry.getPropagators();
  }
}
```

<a id="globalopentelemetry"></a>

### GlobalOpenTelemetry

:::note[Java agent]
Java 에이전트는 에이전트가 `GlobalOpenTelemetry`를 설정하는 특수한 경우이다. `GlobalOpenTelemetry.getOrNoop()`을 호출해 `OpenTelemetry` 인스턴스에 접근하기만 하면 된다.

자세한 내용은 [사용자 정의 수동 계측으로 Java 에이전트 확장하기](/docs/zero-code/java/agent/api/)를 참고한다.
:::

[GlobalOpenTelemetry](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/GlobalOpenTelemetry.html)는 전역 싱글턴 [OpenTelemetry](#opentelemetry) 인스턴스를 보관한다.

`GlobalOpenTelemetry`는 초기화 순서 문제를 피하도록 매우 특수하게 설계되었으므로 신중하게 사용해야 한다. 특히 `GlobalOpenTelemetry.get()`은 `GlobalOpenTelemetry.set(..)` 호출 여부와 관계없이 항상 같은 결과를 반환한다. 내부적으로 `set()`보다 `get()`이 먼저 호출되면, 구현은 [no-op 구현](#no-op-implementation)으로 `set(..)`을 호출한 뒤 그것을 반환한다. `set(..)`은 두 번 이상 호출하면 예외가 발생하므로, `get()` 이후에 `set(..)`을 호출하면 조용히 실패하지 않고 예외가 발생한다.

Java 에이전트는 특수한 경우이다. [네이티브 계측](/docs/languages/java/instrumentation/#native-instrumentation)과 [수동 계측](/docs/languages/java/instrumentation/#manual-instrumentation)이 에이전트가 설치한 `OpenTelemetry` 인스턴스에 텔레메트리를 기록하는 유일한 방법이 `GlobalOpenTelemetry`이다. 이 인스턴스를 사용하는 것은 중요하고 유용하며, 다음과 같이 `GlobalOpenTelemetry`에 접근하기를 권장한다.

**네이티브 계측에서는 `GlobalOpenTelemetry.getOrNoop()`을 기본값으로 사용한다.**

<?code-excerpt "src/main/java/otel/GlobalOpenTelemetryNativeInstrumentationUsage.java"?>
```java
package otel;

import io.opentelemetry.api.GlobalOpenTelemetry;
import io.opentelemetry.api.OpenTelemetry;

public class GlobalOpenTelemetryNativeInstrumentationUsage {

  public static void globalOpenTelemetryUsage(OpenTelemetry openTelemetry) {
    // java 에이전트가 있으면 그 OpenTelemetry로, 없으면 no-op 구현으로 초기화한다.
    MyClient client1 = new MyClientBuilder().build();

    // 명시한 OpenTelemetry 인스턴스로 초기화해 java 에이전트 인스턴스를 대체한다.
    MyClient client2 = new MyClientBuilder().setOpenTelemetry(openTelemetry).build();
  }

  /**
   * An example library with native OpenTelemetry instrumentation, initialized via {@link
   * MyClientBuilder}.
   */
  public static class MyClient {
    private final OpenTelemetry openTelemetry;

    private MyClient(OpenTelemetry openTelemetry) {
      this.openTelemetry = openTelemetry;
    }

    // ... 라이브러리 메서드 생략
  }

  /** Builder for {@link MyClient}. */
  public static class MyClientBuilder {
    // OpenTelemetry는 java 에이전트나 애플리케이션이 GlobalOpenTelemetry 인스턴스를 설정했으면
    // 그 인스턴스를, 아니면 no-op 구현을 기본값으로 사용한다.
    private OpenTelemetry openTelemetry = GlobalOpenTelemetry.getOrNoop();

    /** Explicitly set the OpenTelemetry instance to use. */
    public MyClientBuilder setOpenTelemetry(OpenTelemetry openTelemetry) {
      this.openTelemetry = openTelemetry;
      return this;
    }

    /** Build the client. */
    public MyClient build() {
      return new MyClient(openTelemetry);
    }
  }
}
```

`GlobalOpenTelemetry.getOrNoop()`은 `get()`이 `set(..)`을 호출하는 부작용 없이 설계되었다. 따라서 애플리케이션 코드는 나중에 예외 없이 `set(..)`을 호출할 수 있다.

그 결과는 다음과 같다.

- Java 에이전트가 있으면 계측은 기본적으로 에이전트가 설치한 `OpenTelemetry` 인스턴스로 초기화된다.
- Java 에이전트가 없으면 계측은 기본적으로 no-op 구현으로 초기화된다.
- 사용자는 별도 인스턴스로 `setOpenTelemetry(..)`를 호출해 기본값을 명시적으로 재정의할 수 있다.

**수동 계측에서는 다음을 기본값으로 사용한다.**

<?code-excerpt path-base="content-modules/opentelemetry-java-examples/doc-snippets/configuration"?>
<?code-excerpt "src/main/java/otel/GlobalOpenTelemetryManualInstrumentationUsage.java"?>
```java
package otel;

import io.opentelemetry.api.GlobalOpenTelemetry;
import io.opentelemetry.api.OpenTelemetry;
import io.opentelemetry.sdk.autoconfigure.AutoConfiguredOpenTelemetrySdk;

public class GlobalOpenTelemetryManualInstrumentationUsage {

  public static void globalOpenTelemetryUsage() {
    // java 에이전트 등이 GlobalOpenTelemetry를 이미 설정했으면 그것을 사용한다.
    // 아니면 OpenTelemetry SDK 인스턴스를 초기화해 사용한다.
    OpenTelemetry openTelemetry =
        GlobalOpenTelemetry.isSet() ? GlobalOpenTelemetry.get() : initializeOpenTelemetry();

    // 수동 계측에 설치한다. 애플리케이션의 의존성 주입 프레임워크에 싱글턴으로
    // 등록하는 작업이 필요할 수 있다.
  }

  /** Initialize OpenTelemetry SDK using autoconfiguration. */
  public static OpenTelemetry initializeOpenTelemetry() {
    return AutoConfiguredOpenTelemetrySdk.initialize().getOpenTelemetrySdk();
  }
}
```
<?code-excerpt path-base="content-modules/opentelemetry-java-examples/doc-snippets/api"?>

그 결과는 다음과 같다.

- Java 에이전트가 있으면 애플리케이션은 에이전트가 설치한 `OpenTelemetry` 인스턴스로 수동 계측을 초기화한다.
- Java 에이전트가 없으면 애플리케이션은 [OpenTelemetrySdk](/docs/languages/java/sdk/#opentelemetrysdk) 인스턴스를 초기화하고 이를 사용해 수동 계측을 초기화한다.

<a id="tracerprovider"></a>

### TracerProvider

[TracerProvider](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/trace/TracerProvider.html)는 트레이스의 API 진입점이며 [Tracer](#tracer)를 제공한다. 프로바이더와 스코프에 관한 내용은 [프로바이더와 스코프](#providers-and-scopes)를 참고한다.

<a id="tracer"></a>

#### Tracer

[Tracer](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/trace/Tracer.html)는 계측 범위의 [스팬을 기록](#span)하는 데 사용한다. 프로바이더와 스코프에 관한 내용은 [프로바이더와 스코프](#providers-and-scopes)를 참고한다.

<a id="span"></a>

#### Span

[SpanBuilder](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/trace/SpanBuilder.html)와 [Span](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/trace/Span.html)은 스팬을 구성하고 데이터를 기록하는 데 사용한다.

`SpanBuilder`는 `Span startSpan()`을 호출해 스팬을 시작하기 전에 데이터를 추가하는 데 사용한다. 시작한 뒤에는 `Span`의 여러 갱신 메서드로 데이터를 추가하거나 수정할 수 있다. 시작 전에 `SpanBuilder`에 제공한 데이터는 [Sampler](/docs/languages/java/sdk/#sampler)의 입력으로 전달된다.

다음 코드 조각은 `SpanBuilder` / `Span` API 사용법을 보여준다.

<?code-excerpt "src/main/java/otel/SpanUsage.java"?>
```java
package otel;

import static io.opentelemetry.context.Context.current;

import io.opentelemetry.api.common.AttributeKey;
import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.api.trace.Span;
import io.opentelemetry.api.trace.SpanContext;
import io.opentelemetry.api.trace.SpanKind;
import io.opentelemetry.api.trace.StatusCode;
import io.opentelemetry.api.trace.Tracer;
import java.util.Arrays;

public class SpanUsage {
  private static final Attributes WIDGET_RED_CIRCLE = Util.WIDGET_RED_CIRCLE;

  public static void spanUsage(Tracer tracer) {
    // 스팬 이름을 지정해 스팬 빌더를 가져온다
    Span span =
        tracer
            .spanBuilder("span name")
            // 스팬 종류를 설정한다
            .setSpanKind(SpanKind.INTERNAL)
            // Set attributes
            .setAttribute(AttributeKey.stringKey("com.acme.string-key"), "value")
            .setAttribute(AttributeKey.booleanKey("com.acme.bool-key"), true)
            .setAttribute(AttributeKey.longKey("com.acme.long-key"), 1L)
            .setAttribute(AttributeKey.doubleKey("com.acme.double-key"), 1.1)
            .setAttribute(
                AttributeKey.stringArrayKey("com.acme.string-array-key"),
                Arrays.asList("value1", "value2"))
            .setAttribute(
                AttributeKey.booleanArrayKey("come.acme.bool-array-key"),
                Arrays.asList(true, false))
            .setAttribute(
                AttributeKey.longArrayKey("come.acme.long-array-key"), Arrays.asList(1L, 2L))
            .setAttribute(
                AttributeKey.doubleArrayKey("come.acme.double-array-key"), Arrays.asList(1.1, 2.2))
            // 선택적으로 AttributeKey 초기화를 생략한다
            .setAttribute("com.acme.string-key", "value")
            .setAttribute("com.acme.bool-key", true)
            .setAttribute("come.acme.long-key", 1L)
            .setAttribute("come.acme.double-key", 1.1)
            .setAllAttributes(WIDGET_RED_CIRCLE)
            // 주석을 해제하면 부모 스팬 컨텍스트를 선택적으로 명시한다. 생략하면
            // Context.current()를 사용해 스팬의 부모를 설정한다.
            // .setParent(parentContext)
            // 주석을 해제하면 선택적으로 링크를 추가한다.
            // .addLink(linkContext, linkAttributes)
            // 스팬을 시작한다
            .startSpan();

    // 추가 데이터를 계산하기 전에 스팬이 기록 중인지 확인한다
    if (span.isRecording()) {
      // 시작 시점에 알 수 없었던 정보로 스팬 이름을 갱신한다
      span.updateName("new span name");

      // 시작 시점에 알 수 없었던 속성을 추가한다
      span.setAttribute("com.acme.string-key2", "value");

      // 시작 시점에 알 수 없었던 스팬 링크를 추가한다
      span.addLink(exampleLinkContext());
      // 링크에 선택적으로 속성을 포함한다
      span.addLink(exampleLinkContext(), WIDGET_RED_CIRCLE);

      // 스팬 이벤트를 추가한다
      span.addEvent("my-event");
      // 이벤트에 선택적으로 속성을 포함한다
      span.addEvent("my-event", WIDGET_RED_CIRCLE);

      // 예외를 기록한다. 특정 형태의 스팬 이벤트를 만드는 간편 문법이다
      span.recordException(new RuntimeException("error"));

      // 스팬 상태를 설정한다
      span.setStatus(StatusCode.OK, "status description");
    }

    // 마지막으로 스팬을 종료한다
    span.end();
  }

  /** Return a dummy link context. */
  private static SpanContext exampleLinkContext() {
    return Span.fromContext(current()).getSpanContext();
  }
}
```

스팬의 부모 관계는 트레이싱의 중요한 부분이다. 각 스팬은 선택적으로 부모를 가진다. 트레이스의 모든 스팬을 모아 각 스팬의 부모를 따라가면 계층 구조를 만들 수 있다. 스팬 API는 [컨텍스트](#context)를 기반으로 하며, 컨텍스트를 사용하면 스팬 컨텍스트를 애플리케이션 전체와 스레드 간에 암묵적으로 전달할 수 있다. 스팬을 생성할 때 스팬이 없거나 컨텍스트를 명시적으로 재정의하지 않는 한, 부모는 `Context.current()`에 있는 스팬으로 설정된다.

context API의 사용 지침 대부분은 스팬에도 적용된다. 스팬 컨텍스트는 [W3CTraceContextPropagator](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/trace/propagation/W3CTraceContextPropagator.html)와 다른 [TextMapPropagator](/docs/languages/java/sdk/#textmappropagator)를 사용해 애플리케이션 경계 너머로 전파한다.

다음 코드 조각은 `Span` API의 컨텍스트 전파를 보여준다.

<?code-excerpt "src/main/java/otel/SpanAndContextUsage.java"?>
```java
package otel;

import io.opentelemetry.api.trace.Span;
import io.opentelemetry.api.trace.Tracer;
import io.opentelemetry.context.Context;
import io.opentelemetry.context.Scope;

public class SpanAndContextUsage {
  private final Tracer tracer;

  SpanAndContextUsage(Tracer tracer) {
    this.tracer = tracer;
  }

  public void nestedSpanUsage() {
    // 스팬을 시작한다. makeCurrent()를 호출하지 않으므로 자식에 setParent를 명시적으로
    // 호출해야 한다. 스팬이 반드시 종료되도록 코드를 try / finally로 감싼다.
    Span span = tracer.spanBuilder("span").startSpan();
    try {
      // 부모를 명시적으로 설정해 자식 스팬을 시작한다.
      Span childSpan =
          tracer
              .spanBuilder("span child")
              // 부모를 명시적으로 설정한다.
              .setParent(span.storeInContext(Context.current()))
              .startSpan();
      // makeCurrent()를 호출해 childSpan을 Context.current()에 추가한다. 스코프 안에서 생성한
      // 스팬은 부모가 childSpan으로 설정된다.
      try (Scope childSpanScope = childSpan.makeCurrent()) {
        // 스팬을 생성하는 다른 메서드를 호출한다. childSpan 스코프에서 시작하므로
        // 그 스팬의 부모는 childSpan이 된다.
        doWork();
      } finally {
        childSpan.end();
      }
    } finally {
      span.end();
    }
  }

  private int doWork() {
    Span doWorkSpan = tracer.spanBuilder("doWork").startSpan();
    try (Scope scope = doWorkSpan.makeCurrent()) {
      int result = 0;
      for (int i = 0; i < 10; i++) {
        result += i;
      }
      return result;
    } finally {
      doWorkSpan.end();
    }
  }
}
```

<a id="meterprovider"></a>

### MeterProvider

[MeterProvider](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/metrics/MeterProvider.html)는 메트릭의 API 진입점이며 [Meter](#meter)를 제공한다. 프로바이더와 스코프에 관한 내용은 [프로바이더와 스코프](#providers-and-scopes)를 참고한다.

<a id="meter"></a>

#### Meter

[Meter](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/metrics/Meter.html)는 특정 [계측 범위](#providers-and-scopes)의 측정 도구(instrument)를 얻는 데 사용한다. 프로바이더와 스코프에 관한 내용은 [프로바이더와 스코프](#providers-and-scopes)를 참고한다. 측정 도구는 여러 종류가 있으며, 각각 의미와 SDK의 기본 동작이 다르다. 유스케이스에 맞는 측정 도구를 고르는 것이 중요하다.

| 측정 도구 | 동기/비동기 | 설명 | 예시 | 기본 SDK 집계 |
| ------------------------------------------- | ------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| [Counter](#counter) | sync | 단조 증가(양수) 값을 기록한다. | 사용자 로그인 기록 | [sum (monotonic=true)](/docs/specs/otel/metrics/sdk/#sum-aggregation) |
| [Async Counter](#async-counter) | async | 단조 증가 합계를 관측한다. | JVM에 로드된 클래스 수 관측 | [sum (monotonic=true)](/docs/specs/otel/metrics/sdk/#sum-aggregation) |
| [UpDownCounter](#updowncounter) | sync | 단조 증가하지 않는(양수와 음수) 값을 기록한다. | 큐에 항목이 추가되고 제거될 때 기록 | [sum (monotonic=false)](/docs/specs/otel/metrics/sdk/#sum-aggregation) |
| [Async UpDownCounter](#async-updowncounter) | async | 단조 증가하지 않는(양수와 음수) 합계를 관측한다. | JVM 메모리 풀 사용량 관측 | [sum (monotonic=false)](/docs/specs/otel/metrics/sdk/#sum-aggregation) |
| [Histogram](#histogram) | sync | 분포가 중요한 단조(양수) 값을 기록한다. | 서버가 처리한 HTTP 요청의 처리 시간 기록 | [ExplicitBucketHistogram](/docs/specs/otel/metrics/sdk/#explicit-bucket-histogram-aggregation) |
| [Gauge](#gauge) | sync | 공간 재집계가 의미 없는 최신 값을 기록한다 **[1]**. | 온도 기록 | [LastValue](/docs/specs/otel/metrics/sdk/#last-value-aggregation) |
| [Async Gauge](#async-gauge) | async | 공간 재집계가 의미 없는 최신 값을 관측한다 **[1]**. | CPU 사용률 관측 | [LastValue](/docs/specs/otel/metrics/sdk/#last-value-aggregation) |

**[1]**: 공간 재집계는 필요 없는 속성을 제거해 속성 스트림을 병합하는 과정이다. 예를 들어 속성이 `{"color": "red", "shape": "square"}`, `{"color": "blue", "shape": "square"}`인 시계열이 있으면, `color` 속성을 제거하고, `color`를 제거한 뒤 속성이 같아지는 시계열을 병합해 공간 재집계를 할 수 있다. 대부분의 집계에는 유용한 공간 집계 병합 함수가 있지만(즉, 합계는 서로 더한다), `LastValue` 집계로 집계한 게이지는 예외이다. 예를 들어 앞에서 말한 시계열이 위젯의 온도를 추적한다고 하자. `color` 속성을 제거할 때 시계열을 어떻게 병합할까? 동전을 던져 임의의 값을 고르는 것 말고는 좋은 답이 없다.

측정 도구 API는 다음과 같은 여러 특징을 공유한다.

- 빌더 패턴으로 생성한다.
- 측정 도구 이름은 필수이다.
- 단위와 설명은 선택 사항이다.
- `long` 또는 `double` 값을 기록하며, 빌더로 구성한다.

메트릭 이름과 단위에 관한 자세한 내용은 [메트릭 가이드라인](/docs/specs/semconv/general/metrics/#general-guidelines)을 참고한다.

측정 도구 선택에 관한 추가 지침은 [계측 라이브러리 작성자를 위한 가이드라인](/docs/specs/otel/metrics/supplementary-guidelines/#guidelines-for-instrumentation-library-authors)을 참고한다.

<a id="counter"></a>

#### Counter

[LongCounter](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/metrics/LongCounter.html)와 [DoubleCounter](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/metrics/DoubleCounter.html)는 단조 증가(양수) 값을 기록하는 데 사용한다.

다음 코드 조각은 카운터 API 사용법을 보여준다.

<?code-excerpt "src/main/java/otel/CounterUsage.java"?>
```java
package otel;

import static otel.Util.WIDGET_COLOR;
import static otel.Util.WIDGET_SHAPE;
import static otel.Util.computeWidgetColor;
import static otel.Util.computeWidgetShape;
import static otel.Util.customContext;

import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.api.metrics.LongCounter;
import io.opentelemetry.api.metrics.Meter;

public class CounterUsage {
  private static final Attributes WIDGET_RED_CIRCLE = Util.WIDGET_RED_CIRCLE;

  public static void counterUsage(Meter meter) {
    // 항상 양수(단조 증가)인 측정값을 기록하는
    // 카운터를 생성한다.
    LongCounter counter =
        meter
            .counterBuilder("fully.qualified.counter")
            .setDescription("A count of produced widgets")
            .setUnit("{widget}")
            // 선택적으로 타입을 double로 바꾼다
            // .ofDoubles()
            .build();

    // 속성이나 컨텍스트 없이 측정값을 기록한다.
    // 속성의 기본값은 Attributes.empty(), 컨텍스트의 기본값은 Context.current()이다.
    counter.add(1L);

    // 속성과 함께 측정값을 기록한다. 가능하면 미리 할당한 속성을 사용한다.
    counter.add(1L, WIDGET_RED_CIRCLE);
    // 애플리케이션 컨텍스트를 이용해 속성을 계산해야 할 때도 있다.
    counter.add(
        1L, Attributes.of(WIDGET_SHAPE, computeWidgetShape(), WIDGET_COLOR, computeWidgetColor()));

    // 속성과 컨텍스트를 함께 지정해 측정값을 기록한다.
    // 대부분의 사용자는 컨텍스트 인자를 생략하고 기본값인 Context.current()를 사용한다.
    counter.add(1L, WIDGET_RED_CIRCLE, customContext());
  }
}
```

<a id="async-counter"></a>

#### Async Counter

[ObservableLongCounter](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/metrics/ObservableLongCounter.html)와 [ObservableDoubleCounter](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/metrics/ObservableDoubleCounter.html)는 단조 증가(양수) 합계를 관측하는 데 사용한다.

다음 코드 조각은 비동기 카운터 API 사용법을 보여준다.

<?code-excerpt "src/main/java/otel/AsyncCounterUsage.java"?>
```java
package otel;

import static otel.Util.WIDGET_COLOR;
import static otel.Util.WIDGET_SHAPE;
import static otel.Util.computeWidgetColor;
import static otel.Util.computeWidgetShape;

import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.api.metrics.Meter;
import io.opentelemetry.api.metrics.ObservableLongCounter;
import java.util.concurrent.atomic.AtomicLong;

public class AsyncCounterUsage {
  // 가능하면 속성을 미리 할당한다
  private static final Attributes WIDGET_RED_CIRCLE = Util.WIDGET_RED_CIRCLE;

  public static void asyncCounterUsage(Meter meter) {
    AtomicLong widgetCount = new AtomicLong();

    // 콜백에서 기존 카운터를 관측하는 비동기 카운터를 생성한다
    ObservableLongCounter asyncCounter =
        meter
            .counterBuilder("fully.qualified.counter")
            .setDescription("A count of produced widgets")
            .setUnit("{widget}")
            // 주석을 해제하면 선택적으로 타입을 double로 바꾼다
            // .ofDoubles()
            .buildWithCallback(
                // MetricReader가 메트릭을 읽을 때 콜백이 호출된다
                observableMeasurement -> {
                  long currentWidgetCount = widgetCount.get();

                  // 속성 없이 측정값을 기록한다.
                  // 속성의 기본값은 Attributes.empty()이다.
                  observableMeasurement.record(currentWidgetCount);

                  // 속성과 함께 측정값을 기록한다. 가능하면 미리 할당한 속성을
                  // 사용한다.
                  observableMeasurement.record(currentWidgetCount, WIDGET_RED_CIRCLE);
                  // 애플리케이션 컨텍스트를 이용해 속성을 계산해야 할 때도 있다.
                  observableMeasurement.record(
                      currentWidgetCount,
                      Attributes.of(
                          WIDGET_SHAPE, computeWidgetShape(), WIDGET_COLOR, computeWidgetColor()));
                });

    // 필요하면 카운터를 닫아 콜백 등록을 해제한다
    asyncCounter.close();
  }
}
```

<a id="updowncounter"></a>

#### UpDownCounter

[LongUpDownCounter](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/metrics/LongUpDownCounter.html)와 [DoubleUpDownCounter](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/metrics/DoubleUpDownCounter.html)는 단조 증가하지 않는(양수와 음수) 값을 기록하는 데 사용한다.

다음 코드 조각은 updowncounter API 사용법을 보여준다.

<?code-excerpt "src/main/java/otel/UpDownCounterUsage.java"?>
```java
package otel;

import static otel.Util.WIDGET_COLOR;
import static otel.Util.WIDGET_SHAPE;
import static otel.Util.computeWidgetColor;
import static otel.Util.computeWidgetShape;
import static otel.Util.customContext;

import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.api.metrics.LongUpDownCounter;
import io.opentelemetry.api.metrics.Meter;

public class UpDownCounterUsage {

  private static final Attributes WIDGET_RED_CIRCLE = Util.WIDGET_RED_CIRCLE;

  public static void usage(Meter meter) {
    // 오르내리는 측정값을 기록하는 updowncounter를 생성한다.
    LongUpDownCounter upDownCounter =
        meter
            .upDownCounterBuilder("fully.qualified.updowncounter")
            .setDescription("Current length of widget processing queue")
            .setUnit("{widget}")
            // 주석을 해제하면 선택적으로 타입을 double로 바꾼다
            // .ofDoubles()
            .build();

    // 속성이나 컨텍스트 없이 측정값을 기록한다.
    // 속성의 기본값은 Attributes.empty(), 컨텍스트의 기본값은 Context.current()이다.
    upDownCounter.add(1L);

    // 속성과 함께 측정값을 기록한다. 가능하면 미리 할당한 속성을 사용한다.
    upDownCounter.add(-1L, WIDGET_RED_CIRCLE);
    // 애플리케이션 컨텍스트를 이용해 속성을 계산해야 할 때도 있다.
    upDownCounter.add(
        -1L, Attributes.of(WIDGET_SHAPE, computeWidgetShape(), WIDGET_COLOR, computeWidgetColor()));

    // 속성과 컨텍스트를 함께 지정해 측정값을 기록한다.
    // 대부분의 사용자는 컨텍스트 인자를 생략하고 기본값인 Context.current()를 사용한다.
    upDownCounter.add(1L, WIDGET_RED_CIRCLE, customContext());
  }
}
```

<a id="async-updowncounter"></a>

#### Async UpDownCounter

[ObservableLongUpDownCounter](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/metrics/ObservableLongUpDownCounter.html)와 [ObservableDoubleUpDownCounter](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/metrics/ObservableDoubleUpDownCounter.html)는 단조 증가하지 않는(양수와 음수) 합계를 관측하는 데 사용한다.

다음 코드 조각은 비동기 updowncounter API 사용법을 보여준다.

<?code-excerpt "src/main/java/otel/AsyncUpDownCounterUsage.java"?>
```java
package otel;

import static otel.Util.WIDGET_COLOR;
import static otel.Util.WIDGET_SHAPE;
import static otel.Util.computeWidgetColor;
import static otel.Util.computeWidgetShape;

import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.api.metrics.Meter;
import io.opentelemetry.api.metrics.ObservableLongUpDownCounter;
import java.util.concurrent.atomic.AtomicLong;

public class AsyncUpDownCounterUsage {
  private static final Attributes WIDGET_RED_CIRCLE = Util.WIDGET_RED_CIRCLE;

  public static void asyncUpDownCounterUsage(Meter meter) {
    AtomicLong queueLength = new AtomicLong();

    // 콜백에서 기존 up down counter를 관측하는 비동기 updowncounter를 생성한다
    ObservableLongUpDownCounter asyncUpDownCounter =
        meter
            .upDownCounterBuilder("fully.qualified.updowncounter")
            .setDescription("Current length of widget processing queue")
            .setUnit("{widget}")
            // 주석을 해제하면 선택적으로 타입을 double로 바꾼다
            // .ofDoubles()
            .buildWithCallback(
                // MetricReader가 메트릭을 읽을 때 콜백이 호출된다
                observableMeasurement -> {
                  long currentWidgetCount = queueLength.get();

                  // 속성 없이 측정값을 기록한다.
                  // 속성의 기본값은 Attributes.empty()이다.
                  observableMeasurement.record(currentWidgetCount);

                  // 속성과 함께 측정값을 기록한다. 가능하면 미리 할당한 속성을
                  // 사용한다.
                  observableMeasurement.record(currentWidgetCount, WIDGET_RED_CIRCLE);
                  // 애플리케이션 컨텍스트를 이용해 속성을 계산해야 할 때도 있다.
                  observableMeasurement.record(
                      currentWidgetCount,
                      Attributes.of(
                          WIDGET_SHAPE, computeWidgetShape(), WIDGET_COLOR, computeWidgetColor()));
                });

    // 필요하면 카운터를 닫아 콜백 등록을 해제한다
    asyncUpDownCounter.close();
  }
}
```

<a id="histogram"></a>

#### Histogram

[DoubleHistogram](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/metrics/DoubleHistogram.html)과 [LongHistogram](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/metrics/LongHistogram.html)은 분포가 중요한 단조(양수) 값을 기록하는 데 사용한다.

다음 코드 조각은 히스토그램 API 사용법을 보여준다.

<?code-excerpt "src/main/java/otel/HistogramUsage.java"?>
```java
package otel;

import static otel.Util.WIDGET_COLOR;
import static otel.Util.WIDGET_SHAPE;
import static otel.Util.computeWidgetColor;
import static otel.Util.computeWidgetShape;
import static otel.Util.customContext;

import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.api.metrics.DoubleHistogram;
import io.opentelemetry.api.metrics.Meter;

public class HistogramUsage {
  private static final Attributes WIDGET_RED_CIRCLE = Util.WIDGET_RED_CIRCLE;

  public static void histogramUsage(Meter meter) {
    // 분포가 중요한 측정값을 기록하는 히스토그램을 생성한다.
    DoubleHistogram histogram =
        meter
            .histogramBuilder("fully.qualified.histogram")
            .setDescription("Length of time to process a widget")
            .setUnit("s")
            // 주석을 해제하면 유용한 기본 명시적 버킷 경계에 대한 권고를 선택적으로 제공한다
            // .setExplicitBucketBoundariesAdvice(Arrays.asList(1.0, 2.0, 3.0))
            // 주석을 해제하면 선택적으로 타입을 long으로 바꾼다
            // .ofLongs()
            .build();

    // 속성이나 컨텍스트 없이 측정값을 기록한다.
    // 속성의 기본값은 Attributes.empty(), 컨텍스트의 기본값은 Context.current()이다.
    histogram.record(1.1);

    // 속성과 함께 측정값을 기록한다. 가능하면 미리 할당한 속성을 사용한다.
    histogram.record(2.2, WIDGET_RED_CIRCLE);
    // 애플리케이션 컨텍스트를 이용해 속성을 계산해야 할 때도 있다.
    histogram.record(
        3.2, Attributes.of(WIDGET_SHAPE, computeWidgetShape(), WIDGET_COLOR, computeWidgetColor()));

    // 속성과 컨텍스트를 함께 지정해 측정값을 기록한다.
    // 대부분의 사용자는 컨텍스트 인자를 생략하고 기본값인 Context.current()를 사용한다.
    histogram.record(4.4, WIDGET_RED_CIRCLE, customContext());
  }
}
```

<a id="gauge"></a>

#### Gauge

[DoubleGauge](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/metrics/DoubleGauge.html)와 [LongGauge](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/metrics/LongGauge.html)는 공간 재집계가 의미 없는 최신 값을 기록하는 데 사용한다.

다음 코드 조각은 게이지 API 사용법을 보여준다.

<?code-excerpt "src/main/java/otel/GaugeUsage.java"?>
```java
package otel;

import static otel.Util.WIDGET_COLOR;
import static otel.Util.WIDGET_SHAPE;
import static otel.Util.computeWidgetColor;
import static otel.Util.computeWidgetShape;
import static otel.Util.customContext;

import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.api.metrics.DoubleGauge;
import io.opentelemetry.api.metrics.Meter;

public class GaugeUsage {
  private static final Attributes WIDGET_RED_CIRCLE = Util.WIDGET_RED_CIRCLE;

  public static void gaugeUsage(Meter meter) {
    // 공간 재집계를 할 수 없는 측정값을 발생하는 대로 기록하는
    // 게이지를 생성한다.
    DoubleGauge gauge =
        meter
            .gaugeBuilder("fully.qualified.gauge")
            .setDescription("The current temperature of the widget processing line")
            .setUnit("K")
            // 주석을 해제하면 선택적으로 타입을 long으로 바꾼다
            // .ofLongs()
            .build();

    // 속성이나 컨텍스트 없이 측정값을 기록한다.
    // 속성의 기본값은 Attributes.empty(), 컨텍스트의 기본값은 Context.current()이다.
    gauge.set(273.0);

    // 속성과 함께 측정값을 기록한다. 가능하면 미리 할당한 속성을 사용한다.
    gauge.set(273.0, WIDGET_RED_CIRCLE);
    // 애플리케이션 컨텍스트를 이용해 속성을 계산해야 할 때도 있다.
    gauge.set(
        273.0,
        Attributes.of(WIDGET_SHAPE, computeWidgetShape(), WIDGET_COLOR, computeWidgetColor()));

    // 속성과 컨텍스트를 함께 지정해 측정값을 기록한다.
    // 대부분의 사용자는 컨텍스트 인자를 생략하고 기본값인 Context.current()를 사용한다.
    gauge.set(1L, WIDGET_RED_CIRCLE, customContext());
  }
}
```

<a id="async-gauge"></a>

#### Async Gauge

[ObservableDoubleGauge](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/metrics/ObservableDoubleGauge.html)와 [ObservableLongGauge](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/metrics/ObservableLongGauge.html)는 공간 재집계가 의미 없는 최신 값을 관측하는 데 사용한다.

다음 코드 조각은 비동기 게이지 API 사용법을 보여준다.

<?code-excerpt "src/main/java/otel/AsyncGaugeUsage.java"?>
```java
package otel;

import static otel.Util.WIDGET_COLOR;
import static otel.Util.WIDGET_SHAPE;
import static otel.Util.computeWidgetColor;
import static otel.Util.computeWidgetShape;

import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.api.metrics.Meter;
import io.opentelemetry.api.metrics.ObservableDoubleGauge;
import java.util.concurrent.atomic.AtomicReference;

public class AsyncGaugeUsage {
  private static final Attributes WIDGET_RED_CIRCLE = Util.WIDGET_RED_CIRCLE;

  public static void asyncGaugeUsage(Meter meter) {
    AtomicReference<Double> processingLineTemp = new AtomicReference<>(273.0);

    // 콜백에서 기존 게이지를 관측하는 비동기 게이지를 생성한다
    ObservableDoubleGauge asyncGauge =
        meter
            .gaugeBuilder("fully.qualified.gauge")
            .setDescription("The current temperature of the widget processing line")
            .setUnit("K")
            // 주석을 해제하면 선택적으로 타입을 long으로 바꾼다
            // .ofLongs()
            .buildWithCallback(
                // MetricReader가 메트릭을 읽을 때 콜백이 호출된다
                observableMeasurement -> {
                  double currentWidgetCount = processingLineTemp.get();

                  // 속성 없이 측정값을 기록한다.
                  // 속성의 기본값은 Attributes.empty()이다.
                  observableMeasurement.record(currentWidgetCount);

                  // 속성과 함께 측정값을 기록한다. 가능하면 미리 할당한 속성을
                  // 사용한다.
                  observableMeasurement.record(currentWidgetCount, WIDGET_RED_CIRCLE);
                  // 애플리케이션 컨텍스트를 이용해 속성을 계산해야 할 때도 있다.
                  observableMeasurement.record(
                      currentWidgetCount,
                      Attributes.of(
                          WIDGET_SHAPE, computeWidgetShape(), WIDGET_COLOR, computeWidgetColor()));
                });

    // 필요하면 게이지를 닫아 콜백 등록을 해제한다
    asyncGauge.close();
  }
}
```

<a id="loggerprovider"></a>

### LoggerProvider

[LoggerProvider](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/logs/LoggerProvider.html)는 로그의 API 진입점이며 [Logger](#logger)를 제공한다. 프로바이더와 스코프에 관한 내용은 [프로바이더와 스코프](#providers-and-scopes)를 참고한다.

:::caution
`LoggerProvider` / `Logger` API는 대응하는 트레이스, 메트릭 API와 구조가 비슷하지만 용도가 다르다. 현재 `LoggerProvider` / `Logger`와 관련 클래스는 [Log Bridge API](/docs/specs/otel/logs/api/)를 나타낸다. 이 API는 다른 로그 API나 프레임워크로 기록한 로그를 OpenTelemetry로 잇는 로그 어펜더를 작성하기 위한 것이다. Log4j / SLF4J / Logback 등을 대체하는 최종 사용자용 API가 아니다.
:::

<a id="logger"></a>

#### Logger

[Logger](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/logs/Logger.html)는 [계측 범위](#providers-and-scopes)의 [로그 레코드를 생성](#logrecordbuilder)하는 데 사용한다. 프로바이더와 스코프에 관한 내용은 [프로바이더와 스코프](#providers-and-scopes)를 참고한다.

<a id="logrecordbuilder"></a>

#### LogRecordBuilder

[LogRecordBuilder](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/logs/LogRecordBuilder.html)는 로그 레코드를 구성하고 생성하는 데 사용한다.

다음 코드 조각은 `LogRecordBuilder` API 사용법을 보여준다.

<?code-excerpt "src/main/java/otel/LogRecordUsage.java"?>
```java
package otel;

import io.opentelemetry.api.common.AttributeKey;
import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.api.common.Value;
import io.opentelemetry.api.logs.Logger;
import io.opentelemetry.api.logs.Severity;
import java.util.Arrays;
import java.util.Map;
import java.util.concurrent.TimeUnit;

public class LogRecordUsage {
  private static final Attributes WIDGET_RED_CIRCLE = Util.WIDGET_RED_CIRCLE;

  public static void logRecordUsage(Logger logger) {
    logger
        .logRecordBuilder()
        // 본문을 설정한다. 설명을 위해 setBody(..)를 여러 번 호출하지만 마지막 호출만
        // 사용된다.
        // 본문을 문자열로 설정한다. setBody(Value.of("log message"))의 간편 문법이다
        .setBody("log message")
        // 선택적으로 본문을 Value로 설정해 임의로 복잡한 구조화 데이터를 기록한다
        .setBody(Value.of("log message"))
        .setBody(Value.of(1L))
        .setBody(Value.of(1.1))
        .setBody(Value.of(true))
        .setBody(Value.of(new byte[] {'a', 'b', 'c'}))
        .setBody(Value.of(Value.of("entry1"), Value.of("entry2")))
        .setBody(
            Value.of(
                Map.of(
                    "stringKey",
                    Value.of("entry1"),
                    "mapKey",
                    Value.of(Map.of("stringKey", Value.of("entry2"))))))
        // Set severity
        .setSeverity(Severity.DEBUG)
        .setSeverityText("debug")
        // Set timestamp
        .setTimestamp(System.currentTimeMillis(), TimeUnit.MILLISECONDS)
        // 선택적으로 로그를 관측한 시점의 타임스탬프를 설정한다
        .setObservedTimestamp(System.currentTimeMillis(), TimeUnit.MILLISECONDS)
        // Set attributes
        .setAttribute(AttributeKey.stringKey("com.acme.string-key"), "value")
        .setAttribute(AttributeKey.booleanKey("com.acme.bool-key"), true)
        .setAttribute(AttributeKey.longKey("com.acme.long-key"), 1L)
        .setAttribute(AttributeKey.doubleKey("com.acme.double-key"), 1.1)
        .setAttribute(
            AttributeKey.stringArrayKey("com.acme.string-array-key"),
            Arrays.asList("value1", "value2"))
        .setAttribute(
            AttributeKey.booleanArrayKey("come.acme.bool-array-key"), Arrays.asList(true, false))
        .setAttribute(AttributeKey.longArrayKey("come.acme.long-array-key"), Arrays.asList(1L, 2L))
        .setAttribute(
            AttributeKey.doubleArrayKey("come.acme.double-array-key"), Arrays.asList(1.1, 2.2))
        .setAllAttributes(WIDGET_RED_CIRCLE)
        // 주석을 해제하면 스팬과 연관 짓는 데 쓸 컨텍스트를 선택적으로 명시한다.
        // 생략하면 Context.current()를 사용한다.
        // .setContext(context)
        // 로그 레코드를 생성한다
        .emit();
  }
}
```

<a id="no-op-implementation"></a>

### No-op 구현

`OpenTelemetry#noop()` 메서드는 [OpenTelemetry](#opentelemetry)와 여기서 접근할 수 있는 모든 API 컴포넌트의 no-op 구현을 제공한다. 이름 그대로 no-op 구현은 아무것도 하지 않으며 성능에 영향을 주지 않도록 설계되었다. no-op을 사용하더라도 계측이 텔레메트리 기록에 필요한 속성 값과 기타 데이터를 계산하거나 할당하면 성능에 영향이 있을 수 있다. no-op은 사용자가 [SDK](/docs/languages/java/sdk/) 같은 구체적인 구현을 구성하고 설치하지 않았을 때 유용한 `OpenTelemetry` 기본 인스턴스이다.

다음 코드 조각은 `OpenTelemetry#noop()` API 사용법을 보여준다.

<?code-excerpt "src/main/java/otel/NoopUsage.java"?>
```java
package otel;

import static otel.Util.WIDGET_COLOR;
import static otel.Util.WIDGET_RED_CIRCLE;
import static otel.Util.WIDGET_SHAPE;

import io.opentelemetry.api.OpenTelemetry;
import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.api.logs.Logger;
import io.opentelemetry.api.logs.Severity;
import io.opentelemetry.api.metrics.DoubleGauge;
import io.opentelemetry.api.metrics.DoubleHistogram;
import io.opentelemetry.api.metrics.LongCounter;
import io.opentelemetry.api.metrics.LongUpDownCounter;
import io.opentelemetry.api.metrics.Meter;
import io.opentelemetry.api.trace.StatusCode;
import io.opentelemetry.api.trace.Tracer;

public class NoopUsage {
  private static final String SCOPE_NAME = "fully.qualified.name";

  public static void noopUsage() {
    // no-op OpenTelemetry 인스턴스에 접근한다
    OpenTelemetry noopOpenTelemetry = OpenTelemetry.noop();

    // No-op 트레이싱
    Tracer noopTracer = OpenTelemetry.noop().getTracer(SCOPE_NAME);
    noopTracer
        .spanBuilder("span name")
        .startSpan()
        .setAttribute(WIDGET_SHAPE, "square")
        .setStatus(StatusCode.OK)
        .addEvent("event-name", Attributes.builder().put(WIDGET_COLOR, "red").build())
        .end();

    // No-op 메트릭
    Attributes attributes = WIDGET_RED_CIRCLE;
    Meter noopMeter = OpenTelemetry.noop().getMeter(SCOPE_NAME);
    DoubleHistogram histogram = noopMeter.histogramBuilder("fully.qualified.histogram").build();
    histogram.record(1.0, attributes);
    // counter
    LongCounter counter = noopMeter.counterBuilder("fully.qualified.counter").build();
    counter.add(1, attributes);
    // async counter
    noopMeter
        .counterBuilder("fully.qualified.counter")
        .buildWithCallback(observable -> observable.record(10, attributes));
    // updowncounter
    LongUpDownCounter upDownCounter =
        noopMeter.upDownCounterBuilder("fully.qualified.updowncounter").build();
    // async updowncounter
    noopMeter
        .upDownCounterBuilder("fully.qualified.updowncounter")
        .buildWithCallback(observable -> observable.record(10, attributes));
    upDownCounter.add(-1, attributes);
    // gauge
    DoubleGauge gauge = noopMeter.gaugeBuilder("fully.qualified.gauge").build();
    gauge.set(1.1, attributes);
    // async gauge
    noopMeter
        .gaugeBuilder("fully.qualified.gauge")
        .buildWithCallback(observable -> observable.record(10, attributes));

    // No-op 로그
    Logger noopLogger = OpenTelemetry.noop().getLogsBridge().get(SCOPE_NAME);
    noopLogger
        .logRecordBuilder()
        .setBody("log message")
        .setAttribute(WIDGET_SHAPE, "square")
        .setSeverity(Severity.INFO)
        .emit();
  }
}
```

<a id="semantic-attributes"></a>

### 시맨틱 속성

[시맨틱 컨벤션](/docs/specs/semconv/)은 일반적인 작업의 텔레메트리를 표준화된 방식으로 수집하는 방법을 설명한다. 여기에는 컨벤션에서 참조하는 모든 속성의 정의를 도메인별로 정리해 나열한 [속성 레지스트리](/docs/specs/semconv/registry/)가 포함된다. [semantic-conventions-java](https://github.com/open-telemetry/semantic-conventions-java) 프로젝트는 시맨틱 컨벤션에서 상수를 생성하며, 이 상수는 계측이 컨벤션을 따르도록 돕는 데 사용할 수 있다.

| 설명 | 아티팩트 |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| 안정 시맨틱 컨벤션의 생성 코드 | `io.opentelemetry.semconv:opentelemetry-semconv:1.45.0-alpha` |
| 인큐베이팅 시맨틱 컨벤션의 생성 코드 | `io.opentelemetry.semconv:opentelemetry-semconv-incubating:1.45.0-alpha` |

:::note
`opentelemetry-semconv`와 `opentelemetry-semconv-incubating`은 모두 `-alpha` 접미사가 붙어 있고 호환성이 깨지는 변경이 있을 수 있다. 하지만 `opentelemetry-semconv`는 안정화하고, `opentelemetry-semconv-incubating`에는 `-alpha` 접미사를 영구히 남길 계획이다. 라이브러리는 테스트에 `opentelemetry-semconv-incubating`을 사용할 수 있지만 의존성으로 포함해서는 안 된다. 속성은 버전마다 생기거나 사라질 수 있으므로, 의존성으로 포함하면 전이 버전 충돌이 일어날 때 최종 사용자가 런타임 오류를 겪을 수 있다.
:::

시맨틱 컨벤션에서 생성한 속성 상수는 `AttributeKey<T>` 인스턴스이며, OpenTelemetry API가 속성을 받는 모든 곳에서 사용할 수 있다.

다음 코드 조각은 시맨틱 컨벤션 속성 API 사용법을 보여준다.

<?code-excerpt "src/main/java/otel/SemanticAttributesUsage.java"?>
```java
package otel;

import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.semconv.HttpAttributes;
import io.opentelemetry.semconv.ServerAttributes;
import io.opentelemetry.semconv.incubating.HttpIncubatingAttributes;

public class SemanticAttributesUsage {
  public static void semanticAttributesUsage() {
    // 시맨틱 속성은 최상위 도메인과 안정 또는 인큐베이팅 여부에 따라
    // 구성된다.
    // 예를 들면 다음과 같다.
    // - http.*로 시작하는 안정 속성은 HttpAttributes 클래스에 있다.
    // - server.*로 시작하는 안정 속성은 ServerAttributes 클래스에 있다.
    // - http.*로 시작하는 인큐베이팅 속성은 HttpIncubatingAttributes 클래스에 있다.
    // 값 열거형을 정의하는 속성 키는 내부
    // {AttributeKey}Values 클래스로 접근할 수 있다.
    // 예를 들어 http.request.method 값의 열거형은
    // HttpAttributes.HttpRequestMethodValues 클래스에 있다.
    Attributes attributes =
        Attributes.builder()
            .put(HttpAttributes.HTTP_REQUEST_METHOD, HttpAttributes.HttpRequestMethodValues.GET)
            .put(HttpAttributes.HTTP_ROUTE, "/users/:id")
            .put(ServerAttributes.SERVER_ADDRESS, "example")
            .put(ServerAttributes.SERVER_PORT, 8080L)
            .put(HttpIncubatingAttributes.HTTP_RESPONSE_BODY_SIZE, 1024)
            .build();
  }
}
```

### 배기지

[Baggage](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/baggage/Baggage.html)는 분산 요청이나 워크플로 실행과 연결된, 애플리케이션이 정의한 키-값 쌍 묶음이다. 배기지의 키와 값은 문자열이며, 값에는 선택적으로 문자열 메타데이터를 붙일 수 있다. [SDK](/docs/languages/java/sdk/)를 구성해 배기지 항목을 스팬, 메트릭, 로그 레코드의 속성으로 추가하면 텔레메트리를 배기지 데이터로 보강할 수 있다. baggage API는 [컨텍스트](#context)를 기반으로 하며, 컨텍스트를 사용하면 스팬 컨텍스트를 애플리케이션 전체와 스레드 간에 암묵적으로 전달할 수 있다. context API의 사용 지침 대부분은 배기지에도 적용된다.

배기지는 [W3CBaggagePropagator](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-api/latest/io/opentelemetry/api/baggage/propagation/W3CBaggagePropagator.html)를 사용해 애플리케이션 경계 너머로 전파한다(자세한 내용은 [TextMapPropagator](/docs/languages/java/sdk/#textmappropagator) 참고).

다음 코드 조각은 `Baggage` API 사용법을 보여준다.

<?code-excerpt "src/main/java/otel/BaggageUsage.java"?>
```java
package otel;

import static io.opentelemetry.context.Context.current;

import io.opentelemetry.api.baggage.Baggage;
import io.opentelemetry.api.baggage.BaggageEntry;
import io.opentelemetry.api.baggage.BaggageEntryMetadata;
import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.context.Scope;
import java.util.Map;
import java.util.stream.Collectors;

public class BaggageUsage {
  private static final Attributes WIDGET_RED_CIRCLE = Util.WIDGET_RED_CIRCLE;

  public static void baggageUsage() {
    // Baggage.current()로 현재 배기지에 접근한다
    // output => context baggage: {}
    Baggage currentBaggage = Baggage.current();
    System.out.println("current baggage: " + asString(currentBaggage));
    // ...또는 Context에서 접근한다
    currentBaggage = Baggage.fromContext(current());

    // Baggage는 데이터를 조작하고 읽는 다양한 메서드를 제공한다.
    // 빌더로 변환해 항목을 추가한다.
    Baggage newBaggage =
        Baggage.current().toBuilder()
            .put("shopId", "abc123")
            .put("shopName", "opentelemetry-demo", BaggageEntryMetadata.create("metadata"))
            .build();
    // ...또는 주석을 해제해 빈 상태에서 시작한다
    // newBaggage = Baggage.empty().toBuilder().put("shopId", "abc123").build();
    // output => new baggage: {shopId=abc123(), shopName=opentelemetry-demo(metadata)}
    System.out.println("new baggage: " + asString(newBaggage));
    // 항목을 읽는다.
    String shopIdValue = newBaggage.getEntryValue("shopId");
    // Inspect size:
    int size = newBaggage.size();
    boolean isEmpty = newBaggage.isEmpty();
    // 맵 표현으로 변환한다.
    Map<String, BaggageEntry> map = newBaggage.asMap();
    // 항목을 순회한다.
    newBaggage.forEach((s, baggageEntry) -> {});

    // 현재 배기지에는 아직 새 항목이 없다
    // output => context baggage: {}
    System.out.println("current baggage: " + asString(Baggage.current()));

    // Baggage.makeCurrent()를 호출하면 스코프가 닫힐 때까지 Baggage.current()가 이 배기지로
    // 설정되고, 닫히면 Baggage.current()는 Baggage.makeCurrent()를 호출하기 전 상태로
    // 복원된다.
    try (Scope scope = newBaggage.makeCurrent()) {
      // 이제 현재 배기지에 추가한 값이 들어 있다
      // output => context baggage: {shopId=abc123(), shopName=opentelemetry-demo(metadata)}
      System.out.println("current baggage: " + asString(Baggage.current()));
    }

    // 현재 배기지에는 더 이상 새 항목이 없다.
    // output => context baggage: {}
    System.out.println("current baggage: " + asString(Baggage.current()));
  }

  private static String asString(Baggage baggage) {
    return baggage.asMap().entrySet().stream()
        .map(
            entry ->
                String.format(
                    "%s=%s(%s)",
                    entry.getKey(),
                    entry.getValue().getValue(),
                    entry.getValue().getMetadata().getValue()))
        .collect(Collectors.joining(", ", "{", "}"));
  }
}
```

## 인큐베이팅 API

`io.opentelemetry:opentelemetry-api-incubator:1.69.1-alpha` 아티팩트는 실험적인 트레이스, 메트릭, 로그, 컨텍스트 API를 담고 있다. 인큐베이팅 API는 마이너 릴리스에서도 호환성이 깨지는 변경이 있을 수 있다. 이들은 대개 실험적인 명세 기능이거나, 확정하기 전에 사용자 피드백으로 검증하려는 API 설계이다. 이 API를 사용해 보고 긍정적이든 부정적이든 의견이 있으면 이슈를 열어 주기 바란다. 라이브러리는 인큐베이팅 API에 의존해서는 안 된다. 전이 버전 충돌이 일어나면 사용자가 런타임 오류를 겪을 수 있기 때문이다.

사용할 수 있는 API와 사용 예제는 [incubator README](https://github.com/open-telemetry/opentelemetry-java/tree/main/api/incubator)를 참고한다.
