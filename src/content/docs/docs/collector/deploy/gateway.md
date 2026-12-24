---
title: 게이트웨이 배포 패턴
description: 시그널을 먼저 단일 OTLP 엔드포인트로 보낸 뒤 백엔드로 보내는 이유와 방법
sidebar:
  label: 게이트웨이 패턴
---

게이트웨이 컬렉터 배포 패턴은 애플리케이션이나 다른 컬렉터가 텔레메트리 시그널을 단일 [OTLP](/docs/specs/otlp/) 엔드포인트로 보내는 구성이다. 이 엔드포인트는 쿠버네티스 디플로이먼트(Deployment)처럼 독립 실행 서비스로 동작하는 하나 이상의 컬렉터 인스턴스가 제공한다. 보통 클러스터, 데이터 센터, 리전마다 엔드포인트를 하나씩 둔다.

일반적으로는 기성 로드 밸런서를 사용해 컬렉터 간에 부하를 분산할 수 있다. 이 단일 계층 패턴에서 로드 밸런서는 컬렉터 인스턴스 외부에 있다.

![애플리케이션이 외부 로드 밸런서를 거쳐 컬렉터 레플리카로, 다시 백엔드로 OTLP를 보내는 단일 계층 게이트웨이](../../../../../assets/docs/collector/img/otel-gateway-sdk.svg)

텔레메트리 데이터를 특정 컬렉터에서 처리해야 하는 유스케이스에는 2계층 구성을 사용한다. 첫 번째 계층 컬렉터에는 [트레이스 ID/서비스 이름을 인식하는 로드 밸런싱 익스포터](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/exporter/loadbalancingexporter)를 사용하는 파이프라인을 구성한다. 두 번째 계층의 각 컬렉터는 자신에게 지정해 보낼 수 있는 텔레메트리를 받아 처리한다. 예를 들어 첫 번째 계층에서 로드 밸런싱 익스포터를 사용해 [테일 샘플링 프로세서](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/tailsamplingprocessor)를 구성한 두 번째 계층 컬렉터로 데이터를 보내면, 한 트레이스의 모든 스팬이 테일 샘플링 정책을 적용하는 같은 컬렉터 인스턴스에 도달한다.

다음 다이어그램은 이 2계층 구성을 보여준다. 앞 다이어그램의 외부 로드 밸런서와 달리, 여기서 **Load Balancer**로 표시된 컴포넌트는 로드 밸런싱 익스포터를 실행하는 첫 번째 계층 컬렉터다.

![애플리케이션이 로드 밸런싱 익스포터를 사용하는 첫 번째 계층 컬렉터로 OTLP를 보내고, 이 컬렉터가 두 번째 계층 컬렉터 레플리카를 거쳐 백엔드로 라우팅하는 2계층 게이트웨이](../../../../../assets/docs/collector/img/otel-gateway-lb-sdk.svg)

1. 앱에서 SDK는 OTLP 데이터를 중앙 위치로 보내도록 구성한다.
2. 첫 번째 계층 컬렉터는 로드 밸런싱 익스포터를 사용해 두 번째 계층 컬렉터
   그룹에 시그널을 분산하도록 구성한다.
3. 두 번째 계층 컬렉터는 텔레메트리 데이터를 하나 이상의 백엔드로 보낸다.

## 예시

다음 예시는 일반적인 컴포넌트로 게이트웨이 컬렉터를 구성하는 방법을 보여준다.

### "기성" 로드 밸런서로 NGINX 사용하기

컬렉터 세 개(`collector1`, `collector2`, `collector3`)가 구성되어 있고 NGINX로 트래픽 부하를 분산하려면 다음 구성을 사용할 수 있다.

```nginx
server {
    listen 4317 http2;
    server_name _;

    location / {
            grpc_pass      grpc://collector4317;
            grpc_next_upstream     error timeout invalid_header http_500;
            grpc_connect_timeout   2;
            grpc_set_header        Host            $host;
            grpc_set_header        X-Real-IP       $remote_addr;
            grpc_set_header        X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}

server {
    listen 4318;
    server_name _;

    location / {
            proxy_pass      http://collector4318;
            proxy_redirect  off;
            proxy_next_upstream     error timeout invalid_header http_500;
            proxy_connect_timeout   2;
            proxy_set_header        Host            $host;
            proxy_set_header        X-Real-IP       $remote_addr;
            proxy_set_header        X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}

upstream collector4317 {
    server collector1:4317;
    server collector2:4317;
    server collector3:4317;
}

upstream collector4318 {
    server collector1:4318;
    server collector2:4318;
    server collector3:4318;
}
```

### 로드 밸런싱 익스포터

중앙 집중식 컬렉터 배포 패턴의 구체적인 예로 먼저 로드 밸런싱 익스포터를 살펴본다. 이 익스포터에는 두 가지 주요 구성 필드가 있다.

- `resolver`는 다운스트림 컬렉터나 백엔드를 찾는 위치를 결정한다. 여기서
  `static` 하위 키를 사용하면 컬렉터 URL을 직접 나열해야 한다. 지원하는 다른
  리졸버는 DNS 리졸버로, 주기적으로 변경 사항을 확인하고 IP 주소를 해석한다.
  이 리졸버 유형에서는 `hostname` 하위 키에 IP 주소 목록을 얻기 위해 조회할
  호스트 이름을 지정한다.
- `routing_key` 필드는 스팬을 특정 다운스트림 컬렉터로 라우팅한다. 이 필드를
  `traceID`로 설정하면 로드 밸런싱 익스포터는 `traceID`를 기준으로 스팬을
  내보낸다. 그렇지 않고 `routing_key`에 `service`를 사용하면 서비스 이름을
  기준으로 스팬을 내보낸다. 이 라우팅은 [스팬 메트릭 커넥터](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/connector/spanmetricsconnector) 같은
  커넥터를 사용할 때 유용하다. 한 서비스의 모든 스팬이 메트릭 수집을 위해 같은
  다운스트림 컬렉터로 전송되어 정확한 집계가 보장되기 때문이다.

OTLP 엔드포인트를 제공하는 첫 번째 계층 컬렉터는 다음과 같이 구성한다.

<div class="otel-tabs">
<input type="radio" name="tabs-2" id="tab-2-1" checked /><label for="tab-2-1">Static</label>
<section>

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317

exporters:
  load_balancing:
    protocol:
      otlp:
        tls:
          insecure: true
    resolver:
      static:
        hostnames:
          - collector-1.example.com:4317
          - collector-2.example.com:5317
          - collector-3.example.com

service:
  pipelines:
    traces:
      receivers: [otlp]
      exporters: [load_balancing]
```

</section>
<input type="radio" name="tabs-2" id="tab-2-2" /><label for="tab-2-2">DNS</label>
<section>

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317

exporters:
  load_balancing:
    protocol:
      otlp:
        tls:
          insecure: true
    resolver:
      dns:
        hostname: collectors.example.com

service:
  pipelines:
    traces:
      receivers: [otlp]
      exporters: [load_balancing]
```

</section>
<input type="radio" name="tabs-2" id="tab-2-3" /><label for="tab-2-3">DNS with service</label>
<section>

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317

exporters:
  load_balancing:
    routing_key: service
    protocol:
      otlp:
        tls:
          insecure: true
    resolver:
      dns:
        hostname: collectors.example.com
        port: 5317

service:
  pipelines:
    traces:
      receivers: [otlp]
      exporters: [load_balancing]
```

</section>
</div>

로드 밸런싱 익스포터는 `otelcol_loadbalancer_num_backends`와 `otelcol_loadbalancer_backend_latency`를 포함한 [메트릭](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/exporter/loadbalancingexporter#metrics)을 내보낸다. 이 메트릭으로 OTLP 엔드포인트를 제공하는 컬렉터의 상태와 성능을 모니터링할 수 있다.

## 장단점

장점:

- 자격 증명의 중앙 관리 같은 관심사 분리
- 중앙 집중식 정책 관리(예: 특정 로그 필터링이나
  샘플링)

단점:

- 유지 관리해야 하고 장애가 날 수 있는 대상이 하나 늘어난다(복잡성)
- 컬렉터를 여러 단으로 연결하면 지연 시간이 늘어난다
- 전체 리소스 사용량이 늘어난다(비용)

<a id="multiple-collectors-and-the-single-writer-principle"></a>

## 여러 컬렉터와 단일 작성자 원칙

OTLP의 모든 메트릭 데이터 스트림에는 [단일 작성자](/docs/specs/otel/metrics/data-model/#single-writer)가 있어야 한다. 여러 컬렉터를 게이트웨이 구성으로 배포할 때는 모든 메트릭 데이터 스트림에 단일 작성자와 전역적으로 고유한 식별자가 있게 한다.

### 발생할 수 있는 문제

여러 애플리케이션이 같은 데이터를 동시에 수정하거나 보고하면 데이터가 손실되거나 품질이 떨어질 수 있다. 예를 들어 같은 리소스에 대해 여러 소스에서 온 데이터가 일관되지 않게 보일 수 있다. 리소스가 고유하게 식별되지 않아 서로 다른 소스가 덮어쓸 수 있기 때문이다.

데이터에 나타나는 패턴으로 이런 일이 벌어지고 있는지 어느 정도 파악할 수 있다. 예를 들어 눈으로 확인했을 때 같은 시계열에 설명할 수 없는 공백이나 급변이 있으면 여러 컬렉터가 같은 샘플을 보내고 있다는 단서일 수 있다. 백엔드에서 오류가 나타날 수도 있다. 예를 들어 Prometheus 백엔드에서는 다음과 같다.

`Error on ingesting out-of-order samples`

이 오류는 두 잡(job)에 동일한 타깃이 있고 타임스탬프 순서가 잘못되었음을 나타낼 수 있다. 예를 들면 다음과 같다.

- 메트릭 `M1`을 `T1`에 타임스탬프 13:56:04, 값 `100`으로 수신
- 메트릭 `M1`을 `T2`에 타임스탬프 13:56:24, 값 `120`으로 수신
- 메트릭 `M1`을 `T3`에 타임스탬프 13:56:04, 값 `110`으로 수신
- 메트릭 `M1`을 13:56:24 시각, 값 `120`으로 수신
- 메트릭 `M1`을 13:56:04 시각, 값 `110`으로 수신

### 모범 사례

- [Kubernetes attributes processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/k8sattributesprocessor)를
  사용해 여러 쿠버네티스 리소스에 레이블을
  추가한다.
- [resource detector processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/processor/resourcedetectionprocessor/README.md)를
  사용해 호스트에서 리소스 정보를 감지하고 리소스 메타데이터를
  수집한다.

## 다음 단계

에이전트 패턴과 게이트웨이 패턴을 [결합](/docs/collector/deploy/other/agent-to-gateway/)해 견고하고 확장 가능한 컬렉터 아키텍처를 만드는 방법을 알아본다.
