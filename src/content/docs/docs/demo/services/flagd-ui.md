---
title: Flagd-UI 서비스
sidebar:
  label: Flagd-UI
---

이 서비스는 사용자가 기능 플래그를 전환하고 편집해 데모 환경의 동작을 바꿀 수 있는 프런트엔드 역할을 한다.

[Flagd-UI 서비스 소스](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/flagd-ui/)

## 트레이싱 초기화하기

Phoenix 엔드포인트와 요청의 자동 계측에 필요한 의존성을 설치한 뒤, [공식 문서](/docs/languages/erlang/getting-started/)에 따라 `config/runtime.exs` 파일을 편집해 구성한다.

```elixir
otel_endpoint =
  System.get_env("OTEL_EXPORTER_OTLP_ENDPOINT") ||
    raise """
    environment variable OTEL_EXPORTER_OTLP_ENDPOINT is missing.
    """

config :opentelemetry, :processors,
    otel_batch_processor: %{
      exporter: {:opentelemetry_exporter, %{endpoints: [otel_endpoint]}}
    }
```

그리고 [`lib/flagd_ui/application.ex`](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/flagd-ui/lib/flagd_ui/application.ex) 안에서 OpenTelemetry Bandit 어댑터와 Phoenix 라이브러리도 초기화한다.

```elixir
OpentelemetryBandit.setup()
OpentelemetryPhoenix.setup(adapter: :bandit)
```

## 트레이스

Phoenix와 Bandit은 전용 라이브러리로 자동 계측한다.

## 메트릭

TBD

## 로그

TBD
