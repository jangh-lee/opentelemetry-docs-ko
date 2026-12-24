---
title: 메트릭과 트레이스로 메모리 누수 진단하기
sidebar:
  label: 메모리 누수 진단
---

OpenTelemetry가 제공하는 것 같은 애플리케이션 텔레메트리는 분산 시스템의 문제를 진단하는 데 매우 유용하다. 이 시나리오에서는 상위 수준의 메트릭과 트레이스에서 출발해 메모리 누수의 원인을 찾아가는 과정을 살펴본다.

## 준비

이 시나리오를 실행하려면 데모 애플리케이션을 배포하고 `recommendationCacheFailure` 기능 플래그를 활성화해야 한다. 플래그를 활성화한 뒤 데이터가 쌓이도록 애플리케이션을 약 10분 정도 실행한다.

## 진단

문제 진단의 첫 단계는 문제가 있는지 판단하는 것이다. 흔히 처음 들르는 곳은 Grafana 같은 도구가 제공하는 메트릭 대시보드다.

데모를 실행하면 대시보드 두 개가 든 [데모 대시보드 폴더](http://localhost:8080/grafana/dashboards)가 있어야 한다. 하나는 OpenTelemetry 컬렉터를 모니터링하는 것이고, 다른 하나는 각 서비스의 지연 시간과 요청 비율을 분석하는 여러 쿼리와 차트를 담고 있다.

![Grafana 대시보드](../../../../../../assets/docs/demo/feature-flags/recommendation-cache/grafana-dashboard.png)

이 대시보드에는 여러 차트가 있는데, 그중 몇 개가 눈에 띌 것이다.

- Recommendation Service (CPU% 및 메모리)
- Service Latency (SpanMetrics 기반)
- Error Rate

Recommendation Service 차트는 프로메테우스로 내보낸 OpenTelemetry 메트릭으로 생성하고, Service Latency와 Error Rate 차트는 OpenTelemetry 컬렉터의 Span Metrics 프로세서를 거쳐 생성한다.

대시보드를 보면 recommendation 서비스에 이상 동작이 있는 것으로 보인다. CPU 사용률이 뾰족하게 튀고, p95, 99, 99.9 히스토그램에서 긴 꼬리 지연 시간이 나타난다. 이 서비스의 메모리 사용률도 간헐적으로 급증한다.

애플리케이션이 트레이스 데이터도 내보내고 있으므로, 문제가 있는지 판단할 다른 방법도 생각해 본다.

![Jaeger](../../../../../../assets/docs/demo/feature-flags/recommendation-cache/jaeger.png)

Jaeger에서는 트레이스를 검색해 전체 요청의 종단 간 지연 시간을 표시하고, 요청의 각 부분을 살펴볼 수 있다. 예를 들어 frontend 요청의 꼬리 지연 시간이 늘어난 것을 알아챘다면, Jaeger에서 트레이스를 검색하고 필터링해 recommendation 서비스 요청을 포함한 것만 볼 수 있다.

지연 시간순으로 정렬하면 오래 걸린 특정 트레이스를 빠르게 찾을 수 있다. 오른쪽 패널에서 트레이스를 클릭하면 워터폴 뷰를 볼 수 있다.

![Jaeger 워터폴](../../../../../../assets/docs/demo/feature-flags/recommendation-cache/jaeger-waterfall.png)

recommendation 서비스가 작업을 마치는 데 오래 걸리는 것을 볼 수 있으며, 세부 정보를 보면 무슨 일이 일어나는지 더 잘 파악할 수 있다.

## 진단 확인

워터폴 뷰에서 `app.cache_hit` 속성이 false로 설정되어 있고 `app.products.count` 값이 매우 높은 것을 볼 수 있다.

검색 UI로 돌아가 Service 드롭다운에서 `recommendation`을 선택하고 Tags 상자에서 `app.cache_hit=true`를 검색한다. 캐시가 적중하면 요청이 더 빠른 경향이 있음을 알 수 있다. 이번에는 `app.cache_hit=false`를 검색해 지연 시간을 비교한다. 트레이스 목록 상단의 시각화에 변화가 보일 것이다.

이 시나리오는 인위적으로 만든 것이라 코드의 근본 버그를 어디에서 찾을지 알고 있다. 그러나 실제 상황에서는 코드에서 무슨 일이 일어나는지, 또는 어떤 서비스 간 상호작용이 문제를 일으키는지 알아내기 위해 추가 조사가 필요할 수 있다.
