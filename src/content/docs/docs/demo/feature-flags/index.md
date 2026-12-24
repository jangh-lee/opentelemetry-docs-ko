---
title: 기능 플래그
---

데모는 다양한 시나리오를 시뮬레이션할 수 있는 여러 기능 플래그를 제공한다. 이 플래그는 [OpenFeature](https://openfeature.dev)를 지원하는 간단한 기능 플래그 서비스인 [`flagd`](https://flagd.dev)가 관리한다.

플래그 값은 데모 실행 중에 <http://localhost:8080/feature>에서 제공하는 사용자 인터페이스로 변경할 수 있다. 이 사용자 인터페이스에서 바꾼 값은 flagd 서비스에 반영된다.

사용자 인터페이스에서 기능 플래그를 변경하는 방법은 두 가지다.

- **Basic View**: 사용하기 쉬운 화면으로, 각 기능 플래그의 기본 variant(원본
  파일로 구성할 때 바꾸는 것과 같은 옵션)를 선택해 저장할 수 있다. 현재 basic
  view는 fractional targeting을 지원하지 않는다.

- **Advanced View**: 원본 구성 JSON 파일을 로드해 브라우저에서 편집할 수 있는
  화면이다. 원본 JSON 파일을 편집하는 유연성을 제공하면서, JSON이 유효하고
  제공한 구성 값이 올바른지 확인하는 스키마 검사도
  제공한다.

## 구현된 기능 플래그

| 기능 플래그 | 서비스 | 설명 |
| ------------------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `adFailure` | Ad | `GetAds`에서 10번 중 1번 오류를 발생시킨다 |
| `adHighCpu` | Ad | ad 서비스에 높은 CPU 부하를 일으킨다. CPU 스로틀링을 시연하려면 CPU 리소스 한도를 설정한다 |
| `adManualGc` | Ad | ad 서비스에서 전체 수동 가비지 컬렉션을 발생시킨다 |
| `aiRunawayAgent` | Agent | 에이전트가 작업을 끝내지 않고 도구를 계속 호출하도록 유도해, 폭주하거나 반복하는 에이전트를 시뮬레이션한다. |
| `aiSlowResponse` | Agent | 에이전트의 LLM 모델 호출을 지연시켜 LLM 프로바이더의 지연 시간 저하를 시뮬레이션한다. |
| `cartFailure` | Cart | 선택한 비율의 `EmptyCart` 호출을 실패하는 cart 저장소로 보낸다 |
| `cartMetricCardinalityOverflow` | Cart | 현재 트레이스 ID를 `demo.cart.get_cart.latency` 메트릭에 추가해 SDK 메트릭 카디널리티 오버플로를 일으킨다. Self-Observability 대시보드에서 확인한다. |
| `emailMemoryLeak` | Email | `email` 서비스의 메모리 누수를 시뮬레이션한다. variant는 확인 이메일 본문마다 덧붙이는 분량을 정한다. |
| `emitRawPii` | Checkout, Payment | 컬렉터의 마스킹(redaction) 예시를 위해 원본 PII 속성(`user.email`, `demo.payment.card_number`, `demo.payment.card_cvv`)을 방출한다. 장애 시나리오가 아니며, 컬렉터 측 마스킹은 항상 실행된다. |
| `failedReadinessProbe` | Cart | 준비성 프로브를 비정상 상태로 강제 실패시켜 파드의 "NotReady" 상태를 시뮬레이션한다. Kubernetes 배포에만 적용된다. |
| `imageSlowLoad` | Frontend | envoy 장애 주입을 사용해 frontend에서 상품 이미지 로딩을 지연시킨다. variant는 지연 시간을 정한다. |
| `intlShippingSlowdown` | Shipping | 미국 외 배송 요청을 선택한 초만큼 지연시켜 해외 배송 지연 시간을 시뮬레이션한다. 미국 주소는 영향을 받지 않는다. |
| `kafkaConsumerDead` | Fraud Detection | Fraud-detection이 주문 컨슈머 그룹에서 빠진다(구독을 해제하고 폴링을 중단한다). Checkout은 계속 생산하므로 컨슈머 그룹이 비고 지연(lag)이 쌓인다. 플래그를 다시 전환하면 되돌릴 수 있다. |
| `kafkaQueueProblems` | Checkout, Fraud Detection | 레코드마다 N ms씩 대기해 fraud-detection 컨슈머를 제한한다. 컨슈머가 프로듀서의 쓰기보다 느리게 처리하므로 지연(lag)이 늘어난다. 레코드당 지연 시간은 플래그에서 실시간으로 조정한다. Checkout도 각 주문 메시지를 플래그 값만큼 추가로 Kafka에 다시 보낸다. |
| `loadGeneratorFloodHomepage` | Load Generator | frontend에 대량의 요청을 쏟아붓는다. variant는 시뮬레이션 사용자가 한 번의 플러드에서 보내는 홈페이지 요청 수를 정한다. |
| `paymentFailure` | Payment | 선택한 비율의 `charge` 호출에서 오류를 발생시킨다. |
| `paymentUnreachable` | Checkout | Payment 서비스를 호출할 때 잘못된 주소를 사용해 Payment 서비스를 사용할 수 없는 것처럼 만든다. |
| `productCatalogFailure` | Product Catalog | 상품 ID가 `OLJCESPC7Z`인 `GetProduct` 요청에 오류를 발생시킨다 |
| `productCatalogLockContention` | Product Catalog | `catalog.products` 테이블에 `ACCESS EXCLUSIVE` 잠금을 걸어 다른 product catalog 쿼리를 막고, 데이터베이스 잠금 경합을 시뮬레이션한다. |
| `recommendationCacheFailure` | Recommendation | 기하급수적으로 커지는 캐시로 메모리 누수를 일으킨다. 요청의 약 절반이 캐시 증가를 유발한다. |
| `valkeyMemoryPressure` | Cart | `noeviction` 정책으로 Valkey의 `maxmemory`를 현재 사용량 바로 아래로 설정해 cart 쓰기가 OOM 오류로 실패하게 한다. 플래그를 끄면 Valkey의 원래 `maxmemory`와 축출 정책이 복원된다. |
| `webInteractionSlowdown` | Frontend | 브라우저에서 Add To Cart 클릭을 느리게 만들어 INP를 나쁘게 한다. 분석 태그를 대신하는 코드가 클릭 태스크에서 동기 작업을 수행한다. variant는 이벤트 대기열 크기를 `300k`, `600k`, `1200k`로 정한다. |

## 안내형 디버깅 시나리오

`recommendationCacheFailure` 시나리오에는 OpenTelemetry로 메모리 누수를 디버깅하는 방법을 이해하도록 돕는 [전용 연습 문서](/docs/demo/feature-flags/recommendation-cache/)가 있다.

## 기능 플래그 아키텍처

flagd의 동작 방식은 [flagd 문서](https://flagd.dev)를, OpenFeature의 동작 방식과 OpenFeature API 문서는 [OpenFeature](https://openfeature.dev) 웹사이트를 참고한다.
