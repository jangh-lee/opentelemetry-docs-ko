---
title: 수동 스팬 속성
---

이 페이지는 데모 전반에서 사용하는 수동 스팬 속성을 나열한다.

## Ad

| 이름 | 타입 | 설명 |
| ---------------------------- | ------ | ---------------------------------------------- |
| `demo.ad.context_keys` | string | 광고 타기팅에 사용하는 컨텍스트 키 |
| `demo.ad.context_keys.count` | number | 컨텍스트 키 수 |
| `demo.ad.count` | number | 제공한 광고 수 |
| `demo.ad.request_type` | string | 광고 요청 유형 |
| `demo.ad.response_type` | string | 광고 응답 유형 |
| `demo.ad.category`           | string | Advertisement category                         |
| `session.id` | string | 세션의 고유 식별자 |
| `enduser.id` | string | 시스템에서 최종 사용자를 식별하는 고유 식별자 |

## Cart

| 이름 | 타입 | 설명 |
| ----------------------- | ------ | ----------------------- |
| `user.id`               | string | User identifier         |
| `demo.product.id`       | string | Product identifier      |
| `demo.product.quantity` | number | Product quantity        |
| `demo.cart.items.count` | number | 장바구니의 품목 수 |

## Checkout

| 이름 | 타입 | 설명 |
| -------------------------------------- | ------- | --------------------------------------------------------------- |
| `demo.cart.items.count` | number | 장바구니의 총 품목 수 |
| `demo.order.amount`                    | number  | Order amount                                                    |
| `demo.order.id`                        | string  | Order ID                                                        |
| `demo.order.items.count` | number | 주문의 고유 품목 수 |
| `user_agent.synthetic.type` | string | `test` 같은 합성 트래픽의 범주 |
| `demo.payment.card_cvv` | number | 카드 CVV. `emitRawPii` 기능 플래그가 활성화된 경우에만 기록 |
| `demo.payment.card_number` | string | 카드 번호. `emitRawPii` 기능 플래그가 활성화된 경우에만 기록 |
| `demo.payment.transaction.id`          | string  | Payment transaction ID                                          |
| `demo.shipping.amount`                 | number  | Shipping amount                                                 |
| `demo.shipping.tracking.id`            | string  | Shipping tracking ID                                            |
| `demo.user_context.selected_currency`  | string  | User currency                                                   |
| `messaging.kafka.producer.duration_ms` | number | Kafka 프로듀서 확인 응답을 받기까지 걸린 시간(밀리초) |
| `messaging.kafka.producer.success` | boolean | 메시지가 Kafka에 정상적으로 기록되었는지 여부 |
| `user.email` | string | 사용자 이메일. `emitRawPii` 기능 플래그가 활성화된 경우에만 기록 |
| `user.id`                              | string  | User ID                                                         |

## Currency

| 이름 | 타입 | 설명 |
| -------------------- | ------ | -------------------- |
| `demo.exchange.from` | string | 원본 통화 코드 |
| `demo.exchange.to` | string | 대상 통화 코드 |

## Email

| 이름 | 타입 | 설명 |
| --------------- | ------ | ---------------- |
| `demo.order.id` | string | Order identifier |

## Frontend

| 이름 | 타입 | 설명 |
| ------------------------ | ------ | ---------------------------------------------- |
| `demo.synthetic_request` | string | 요청이 합성/테스트 트래픽인지 여부 |
| `session.id` | string | 세션의 고유 식별자 |
| `enduser.id` | string | 시스템에서 최종 사용자를 식별하는 고유 식별자 |

## Load Generator

| 이름 | 타입 | 설명 |
| -------------------------- | ------ | ---------------------------------------------- |
| `session.id` | string | 세션의 고유 식별자 |
| `demo.synthetic_request` | string | 요청이 합성/테스트 트래픽인지 여부 |
| `user.id`                  | string | User identifier                                |
| `demo.request.flood.count` | number | flood에서 반복 전송한 요청 수 |
| `demo.product.id`          | string | Product identifier                             |
| `demo.product.quantity`    | number | Product quantity                               |
| `demo.ad.category`         | string | Advertisement category                         |
| `demo.cart.items.count` | number | 장바구니의 품목 수 |
| `gen_ai.input.messages` | string | 모델에 입력으로 제공한 채팅 기록 |

## Payment

| 이름 | 타입 | 설명 |
| --------------------------------- | ------- | ---------------------------------------------- |
| `user_agent.synthetic.type` | string | `test` 같은 합성 트래픽의 범주 |
| `enduser.id` | string | 시스템에서 최종 사용자를 식별하는 고유 식별자 |
| `demo.user_context.loyalty_level` | string | 고객 로열티 등급 |
| `demo.payment.card_type` | string | 신용카드 유형 |
| `demo.payment.card_valid` | boolean | 카드 유효성 검사 상태 |
| `demo.payment.card_number` | string | 신용카드 번호 |
| `demo.payment.card_cvv`           | number  | Credit card CVV                                |
| `demo.payment.charged` | boolean | 결제가 정상적으로 청구되었는지 여부 |
| `demo.payment.amount`             | string  | Payment amount                                 |

## Product Catalog

| 이름 | 타입 | 설명 |
| --------------------------- | ------ | ---------------------------------- |
| `demo.product.count` | number | 이용 가능한 총 상품 수 |
| `demo.product.id`           | string | Product identifier                 |
| `demo.product.name`         | string | Product name                       |
| `demo.product.search.count` | number | 검색 결과 수 |

## Quote

| 이름 | 타입 | 설명 |
| --------------------------------- | ------ | ------------------------ |
| `demo.shipping.quote.items_count` | number | 견적의 품목 수 |
| `demo.shipping.quote.cost.total` | number | 총 견적 비용 |

## Recommendation

| 이름 | 타입 | 설명 |
| ---------------------------------------- | -------- | ----------------------------------------- |
| `demo.product.recommended.count` | number | 추천한 상품 수 |
| `demo.feature_flag.recommendation_cache` | boolean | 추천 캐싱이 활성화되었는지 여부 |
| `demo.recommendation.cache_hit` | boolean | 추천 캐시가 적중했는지 여부 |
| `demo.product.count` | number | 이용 가능한 총 상품 수 |
| `demo.product.filtered.count` | number | 필터링 후 상품 수 |
| `demo.product.filtered.list` | string[] | 필터링된 상품 ID 목록 |

## React Native 앱

| 이름 | 타입 | 설명 |
| ------------ | ------ | ---------------------------------------------- |
| `session.id` | string | 세션의 고유 식별자 |
| `enduser.id` | string | 시스템에서 최종 사용자를 식별하는 고유 식별자 |

## Shipping

| 이름 | 타입 | 설명 |
| -------------------------- | ------ | ------------------- |
| `demo.shipping.cost.total` | string | 총 배송비 |
