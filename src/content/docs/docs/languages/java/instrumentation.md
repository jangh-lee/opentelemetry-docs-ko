---
title: 계측 생태계
description: OpenTelemetry Java의 계측 생태계
---

계측은 [API](/docs/languages/java/api/)를 사용해 텔레메트리를 기록한다. [SDK](/docs/languages/java/sdk/)는 API의 내장 참조 구현이며, 계측의 API 호출이 생성한 텔레메트리를 처리하고 내보내도록 [구성한다](/docs/languages/java/configuration/). 이 페이지에서는 최종 사용자를 위한 자료와 계측 전반에 걸친 주제를 포함해 OpenTelemetry Java의 OpenTelemetry 생태계를 설명한다.

- [계측 분류](#instrumentation-categories): 서로 다른 유스케이스와 설치 방식을 다룬다.
- [컨텍스트 전파](#context-propagation): 트레이스, 메트릭, 로그 사이의 상관관계를 제공해 시그널이 서로 보완하게 한다.
- [시맨틱 컨벤션](#semantic-conventions): 표준 작업의 텔레메트리를 생성하는 방법을 정의한다.
- [로그 계측](#log-instrumentation): 기존 Java 로깅 프레임워크의 로그를 OpenTelemetry로 가져오는 데 사용한다.
- [JMX 메트릭](/docs/languages/java/jmx/): JMX MBean으로 JVM과 애플리케이션 메트릭을 모니터링한다.

:::note
[계측 분류](#instrumentation-categories)에는 애플리케이션을 계측하는 여러 방법이 나열되어 있지만, 먼저 [Java 에이전트](#zero-code-java-agent)로 시작하기를 권장한다. Java 에이전트는 설치 과정이 간단하며, 대규모 라이브러리 모음에서 필요한 계측을 자동으로 감지해 설치한다.
:::

<a id="instrumentation-categories"></a>

## 계측 분류

계측에는 여러 분류가 있다.

- [제로 코드: Java 에이전트](#zero-code-java-agent)는 애플리케이션 바이트코드를 동적으로 조작하는 제로 코드 계측 <strong>[1]</strong>의 한 형태이다.
- [제로 코드: Spring Boot 스타터](#zero-code-spring-boot-starter)는 spring autoconfigure를 활용해 [라이브러리 계측](#library-instrumentation)을 설치하는 제로 코드 계측 <strong>[1]</strong>의 한 형태이다.
- [라이브러리 계측](#library-instrumentation)은 라이브러리를 감싸거나 확장 지점을 사용해 계측하며, 사용자가 설치하거나 라이브러리 사용 방식을 조정해야 한다.
- [네이티브 계측](#native-instrumentation)은 라이브러리와 프레임워크에 직접 내장된다.
- [수동 계측](#manual-instrumentation)은 애플리케이션 작성자가 직접 작성하며, 보통 애플리케이션 도메인에 특화된다.
- [심(shim)](#shims)은 한 옵저버빌리티 라이브러리의 데이터를 다른 라이브러리로 잇는다. 보통 어떤 라이브러리<em>에서</em> OpenTelemetry로 잇는다.

**[1]**: 제로 코드 계측은 감지한 라이브러리와 프레임워크에 따라 자동으로 설치된다.

[opentelemetry-java-instrumentation](https://github.com/open-telemetry/opentelemetry-java-instrumentation) 프로젝트에는 Java 에이전트, Spring Boot 스타터, 라이브러리 계측의 소스 코드가 있다.

<a id="zero-code-java-agent"></a>

### 제로 코드: Java 에이전트

Java 에이전트는 애플리케이션 바이트코드를 동적으로 조작하는 제로 코드 [자동 계측](/docs/specs/otel/glossary/#automatic-instrumentation)의 한 형태이다.

Java 에이전트가 계측하는 라이브러리 목록은 [지원 라이브러리](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/docs/supported-libraries.md)의 "Auto-instrumented versions" 열을 참고한다.

자세한 내용은 [Java 에이전트](/docs/zero-code/java/agent/)를 참고한다.

<a id="zero-code-spring-boot-starter"></a>

### 제로 코드: Spring Boot 스타터

Spring Boot 스타터는 spring autoconfigure를 활용해 [라이브러리 계측](#library-instrumentation)을 설치하는 제로 코드 [자동 계측](/docs/specs/otel/glossary/#automatic-instrumentation)의 한 형태이다.

자세한 내용은 [Spring Boot 스타터](/docs/zero-code/java/spring-boot-starter/)를 참고한다.

<a id="library-instrumentation"></a>

### 라이브러리 계측

[라이브러리 계측](/docs/specs/otel/glossary/#instrumentation-library)은 라이브러리를 감싸거나 확장 지점을 사용해 계측하며, 사용자가 설치하거나 라이브러리 사용 방식을 조정해야 한다.

계측 라이브러리 목록은 [지원 라이브러리](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/docs/supported-libraries.md)의 "Standalone Library Instrumentation" 열을 참고한다.

<a id="native-instrumentation"></a>

### 네이티브 계측

[네이티브 계측](/docs/specs/otel/glossary/#natively-instrumented)은 라이브러리나 프레임워크에 직접 내장된다. OpenTelemetry는 라이브러리 작성자가 [API](/docs/languages/java/api/)를 사용해 네이티브 계측을 추가하도록 권장한다. 장기적으로는 네이티브 계측이 표준이 되기를 바라며, [opentelemetry-java-instrumentation](https://github.com/open-telemetry/opentelemetry-java-instrumentation)에서 OpenTelemetry가 관리하는 계측은 그 공백을 메우는 임시 수단으로 본다.

네이티브 계측은 OpenTelemetry Java 에이전트와 다음과 같이 상호작용해야 한다. 시작할 때 Java 에이전트는 [OpenTelemetry](/docs/languages/java/api/#opentelemetry) 인스턴스를 초기화하고 [제로 코드](#zero-code-java-agent) 계측을 설치한다. 네이티브 계측을 추가하는 라이브러리는 사용할 `OpenTelemetry` 인스턴스를 사용자가 지정할 수 있게 해야 하되, Java 에이전트가 초기화한 인스턴스가 있으면 자동으로 사용해야 한다. 구현 방법은 [GlobalOpenTelemetry](/docs/languages/java/api/#globalopentelemetry)를 참고한다.

- [Elasticsearch Java API Client](https://www.elastic.co/docs/reference/elasticsearch/clients/java/setup/opentelemetry)
- [Quarkus](https://quarkus.io/guides/opentelemetry)

:::note[도움을 기다립니다]
OpenTelemetry를 네이티브로 통합한 Java 라이브러리를 알고 있다면 [알려 주기 바란다](https://github.com/open-telemetry/opentelemetry.io/issues/new/choose).
:::

<a id="manual-instrumentation"></a>

### 수동 계측

[수동 계측](/docs/specs/otel/glossary/#manual-instrumentation)은 애플리케이션 작성자가 직접 작성하며, 보통 애플리케이션 도메인에 특화된다.

수동 계측은 OpenTelemetry Java 에이전트와 다음과 같이 상호작용해야 한다. 시작할 때 Java 에이전트는 [OpenTelemetry](/docs/languages/java/api/#opentelemetry) 인스턴스를 초기화하고, 애플리케이션의 수동 계측이 `GlobalOpenTelemetry`로 접근할 수 있게 한다. 그러나 애플리케이션 소유자가 Java 에이전트가 항상 설치되어 있다고 기대할 수는 없다. 예를 들어 로컬 개발 환경이나 테스트 환경에는 Java 에이전트가 설치되어 있지 않을 수 있고, 디버깅 때문에 Java 에이전트를 제거하는 특수한 경우도 있다. 수동 계측은 Java 에이전트가 초기화한 [OpenTelemetry](/docs/languages/java/api/#opentelemetry) 인스턴스가 있으면 그것을 사용해야 하며, Java 에이전트가 없으면 이를 감지해 대체 `OpenTelemetry` 인스턴스를 구성할 수 있어야 한다. 구현 방법은 [GlobalOpenTelemetry](/docs/languages/java/api/#globalopentelemetry)를 참고한다.

<a id="shims"></a>

### 심

심은 한 옵저버빌리티 라이브러리의 데이터를 다른 라이브러리로 잇는 계측이다. 보통 어떤 라이브러리<em>에서</em> OpenTelemetry로 잇는다.

OpenTelemetry Java 생태계에서 관리하는 심은 다음과 같다.

| 설명 | 문서 | 시그널 | 아티팩트 |
| --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Bridge [OpenTracing](https://opentracing.io/) into OpenTelemetry                                                      | [README](https://github.com/open-telemetry/opentelemetry-java/tree/main/opentracing-shim)                                                                                               | Traces          | `io.opentelemetry:opentelemetry-opentracing-shim:1.69.1`                                                       |
| Bridge [Opencensus](https://opencensus.io/) into OpenTelemetry                                                        | [README](https://github.com/open-telemetry/opentelemetry-java/tree/main/opencensus-shim)                                                                                                | Traces, Metrics | `io.opentelemetry:opentelemetry-opencensus-shim:1.69.1-alpha`                                                  |
| Bridge [Micrometer](https://micrometer.io/) into OpenTelemetry                                                        | [README](https://github.com/open-telemetry/opentelemetry-java-instrumentation/tree/main/instrumentation/micrometer/micrometer-1.5/library)                                              | Metrics         | `io.opentelemetry.instrumentation:opentelemetry-micrometer-1.5:2.34.0-alpha`                        |
| [JMX](https://docs.oracle.com/javase/7/docs/technotes/guides/management/agent.html)를 OpenTelemetry로 잇는다 | [README](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/instrumentation/jmx-metrics/README.md), [JMX 메트릭 가이드](/docs/languages/java/jmx/) | 메트릭 | `io.opentelemetry.instrumentation:opentelemetry-jmx-metrics:2.34.0-alpha` |
| Bridge OpenTelemetry into [Prometheus Java SimpleClient](https://github.com/prometheus/client_java/tree/simpleclient) | [README](https://github.com/open-telemetry/opentelemetry-java-contrib/tree/main/prometheus-client-bridge)                                                                               | Metrics         | `io.opentelemetry.contrib:opentelemetry-prometheus-client-bridge:1.63.0-alpha`                              |
| Bridge OpenTelemetry into [Prometheus Java PrometheusRegistry](https://github.com/prometheus/client_java)             | [PrometheusMetricReader Javadoc](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-exporter-prometheus/latest/io/opentelemetry/exporter/prometheus/PrometheusMetricReader.html) | Metrics         | `io.opentelemetry:opentelemetry-exporter-prometheus:1.69.1-alpha`                                              |
| Bridge OpenTelemetry into [Micrometer](https://micrometer.io/)                                                        | [README](https://github.com/open-telemetry/opentelemetry-java-contrib/tree/main/micrometer-meter-provider)                                                                              | Metrics         | `io.opentelemetry.contrib:opentelemetry-micrometer-meter-provider:1.63.0-alpha`                             |
| Bridge [Log4j](https://logging.apache.org/log4j/2.x/index.html) into OpenTelemetry                                    | [README](https://github.com/open-telemetry/opentelemetry-java-instrumentation/tree/main/instrumentation/log4j/log4j-appender-2.17/library)                                              | Logs            | `io.opentelemetry.instrumentation:opentelemetry-log4j-appender-2.17:2.34.0-alpha`                   |
| Bridge [Logback](https://logback.qos.ch/) into OpenTelemetry                                                          | [README](https://github.com/open-telemetry/opentelemetry-java-instrumentation/tree/main/instrumentation/logback/logback-appender-1.0/library)                                           | Logs            | `io.opentelemetry.instrumentation:opentelemetry-logback-appender-1.0:2.34.0-alpha`                  |
| OpenTelemetry 컨텍스트를 [Log4j](https://logging.apache.org/log4j/2.x/index.html)로 잇는다 | [README](https://github.com/open-telemetry/opentelemetry-java-instrumentation/tree/main/instrumentation/log4j/log4j-context-data/log4j-context-data-2.17/library-autoconfigure) | 컨텍스트 | `io.opentelemetry.instrumentation:opentelemetry-log4j-context-data-2.17-autoconfigure:2.34.0-alpha` |
| OpenTelemetry 컨텍스트를 [Logback](https://logback.qos.ch/)으로 잇는다 | [README](https://github.com/open-telemetry/opentelemetry-java-instrumentation/tree/main/instrumentation/logback/logback-mdc-1.0/library) | 컨텍스트 | `io.opentelemetry.instrumentation:opentelemetry-logback-mdc-1.0:2.34.0-alpha` |

<a id="context-propagation"></a>

## 컨텍스트 전파

OpenTelemetry API는 서로 보완하도록 설계되어 전체가 부분의 합보다 크다. 각 시그널에는 고유한 강점이 있으며, 함께 모여 설득력 있는 옵저버빌리티를 이룬다.

중요한 점은 여러 시그널의 데이터가 트레이스 컨텍스트로 서로 연결된다는 것이다.

- 스팬은 부모 스팬과 링크로 다른 스팬과 연결되며, 각각 관련 스팬의 트레이스 컨텍스트를 기록한다.
- 메트릭은 특정 측정값의 트레이스 컨텍스트를 기록하는 [이그젬플러(exemplar)](/docs/specs/otel/metrics/data-model/#exemplars)로 스팬과 연결된다.
- 로그는 로그 레코드에 트레이스 컨텍스트를 기록해 스팬과 연결된다.

이 상관관계가 동작하려면 트레이스 컨텍스트를 애플리케이션 전체(함수 호출과 스레드 간)와 애플리케이션 경계 너머로 전파해야 한다. [context API](/docs/languages/java/api/#context-api)가 이를 돕는다. 계측은 컨텍스트를 인식하는 방식으로 작성해야 한다.

- 애플리케이션의 진입점이 되는 라이브러리(즉, HTTP 서버, 메시지 컨슈머 등)는 들어오는 메시지에서 [컨텍스트를 추출](/docs/languages/java/api/#contextpropagators)해야 한다.
- 애플리케이션의 진출점이 되는 라이브러리(즉, HTTP 클라이언트, 메시지 프로듀서 등)는 나가는 메시지에 [컨텍스트를 주입](/docs/languages/java/api/#contextpropagators)해야 한다.
- 라이브러리는 [Context](/docs/languages/java/api/#context)를 호출 스택과 모든 스레드에 걸쳐 암묵적 또는 명시적으로 전달해야 한다.

<a id="semantic-conventions"></a>

## 시맨틱 컨벤션

[시맨틱 컨벤션](/docs/specs/semconv/)은 표준 작업의 텔레메트리를 생성하는 방법을 정의한다. 시맨틱 컨벤션은 특히 스팬 이름, 스팬 종류, 메트릭 측정 도구, 메트릭 단위, 메트릭 타입, 속성의 키·값·요구 수준을 명시한다.

계측을 작성할 때는 시맨틱 컨벤션을 참고하고, 해당 도메인에 적용되는 컨벤션을 따른다.

OpenTelemetry Java는 시맨틱 컨벤션 준수를 돕기 위해 속성 키와 값의 생성 상수를 포함한 [아티팩트를 게시한다](/docs/languages/java/api/#semantic-attributes).

<a id="log-instrumentation"></a>

## 로그 계측

[LoggerProvider](/docs/languages/java/api/#loggerprovider) / [Logger](/docs/languages/java/api/#logger) API는 대응하는 [트레이스](/docs/languages/java/api/#tracerprovider), [메트릭](/docs/languages/java/api/#meterprovider) API와 구조가 비슷하지만 용도가 다르다. 현재 `LoggerProvider` / `Logger`와 관련 클래스는 [Log Bridge API](/docs/specs/otel/logs/api/)를 나타낸다. 이 API는 다른 로그 API나 프레임워크로 기록한 로그를 OpenTelemetry로 잇는 로그 어펜더를 작성하기 위한 것이다. Log4j / SLF4J / Logback 등을 대체하는 최종 사용자용 API가 아니다.

OpenTelemetry에서 로그 계측을 사용하는 일반적인 작업 흐름은 두 가지이며, 애플리케이션 요구 사항에 따라 선택한다.

<a id="direct-to-collector"></a>

### 컬렉터로 직접 전송

컬렉터 직접 전송 방식에서는 애플리케이션이 네트워크 프로토콜(예: OTLP)로 로그를 컬렉터에 직접 보낸다. 추가 로그 전달 컴포넌트가 필요 없어 구성이 간단하며, 애플리케이션이 [로그 데이터 모델](/docs/specs/otel/logs/data-model/)을 따르는 구조화 로그를 쉽게 생성할 수 있다. 다만 애플리케이션이 로그를 큐에 담아 네트워크 위치로 내보내는 오버헤드가 모든 애플리케이션에 적합하지는 않을 수 있다.

이 워크플로를 사용하려면 다음과 같이 한다.

- 적절한 로그 어펜더를 설치한다. **[1]**
- 로그 레코드를 원하는 대상([컬렉터](https://github.com/open-telemetry/opentelemetry-collector) 등)으로 내보내도록 OpenTelemetry [Log SDK](/docs/languages/java/sdk/#sdkloggerprovider)를 구성한다.

**[1]**: 로그 어펜더는 로그 프레임워크의 로그를 OpenTelemetry 로그 SDK로 잇는 [심](#shims)의 한 종류이다. "Bridge Log4j into OpenTelemetry", "Bridge Logback into OpenTelemetry" 항목을 참고한다. 다양한 시나리오의 예시는 [Log Appender 예제](https://github.com/open-telemetry/opentelemetry-java-docs/tree/main/log-appender)를 참고한다.

### 파일 또는 stdout을 통한 전달

파일 또는 stdout 방식에서는 로그를 파일이나 표준 출력에 쓴다. 다른 컴포넌트(예: FluentBit)가 로그를 읽거나 tail하고, 더 구조화된 형식으로 파싱해 컬렉터 같은 대상으로 전달한다. 애플리케이션 요구 사항상 [컬렉터 직접 전송](#direct-to-collector)의 추가 오버헤드를 허용할 수 없을 때는 이 방식이 더 나을 수 있다. 하지만 하위 단계에서 필요한 모든 로그 필드를 로그에 인코딩해야 하고, 로그를 읽는 컴포넌트가 데이터를 [로그 데이터 모델](/docs/specs/otel/logs/data-model/)로 파싱해야 한다. 로그 전달 컴포넌트의 설치와 구성은 이 문서의 범위를 벗어난다.

OpenTelemetry 컨텍스트를 로그 프레임워크로 잇는 [심](#shims)을 설치하면 로그와 트레이스를 연관 지을 수 있다. "Bridge OpenTelemetry context into Log4j", "Bridge OpenTelemetry context into Logback" 항목을 참고한다.

:::note
stdout을 사용하는 로그 계측의 종단 간 예제는 [Java examples 리포지터리](https://github.com/open-telemetry/opentelemetry-java-examples/blob/main/logging-k8s-stdout-otlp-json/README.md)에 있다.
:::
