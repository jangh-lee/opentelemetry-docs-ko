---
title: 컬렉터 스케일링
---

OpenTelemetry 컬렉터로 옵저버빌리티 파이프라인을 계획할 때는 텔레메트리 수집량이 늘어남에 따라 파이프라인을 스케일하는 방법을 고려해야 한다.

다음 절에서는 어떤 컴포넌트를 스케일할지, 스케일 업할 시점을 어떻게 판단할지, 계획을 어떻게 실행할지를 다루며 계획 단계를 안내한다.

## 스케일 대상

OpenTelemetry 컬렉터는 모든 텔레메트리 시그널 유형을 하나의 바이너리에서 처리하지만, 실제로는 유형마다 스케일링 요구와 전략이 다를 수 있다. 먼저 워크로드를 살펴 어떤 시그널 유형이 부하에서 가장 큰 비중을 차지할지, 컬렉터가 어떤 형식을 받게 될지 파악한다. 예를 들어 스크레이핑 클러스터를 스케일하는 것은 로그 리시버를 스케일하는 것과 크게 다르다. 워크로드가 얼마나 탄력적인지도 생각한다. 하루 중 특정 시간에 피크가 있는가, 아니면 24시간 내내 부하가 비슷한가? 이 정보를 모으면 무엇을 스케일해야 하는지 알 수 있다.

예를 들어 스크레이프할 프로메테우스 엔드포인트가 수백 개 있고, fluentd 인스턴스에서 매분 1테라바이트의 로그가 들어오며, 최신 마이크로서비스에서 애플리케이션 메트릭과 트레이스가 OTLP 형식으로 도착한다고 하자. 이 경우에는 시그널마다 따로 스케일할 수 있는 아키텍처가 필요하다. 프로메테우스 리시버를 스케일하려면 어떤 스크레이퍼가 어떤 엔드포인트를 맡을지 스크레이퍼 사이에 조율해야 한다. 반면 상태 비저장 로그 리시버는 필요에 따라 수평으로 스케일할 수 있다. 메트릭과 트레이스용 OTLP 리시버를 세 번째 컬렉터 클러스터에 두면 장애를 격리하고, 바쁜 파이프라인을 재시작할 걱정 없이 더 빠르게 개선할 수 있다. OTLP 리시버는 모든 텔레메트리 유형을 수집할 수 있으므로 애플리케이션 메트릭과 트레이스는 같은 인스턴스에 두고 필요할 때 수평으로 스케일할 수 있다.

## 스케일 시점

스케일 업이나 다운 시점을 결정하려면 이번에도 워크로드를 이해해야 하지만, 컬렉터가 내보내는 몇 가지 메트릭이 조치 시점을 알려 주는 좋은 단서가 된다.

파이프라인에 memory_limiter 프로세서가 있을 때 컬렉터가 주는 유용한 단서 하나는 `otelcol_processor_refused_spans` 메트릭이다. 이 프로세서는 컬렉터가 사용할 수 있는 메모리양을 제한한다. 컬렉터가 이 프로세서에 구성한 최대치보다 조금 더 소비할 수는 있지만, 결국 memory_limiter가 새 데이터의 파이프라인 통과를 차단하고 그 사실을 이 메트릭에 기록한다. 다른 모든 텔레메트리 데이터 유형에도 같은 메트릭이 있다. 데이터가 파이프라인 진입을 너무 자주 거부당한다면 컬렉터 클러스터를 스케일 업해야 할 것이다. 노드 전반의 메모리 소비가 이 프로세서에 설정한 한도보다 훨씬 낮아지면 스케일 다운할 수 있다.

함께 지켜봐야 할 또 다른 메트릭은 익스포터 큐 크기와 관련된 `otelcol_exporter_queue_capacity`와 `otelcol_exporter_queue_size`다. 컬렉터는 데이터를 보낼 워커가 비기를 기다리는 동안 데이터를 메모리 큐에 쌓는다. 워커가 부족하거나 백엔드가 너무 느리면 데이터가 큐에 쌓이기 시작한다. 큐가 용량에 도달하면(`otelcol_exporter_queue_size` >
`otelcol_exporter_queue_capacity`) 데이터를 거부한다(`otelcol_exporter_enqueue_failed_spans`). 워커를 늘리면 컬렉터가 더 많은 데이터를 내보내는 경우가 많지만, 이것이 꼭 원하는 결과는 아닐 수 있다([스케일하지 말아야 할 때](#when-not-to-scale) 참고). 일반적인 지침은 큐 크기를 모니터링하다가 용량의 60~70%에 도달하면 스케일 업을 고려하고, 계속 낮으면 스케일 다운하되 복원력을 위해 최소 레플리카 수(예: 3개)를 유지하는 것이다.

컴포넌트마다 다른 메트릭을 생성할 수 있으므로 사용하려는 컴포넌트를 익혀 두는 것도 좋다. 예를 들어 [load-balancing 익스포터는 내보내기 작업의 타이밍 정보를 기록해](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/exporter/loadbalancingexporter#metrics) `otelcol_loadbalancer_backend_latency` 히스토그램의 일부로 노출한다. 이 정보를 추출해 모든 백엔드가 비슷한 시간에 요청을 처리하는지 판단할 수 있다. 특정 백엔드만 느리다면 컬렉터 외부의 문제일 수 있다.

프로메테우스 리시버처럼 스크레이핑을 하는 리시버는 모든 대상의 스크레이핑을 마치는 데 걸리는 시간이 스크레이프 간격에 위험할 만큼 자주 근접하면 스케일하거나 샤딩해야 한다. 이때는 스크레이퍼를 추가해야 하며, 보통 컬렉터 인스턴스를 새로 추가한다.

<a id="when-not-to-scale"></a>

### 스케일하지 말아야 할 때

스케일할 때를 아는 것만큼 중요한 것은 스케일 작업이 아무 이득을 주지 않는다는 신호를 이해하는 것이다. 한 예로 텔레메트리 데이터베이스가 부하를 감당하지 못하는 경우가 있다. 데이터베이스를 스케일 업하지 않고 클러스터에 컬렉터를 추가해도 도움이 되지 않는다. 마찬가지로 컬렉터와 백엔드 사이의 네트워크 연결이 포화 상태라면 컬렉터를 추가하는 것이 오히려 해로운 부작용을 일으킬 수 있다.

이 상황을 파악하는 방법 하나도 `otelcol_exporter_queue_size`와 `otelcol_exporter_queue_capacity` 메트릭을 보는 것이다. 큐 크기가 계속 큐 용량에 가깝다면 데이터를 내보내는 속도가 받는 속도보다 느리다는 신호다. 큐 용량을 늘려 볼 수 있다. 그러면 컬렉터의 메모리 소비는 늘지만, 텔레메트리 데이터를 영구적으로 버리지 않고 백엔드가 숨을 돌릴 여유가 생긴다. 하지만 큐 용량을 계속 늘려도 큐 크기가 같은 비율로 계속 커진다면 컬렉터 외부를 살펴봐야 할 수 있다는 뜻이다. 여기서 워커를 늘리는 것도 도움이 되지 않는다는 점에 유의해야 한다. 이미 높은 부하에 시달리는 시스템에 압력만 더할 뿐이다.

백엔드에 문제가 있을 수 있다는 또 다른 신호는 `otelcol_exporter_send_failed_spans` 메트릭의 증가다. 이는 백엔드로의 데이터 전송이 영구적으로 실패했음을 나타낸다. 이런 일이 계속 발생할 때 컬렉터를 스케일 업하면 상황이 더 나빠질 가능성이 높다.

## 스케일 방법

이제 파이프라인의 어느 부분을 스케일해야 하는지 알았다. 스케일링 측면에서 컴포넌트는 상태 비저장, 스크레이퍼, 상태 저장의 세 유형이 있다.

컬렉터 컴포넌트는 대부분 상태 비저장이다. 메모리에 어떤 상태를 보관하더라도 스케일링에는 영향이 없다.

프로메테우스 리시버 같은 스크레이퍼는 외부 위치에서 텔레메트리 데이터를 가져오도록 구성한다. 리시버는 대상을 하나씩 스크레이프해 데이터를 파이프라인에 넣는다.

tail sampling 프로세서 같은 컴포넌트는 동작에 필요한 상태를 메모리에 보관하므로 쉽게 스케일할 수 없다. 이런 컴포넌트는 스케일 업하기 전에 신중히 검토해야 한다.

### 상태 비저장 컬렉터 스케일링과 로드 밸런서 사용

다행히 대부분의 경우 컬렉터 스케일링은 쉽다. 레플리카를 새로 추가하고 로드 밸런서로 트래픽을 분산하면 된다.

로드 밸런서는 다음이 필요할 때 필수다.

- 들어오는 텔레메트리 트래픽을 여러 상태 비저장 컬렉터 인스턴스에 분산해 특정
  인스턴스에 과부하가 걸리지 않게 한다.
- 수집 파이프라인의 가용성과 장애 허용성을 높인다. 컬렉터 인스턴스 하나가
  실패하면 로드 밸런서가 정상 인스턴스로 트래픽을 돌릴 수 있다.
- 수요에 따라 컬렉터 계층을 수평으로 스케일한다.

쿠버네티스 환경에서 운영할 때는 이스티오(Istio)나 Linkerd 같은 서비스 메시, 또는 클라우드 제공업체 로드 밸런서가 제공하는 검증된 기성 로드 밸런싱 및 속도 제한 솔루션을 활용한다. 이런 시스템은 단순한 부하 분산을 넘어서는 트래픽 관리, 복원력, 옵저버빌리티의 성숙한 기능을 제공한다.

OTLP에서 흔히 그렇듯 데이터 수신에 gRPC를 사용한다면 gRPC를 이해하는 로드 밸런서(L7 로드 밸런서)를 사용한다. 표준 L4 로드 밸런서는 백엔드 컬렉터 인스턴스 하나에 지속 연결을 맺을 수 있다. 그러면 클라이언트가 항상 같은 뒤쪽 컬렉터에 접속하므로 스케일링 이점이 사라진다. 또한 신뢰성을 고려해 수집 파이프라인을 분리하는 것도 검토해야 한다. 예를 들어 워크로드가 쿠버네티스에서 실행된다면, 데몬셋(DaemonSet)으로 워크로드와 같은 물리 노드에 컬렉터를 두고, 데이터를 저장소로 보내기 전에 전처리하는 원격 중앙 컬렉터를 둘 수 있다. 노드 수가 적고 파드 수가 많으면 사이드카(sidecar)가 더 적합할 수 있다. gRPC 전용 로드 밸런서 없이도 컬렉터 계층 사이의 gRPC 연결이 더 잘 분산되기 때문이다. 사이드카를 사용하면 데몬셋 파드 하나가 실패할 때 노드의 모든 파드에 중요한 컴포넌트가 중단되는 것도 피할 수 있다.

사이드카 패턴은 워크로드 파드에 컨테이너를 추가하는 방식이다. [OpenTelemetry Operator](/docs/platforms/kubernetes/operator/)가 자동으로 추가해 줄 수 있다. 이를 위해서는 OpenTelemetry 컬렉터 CR이 필요하며, PodSpec이나 파드에 어노테이션을 달아 Operator에게 사이드카를 주입하도록 알려야 한다.

```yaml
---
apiVersion: opentelemetry.io/v1alpha1
kind: OpenTelemetryCollector
metadata:
  name: sidecar-for-my-workload
spec:
  mode: sidecar
  config: |
    receivers:
      otlp:
        protocols:
          grpc:
            endpoint: 0.0.0.0:4317
    processors:

    exporters:
      # 참고: v0.86.0 이전에는 `debug` 대신 `logging`을 사용한다.
      debug:

    service:
      pipelines:
        traces:
          receivers: [otlp]
          processors: []
          exporters: [debug]
---
apiVersion: v1
kind: Pod
metadata:
  name: my-microservice
  annotations:
    sidecar.opentelemetry.io/inject: 'true'
spec:
  containers:
    - name: my-microservice
      image: my-org/my-microservice:v0.0.0
      ports:
        - containerPort: 8080
          protocol: TCP
```

Operator를 거치지 않고 사이드카를 직접 추가하려면 다음 예를 참고한다.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: my-microservice
spec:
  containers:
    - name: my-microservice
      image: my-org/my-microservice:v0.0.0
      ports:
        - containerPort: 8080
          protocol: TCP
    - name: sidecar
      image: ghcr.io/open-telemetry/opentelemetry-collector-releases/opentelemetry-collector:0.69.0
      ports:
        - containerPort: 8888
          name: metrics
          protocol: TCP
        - containerPort: 4317
          name: otlp-grpc
          protocol: TCP
      args:
        - --config=/conf/collector.yaml
      volumeMounts:
        - mountPath: /conf
          name: sidecar-conf
  volumes:
    - name: sidecar-conf
      configMap:
        name: sidecar-for-my-workload
        items:
          - key: collector.yaml
            path: collector.yaml
```

### 스크레이퍼 스케일링

host_metrics와 prometheus 리시버처럼 일부 리시버는 파이프라인에 넣을 텔레메트리 데이터를 능동적으로 가져온다. 호스트 메트릭 수집은 보통 스케일 업할 대상이 아니지만, 프로메테우스 리시버는 수천 개 엔드포인트의 스크레이핑 작업을 나눠야 할 수 있다. 같은 구성의 인스턴스를 단순히 추가해서는 안 된다. 각 컬렉터가 클러스터의 다른 모든 컬렉터와 같은 엔드포인트를 스크레이프하려 해서 순서가 뒤바뀐 샘플 같은 더 많은 문제가 생긴다.

해결책은 엔드포인트를 컬렉터 인스턴스별로 샤딩해, 컬렉터 레플리카를 추가하면 각자 다른 엔드포인트 집합을 맡게 하는 것이다.

한 가지 방법은 컬렉터마다 구성 파일을 따로 두어 각 컬렉터가 자신과 관련된 엔드포인트만 발견하게 하는 것이다. 예를 들어 각 컬렉터가 쿠버네티스 네임스페이스 하나나 워크로드의 특정 레이블을 담당할 수 있다.

프로메테우스 리시버를 스케일하는 또 다른 방법은 [Target Allocator](/docs/platforms/kubernetes/operator/target-allocator/)를 사용하는 것이다. Target Allocator는 OpenTelemetry Operator의 일부로 배포할 수 있는 추가 바이너리로, 주어진 구성의 프로메테우스 스크레이프 대상을 컬렉터 클러스터에 분배한다. 다음과 같은 사용자 정의 리소스(CR)로 Target Allocator를 사용할 수 있다.

```yaml
apiVersion: opentelemetry.io/v1alpha1
kind: OpenTelemetryCollector
metadata:
  name: collector-with-ta
spec:
  mode: statefulset
  targetAllocator:
    enabled: true
  config: |
    receivers:
      prometheus:
        config:
          scrape_configs:
          - job_name: 'otel-collector'
            scrape_interval: 10s
            static_configs:
            - targets: [ '0.0.0.0:8888' ]

    exporters:
      # 참고: v0.86.0 이전에는 `debug` 대신 `logging`을 사용한다.
      debug:

    service:
      pipelines:
        metrics:
          receivers: [prometheus]
          processors: []
          exporters: [debug]
```

조정(reconciliation)이 끝나면 OpenTelemetry Operator는 컬렉터 구성을 다음과 같이 변환한다.

```yaml
exporters:
   # 참고: v0.86.0 이전에는 `debug` 대신 `logging`을 사용한다.
   debug: null
 receivers:
   prometheus:
     config:
       global:
         scrape_interval: 1m
         scrape_timeout: 10s
         evaluation_interval: 1m
       scrape_configs:
       - job_name: otel-collector
         honor_timestamps: true
         scrape_interval: 10s
         scrape_timeout: 10s
         metrics_path: /metrics
         scheme: http
         follow_redirects: true
         http_sd_configs:
         - follow_redirects: false
           url: http://collector-with-ta-targetallocator:80/jobs/otel-collector/targets?collector_id=$POD_NAME
service:
   pipelines:
     metrics:
       exporters:
       - debug
       processors: []
       receivers:
       - prometheus
```

Operator가 `otel-collector` 스크레이프 구성에 `global` 섹션과 `new http_sd_configs`를 추가해, 자신이 프로비저닝한 Target Allocator 인스턴스를 가리키게 한 점에 주목한다. 이제 컬렉터를 스케일하려면 CR의 “replicas” 속성을 바꾼다. 그러면 Target Allocator가 컬렉터 인스턴스(파드)마다 사용자 정의 `http_sd_config`를 제공해 부하를 알맞게 분배한다.

### 상태 저장 컬렉터 스케일링

일부 컴포넌트는 데이터를 메모리에 보관하므로 스케일 업하면 결과가 달라질 수 있다. tail-sampling 프로세서가 그런 경우다. 이 프로세서는 스팬을 일정 기간 메모리에 보관하고 트레이스가 완료되었다고 판단할 때에만 샘플링 결정을 평가한다. 레플리카를 추가해 컬렉터 클러스터를 스케일하면 서로 다른 컬렉터가 같은 트레이스의 스팬을 받는다. 그러면 컬렉터마다 그 트레이스를 샘플링할지 따로 평가해 서로 다른 답을 낼 수 있다. 이 동작은 트레이스에서 스팬이 누락되게 만들어 해당 트랜잭션에서 일어난 일을 잘못 보여 준다.

span-to-metrics 프로세서로 서비스 메트릭을 생성할 때도 비슷한 상황이 생긴다. 서로 다른 컬렉터가 같은 서비스와 관련된 데이터를 받으면 서비스 이름 기준의 집계가 부정확해진다.

이를 해결하려면 tail-sampling이나 span-to-metrics 처리를 하는 컬렉터 앞에 load-balancing 익스포터를 포함한 컬렉터 계층을 배포한다. load-balancing 익스포터는 트레이스 ID나 서비스 이름을 일관되게 해싱해 어느 컬렉터 백엔드가 그 트레이스의 스팬을 받을지 결정한다. load-balancing 익스포터는 쿠버네티스 헤드리스 서비스처럼 지정한 DNS A 항목 뒤의 호스트 목록을 사용하도록 구성할 수 있다. 그 서비스를 뒷받침하는 디플로이먼트(Deployment)가 스케일 업되거나 다운되면 load-balancing 익스포터는 결국 갱신된 호스트 목록을 보게 된다. 또는 load-balancing 익스포터가 사용할 정적 호스트 목록을 지정할 수도 있다. load-balancing 익스포터를 구성한 컬렉터 계층은 레플리카 수를 늘려 스케일 업할 수 있다. 각 컬렉터가 서로 다른 시점에 DNS 질의를 실행할 수 있어 잠시 클러스터 뷰가 달라질 수 있다는 점에 유의한다. 탄력성이 큰 환경에서는 interval 값을 낮춰 클러스터 뷰가 다른 시간이 짧게 유지되게 하는 것이 좋다.

다음은 백엔드 정보의 입력으로 DNS A 레코드(observability 네임스페이스의 쿠버네티스 서비스 otelcol)를 사용하는 구성 예다.

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317

processors:

exporters:
  load_balancing:
    protocol:
      otlp:
    resolver:
      dns:
        hostname: otelcol.observability.svc.cluster.local

service:
  pipelines:
    traces:
      receivers:
        - otlp
      processors: []
      exporters:
        - load_balancing
```
