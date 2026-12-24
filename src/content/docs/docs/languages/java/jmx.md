---
title: JMX 메트릭
description: OpenTelemetry로 JMX MBean에서 메트릭을 수집한다
---

이 페이지에서는 [JMX](https://docs.oracle.com/javase/8/docs/technotes/guides/management/agent.html)(Java Management Extensions) MBean에서 메트릭을 수집해 OpenTelemetry로 내보내는 방법을 설명한다.

## 개요

JMX(Java Management Extensions)는 JMX MBean(Managed Bean)으로 애플리케이션을 관리하고 모니터링하는 도구를 제공하는 Java 기술이다. MBean은 외부에서 관찰할 수 있는 관리 속성과 작업을 노출한다.

OpenTelemetry JMX Metric Insight 모듈을 사용하면 JMX 메트릭을 OpenTelemetry로 이어 다음 작업을 할 수 있다.

- JVM 메트릭(메모리, 가비지 컬렉션, 스레드 등)을 모니터링한다
- 애플리케이션 전용 MBean에서 메트릭을 수집한다
- JMX 데이터를 다른 OpenTelemetry 텔레메트리 시그널과 함께 내보낸다
- 널리 쓰는 대상 시스템(Tomcat, Jetty, WebLogic, Wildfly 등)의 사전 정의 메트릭 매핑을 사용한다

## 설치

### Java 에이전트 사용

JMX 메트릭을 수집하는 가장 쉬운 방법은 JMX 메트릭 익스텐션이 있는 OpenTelemetry Java 에이전트를 사용하는 것이다.

1. OpenTelemetry Java 에이전트를 내려받는다(아직 설치하지 않았다면).

   ```sh
   curl -L -O https://github.com/open-telemetry/opentelemetry-java-instrumentation/releases/latest/download/opentelemetry-javaagent.jar
   ```

2. 에이전트와 함께 애플리케이션을 실행하고 JMX 메트릭을 활성화한다.

   ```sh
   java -javaagent:opentelemetry-javaagent.jar \
     -Dotel.jmx.metrics.experimental.included=tomcat.* \
     -Dotel.jmx.config=/path/to/custom-metrics.yaml \
     -jar myapp.jar
   ```

번들로 제공되는 안정 JMX 메트릭은 기본적으로 활성화된다(`runtime-telemetry` 모듈이 수집하는 JMX 기반 `jvm` 정의는 제외). 다음 구성 옵션 중 하나 또는 둘 다를 설정해 JMX 메트릭 수집을 사용자 정의할 수 있다.

- `otel.jmx.metrics.experimental.included`: 메트릭 이름 패턴으로 안정화되지 않은 사전 정의 메트릭을 선택해 활성화한다
- `otel.jmx.config`: 사용자 정의 JMX 규칙의 경로를 지정한다

Java 에이전트를 사용하면 JVM 런타임 메트릭(cpu, memory 등)은 `runtime-telemetry` 모듈이 수집하며, 별도 구성 없이 기본적으로 활성화된다.

## 구성

JMX 메트릭은 두 가지 방법으로 수집할 수 있다.

- Java 에이전트의 내부 JMX 인터페이스를 사용해 **JVM 내부에서** 수집
- JMX Scraper의 원격 JMX 인터페이스를 사용해 **JVM 외부에서** 수집

### Java 에이전트 구성

OpenTelemetry Java 에이전트를 사용할 때는 다음 속성으로 JMX 메트릭을 구성한다.

| 시스템 속성 | 환경 변수 | 설명 | 기본값 |
| ---------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------ | ------- |
| `otel.instrumentation.jmx.enabled` | `OTEL_INSTRUMENTATION_JMX_ENABLED` | JMX 메트릭 수집을 활성화한다 | `true` |
| `otel.jmx.metrics.experimental.included` | `OTEL_JMX_METRICS_EXPERIMENTAL_INCLUDED` | 내보낼 안정화되지 않은 번들 메트릭의 glob 패턴(쉼표 구분) | 없음 |
| `otel.jmx.metrics.included` | `OTEL_JMX_METRICS_INCLUDED` | 수집할 메트릭 이름의 glob 패턴(쉼표 구분) | 전체 |
| `otel.jmx.metrics.excluded` | `OTEL_JMX_METRICS_EXCLUDED` | 수집하지 않을 메트릭 이름의 glob 패턴(쉼표 구분) | 없음 |
| `otel.jmx.config` | `OTEL_JMX_CONFIG` | 메트릭 매핑용 사용자 정의 YAML 경로 | 없음 |

### JMX Scraper 구성

독립형 JMX Scraper로 원격 JVM의 메트릭을 수집할 때는 다음 속성으로 구성한다.

| 시스템 속성 | 환경 변수 | 설명 | 기본값 |
| ------------------------ | ------------------------ | ----------------------------------------------------- | ---------- |
| `otel.jmx.service.url` | `OTEL_JMX_SERVICE_URL` | 원격 JVM 접속용 JMX 서비스 URL | (필수) |
| `otel.jmx.target.system` | `OTEL_JMX_TARGET_SYSTEM` | 사용할 사전 정의 메트릭 세트 목록(쉼표 구분) | 없음 |
| `otel.jmx.config` | `OTEL_JMX_CONFIG` | 메트릭 매핑용 사용자 정의 YAML 경로 | 없음 |

`otel.jmx.target.system`과 `otel.jmx.config` 중 적어도 하나를 설정한다.

전체 구성 레퍼런스는 [JMX Scraper 문서](https://github.com/open-telemetry/opentelemetry-java-contrib/tree/main/jmx-scraper#configuration-reference)를 참고한다.

원격 JVM이 원격 JMX 연결을 받아들이도록 구성해야 한다. 먼저 `jconsole`이나 `visualvm` 도구로 접속되는지 확인해 구성과 선택적 인증이 예상대로 동작하는지 점검하기를 권장한다.

### 사전 정의 대상 시스템

OpenTelemetry는 널리 쓰는 Java 프레임워크와 애플리케이션 서버를 위한 사전 정의 메트릭 매핑을 제공한다. Java 에이전트와 JMX Scraper는 선택 방식이 다르다.

- **Java 에이전트:** `runtime-telemetry`가 담당하는 JMX 기반 `jvm` 정의를 제외하고, 번들로 제공되는 안정 JMX 메트릭은 기본적으로 활성화된다. 안정화되지 않은 번들 메트릭을 사용하려면 `otel.jmx.metrics.experimental.included`에 메트릭 이름 패턴을 쉼표로 구분해 설정한다.
- **JMX Scraper:** 사전 정의 메트릭은 기본적으로 활성화되지 않는다. 활성화하려면 `otel.jmx.target.system`에 대상 시스템을 쉼표로 구분해 설정한다. 스크레이퍼는 Java 에이전트의 메트릭 이름 필터를 지원하지 않는다.

**예시 - Tomcat 모니터링(Java 에이전트):**

```sh
java -javaagent:opentelemetry-javaagent.jar \
  -Dotel.jmx.metrics.experimental.included=tomcat.* \
  -jar myapp.jar
```

사용할 수 있는 대상 시스템의 전체 목록은 다음을 참고한다.

- [Java 에이전트 사전 정의 대상 시스템](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/instrumentation/jmx-metrics/README.md#predefined-metrics)
- [JMX Scraper 사전 정의 대상 시스템](https://github.com/open-telemetry/opentelemetry-java-contrib/tree/main/jmx-scraper#configuration-reference)

### 원격 JMX 연결

원격 JVM에서 메트릭을 수집하려면 JMX Scraper를 사용해야 한다. 여기에는 별개의 두 JVM이 관여한다.

1. **대상 JVM** - 모니터링할 애플리케이션
2. **스크레이퍼 JVM** - JMX 메트릭 스크레이퍼

#### 1단계: 대상 JVM 구성

먼저 JMX 원격을 활성화해 대상 애플리케이션을 시작한다.

```sh
java -Dcom.sun.management.jmxremote \
  -Dcom.sun.management.jmxremote.port=9999 \
  -Dcom.sun.management.jmxremote.authenticate=false \
  -Dcom.sun.management.jmxremote.ssl=false \
  -jar myapp.jar
```

:::caution[위 예시는 단순화를 위해 인증과 SSL을 비활성화한다.]
운영 환경에서는 JMX 연결에 항상 인증과 SSL을 활성화한다.
:::

#### 2단계: JMX Scraper 실행

[OpenTelemetry Java Contrib 릴리스](https://github.com/open-telemetry/opentelemetry-java-contrib/releases) 페이지에서 JMX Scraper를 내려받는다(`opentelemetry-jmx-scraper-<version>-all.jar`를 찾는다).

그런 다음 대상 JVM을 지정해 스크레이퍼를 실행한다.

```sh
java -Dotel.jmx.service.url=service:jmx:rmi:///jndi/rmi://tomcat.example.com:9999/jmxrmi \
  -Dotel.jmx.target.system=tomcat \
  -jar opentelemetry-jmx-scraper.jar
```

스크레이퍼는 Java 에이전트와 공통 JMX 속성(`otel.jmx.config`, 수집 간격 등)을 공유하며, 사전 정의 메트릭 세트는 `otel.jmx.target.system`으로 선택한다.

자세한 내용은 [JMX Scraper 문서](https://github.com/open-telemetry/opentelemetry-java-contrib/tree/main/jmx-scraper)를 참고한다.

:::note[사용 중단(deprecated)된 JMX Metric Gatherer에서 이전한다면 다음을 참고한다]
[마이그레이션 가이드](https://github.com/open-telemetry/opentelemetry-java-contrib/tree/main/jmx-scraper#migration-from-jmx-gatherer).
:::

## 사용자 정의 메트릭 매핑

애플리케이션 전용 MBean이나 별도의 모니터링 요구 사항이 있으면 YAML 구성 파일로 사용자 정의 메트릭 매핑을 만들 수 있다.

### 사용자 정의 YAML 구성 만들기

JMX 속성을 OpenTelemetry 메트릭으로 매핑하는 방법을 정의한 YAML 파일을 생성한다.

**예시 - `custom-jmx-metrics.yaml`:**

```yaml
rules:
  - bean: com.myapp:type=CustomMetrics
    mapping:
      RequestCount:
        metric: myapp.requests.count
        type: counter
        description: Total request count
        unit: '1'
      ResponseTime:
        metric: myapp.response.time
        type: gauge
        description: Average response time
        unit: ms
      ActiveSessions:
        metric: myapp.sessions.active
        type: updowncounter
        description: Active sessions
        unit: '1'
```

애플리케이션에서 이 파일을 사용한다.

```sh
java -javaagent:opentelemetry-javaagent.jar \
  -Dotel.jmx.config=/path/to/custom-jmx-metrics.yaml \
  -jar myapp.jar
```

YAML 문법 전체 레퍼런스는 [JMX Metrics 구성 문서](https://github.com/open-telemetry/opentelemetry-java-instrumentation/tree/main/instrumentation/jmx-metrics)를 참고한다.

## 검증

JMX 메트릭이 수집되는지 확인하려면 다음과 같이 한다.

1. **로그 확인** - JMX 메트릭 수집이 시작되었다는 메시지를 찾는다
2. **로깅 익스포터 사용** - 로깅 익스포터를 구성해 백엔드 없이 콘솔에서 메트릭을 확인한다
3. **메트릭 백엔드 사용** - OTLP 익스포터를 구성하고 옵저버빌리티 플랫폼에서 메트릭을 확인한다
4. **JConsole 사용** - JConsole로 애플리케이션에 접속해 MBean에 접근할 수 있는지 확인한다

**로깅 익스포터 예시(Java 에이전트):**

```sh
java -javaagent:opentelemetry-javaagent.jar \
  -Dotel.metrics.exporter=logging \
  -jar myapp.jar
```

**OTLP 익스포터 예시(Java 에이전트):**

```sh
java -javaagent:opentelemetry-javaagent.jar \
  -Dotel.metrics.exporter=otlp \
  -Dotel.exporter.otlp.endpoint=http://localhost:4318 \
  -jar myapp.jar
```

**OTLP 익스포터 예시(JMX Scraper):**

```sh
java -Dotel.jmx.service.url=service:jmx:rmi:///jndi/rmi://myapp.example.com:9999/jmxrmi \
  -Dotel.jmx.target.system=tomcat \
  -Dotel.metrics.exporter=otlp \
  -Dotel.exporter.otlp.endpoint=http://localhost:4318 \
  -jar opentelemetry-jmx-scraper.jar
```

## 추가 자료

- [JMX Scraper 문서](https://github.com/open-telemetry/opentelemetry-java-contrib/tree/main/jmx-scraper) - 전체 구성 레퍼런스와 예제
- [JMX Scraper 마이그레이션 가이드](https://github.com/open-telemetry/opentelemetry-java-contrib/tree/main/jmx-scraper#migration-from-jmx-gatherer) - 사용 중단(deprecated)된 JMX Metric Gatherer에서 이전하기
- [JMX 메트릭(Java 에이전트)](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/instrumentation/jmx-metrics/README.md) - Java 에이전트 JMX 메트릭 문서
- [사전 정의 대상 시스템](https://github.com/open-telemetry/opentelemetry-java-contrib/tree/main/jmx-scraper#configuration-reference) - 널리 쓰는 프레임워크의 내장 메트릭 세트
- [Java 에이전트 문서](/docs/zero-code/java/agent/) - Java 에이전트 일반 구성
- [구성 가이드](/docs/languages/java/configuration/) - OpenTelemetry SDK 구성 옵션

## 관련 주제

- [계측 생태계](/docs/languages/java/instrumentation/) - 다른 계측 옵션
- [심](/docs/languages/java/instrumentation/#shims) - 다른 옵저버빌리티 라이브러리 잇기
- [Metrics API](/docs/languages/java/api/#meterprovider) - 사용자 정의 메트릭 만들기
