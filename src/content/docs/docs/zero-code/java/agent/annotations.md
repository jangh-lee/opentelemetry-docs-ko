---
title: 어노테이션
description: Java 에이전트에서 계측 어노테이션 사용.
---

대부분의 사용자에게는 기본 제공 계측으로 충분하며 더 할 일이 없다. 하지만 코드를 많이 바꾸지 않고 자신의 사용자 정의 코드에 [스팬](/docs/concepts/signals/traces/#spans)을 만들고 싶을 때가 있다. `WithSpan`과 `SpanAttribute` 어노테이션이 이런 유스케이스를 지원한다.

## 의존성

`@WithSpan` 어노테이션을 사용하려면 `opentelemetry-instrumentation-annotations` 라이브러리 의존성을 추가해야 한다.

<div class="otel-tabs">
<input type="radio" name="tabs-130" id="tab-130-1" checked /><label for="tab-130-1">Maven</label>
<section>

```xml
<dependencies>
  <dependency>
    <groupId>io.opentelemetry.instrumentation</groupId>
    <artifactId>opentelemetry-instrumentation-annotations</artifactId>
    <version>2.34.0</version>
  </dependency>
</dependencies>
```

</section>
<input type="radio" name="tabs-130" id="tab-130-2" /><label for="tab-130-2">Gradle</label>
<section>

### Gradle

```groovy
dependencies {
    implementation('io.opentelemetry.instrumentation:opentelemetry-instrumentation-annotations:2.34.0')
}
```

</section>
</div>

## `@WithSpan`으로 메서드 주위에 스팬 만들기

특정 메서드를 계측하는 [스팬](/docs/concepts/signals/traces/#spans)을 만들려면 메서드에 `@WithSpan` 어노테이션을 붙인다.

```java
import io.opentelemetry.instrumentation.annotations.WithSpan;

public class MyClass {
  @WithSpan
  public void myMethod() {
      <...>
  }
}
```

애플리케이션이 어노테이션이 붙은 메서드를 호출할 때마다 실행 시간을 나타내고 던져진 예외를 담는 스팬이 생성된다. 어노테이션의 `value` 파라미터로 이름을 지정하지 않으면 스팬 이름은 기본적으로 `<className>.<methodName>`이 된다.

`@WithSpan`이 붙은 메서드의 반환 타입이 아래 나열한 [future 또는 promise 계열](https://en.wikipedia.org/wiki/Futures_and_promises) 타입 중 하나면, future가 완료될 때까지 스팬이 종료되지 않는다.

- [java.util.concurrent.CompletableFuture](https://docs.oracle.com/javase/8/docs/api/java/util/concurrent/CompletableFuture.html)
- [java.util.concurrent.CompletionStage](https://docs.oracle.com/javase/8/docs/api/java/util/concurrent/CompletionStage.html)
- [com.google.common.util.concurrent.ListenableFuture](https://guava.dev/releases/10.0/api/docs/com/google/common/util/concurrent/ListenableFuture.html)
- [org.reactivestreams.Publisher](https://www.reactive-streams.org/reactive-streams-1.0.1-javadoc/org/reactivestreams/Publisher.html)
- [reactor.core.publisher.Mono](https://projectreactor.io/docs/core/release/api/reactor/core/publisher/Mono.html)
- [reactor.core.publisher.Flux](https://projectreactor.io/docs/core/release/api/reactor/core/publisher/Flux.html)
- [io.reactivex.Completable](https://reactivex.io/RxJava/2.x/javadoc/index.html?io/reactivex/Completable.html)
- [io.reactivex.Maybe](https://reactivex.io/RxJava/2.x/javadoc/index.html?io/reactivex/Maybe.html)
- [io.reactivex.Single](https://reactivex.io/RxJava/2.x/javadoc/index.html?io/reactivex/Single.html)
- [io.reactivex.Observable](https://reactivex.io/RxJava/2.x/javadoc/index.html?io/reactivex/Observable.html)
- [io.reactivex.Flowable](https://reactivex.io/RxJava/2.x/javadoc/index.html?io/reactivex/Flowable.html)
- [io.reactivex.parallel.ParallelFlowable](https://reactivex.io/RxJava/2.x/javadoc/index.html?io/reactivex/parallel/ParallelFlowable.html)

### 파라미터

`@WithSpan` 속성은 스팬을 사용자 정의할 수 있도록 다음 선택 파라미터를 지원한다.

| 이름 | 타입 | 기본값 | 설명 |
| ---------------- | ----------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `value` | `String` | `""` | 스팬 이름이다. 지정하지 않으면 기본값 `<className>.<methodName>`을 사용한다. |
| `kind` | `SpanKind` (enum) | `INTERNAL` | [스팬 종류](/docs/specs/otel/trace/api/#spankind)다. |
| `inheritContext` | `boolean` | `true` | 2.14.0부터 지원한다. 새 스팬을 기존(현재) 컨텍스트의 자식으로 둘지 제어한다. `false`면 새 컨텍스트를 만든다. |

파라미터 사용 예:

```java
@WithSpan(kind = SpanKind.CLIENT, inheritContext = false, value = "my span name")
public void myMethod() {
    <...>
}

@WithSpan("my span name")
public void myOtherMethod() {
    <...>
}
```

## `@SpanAttribute`로 스팬에 속성 추가

어노테이션이 붙은 메서드에 [스팬](/docs/concepts/signals/traces/#spans)이 생성될 때, 메서드 호출 인자의 값을 생성된 스팬의 [속성](/docs/concepts/signals/traces/#attributes)으로 자동 추가할 수 있다. 메서드 파라미터에 `@SpanAttribute` 어노테이션을 붙이기만 하면 된다.

```java
import io.opentelemetry.instrumentation.annotations.SpanAttribute;
import io.opentelemetry.instrumentation.annotations.WithSpan;

public class MyClass {

    @WithSpan
    public void myMethod(@SpanAttribute("parameter1") String parameter1,
        @SpanAttribute("parameter2") long parameter2) {
        <...>
    }
}
```

어노테이션의 인자로 지정하지 않으면, `javac` 컴파일러에 `-parameters` 옵션을 전달해 형식 파라미터 이름이 `.class` 파일에 컴파일된 경우 속성 이름은 그 이름에서 가져온다.

## `@WithSpan` 계측 억제

`@WithSpan` 억제는 `@WithSpan`으로 과하게 계측한 코드가 있고 코드를 수정하지 않고 일부를 억제하려 할 때 유용하다.

- 시스템 속성: `otel.instrumentation.opentelemetry-instrumentation-annotations.exclude-methods`
- 환경 변수: `OTEL_INSTRUMENTATION_OPENTELEMETRY_INSTRUMENTATION_ANNOTATIONS_EXCLUDE_METHODS`

특정 메서드의 `@WithSpan` 계측을 억제한다. 형식은 `my.package.MyClass1[method1,method2];my.package.MyClass2[method3]`이다.

## `otel.instrumentation.methods.include`로 메서드 주위에 스팬 만들기

코드를 수정할 수 없는 경우에도 특정 메서드 주위의 스팬을 수집하도록 Java 에이전트를 구성할 수 있다.

- 시스템 속성: `otel.instrumentation.methods.include`
- 환경 변수: `OTEL_INSTRUMENTATION_METHODS_INCLUDE`

`@WithSpan` 대신 특정 메서드의 계측을 추가한다. 형식은 `my.package.MyClass1[method1,method2];my.package.MyClass2[method3]`이다.

메서드가 오버로드된 경우(같은 클래스에 이름은 같고 파라미터가 다른 메서드가 둘 이상인 경우) 해당 메서드의 모든 버전이 계측된다.

## 다음 단계

어노테이션 외에도 OpenTelemetry API로 [사용자 정의 계측](/docs/zero-code/java/agent/api/)에 사용할 트레이서를 얻을 수 있다.
