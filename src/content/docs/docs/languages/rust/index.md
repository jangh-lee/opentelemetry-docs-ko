---
title: Rust
description: OpenTelemetry의 Rust 언어 구현.
---

OpenTelemetry Rust 문서에 오신 것을 환영한다. 이 절에서는 OpenTelemetry API와 SDK를 사용해 Rust에서 메트릭, 로그, 트레이스 같은 텔레메트리 데이터를 생성하고 수집하는 방법을 소개한다.

이 문서들은 시작하는 데 도움을 주고 OpenTelemetry Rust의 현재 기능과 상태를 이해할 수 있게 하기 위한 것이다.

## 상태와 릴리스

OpenTelemetry Rust의 주요 기능 컴포넌트의 현재 상태는 다음과 같다.

| Traces | Metrics | Logs |
| ------------------- | -------------------- | ----------------- |
| [Beta](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#beta) | [Stable](/docs/specs/otel/versioning-and-stability/#stable) | [Stable](/docs/specs/otel/versioning-and-stability/#stable) |

[최신 릴리스](https://github.com/open-telemetry/opentelemetry-rust/releases/latest)를 비롯한 릴리스는 [Releases](https://github.com/open-telemetry/opentelemetry-rust/releases)를 참고한다.

## 크레이트

OpenTelemetry for Rust는 다음 크레이트를 게시한다.

- [`opentelemetry`](https://crates.io/crates/opentelemetry)
- [`opentelemetry-api`](https://crates.io/crates/opentelemetry-api)
- [`opentelemetry-sdk`](https://crates.io/crates/opentelemetry-sdk)
- [`opentelemetry-aws`](https://crates.io/crates/opentelemetry-aws)
- [`opentelemetry-contrib`](https://crates.io/crates/opentelemetry-contrib)
- [`opentelemetry-datadog`](https://crates.io/crates/opentelemetry-datadog)
- [`opentelemetry-dynatrace`](https://crates.io/crates/opentelemetry-dynatrace)
- [`opentelemetry-http`](https://crates.io/crates/opentelemetry-http)
- [`opentelemetry-jaeger`](https://crates.io/crates/opentelemetry-jaeger)
- [`opentelemetry-otlp`](https://crates.io/crates/opentelemetry-otlp)
- [`opentelemetry-prometheus`](https://crates.io/crates/opentelemetry-prometheus)
- [`opentelemetry-semantic-conventions`](https://crates.io/crates/opentelemetry-semantic-conventions)
- [`opentelemetry-stackdriver`](https://crates.io/crates/opentelemetry-stackdriver)
- [`opentelemetry-zipkin`](https://crates.io/crates/opentelemetry-zipkin)

## 더 읽을거리

- [크레이트 개요](https://github.com/open-telemetry/opentelemetry-rust#overview-of-crates)
