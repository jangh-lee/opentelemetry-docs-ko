---
title: Erlang/Elixir
description: Erlang/Elixir 언어별 OpenTelemetry 구현.
---

OpenTelemetry Erlang/Elixir 문서에 오신 것을 환영한다. 이 섹션은 Erlang/Elixir에서 OpenTelemetry API와 SDK를 사용해 메트릭, 로그, 트레이스 같은 텔레메트리 데이터를 생성하고 수집하는 방법을 소개한다.

이 페이지들은 OpenTelemetry Erlang/Elixir를 시작하고 현재 기능과 상태를 이해하는 데 도움을 주기 위한 것이다.

## 상태와 릴리스

OpenTelemetry Erlang/Elixir의 주요 기능 컴포넌트의 현재 상태는 다음과 같다.

| Traces | Metrics | Logs |
| ------------------- | -------------------- | ----------------- |
| [Stable](/docs/specs/otel/versioning-and-stability/#stable) | [Development](/docs/specs/otel/versioning-and-stability/#development) | [Development](/docs/specs/otel/versioning-and-stability/#development) |

[최신 릴리스](https://github.com/open-telemetry/opentelemetry-erlang/releases/latest)를 비롯한 릴리스는 [Releases](https://github.com/open-telemetry/opentelemetry-erlang/releases)를 참고한다. API, SDK, OTLP 익스포터 패키지는 [`hex.pm`](https://hex.pm)에 [`opentelemetry_api`](https://hex.pm/packages/opentelemetry_api), [`opentelemetry`](https://hex.pm/packages/opentelemetry), [`opentelemetry_exporter`](https://hex.pm/packages/opentelemetry_exporter)로 게시된다.

## 버전 지원

OpenTelemetry Erlang은 Erlang 23 이상과 Elixir 1.13 이상을 지원한다.

## 리포지터리

- [opentelemetry-erlang](https://github.com/open-telemetry/opentelemetry-erlang):
  API, SDK, OTLP Exporter를 담은 메인 리포지터리.
- [opentelemetry-erlang-contrib](https://github.com/open-telemetry/opentelemetry-erlang-contrib):
  [Phoenix](https://www.phoenixframework.org/),
  [Ecto](https://hexdocs.pm/ecto/Ecto.html) 같은 Erlang/Elixir 프로젝트를 위한
  유용한 라이브러리와 계측 라이브러리
