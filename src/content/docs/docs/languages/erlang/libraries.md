---
title: 계측 라이브러리 사용하기
sidebar:
  label: 라이브러리
---

앱을 개발할 때 작업 속도를 높이려고 서드파티 라이브러리와 프레임워크를 사용할 수
있다. 이때 OpenTelemetry로 앱을 계측한다면, 사용하는 서드파티 라이브러리와
프레임워크에 트레이스, 로그, 메트릭을 직접 추가하는 데 시간을 더 들이고 싶지 않을
것이다.

많은 라이브러리와 프레임워크는 이미 OpenTelemetry를 지원하거나 OpenTelemetry
[계측](/docs/concepts/instrumentation/libraries/)으로 지원되므로, 옵저버빌리티
백엔드로 내보낼 수 있는 텔레메트리를 생성할 수 있다.

서드파티 라이브러리나 프레임워크를 사용하는 앱 또는 서비스를 계측한다면, 다음
안내에 따라 의존성에 네이티브 계측 라이브러리와 계측 라이브러리를 사용하는 방법을
알아본다.

## 네이티브로 계측된 라이브러리 사용

라이브러리가 OpenTelemetry 지원을 기본 제공한다면, 앱에 OpenTelemetry SDK를
추가하고 설정하는 것만으로 그 라이브러리가 내보내는 트레이스, 메트릭, 로그를 얻을
수 있다.

라이브러리에 따라 계측을 위한 추가 구성이 필요할 수 있다. 자세한 내용은 해당
라이브러리의 문서를 참고한다.

:::note[도움을 기다립니다]
현재까지 OpenTelemetry를 네이티브로 통합한 Erlang/Elixir 라이브러리는 알려진 것이 없다. 그런 라이브러리를 알고 있다면 [알려주기](https://github.com/open-telemetry/opentelemetry.io/issues/new/choose) 바란다.
:::

## 계측 라이브러리 사용하기

라이브러리에 OpenTelemetry 지원이 없다면
[계측 라이브러리](/docs/specs/otel/glossary/#instrumentation-library)를 사용해
라이브러리나 프레임워크의 텔레메트리 데이터를 생성할 수 있다.

예를 들어 [Ecto용 계측 라이브러리](https://github.com/open-telemetry/opentelemetry-erlang-contrib/tree/main/instrumentation/opentelemetry_ecto)는 쿼리를 바탕으로 [스팬](/docs/concepts/signals/traces/#spans)을 자동으로 생성한다.

## 준비

각 계측 라이브러리는 Hex 패키지로 배포된다. 계측을 설치하려면 `mix.exs` 파일에 의존성을 추가한다. 예를 들면 다음과 같다.

```elixir
def deps do
  [
    {:opentelemetry_{package}, "~> 1.0"}
  ]
end
```

여기서 `{package}`는 계측의 이름이다.

일부 계측 라이브러리에는 전제 조건이 있을 수 있다. 자세한 안내는 각 계측 라이브러리의 문서를 확인한다.

## 사용할 수 있는 계측 라이브러리

계측 라이브러리의 전체 목록은 [Hex 패키지 목록](https://hex.pm/packages?search=opentelemetry&sort=recent_downloads)을 참고한다.

[레지스트리](/ecosystem/registry/?language=erlang&component=instrumentation)에서 더 많은 계측을 찾을 수 있다.

## 다음 단계

계측 라이브러리를 설정한 뒤에는 사용자 정의 텔레메트리 데이터를 수집하기 위해 코드에 자체 [계측](/docs/languages/erlang/instrumentation/)을 추가할 수 있다.

하나 이상의 텔레메트리 백엔드로 [텔레메트리 데이터를 내보내기](/docs/languages/erlang/exporters/) 위해 알맞은 익스포터를 구성할 수도 있다.
