---
title: Kafka
---

checkout 서비스를 accounting 서비스와 fraud detection 서비스에 연결하는 메시지 큐 서비스로 사용한다.

[Kafka 서비스 소스](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/kafka/)

## 구성

checkout 서비스는 주문 메시지를 발행하고, accounting 서비스와 fraud detection 서비스는 이를 소비한다. 세 서비스 모두 다음 환경 변수를 읽어 Kafka에 연결한다.

| 변수 | 기본값 | 설명 |
| ------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `KAFKA_ADDR` | `kafka:9092` | Kafka 브로커 주소. `.env`에 설정된 기본값은 데모에 포함된 브로커다. |
| `KAFKA_TOPIC` | `orders` | checkout이 주문 메시지를 발행하고 accounting과 fraud detection이 소비하는 토픽. |
| `KAFKA_SECURITY_PROTOCOL` | `PLAINTEXT`  | `PLAINTEXT`, `SSL`, `SASL_PLAINTEXT`, or `SASL_SSL`.                                                                                     |
| `KAFKA_SASL_MECHANISM` | | `PLAIN`, `SCRAM-SHA-256`, `SCRAM-SHA-512` 중 하나. `SASL_PLAINTEXT` 또는 `SASL_SSL`에서만 사용하며, 설정하지 않으면 `PLAIN`을 사용한다. |
| `KAFKA_SASL_USERNAME` | | `SASL_PLAINTEXT` 또는 `SASL_SSL`에서 필수다. |
| `KAFKA_SASL_PASSWORD` | | `SASL_PLAINTEXT` 또는 `SASL_SSL`에서 필수다. |

프로듀서와 컨슈머가 같은 브로커와 토픽에 연결하도록, 이 변수들은 개별 서비스가 아니라 `.env`(또는 `.env.override`)에 설정한다.

데모에 포함된 브로커는 `kafka:9092`에서 평문 연결만 받는다. TLS나 SASL을 사용하려면 `KAFKA_ADDR`를 선택한 `KAFKA_SECURITY_PROTOCOL`을 사용하는 브로커 리스너로 설정한다. 주소와 보안 프로토콜이 리스너와 맞지 않으면 서비스가 Kafka에 연결할 수 없다.

`PLAINTEXT` 및 `SSL` 연결에서는 `KAFKA_SASL_*` 변수를 설정하지 않는다. SASL 보안 프로토콜 없이 이 중 하나라도 설정하면 accounting 서비스가 시작에 실패한다.

각 서비스가 이 설정을 적용하는 방식은 [Accounting](/docs/demo/services/accounting/#kafka-connection), [Checkout](/docs/demo/services/checkout/), [Fraud Detection](/docs/demo/services/fraud-detection/) 서비스 페이지를 참고한다.

## 자동 계측

이 서비스는 OpenTelemetry Java 에이전트와 내장 [JMX Metric Insight Module](https://github.com/open-telemetry/opentelemetry-java-instrumentation/tree/main/instrumentation/jmx-metrics/javaagent)을 사용해 [Kafka 브로커 메트릭](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/instrumentation/jmx-metrics/library/kafka-broker.md)을 수집하고 OTLP로 컬렉터에 보낸다.

에이전트는 `-javaagent` 커맨드라인 인자로 프로세스에 전달된다. 커맨드라인 인자는 `Dockerfile`의 `KAFKA_OPTS`로 추가한다.

```dockerfile
ENV KAFKA_OPTS="-javaagent:/tmp/opentelemetry-javaagent.jar -Dotel.jmx.target.system=kafka-broker"
```
