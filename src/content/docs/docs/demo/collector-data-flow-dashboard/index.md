---
title: 컬렉터 데이터 흐름 대시보드
---

OpenTelemetry 컬렉터를 지나는 데이터 흐름을 모니터링하는 것은 여러 이유로 중요하다. 샘플 수와 카디널리티 같은 유입 데이터를 거시적으로 파악하는 것은 컬렉터의 내부 동작을 이해하는 데 필수다. 그러나 세부로 들어가면 상호 연결이 복잡해질 수 있다. 컬렉터 데이터 흐름 대시보드는 OpenTelemetry 데모 애플리케이션의 기능을 보여주고, 사용자가 발전시킬 수 있는 탄탄한 기반을 제공하는 것이 목표다. 컬렉터 데이터 흐름 대시보드는 어떤 메트릭을 모니터링할지 유용한 지침을 준다. 사용자는 memory_limiter 프로세서나 그 밖의 데이터 흐름 지표처럼 자신의 유스케이스에 필요한 메트릭을 추가해 자신만의 대시보드 변형을 만들 수 있다. 이 데모 대시보드는 출발점이며, 사용자는 다양한 사용 시나리오를 탐색하고 고유한 모니터링 요구에 맞게 도구를 조정할 수 있다.

## 데이터 흐름 개요

아래 다이어그램은 OpenTelemetry 데모 애플리케이션이 사용하는 OpenTelemetry 컬렉터(otelcol) 구성 파일에서 도출한 구성을 보여주며, 시스템 컴포넌트를 개괄한다. 또한 시스템 내의 옵저버빌리티 데이터(트레이스와 메트릭) 흐름을 강조한다.

![OpenTelemetry 컬렉터 개요](../../../../../assets/docs/demo/collector-data-flow-dashboard/otelcol-data-flow-overview.png)

## 수신/송신(Ingress/Egress) 메트릭

아래 다이어그램에 표시한 메트릭은 송신 및 수신 데이터 흐름을 모니터링하는 데 사용한다. 이 메트릭은 otelcol 프로세스가 생성해 8888 포트로 내보내며, 이후 프로메테우스가 스크레이프한다. 이 메트릭의 네임스페이스는 "otelcol"이고 job 이름 레이블은 `otel.`이다.

![OpenTelemetry 컬렉터 수신 및 송신 메트릭](../../../../../assets/docs/demo/collector-data-flow-dashboard/otelcol-data-flow-metrics.png)

레이블은 특정 메트릭 집합(익스포터, 리시버, job 등)을 식별하는 유용한 도구이며, 전체 네임스페이스 안에서 메트릭 집합을 구분할 수 있게 한다. memory_limiter 프로세서에 정의한 메모리 한도를 초과한 경우에만 거부된(refused) 메트릭이 나타난다는 점에 유의한다.

### 수신 트레이스 파이프라인

- `otelcol_receiver_accepted_spans`
- `otelcol_receiver_refused_spans`
- `by (receiver,transport)`

### 수신 메트릭 파이프라인

- `otelcol_receiver_accepted_metric_points`
- `otelcol_receiver_refused_metric_points`
- `by (receiver,transport)`

### 프로세서

현재 데모 애플리케이션에 있는 프로세서는 배치 프로세서뿐이며, 트레이스와 메트릭 파이프라인이 모두 사용한다.

- `otelcol_processor_batch_batch_send_size_sum`

### 송신 트레이스 파이프라인

- `otelcol_exporter_sent_spans`
- `otelcol_exporter_send_failed_spans`
- `by (exporter)`

### 송신 메트릭 파이프라인

- `otelcol_exporter_sent_metric_points`
- `otelcol_exporter_send_failed_metric_points`
- `by (exporter)`

### 프로메테우스 스크레이프

- `scrape_samples_scraped`
- `by (job)`

## 대시보드

Grafana UI로 이동해 화면 왼쪽의 browse 아이콘 아래에서 **OpenTelemetry Collector** 대시보드를 선택하면 대시보드에 접근할 수 있다.

![OpenTelemetry 컬렉터 대시보드](../../../../../assets/docs/demo/collector-data-flow-dashboard/otelcol-data-flow-dashboard.png)

대시보드에는 네 개의 주요 섹션이 있다.

1. 프로세스 메트릭
2. 트레이스 파이프라인
3. 메트릭 파이프라인
4. 프로메테우스 스크레이프

2, 3, 4번 섹션은 위에서 언급한 메트릭으로 전체 데이터 흐름을 나타낸다. 또한 데이터 흐름을 이해할 수 있도록 파이프라인마다 내보내기 비율을 계산한다.

### 내보내기 비율

내보내기 비율은 기본적으로 리시버 메트릭과 익스포터 메트릭의 비율이다. 위 대시보드 스크린샷에서 메트릭의 내보내기 비율이 수신한 메트릭보다 훨씬 높은 것을 볼 수 있다. 데모 애플리케이션이 스팬 메트릭을 생성하도록 구성되어 있기 때문이다. 이는 개요 다이어그램에 보이듯 컬렉터 안에서 스팬으로부터 메트릭을 생성하는 프로세서다.

### 프로세스 메트릭

매우 제한적이지만 유용한 프로세스 메트릭을 대시보드에 추가했다. 예를 들어 재시작 등의 상황에서는 시스템에서 otelcol 인스턴스가 둘 이상 실행되는 것을 볼 수 있다. 데이터 흐름의 급증을 이해하는 데 유용하다.

![OpenTelemetry 컬렉터 프로세스 메트릭](../../../../../assets/docs/demo/collector-data-flow-dashboard/otelcol-dashboard-process-metrics.png)
