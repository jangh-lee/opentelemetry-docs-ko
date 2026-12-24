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
현재까지 OpenTelemetry를 네이티브로 통합한 Go 라이브러리는 알려진 것이 없다. 그런 라이브러리를 알고 있다면 [알려주기](https://github.com/open-telemetry/opentelemetry.io/issues/new/choose) 바란다.
:::

## 계측 라이브러리 사용하기

라이브러리에 OpenTelemetry가 기본 내장되어 있지 않다면, [계측 라이브러리](/docs/specs/otel/glossary/#instrumentation-library)를 사용해 라이브러리나 프레임워크의 텔레메트리 데이터를 생성할 수 있다.

예를 들어 [`net/http`용 계측 라이브러리](https://pkg.go.dev/go.opentelemetry.io/contrib/instrumentation/net/http/otelhttp)는 HTTP 요청을 바탕으로 [스팬](/docs/concepts/signals/traces/#spans)과 [메트릭](/docs/concepts/signals/metrics/)을 자동으로 생성한다.

## 준비

각 계측 라이브러리는 하나의 패키지다. 일반적으로 알맞은 패키지를 `go get` 해야 한다. 예를 들어 [Contrib 리포지터리](https://github.com/open-telemetry/opentelemetry-go-contrib)에서 관리하는 계측 라이브러리를 받으려면 다음을 실행한다.

```sh
go get go.opentelemetry.io/contrib/instrumentation/{import-path}/otel{package-name}
```

그런 다음 라이브러리를 활성화하는 데 필요한 내용에 맞춰 코드에서 구성한다.

[시작하기](/docs/languages/go/getting-started/)에는 `net/http` 서버의 계측을 설정하는 예시가 있다.

## 사용할 수 있는 패키지

사용할 수 있는 계측 라이브러리의 전체 목록은 [OpenTelemetry 레지스트리](/ecosystem/registry/?language=go&component=instrumentation)에서 볼 수 있다.

## 다음 단계

계측 라이브러리는 인바운드·아웃바운드 HTTP 요청의 텔레메트리 데이터를 생성하는 등의 일을 할 수 있지만, 실제 애플리케이션을 계측하지는 않는다.

코드에 [사용자 정의 계측](/docs/languages/go/instrumentation/)을 통합해 텔레메트리 데이터를 보강한다. 이는 표준 라이브러리 텔레메트리를 보완하며, 실행 중인 애플리케이션을 더 깊이 파악할 수 있게 한다.
