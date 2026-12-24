---
title: Fraud Detection 서비스
sidebar:
  label: Fraud Detection
---

이 서비스는 들어오는 주문을 분석해 악의적인 고객을 탐지한다. 실제로는 모의(mock) 동작이다. 서비스는 Kafka에서 주문을 소비하고, 주문의 비즈니스 메트릭을 기록하며, 소비한 레코드마다 로그를 남긴다.

[Fraud Detection 서비스 소스](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/fraud-detection/)

## 자동 계측

이 서비스는 OpenTelemetry Java 에이전트를 사용해 Kafka, Log4j 같은 라이브러리를 자동 계측하고 OpenTelemetry SDK를 구성한다. 에이전트는 `-javaagent` 커맨드라인 인자로 프로세스에 전달되며, 이 인자는 `Dockerfile`의 `JAVA_TOOL_OPTIONS` 환경 변수로 추가한다. JVM은 서비스의 shadow JAR를 시작할 때 이를 읽는다.

```dockerfile
ENV JAVA_TOOL_OPTIONS="-javaagent:/usr/src/app/opentelemetry-javaagent.jar -Xmx180m"
```

## Kafka 연결

서비스는 `KAFKA_ADDR`에 설정한 Kafka 브로커에서 `KAFKA_TOPIC`에 설정한 토픽(기본값 `orders`)의 주문을 소비하며, 이 브로커 주소는 필수다. 다음 선택적 환경 변수는 TLS와 SASL 인증이 필요한 Kafka 클러스터에 맞춰 이를 구성한다.

- `KAFKA_SECURITY_PROTOCOL`: `PLAINTEXT`(설정하지 않으면 기본값), `SSL`, `SASL_PLAINTEXT`, `SASL_SSL` 중 하나.
- `KAFKA_SASL_MECHANISM`: `PLAIN`(기본값), `SCRAM-SHA-256`, `SCRAM-SHA-512` 중 하나. `SASL_PLAINTEXT` 또는 `SASL_SSL`에서만 사용한다.
- `KAFKA_SASL_USERNAME`과 `KAFKA_SASL_PASSWORD`: 자격 증명. SASL 보안 프로토콜을 선택하면 필수다. 서비스는 Kafka 클라이언트의 JAAS 구성을 만들기 전에 이 값을 이스케이프한다.

지원하지 않는 값을 지정하거나 자격 증명 없이 SASL 보안 프로토콜을 지정하면 서비스가 시작에 실패한다.

서비스는 사용자 정의 신뢰 저장소를 구성하지 않는다. 따라서 `SSL`과 `SASL_SSL`에서 Kafka 클라이언트는 JVM의 기본 신뢰 저장소를 기준으로 브로커 인증서를 검증한다. 사설 인증 기관(CA)이 발급한 인증서를 쓰는 브로커에 연결하려면 JVM이 해당 CA를 신뢰해야 한다.

## 트레이스

Java 에이전트는 Kafka 컨슈머를 계측한다. 데모는 이 서비스에 수신 텔레메트리와 실험적 Kafka 스팬 속성을 활성화한다.

```yaml
- OTEL_INSTRUMENTATION_KAFKA_EXPERIMENTAL_SPAN_ATTRIBUTES=true
- OTEL_INSTRUMENTATION_MESSAGING_EXPERIMENTAL_RECEIVE_TELEMETRY_ENABLED=true
```

수신 텔레메트리를 활성화하면 에이전트는 레코드를 반환하는 폴링마다 `orders receive` 스팬을 생성하고, 주문마다 `orders process` 스팬을 그 `orders receive` 스팬의 자식으로 생성한다. 각 `orders process` 스팬은 해당 주문을 생성한 checkout 서비스의 `orders publish` 스팬을 부모-자식 관계가 아니라 스팬 링크로 연결한다. Jaeger에서 checkout부터 fraud detection까지 주문을 따라가려면 `orders process` 스팬을 찾는다.

## 메트릭

### 사용자 정의 메트릭

서비스는 OpenTelemetry API를 사용해 소비하는 모든 주문의 비즈니스 메트릭을 기록한다. Java 에이전트가 SDK를 제공하고 메트릭을 내보낸다. 측정 도구는 `fraud-detection`이라는 `Meter`에서 생성한다.

```java
var meter = telemetry.getMeter("fraud-detection");
orders = meter.counterBuilder("demo.business.orders")
    .setDescription("Number of processed orders")
    .setUnit("{order}")
    .build();
sales = meter.counterBuilder("demo.business.sales")
    .ofDoubles()
    .setDescription("Value of ordered products, excluding shipping")
    .setUnit("{currency}")
    .build();
```

다음 사용자 정의 메트릭을 사용할 수 있다.

- `demo.business.orders`(`long` 카운터, 단위 `{order}`): 처리한 주문 수. 주문마다 한 번씩 증가한다.
- `demo.business.sales`(`double` 카운터, 단위 `{currency}`): 주문한 상품의 금액. 배송비를 제외하고 상품 가격에 수량을 곱해 계산한다. `currency` 속성(예: `USD`)으로 통화별 금액을 구분한다.

ID가 없거나 가격 또는 수량이 올바르지 않은 주문은 세지 않고, 서비스가 대신 경고 로그를 남긴다. 카운터는 서비스가 재시작하면 초기화되며, Kafka 메시지를 다시 처리하면 주문이 중복으로 세일 수 있다. 메트릭은 주문 컨슈머가 기록하므로 `kafkaConsumerDead` 기능 플래그는 메트릭 기록을 멈추고, `kafkaQueueProblems` 기능 플래그는 지연시킨다.

### 자동 계측 메트릭

Java 에이전트는 [JVM 런타임 메트릭](/docs/specs/semconv/runtime/jvm-metrics/)을 제공한다. 서비스는 SDK 자체 옵저버빌리티 메트릭도 사용하도록 설정하며, 이 메트릭은 [자체 옵저버빌리티 대시보드](/docs/demo/self-observability-dashboard/)에 표시된다.

## 로그

서비스는 Log4j로 로그를 남기며, Java 에이전트가 Log4j를 자동으로 구성한다. 에이전트는 스팬이 활성 상태일 때 기록되는 로그 레코드에 트레이스 ID와 스팬 ID를 추가해 로그와 트레이스를 연관 지을 수 있게 한다. 레코드별 로그는 `orders process` 스팬 안에서 기록되므로 트레이스 컨텍스트가 포함된다. 컨슈머가 컨슈머 그룹을 떠났다가 다시 참여하는 것이나 폴링 실패처럼 스팬 밖에서 기록되는 로그에는 트레이스 ID와 스팬 ID가 없다.

컨슈머 루프는 Kafka 토픽과 컨슈머 그룹을 Log4j 스레드 컨텍스트에 넣는다.

```kotlin
CloseableThreadContext.put("messaging.destination.name", topic)
    .put("messaging.consumer.group.name", groupID).use {
```

`Dockerfile`은 이 값을 `messaging.destination.name`과 `messaging.consumer.group.name` 로그 레코드 속성으로 내보내도록 Java 에이전트를 구성한다.

```dockerfile
ENV OTEL_INSTRUMENTATION_LOG4J_APPENDER_EXPERIMENTAL_MDC_ATTRIBUTES_INCLUDED="messaging.destination.name,messaging.consumer.group.name"
```

서비스는 다음 이벤트를 로그로 남긴다.

- 소비한 각 레코드: 주문 ID, 토픽, 파티션, 오프셋, 지금까지 소비한 레코드 수를 함께 기록한다.
- `kafkaQueueProblems` 기능 플래그가 켜져 있는 동안의 레코드별 처리 지연(경고).
- `kafkaConsumerDead` 기능 플래그를 켜고 끌 때 컨슈머가 컨슈머 그룹을 떠났다가 다시 참여하는 것.
- Kafka 폴링 실패(오류).

## 기능 플래그

서비스는 OpenFeature flagd 프로바이더를 통해 다음 기능 플래그를 평가한다.

- `kafkaQueueProblems`: 소비한 각 레코드를 처리하기 전에 지정한 밀리초만큼 대기해 컨슈머 랙이 늘어나게 한다.
- `kafkaConsumerDead`: 컨슈머의 토픽 구독을 해제하고 플래그가 꺼질 때까지 폴링을 중단한다.

자세한 내용은 [기능 플래그](/docs/demo/feature-flags/)를 참고한다.
