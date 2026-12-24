---
title: 계측 범위
---

[계측 범위(instrumentation scope)](/docs/specs/otel/common/instrumentation-scope/)는 내보낸 텔레메트리가 연관되는 소프트웨어의 논리적 단위다. 모듈, 패키지, 클래스, 라이브러리, 프레임워크 등 개발자가 텔레메트리 소스를 서로 구분하려고 고른 의미 있는 경계라면 무엇이든 될 수 있다.

## 범위를 정의하는 방법

범위는 `(name, version, schema_url, attributes)` 튜플로 식별하며, `version`, `schema_url`, `attributes`는 선택 사항이다. `name`은 논리적 소프트웨어 단위를 고유하게 식별해야 한다. 예를 들어 라이브러리, 클래스, 모듈의 정규화된 이름을 쓴다.

프로바이더에서 트레이서, 미터, 로거를 얻을 때 범위를 지정한다. 그러면 해당 인스턴스가 생성하는 모든 스팬, 메트릭, 로그 레코드에 그 범위가 태그로 붙는다.

- **라이브러리와 프레임워크**: 라이브러리의 정규화된 이름과 버전을 범위로
  사용한다. OpenTelemetry 지원이 내장되지 않은 라이브러리의 계측 라이브러리를
  작성한다면, 계측 라이브러리 자체의 이름과 버전을 사용한다.
- **애플리케이션 코드**: `CheckoutService` 같은 클래스나 모듈 이름을 흔히
  사용한다.

## 범위가 중요한 이유

옵저버빌리티 백엔드에서 범위별로 텔레메트리를 필터링하고, 묶고, 비교할 수 있다. 그래서 어느 라이브러리 버전이 지연을 일으키는지 식별하거나, 특정 모듈의 시그널을 분리하거나, 같은 컴포넌트의 버전 간 동작을 비교할 수 있다.

## 트레이스의 범위

다음 다이어그램은 서로 다른 계측 범위 여섯 개의 스팬이 있는 트레이스를 보여 주며, 범례에 색으로 구분해 표시한다.

- `http-framework` 범위는 루트 `/api/placeOrder` 스팬을 생성한다.
- `CheckoutService` 범위는 `CheckoutService::placeOrder`,
  `CheckoutService::prepareOrderItems`, `CheckoutService::checkout`을 생성한다. 세
  스팬은 `CheckoutService`라는 이름으로 얻은 같은 트레이서 인스턴스가 만들었으므로
  같은 계측 범위를 공유한다.
- `CartService`와 `ProductService` 범위는 각각의 애플리케이션 컴포넌트에서 스팬을
  하나씩 생성한다.
- `Cache library`와 `DB library` 범위는 라이브러리 코드의 스팬을 생성하며,
  라이브러리 이름과 버전별로 묶인다.

![계측 범위별로 스팬을 색으로 구분한 트레이스 워터폴. 아래 범례는 각 색과 범위 이름을 대응시킨다.](../../../../../assets/docs/concepts/instrumentation-scope/spans-with-instrumentation-scope.svg)
