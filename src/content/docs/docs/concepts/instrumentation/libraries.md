---
title: 라이브러리
description: 라이브러리에 네이티브 계측을 추가하는 방법을 알아본다.
---

OpenTelemetry는 많은 라이브러리에 [계측 라이브러리](/docs/specs/otel/overview/#instrumentation-libraries)를 제공한다. 보통 라이브러리 훅이나 라이브러리 코드의 몽키 패칭으로 구현한다.

OpenTelemetry로 라이브러리를 네이티브 계측하면 사용자의 옵저버빌리티와 개발 경험이 좋아지고, 라이브러리가 훅을 노출하고 문서화할 필요가 없어진다. 네이티브 계측의 다른 장점은 다음과 같다.

- 사용자 정의 로깅 훅을 공통이고 쓰기 쉬운 OpenTelemetry API로 대체할 수 있어,
  사용자는 OpenTelemetry만 다루면 된다.
- 라이브러리 코드와 애플리케이션 코드의 트레이스, 로그, 메트릭이 상관 지어지고
  일관된다.
- 공통 컨벤션 덕분에 사용자는 같은 기술 안에서, 그리고 라이브러리와 언어를 넘어
  비슷하고 일관된 텔레메트리를 얻는다.
- 잘 문서화된 다양한 OpenTelemetry 확장 지점을 사용해 여러 소비 시나리오에 맞게
  텔레메트리 시그널을 세밀하게 조정(필터링, 처리, 집계)할 수 있다.

![ 네이티브 계측과 계측 라이브러리 비교](../../../../../assets/docs/concepts/instrumentation/native-vs-libraries.svg)

## 시맨틱 컨벤션

[시맨틱 컨벤션](/docs/specs/semconv/general/trace/)은 웹 프레임워크, RPC 클라이언트, 데이터베이스, 메시징 클라이언트, 인프라 등이 생성하는 스팬에 어떤 정보를 담는지에 관한 주된 기준이다. 컨벤션은 계측을 일관되게 만든다. 텔레메트리를 다루는 사용자는 라이브러리별 세부 사항을 배울 필요가 없고, 옵저버빌리티 벤더는 데이터베이스나 메시징 시스템처럼 다양한 기술에 맞는 경험을 만들 수 있다. 라이브러리가 컨벤션을 따르면 사용자의 입력이나 구성 없이 많은 시나리오를 지원할 수 있다.

시맨틱 컨벤션은 계속 발전하며 새 컨벤션이 꾸준히 추가된다. 라이브러리에 맞는 컨벤션이 없다면 [추가하는 것](https://github.com/open-telemetry/semantic-conventions/issues)을 고려한다. 스팬 이름에 특히 주의한다. 의미 있는 이름을 사용하도록 노력하고, 이름을 정의할 때 카디널리티를 고려한다. 또한 사용 중인 시맨틱 컨벤션 버전을 기록하는 데 쓸 수 있는 [`schema_url`](/docs/specs/otel/schemas/#schema-url) 속성을 설정한다.

피드백이 있거나 새 컨벤션을 추가하려면 [Instrumentation Slack](https://cloud-native.slack.com/archives/C01QZFGMLQ7)에 참여하거나 [Specification 리포지터리](https://github.com/open-telemetry/opentelemetry-specification)에 이슈나 풀 리퀘스트를 열어 기여한다.

### 스팬 정의

라이브러리 사용자의 관점에서 라이브러리를 보고, 사용자가 라이브러리의 동작과 활동에 관해 무엇을 알고 싶어 할지 생각한다. 라이브러리 메인테이너는 내부를 알지만, 사용자는 대개 라이브러리의 내부 동작보다 자기 애플리케이션의 기능에 더 관심이 있다. 라이브러리 사용 현황을 분석하는 데 어떤 정보가 도움이 될지 생각한 뒤, 그 데이터를 모델링할 적절한 방법을 생각한다. 고려할 측면은 다음과 같다.

- 스팬과 스팬 계층
- 집계 메트릭의 대안으로서 스팬의 수치 속성
- 스팬 이벤트
- 집계 메트릭

예를 들어 라이브러리가 데이터베이스에 요청한다면, 데이터베이스에 대한 논리적 요청에만 스팬을 만든다. 네트워크를 통한 물리적 요청은 그 기능을 구현하는 라이브러리에서 계측해야 한다. 또한 객체/데이터 직렬화 같은 다른 활동은 별도 스팬보다 스팬 이벤트로 기록하는 것이 좋다.

스팬 속성을 설정할 때는 시맨틱 컨벤션을 따른다.

## 계측하지 않아야 할 때

일부 라이브러리는 네트워크 호출을 감싼 얇은 클라이언트다. 이 경우 OpenTelemetry에 그 기반 RPC 클라이언트의 계측 라이브러리가 있을 가능성이 높다. [레지스트리](/ecosystem/registry/)에서 기존 라이브러리를 찾아본다. 라이브러리가 있다면 래퍼 라이브러리를 계측할 필요가 없을 수 있다.

일반 지침으로, 라이브러리는 자기 수준에서만 계측한다. 다음 경우에 모두 해당하면 계측하지 않는다.

- 라이브러리가 문서화되어 있거나 자명한 API 위의 얇은 프록시다.
- OpenTelemetry에 기반 네트워크 호출에 대한 계측이 있다.
- 텔레메트리를 풍부하게 하려고 라이브러리가 따라야 할 컨벤션이 없다.

확신이 없으면 계측하지 않는다. 계측하지 않기로 했더라도, 내부 RPC 클라이언트 인스턴스에 OpenTelemetry 핸들러를 구성할 방법을 제공하면 여전히 유용할 수 있다. 완전 자동 계측을 지원하지 않는 언어에서는 필수이고 다른 언어에서도 유용하다.

이 문서의 나머지 부분은 애플리케이션에서 무엇을 어떻게 계측할지 안내한다.

## OpenTelemetry API

애플리케이션 계측의 첫 단계는 OpenTelemetry API 패키지를 의존성으로 포함하는 것이다.

OpenTelemetry에는 API와 SDK라는 [두 가지 주요 모듈](/docs/specs/otel/overview/)이 있다. OpenTelemetry API는 추상화와 아무 동작도 하지 않는 구현의 모음이다. 애플리케이션이 OpenTelemetry SDK를 가져오지 않으면 계측은 아무것도 하지 않으며 애플리케이션 성능에 영향을 주지 않는다.

### 라이브러리는 OpenTelemetry API만 사용해야 한다

새 의존성 추가가 걱정된다면, 의존성 충돌을 최소화하는 방법을 정하는 데 도움이 되는 고려 사항은 다음과 같다.

- OpenTelemetry Trace API는 2021년 초에 안정 단계에 도달했다.
  [Semantic Versioning 2.0](/docs/specs/otel/versioning-and-stability/)을 따른다.
- 가장 이른 안정 OpenTelemetry API(1.0.\*)를 사용하고, 새 기능을 써야 하는
  경우가 아니면 업데이트하지 않는다.
- 계측이 안정화되는 동안에는 별도 패키지로 배포해, 사용하지 않는 사용자에게
  문제를 일으키지 않게 하는 것을 고려한다. 자기 리포지터리에 두거나
  [OpenTelemetry에 추가](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0155-external-modules.md#contrib-components)해
  다른 계측 라이브러리와 함께 배포할 수 있다.
- 시맨틱 컨벤션은 [안정적이지만 발전할 수 있다](/docs/specs/otel/versioning-and-stability/#semantic-conventions-stability).
  기능상의 문제를 일으키지는 않지만 가끔 계측을 업데이트해야 할 수 있다.
  프리뷰 플러그인이나 OpenTelemetry contrib 리포지터리에 두면 사용자에게 호환성이
  깨지는 변경 없이 컨벤션을 최신으로 유지하는 데 도움이 된다.

### 트레이서 가져오기

모든 애플리케이션 구성은 Tracer API를 통해 라이브러리에서 숨겨진다. 라이브러리는 의존성 주입과 테스트 용이성을 위해 애플리케이션이 `TracerProvider` 인스턴스를 전달할 수 있게 하거나, [전역 `TracerProvider`](/docs/specs/otel/trace/api/#get-a-tracer)에서 얻을 수 있다. OpenTelemetry 언어 구현은 각 프로그래밍 언어의 관용에 따라 인스턴스 전달과 전역 접근 중 선호하는 방식이 다를 수 있다.

트레이서를 얻을 때는 라이브러리(또는 트레이싱 플러그인) 이름과 버전을 제공한다. 이 정보는 텔레메트리에 표시되어, 사용자가 텔레메트리를 처리하고 필터링하고, 출처를 파악하고, 계측 문제를 디버깅하거나 보고하는 데 도움이 된다.

## 계측 대상

### 공개 API

공개 API는 트레이싱하기 좋은 대상이다. 공개 API 호출에 만든 스팬은 사용자가 텔레메트리를 애플리케이션 코드에 대응시키고, 라이브러리 호출의 지속 시간과 결과를 이해할 수 있게 한다. 트레이싱할 호출은 다음과 같다.

- 내부에서 네트워크 호출을 하는 공개 메서드, 또는 상당한 시간이 걸리고 실패할 수
  있는 로컬 작업(예: I/O).
- 요청이나 메시지를 처리하는 핸들러.

#### 계측 예

다음 예는 Java 애플리케이션을 계측하는 방법을 보여 준다.

```java
private static Tracer tracer =  getTracer(TracerProvider.noop());

public static void setTracerProvider(TracerProvider tracerProvider) {
    tracer = getTracer(tracerProvider);
}

private static Tracer getTracer(TracerProvider tracerProvider) {
    return tracerProvider.getTracer("demo-db-client", "0.1.0-beta1");
}

private Response selectWithTracing(Query query) {
    // 스팬 이름과 속성 지침은 컨벤션을 확인한다
    Span span = tracer.spanBuilder(String.format("SELECT %s.%s", dbName, collectionName))
            .setSpanKind(SpanKind.CLIENT)
            .setAttribute("db.name", dbName)
            ...
            .startSpan();

    // 스팬을 활성화해 로그를 상관 짓고 스팬을 중첩할 수 있게 한다
    try (Scope unused = span.makeCurrent()) {
        Response response = query.runWithRetries();
        if (response.isSuccessful()) {
            span.setStatus(StatusCode.OK);
        }

        if (span.isRecording()) {
           // 응답 코드와 기타 정보를 위한 응답 속성을 채운다
        }
    } catch (Exception e) {
        span.recordException(e);
        span.setStatus(StatusCode.ERROR, e.getClass().getSimpleName());
        throw e;
    } finally {
        span.end();
    }
}
```

컨벤션을 따라 속성을 채운다. 적용할 수 있는 것이 없으면 [일반 컨벤션](/docs/specs/semconv/general/attributes/)을 참고한다.

### 중첩된 네트워크 및 기타 스팬

네트워크 호출은 보통 해당 클라이언트 구현의 OpenTelemetry 자동 계측으로 트레이싱한다.

![Jaeger UI의 중첩된 데이터베이스 및 HTTP 스팬](../../../../../assets/docs/concepts/instrumentation/nested-spans.svg)

OpenTelemetry가 네트워크 클라이언트의 트레이싱을 지원하지 않는 경우, 최선의 방법을 정하는 데 도움이 되는 고려 사항은 다음과 같다.

- 네트워크 호출을 트레이싱하면 사용자의 옵저버빌리티나 사용자를 지원하는 능력이
  좋아지는가?
- 라이브러리가 공개되고 문서화된 RPC API를 감싼 래퍼인가? 문제가 생기면 사용자가
  기반 서비스의 지원을 받아야 하는가?
  - 라이브러리를 계측하고 개별 네트워크 시도를 반드시 트레이싱한다.
- 이 호출을 스팬으로 트레이싱하면 매우 장황해지는가? 또는 성능에 눈에 띄는 영향을
  주는가?
  - 상세 레벨(verbosity)이 있는 로그나 스팬 이벤트를 사용한다. 로그는 부모(공개
    API 호출)와 상관 지을 수 있고, 스팬 이벤트는 공개 API 스팬에 설정해야 한다.
  - 스팬이어야 한다면(고유한 트레이스 컨텍스트를 담아 전파해야 한다면) 구성 옵션
    뒤에 두고 기본적으로 비활성화한다.

OpenTelemetry가 이미 네트워크 호출 트레이싱을 지원한다면 대개 중복할 필요가 없다. 몇 가지 예외가 있을 수 있다.

- 자동 계측이 없는 사용자를 지원하기 위해. 자동 계측은 특정 환경에서 동작하지
  않거나 사용자가 몽키 패칭을 우려할 수 있다.
- 기반 서비스와의 사용자 정의 또는 레거시 상관 및 컨텍스트 전파 프로토콜을
  지원하기 위해.
- 자동 계측이 다루지 않는 라이브러리나 서비스 고유의 필수 정보로 RPC 스팬을
  보강하기 위해.

중복을 피하는 일반적인 해결책은 개발 중이다.

### 이벤트

트레이스는 앱이 내보낼 수 있는 시그널의 한 종류다. 이벤트(또는 로그)와 트레이스는 서로 중복이 아니라 보완 관계다. 일정한 수준의 상세 정보가 필요한 것이 있다면 트레이스보다 로그가 더 나은 선택이다.

앱이 로깅이나 비슷한 모듈을 사용한다면, 로깅 모듈에 이미 OpenTelemetry 통합이 있을 수 있다. [레지스트리](/ecosystem/registry/)에서 확인한다. 통합은 보통 모든 로그에 활성 트레이스 컨텍스트를 기록하므로 사용자가 로그를 상관 지을 수 있다.

언어와 생태계에 공통 로깅 지원이 없다면 [스팬 이벤트](/docs/specs/otel/trace/api/#add-events)로 추가 앱 정보를 공유한다. 속성도 함께 추가하려면 이벤트가 더 편리할 수 있다.

경험칙상 상세한 데이터에는 스팬 대신 이벤트나 로그를 사용한다. 이벤트는 항상 계측이 만든 스팬 인스턴스에 붙인다. 활성 스팬이 무엇을 가리키는지는 제어할 수 없으므로 가능하면 활성 스팬을 사용하지 않는다.

## 컨텍스트 전파

### 컨텍스트 추출

웹 프레임워크나 메시지 컨슈머처럼 업스트림 호출을 받는 라이브러리나 서비스를 개발한다면, 들어오는 요청이나 메시지에서 컨텍스트를 추출한다. OpenTelemetry는 `Propagator` API를 제공한다. 이 API는 특정 전파 표준을 숨기고 와이어에서 트레이스 `Context`를 읽는다. 응답이 하나인 경우 와이어에는 컨텍스트가 하나만 있으며, 이것이 라이브러리가 만드는 새 스팬의 부모가 된다.

스팬을 만든 뒤에는 스팬을 활성화해 새 트레이스 컨텍스트를 애플리케이션 코드(콜백이나 핸들러)에 전달한다. 가능하면 이를 명시적으로 수행한다. 다음 Java 예는 트레이스 컨텍스트를 추가하고 스팬을 활성화하는 방법을 보여 준다. 더 많은 예는 [Java의 컨텍스트 추출](/docs/languages/java/api/#contextpropagators)을 참고한다.

```java
// 컨텍스트를 추출한다
Context extractedContext = propagator.extract(Context.current(), httpExchange, getter);
Span span = tracer.spanBuilder("receive")
            .setSpanKind(SpanKind.SERVER)
            .setParent(extractedContext)
            .startSpan();

// 중첩된 텔레메트리가 상관 지어지도록 스팬을 활성화한다
try (Scope unused = span.makeCurrent()) {
  userCode();
} catch (Exception e) {
  span.recordException(e);
  span.setStatus(StatusCode.ERROR);
  throw e;
} finally {
  span.end();
}
```

메시징 시스템에서는 한 번에 여러 메시지를 받을 수 있다. 받은 메시지는 생성하는 스팬의 링크가 된다. 자세한 내용은 [메시징 컨벤션](/docs/specs/semconv/messaging/messaging-spans/)을 참고한다.

### 컨텍스트 주입

외부로 호출할 때는 보통 다운스트림 서비스로 컨텍스트를 전파해야 한다. 이 경우 나가는 호출을 트레이싱하는 새 스팬을 만들고 `Propagator` API로 메시지에 컨텍스트를 주입한다. 비동기 처리를 위한 메시지를 만들 때처럼 컨텍스트를 주입해야 하는 다른 경우도 있을 수 있다. 다음 Java 예는 컨텍스트를 전파하는 방법을 보여 준다. 더 많은 예는 [Java의 컨텍스트 주입](/docs/languages/java/instrumentation/#context-propagation)을 참고한다.

```java
Span span = tracer.spanBuilder("send")
            .setSpanKind(SpanKind.CLIENT)
            .startSpan();

// 중첩된 텔레메트리가 상관 지어지도록 스팬을 활성화한다
// 네트워크 호출에도 스팬, 로그, 이벤트의 중첩 계층이 있을 수 있다
try (Scope unused = span.makeCurrent()) {
  // 컨텍스트를 주입한다
  propagator.inject(Context.current(), transportLayer, setter);
  send();
} catch (Exception e) {
  span.recordException(e);
  span.setStatus(StatusCode.ERROR);
  throw e;
} finally {
  span.end();
}
```

컨텍스트를 전파할 필요가 없는 예외가 있을 수 있다.

- 다운스트림 서비스가 메타데이터를 지원하지 않거나 알 수 없는 필드를 금지한다.
- 다운스트림 서비스가 상관 프로토콜을 정의하지 않는다. 이후 버전에서 컨텍스트
  전파 지원을 추가하는 것을 고려한다.
- 다운스트림 서비스가 사용자 정의 상관 프로토콜을 지원한다.
  - 사용자 정의 전파자로 최대한 지원한다. 호환되면 OpenTelemetry 트레이스
    컨텍스트를 사용하고, 그렇지 않으면 사용자 정의 상관 ID를 생성해 스팬에
    기록한다.

### 프로세스 내부

- 스팬을 활성 또는 현재 스팬으로 만든다. 그러면 스팬을 로그 및 중첩된 자동 계측과
  상관 지을 수 있다.
- 라이브러리에 컨텍스트 개념이 있다면 활성 스팬과 함께 선택적인 명시적 트레이스
  컨텍스트 전파를 지원한다.
  - 라이브러리가 만든 스팬(트레이스 컨텍스트)을 컨텍스트에 명시적으로 넣고, 접근
    방법을 문서화한다.
  - 사용자가 라이브러리의 컨텍스트에 트레이스 컨텍스트를 전달할 수 있게 한다.
- 라이브러리 내부에서는 트레이스 컨텍스트를 명시적으로 전파한다. 콜백 중에 활성
  스팬이 바뀔 수 있다.
  - 공개 API 표면에서 가능한 한 일찍 사용자의 활성 컨텍스트를 캡처해 스팬의 부모
    컨텍스트로 사용한다.
  - 컨텍스트를 전달하고, 명시적으로 전파한 인스턴스에 속성, 예외, 이벤트를
    기록한다.
  - 스레드를 명시적으로 시작하거나, 백그라운드 처리를 하거나, 언어의 비동기
    컨텍스트 흐름 제약 때문에 깨질 수 있는 다른 작업을 한다면 필수다.

## 추가 고려 사항

### 계측 레지스트리

사용자가 찾을 수 있도록 계측 라이브러리를 [OpenTelemetry 레지스트리](/ecosystem/registry/)에 추가한다.

### 성능

애플리케이션에 SDK가 없으면 OpenTelemetry API는 no-op이며 성능이 매우 좋다. OpenTelemetry SDK를 구성하면 [제한된 리소스를 소비한다](/docs/specs/otel/performance/).

실제 애플리케이션, 특히 대규모 애플리케이션에는 헤드 기반 샘플링이 구성되어 있는 경우가 많다. 샘플링에서 제외된 스팬은 비용이 낮으며, 속성을 채울 때 스팬이 기록 중인지 확인해 불필요한 할당과 비용이 클 수 있는 계산을 피할 수 있다. 다음 Java 예는 샘플링용 속성을 제공하고 스팬 기록 여부를 확인하는 방법을 보여 준다.

```java
// 일부 속성은 샘플링에 중요하므로 생성 시점에 제공해야 한다
Span span = tracer.spanBuilder(String.format("SELECT %s.%s", dbName, collectionName))
        .setSpanKind(SpanKind.CLIENT)
        .setAttribute("db.name", dbName)
        ...
        .startSpan();

// 그 밖의 속성, 특히 계산 비용이 큰 속성은
// 스팬이 기록 중일 때 추가해야 한다
if (span.isRecording()) {
    span.setAttribute("db.statement", sanitize(query.statement()))
}
```

### 오류 처리

OpenTelemetry API는 잘못된 인자에 실패하지 않고, 예외를 던지지 않으며, 예외를 삼킨다. 즉, [런타임에 관대하다](/docs/specs/otel/error-handling/#basic-error-handling-principles). 그래서 계측 문제가 애플리케이션 로직에 영향을 주지 않는다. OpenTelemetry가 런타임에 숨기는 문제를 발견하려면 계측을 테스트한다.

### 테스트

OpenTelemetry에는 다양한 자동 계측이 있으므로, 계측이 들어오는 요청, 나가는 요청, 로그 등 다른 텔레메트리와 어떻게 상호 작용하는지 시험한다. 인기 있는 프레임워크와 라이브러리를 사용하고 모든 트레이싱을 활성화한 일반적인 애플리케이션으로 계측을 시험한다. 비슷한 라이브러리가 어떻게 표시되는지도 확인한다.

단위 테스트에는 인메모리 익스포터나 언어의 OpenTelemetry SDK가 제공하는 동등한 테스트 유틸리티를 우선 사용한다. 인메모리 익스포터는 프로세스 안에서 텔레메트리를 수집하므로, 외부 백엔드를 실행하지 않고도 테스트에서 내보낸 스팬, 메트릭, 로그를 검사할 수 있다. SDK에서 제공하지 않으면 목(mock)이나 가짜(fake) 익스포터 또는 프로세서를 사용한다.

다음 Java 예는 `opentelemetry-sdk-testing` 아티팩트의 [`InMemorySpanExporter`](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-testing/latest/io/opentelemetry/sdk/testing/exporter/InMemorySpanExporter.html)를 사용한다.

```java
@Test
public void checkInstrumentation() {
  InMemorySpanExporter exporter = InMemorySpanExporter.create();

  Tracer tracer = OpenTelemetrySdk.builder()
           .setTracerProvider(SdkTracerProvider.builder()
              .addSpanProcessor(SimpleSpanProcessor.create(exporter)).build()).build()
           .getTracer("test");
  // run test ...

  validateSpans(exporter.getFinishedSpanItems());
}
```
