---
title: Accounting 서비스
sidebar:
  label: Accounting
---

이 서비스는 판매된 상품의 총액을 계산한다. 이 계산은 현재 모의(mock)로 구현되어 있으며 받은 주문을 출력한다. Kafka에서 레코드를 가져오면 데이터베이스(PostgreSQL)에 저장한다.

[Accounting 서비스](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/accounting/)

## 자동 계측

이 서비스는 OpenTelemetry .NET Automatic Instrumentation을 사용해 Kafka 같은 라이브러리를 자동으로 계측하고 OpenTelemetry SDK를 구성한다. 계측은 Nuget 패키지 [OpenTelemetry.AutoInstrumentation](https://www.nuget.org/packages/OpenTelemetry.AutoInstrumentation)으로 추가하며, `instrument.sh`에서 읽어들이는 환경 변수로 활성화한다. 이 설치 방식을 쓰면 모든 계측 의존성이 애플리케이션과 올바르게 맞춰지는 것도 보장된다.

시작할 때 서비스는 `DOTNET_`, `CORECLR_`, `OTEL_`, `KAFKA_` 환경 변수를 출력하므로 계측 구성을 확인하는 데 도움이 된다. `OTEL_EXPORTER_OTLP_HEADERS`나 `KAFKA_SASL_PASSWORD`처럼 이름이 시크릿임을 나타내는 변수의 값은 `[REDACTED]`로 출력한다.

<a id="kafka-connection"></a>

## Kafka 연결

이 서비스는 `KAFKA_ADDR`에 설정한 Kafka 브로커에서 `KAFKA_TOPIC`에 설정한 토픽으로 주문을 소비한다. 다음 선택적 환경 변수는 TLS와 SASL 인증이 필요한 Kafka 클러스터를 위해 이를 구성한다.

- `KAFKA_SECURITY_PROTOCOL`: `PLAINTEXT`(설정하지 않을 때 기본값), `SSL`,
  `SASL_PLAINTEXT`, `SASL_SSL`.
- `KAFKA_SASL_MECHANISM`: `PLAIN`(기본값), `SCRAM-SHA-256`,
  `SCRAM-SHA-512`. `SASL_PLAINTEXT`나 `SASL_SSL`에서만 유효하다.
- `KAFKA_SASL_USERNAME`과 `KAFKA_SASL_PASSWORD`: 자격 증명이며 SASL 보안
  프로토콜을 선택하면 필수다.
- `KAFKA_SSL_CA_LOCATION`: `SSL` 및 `SASL_SSL` 연결용 CA 번들의 선택적
  경로다. 예를 들면 사설 CA에 사용한다.

지원하지 않는 값이나 SASL 보안 프로토콜 없이 지정한 SASL 설정은 조용히 무시되지 않고 서비스가 시작 시점에 실패하게 한다.

## 게시

도커 빌드는 대상 아키텍처에 맞는 네이티브 계측 컴포넌트를 포함하도록 `dotnet publish`에 Linux 런타임 식별자를 전달한다.

```sh
dotnet publish "./Accounting/Accounting.csproj" -r linux-$TARGETARCH -c $BUILD_CONFIGURATION --no-restore -o /app/publish /p:UseAppHost=false
```
