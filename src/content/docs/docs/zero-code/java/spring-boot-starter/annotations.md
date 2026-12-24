---
title: 어노테이션
---

<?code-excerpt path-base="content-modules/opentelemetry-java-examples/doc-snippets/spring-starter"?>

대부분의 사용자에게는 기본 제공 계측으로 충분하며 추가 작업이 필요 없다. 그러나 코드를 많이 바꾸지 않고 자체 코드에 대한 [스팬](/docs/concepts/signals/traces/#spans)을 만들고 싶을 때가 있다.

메서드에 `WithSpan` 어노테이션을 추가하면 해당 메서드가 스팬으로 감싸진다. `SpanAttribute` 어노테이션을 사용하면 메서드 인자를 속성으로 수집할 수 있다.

<?code-excerpt "src/main/java/otel/TracedClass.java"?>
```java
package otel;

import io.opentelemetry.api.trace.Span;
import io.opentelemetry.api.trace.SpanKind;
import io.opentelemetry.instrumentation.annotations.SpanAttribute;
import io.opentelemetry.instrumentation.annotations.WithSpan;
import org.springframework.stereotype.Component;

/** Test WithSpan */
@Component
public class TracedClass {

  @WithSpan
  public void tracedMethod() {}

  @WithSpan(value = "span name")
  public void tracedMethodWithName() {
    Span currentSpan = Span.current();
    currentSpan.addEvent("ADD EVENT TO tracedMethodWithName SPAN");
    currentSpan.setAttribute("isTestAttribute", true);
  }

  @WithSpan(kind = SpanKind.CLIENT)
  public void tracedClientSpan() {}

  @WithSpan
  public void tracedMethodWithAttribute(@SpanAttribute("attributeName") String parameter) {}
}
```

:::note
OpenTelemetry 어노테이션은 프록시 기반의 Spring AOP를 사용한다.

이 어노테이션은 프록시의 메서드에서만 동작한다. 자세한 내용은 [Spring 문서](https://docs.spring.io/spring-framework/reference/core/aop/proxying.html)에서 확인할 수 있다.

다음 예시에서는 GET 엔드포인트를 호출해도 `WithSpan` 어노테이션이 아무 일도 하지 않는다.

```java
@RestController
public class MyControllerManagedBySpring {

    @GetMapping("/ping")
    public void aMethod() {
        anotherMethod();
    }

    @WithSpan
    public void anotherMethod() {
    }
}
```
:::

:::note
OpenTelemetry 어노테이션을 사용하려면 프로젝트에 Spring Boot Starter AOP 의존성을 추가해야 한다.
:::

<div class="otel-tabs">
<input type="radio" name="tabs-137" id="tab-137-1" checked /><label for="tab-137-1">Maven (pom.xml)</label>
<section>
>
> ```xml
> <dependencies>
>   <dependency>
>     <groupId>org.springframework.boot</groupId>
>     <artifactId>spring-boot-starter-aop</artifactId>
>   </dependency>
> </dependencies>
> ```
>
> 

</section>
<input type="radio" name="tabs-137" id="tab-137-2" /><label for="tab-137-2">Gradle (build.gradle)</label>
<section>
>
> ```kotlin
> dependencies {
>   implementation("org.springframework.boot:spring-boot-starter-aop")
> }
> ```
>
> 

</section>
</div>

`otel.instrumentation.annotations.enabled` 속성을 `false`로 설정하면 OpenTelemetry 어노테이션을 비활성화할 수 있다.

[선언적 구성](/docs/zero-code/java/spring-boot-starter/declarative-configuration/)에서는 대신 중앙 집중식 계측 목록을 사용한다.

```yaml
otel:
  distribution:
    spring_starter:
      instrumentation:
        disabled:
          - annotations
```

`WithSpan` 어노테이션의 요소를 사용해 스팬을 사용자 정의할 수 있다.

| 이름 | 타입 | 설명 | 기본값 |
| ------- | ---------- | --------------------- | ------------------- |
| `value` | `String`   | Span name             | ClassName.Method    |
| `kind` | `SpanKind` | 스팬의 스팬 종류 | `SpanKind.INTERNAL` |

`SpanAttribute` 어노테이션의 `value` 요소로 속성 이름을 설정할 수 있다.

| 이름 | 타입 | 설명 | 기본값 |
| ------- | -------- | -------------- | --------------------- |
| `value` | `String` | 속성 이름 | 메서드 파라미터 이름 |

## 다음 단계

어노테이션 외에도 OpenTelemetry API를 사용하면 [사용자 정의 계측](/docs/zero-code/java/spring-boot-starter/api/)에 쓸 수 있는 트레이서를 얻을 수 있다.
