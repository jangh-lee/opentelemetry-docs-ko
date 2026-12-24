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
현재까지는 OpenTelemetry를 네이티브로 통합한 PHP 라이브러리가 알려진 바 없다. 그런 라이브러리를 알고 있다면 [알려주기 바란다](https://github.com/open-telemetry/opentelemetry.io/issues/new/choose).
:::

## 계측 라이브러리 사용하기

라이브러리에 OpenTelemetry 지원이 없다면
[계측 라이브러리](/docs/specs/otel/glossary/#instrumentation-library)를 사용해
라이브러리나 프레임워크의 텔레메트리 데이터를 생성할 수 있다.

OpenTelemetry PHP 익스텐션에는 널리 쓰이는 여러 PHP 프레임워크용 계측 라이브러리가 있다. 예를 들어 [Laravel 계측](https://github.com/open-telemetry/opentelemetry-php-contrib/tree/main/src/Instrumentation/Laravel)은 애플리케이션 활동에 따라 [스팬](/docs/concepts/signals/traces/#spans)을 자동으로 만든다.

## 준비

각 계측 라이브러리는 Composer 패키지다. 설치하려면 다음 명령을 실행한다.

```sh
php composer.phar install {name-of-instrumentation}:{version-number}
```

여기서 `{name-of-instrumentation}`은 사용하려는 계측의 Packagist 참조 이름이다.

`OTEL_PHP_DISABLED_INSTRUMENTATIONS` 환경 변수에 식별자를 추가하면 원하는 계측을 끌 수 있다.

## 사용할 수 있는 계측 라이브러리

사용할 수 있는 계측 목록은 Packagist의 [OpenTelemetry 계측 라이브러리](https://packagist.org/search/?query=open-telemetry&tags=instrumentation)를 참고한다.

## 다음 단계

계측 라이브러리를 설정한 뒤에는 [추가 계측](/docs/languages/php/instrumentation/)을 더해 사용자 정의 텔레메트리 데이터를 수집할 수도 있다.

[텔레메트리 데이터를 내보낼](/docs/languages/php/exporters/) 적절한 익스포터를 구성해 하나 이상의 텔레메트리 백엔드로 보내는 것도 좋다.
