---
title: Payment 서비스
sidebar:
  label: Payment
---

이 서비스는 주문의 신용카드 결제를 처리한다. 신용카드가 유효하지 않거나 결제를 처리할 수 없으면 오류를 반환한다.

[Payment 서비스 소스](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/payment/)

## 제로 코드 계측

Node.js 기반인 이 서비스는 OpenTelemetry Node.js 제로 코드 계측을 사용하며, 시작할 때 `@opentelemetry/auto-instrumentations-node/register` 모듈을 require해 설정한다. 내보내기 엔드포인트, 리소스 속성, 서비스 이름은 환경 변수를 바탕으로 자동 설정된다. 서비스의 `package.json` start 스크립트나 `NODE_OPTIONS`로 지정할 수 있다.

```json
"scripts": {
  "start": "node --require @opentelemetry/auto-instrumentations-node/register index.js"
}
```

## 트레이스

### 자동 계측된 스팬에 속성 추가하기

자동 계측된 코드가 실행되는 동안에는 컨텍스트에서 현재 스팬을 가져올 수 있다.

```javascript
const span = opentelemetry.trace.getActiveSpan();
```

스팬에 속성을 추가하려면 스팬 객체의 `setAttributes`를 사용한다. `chargeServiceHandler` 함수에서는 속성 키/값 쌍을 담은 익명 객체(map)로 스팬에 속성을 추가한다.

```javascript
span?.setAttributes({
  'demo.payment.amount': parseFloat(`${amount.units}.${amount.nanos}`).toFixed(
    2,
  ),
});
```

### 스팬 예외와 상태

스팬 객체의 `recordException` 함수를 사용하면 처리한 오류의 전체 스택 트레이스를 담은 스팬 이벤트를 만들 수 있다. 예외를 기록할 때는 스팬 상태도 그에 맞게 설정해야 한다. `charge.js`의 `charge` 함수에서 이를 볼 수 있다.

```javascript
span.recordException(err);
span.setStatus({ code: SpanStatusCode.ERROR, message: err.message });
```

## 메트릭

### Meter와 측정 도구 생성하기

`@opentelemetry/api` 패키지로 Meter를 생성할 수 있다. 아래와 같이 Meter를 생성한 다음, 생성한 Meter로 측정 도구를 만든다.

```javascript
const { metrics } = require('@opentelemetry/api');

const meter = metrics.getMeter('payment');
const transactionsCounter = meter.createCounter('demo.payment.transactions');
```

Meter와 측정 도구는 계속 유지하도록 되어 있다. 즉, 가능하면 Meter나 측정 도구는 한 번만 가져온 뒤 필요할 때마다 재사용해야 한다.

## 로그

TBD

## 배기지

이 서비스는 OpenTelemetry 배기지(baggage)를 사용해 요청이 합성 요청(load generator에서 온 요청)인지 확인한다. 합성 요청에는 요금을 청구하지 않으며, 이를 스팬 속성으로 표시한다. 실제 결제를 처리하는 `charge.js` 파일에는 배기지를 확인하는 로직이 있다.

```javascript
// synthetic_request=true 배기지를 확인하고 그에 맞게 charged 속성을 추가한다
const baggage = propagation.getBaggage(context.active());
if (
  baggage &&
  baggage.getEntry('synthetic_request') &&
  baggage.getEntry('synthetic_request').value === 'true'
) {
  span.setAttribute('demo.payment.charged', false);
} else {
  span.setAttribute('demo.payment.charged', true);
}
```
