---
title: 컨텍스트 전파
description: 분산 트레이싱을 가능하게 하는 개념을 알아본다.
---

컨텍스트 전파를 사용하면 [시그널](/docs/concepts/signals/)([트레이스](/docs/concepts/signals/traces/), [메트릭](/docs/concepts/signals/metrics/), [로그](/docs/concepts/signals/logs/))을 어디에서 생성했는지와 관계없이 서로 연관 지을 수 있다. 트레이싱에만 국한되지 않지만, 컨텍스트 전파를 통해 [트레이스](/docs/concepts/signals/traces/)는 프로세스와 네트워크 경계를 넘어 임의로 분산된 서비스 전반의 시스템 인과 정보를 만들 수 있다.

컨텍스트 전파를 이해하려면 컨텍스트와 전파라는 두 가지 개념을 알아야 한다.

<a id="context"></a>

## 컨텍스트

컨텍스트는 송신 서비스와 수신 서비스, 또는 [실행 단위](/docs/specs/otel/glossary/#execution-unit)가 한 시그널을 다른 시그널과 연관 짓기 위한 정보를 담은 객체다.

서비스 A가 서비스 B를 호출할 때 서비스 A는 컨텍스트의 일부로 트레이스 ID와 스팬 ID를 포함한다. 서비스 B는 이 값을 사용해 같은 트레이스에 속하는 새 스팬을 만들고 서비스 A의 스팬을 부모로 설정한다. 이렇게 하면 서비스 경계를 넘는 요청의 전체 흐름을 추적할 수 있다.

<a id="propagation"></a>

## 전파

전파는 서비스와 프로세스 사이에서 컨텍스트를 옮기는 메커니즘이다. 컨텍스트 객체를 직렬화하거나 역직렬화하고, 한 서비스에서 다른 서비스로 전파할 관련 정보를 제공한다.

전파는 보통 계측 라이브러리가 처리하며 사용자에게는 드러나지 않는다. 컨텍스트를 직접 전파해야 할 때는 [Propagators API](/docs/specs/otel/context/api-propagators/)를 사용할 수 있다.

OpenTelemetry는 몇 가지 공식 전파자(propagator)를 유지한다. 기본 전파자는 [W3C TraceContext](https://www.w3.org/TR/trace-context/) 명세가 지정하는 헤더를 사용한다.

## 예시

`POST /cart/add`와 `GET /checkout/` 같은 여러 HTTP 엔드포인트를 제공하는 `Frontend` 서비스가, 사용자가 장바구니에 담으려 하거나 결제에 포함된 상품의 상세 정보를 받기 위해 HTTP 엔드포인트 `GET /product`로 다운스트림 서비스 `Product Catalog`를 호출한다. `Frontend`에서 온 요청의 컨텍스트에서 `Product Catalog` 서비스의 활동을 파악하려면, W3C TraceContext 명세에 정의된 `traceparent` 헤더를 사용해 컨텍스트(여기서는 Trace ID와 "Parent ID"인 Span ID)를 전파한다. 즉, ID가 헤더 필드에 포함된다.

```text
<version>-<trace-id>-<parent-id>-<trace-flags>
```

예를 들면 다음과 같다.

```text
00-a0892f3577b34da6a3ce929d0e0e4736-f03067aa0ba902b7-01
```

### 트레이스

앞에서 설명했듯이 컨텍스트 전파를 통해 트레이스는 서비스 전반의 인과 정보를 만들 수 있다. 이 예에서 `Product Catalog` 서비스의 HTTP 엔드포인트 `GET /product`에 대한 두 호출은, `traceparent` 헤더에서 원격 컨텍스트를 추출해 로컬 컨텍스트에 주입하고 Trace ID와 Parent ID를 설정함으로써 `Frontend` 서비스의 업스트림 호출과 연관 지을 수 있다. 그러면 [Jaeger](https://jaegertracing.io) 같은 [백엔드](/ecosystem/vendors)에서 두 요청을 한 트레이스의 스팬으로 볼 수 있다.

![서비스 간 트레이스 상관관계를 보여 주는 컨텍스트 전파 예](../../../../../assets/docs/concepts/context-propagation/context-propagation-example.svg)

### 로그

OpenTelemetry SDK는 로그를 트레이스와 자동으로 연관 지을 수 있다. 즉, 로그 레코드에 컨텍스트(Trace ID, Span ID)를 주입할 수 있다. 그러면 로그를 그것이 속한 트레이스와 스팬의 컨텍스트에서 볼 수 있을 뿐 아니라, 서비스나 실행 단위 경계를 넘어 함께 속하는 로그도 볼 수 있다.

### 메트릭

메트릭의 경우 컨텍스트 전파를 사용하면 그 컨텍스트 안에서 측정값을 집계할 수 있다. 예를 들어 모든 `GET /product` 요청의 응답 시간만 보는 대신 `POST /cart/add > GET /product`와 `GET /checkout > GET /product` 조합별 메트릭도 얻을 수 있다.

| 이름 | 초당 호출 수 | 평균 응답 시간 |
| ------------------------------- | ---------------- | --------------------- |
| `* > GET /product`              | 370              | 300ms                 |
| `POST /cart/add > GET /product` | 330              | 130ms                 |
| `GET /checkout > GET /product`  | 40               | 1703ms                |

## 사용자 정의 컨텍스트 전파

대부분의 유스케이스에서는 컨텍스트 전파를 대신 처리해 주는 [계측 라이브러리 또는 라이브러리 자체 계측](/docs/concepts/instrumentation/libraries/)이 있다. 이런 지원이 없어 직접 만들어야 하는 경우도 있다. 그러려면 앞에서 언급한 Propagators API를 활용해야 한다.

- 송신 측에서는 컨텍스트를 캐리어(carrier)에
  [주입](/docs/specs/otel/context/api-propagators/#inject)한다. 예를 들어 HTTP
  요청의 헤더에 주입한다. 다른 경우에는 요청의 메타데이터를 저장할 수 있는
  곳을 찾아야 한다.
- 수신 측에서는 캐리어에서 컨텍스트를
  [추출](/docs/specs/otel/context/api-propagators/#extract)한다. HTTP라면 헤더에서
  가져온다. 다른 경우에는 송신 측에서 컨텍스트를 저장하려고 고른 곳을 사용한다.

메타데이터 전용 필드가 없는 프로토콜에서도 컨텍스트를 전파할 수 있다. 다만 수신 측에서 데이터를 처리하기 전에 컨텍스트를 추출해 제거해야 하며, 그러지 않으면 정의되지 않은 동작이 생길 수 있다.

다음 언어에는 사용자 정의 컨텍스트 전파를 위한 단계별 튜토리얼이 있다.

- [Erlang](/docs/languages/erlang/propagation/#manual-context-propagation)
- [JavaScript](/docs/languages/js/propagation/#manual-context-propagation)
- [PHP](/docs/languages/php/propagation/#manual-context-propagation)
- [Python](/docs/languages/python/propagation/#manual-context-propagation)

## 보안 모범 사례

전파는 서비스 경계를 넘어 데이터를 주고받는 일이므로 보안에 영향을 줄 수 있다.

### 외부 서비스

서비스가 외부 서비스(소유하지 않거나 신뢰하지 않는 서비스)와 상호 작용할 때는 다음을 고려한다.

- **들어오는 컨텍스트**: 외부 소스의 컨텍스트를 받아들일 때는 주의한다. 악의적인
  행위자가 위조한 트레이스 헤더를 보내 트레이싱 데이터를 조작하거나 컨텍스트
  파싱의 취약점을 악용할 수 있다. 신뢰할 수 없는 소스에서 들어오는 컨텍스트는
  무시하거나 정제하는 것이 좋다.
- **나가는 컨텍스트**: 외부 서비스로 무엇을 전파하는지 유의한다. 내부 트레이스
  ID, 스팬 ID, 배기지 항목이 내부 아키텍처나 비즈니스 로직에 관한 민감한 정보를
  드러낼 수 있다. 외부 또는 공개 엔드포인트에는 컨텍스트를 보내지 않도록
  전파자를 구성할 수 있다.

### 배기지

[배기지(baggage)](/docs/concepts/signals/baggage/)를 사용하면 임의의 키-값 쌍을 전파할 수 있다. 이 데이터는 서비스 경계를 넘어 전파되므로, 로그에 남거나 신뢰할 수 없는 다운스트림 서비스로 전송될 수 있다. 따라서 민감한 정보(사용자 자격 증명, API 키, PII 등)는 배기지에 넣지 않는다.

## 언어 SDK의 지원

OpenTelemetry API & SDK의 언어별 구현에서 컨텍스트 전파를 지원하는 상세 내용은 각 문서 페이지에서 확인할 수 있다.

- [C++](/docs/languages/cpp/instrumentation/#context-propagation)
- .NET
- [Erlang](/docs/languages/erlang/propagation/)
- [Go](/docs/languages/go/instrumentation/#propagators-and-context)
- [Java](/docs/languages/java/api/#context-api)
- [JavaScript](/docs/languages/js/propagation/)
- [PHP](/docs/languages/php/propagation/)
- [Python](/docs/languages/python/propagation/)
- [Ruby](/docs/languages/ruby/instrumentation/#context-propagation)
- Rust
- Swift

:::note[도움을 기다립니다]
.NET, Rust, Swift 언어는 컨텍스트 전파에 관한 언어별 문서가 없다. 이 언어 중 하나를 알고 있고 도울 뜻이 있다면 [기여 방법을 알아본다](/docs/contributing/)!
:::

## 명세

컨텍스트 전파에 대해 더 알아보려면 [Context 명세](/docs/specs/otel/context/)를 참고한다.
