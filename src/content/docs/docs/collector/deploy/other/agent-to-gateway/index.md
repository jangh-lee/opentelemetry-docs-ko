---
title: 에이전트-게이트웨이 배포 패턴
description: 에이전트와 게이트웨이를 결합한 컬렉터 배포를 만드는 이유와 방법
sidebar:
  label: 에이전트-게이트웨이 패턴
---

[에이전트](/docs/collector/deploy/agent/)와 [게이트웨이](/docs/collector/deploy/gateway/)는 서로 다른 문제를 해결한다. 배포에서 둘을 결합하면 다음 문제를 해결하는 옵저버빌리티 아키텍처를 만들 수 있다.

- **관심사 분리**: 복잡한 구성과 처리 로직을 모든 머신이나 모든 노드에 두지
  않는다. 에이전트 구성은 작고 집중된 상태로 유지하고, 더 무거운 수집 작업은
  중앙 프로세서가 맡는다.
- **확장 가능한 비용 제어**: 여러 에이전트에서 텔레메트리를 받는 게이트웨이에서
  샘플링과 배치를 더 잘 결정한다. 게이트웨이는 완전한 트레이스를 포함한 전체
  그림을 볼 수 있으며 독립적으로 스케일할 수 있다.
- **보안과 안정성**: 에이전트에서 게이트웨이로 로컬 네트워크를 통해
  텔레메트리를 보낸다. 게이트웨이는 재시도를 처리하고 자격 증명을 관리할 수
  있는 안정적인 송신(egress) 지점이 된다.

## 에이전트-게이트웨이 아키텍처 예시

다음 다이어그램은 에이전트와 게이트웨이를 결합한 배포 아키텍처를 보여준다.

- 에이전트 컬렉터는 데몬셋 패턴으로 각 호스트에서 실행되며, 호스트에서 실행
  중인 서비스의 텔레메트리와 호스트 자체의 텔레메트리를 부하 분산과 함께
  수집한다.
- 게이트웨이 컬렉터는 에이전트에서 데이터를 받아 필터링, 샘플링 같은 중앙
  집중식 처리를 수행한 뒤 백엔드로 내보낸다.
- 애플리케이션은 호스트 내부 네트워크로 로컬 에이전트와 통신하고, 에이전트는
  클러스터 내부 네트워크로 게이트웨이와 통신하며, 게이트웨이는 TLS를 사용해
  외부 백엔드와 안전하게 통신한다.

```mermaid
graph TB
    subgraph "Local Networks"
        subgraph "Host 1"
            App1[Application]
            Agent1["Agent 1"]
        end

        subgraph "Host 2"
            App2[Application]
            Agent2["Agent 2"]
        end

        subgraph "Host N"
            AppN[Application]
            AgentN["Agent 3"]
        end
    end

    subgraph "Cluster Network"
        subgraph "Gateway Tier"
            Gateway1["Gateway 1"]
            Gateway2["Gateway 2"]
        end
    end

    subgraph "External Network"
        Backend["Observability<br/>backend"]
    end

    App1 -->|"OTLP<br/>(local)"| Agent1
    App2 -->|"OTLP<br/>(local)"| Agent2
    AppN -->|"OTLP<br/>(local)"| AgentN

    Agent1 -->|"OTLP/gRPC<br/>(internal)"| Gateway1
    Agent1 -.->|"load balancing<br/>for tail sampling"| Gateway2
    Agent2 -->|"OTLP/gRPC<br/>(internal)"| Gateway1
    Agent2 -.->|"load balancing<br/>for tail sampling"| Gateway2
    AgentN -->|"OTLP/gRPC<br/>(internal)"| Gateway2

    Gateway1 -->|"OTLP/gRPC<br/>(TLS)"| Backend
    Gateway2 -->|"OTLP/gRPC<br/>(TLS)"| Backend
```

## 이 패턴을 사용하는 경우

에이전트-게이트웨이 패턴은 더 단순한 배포 방식보다 운영 복잡도가 높다. 다음 기능 중 하나 이상이 필요할 때 이 패턴을 사용한다.

- **중앙 집중식 처리**: 테일 기반 샘플링, 고급 필터링, 데이터 변환 같은 복잡한
  처리 작업을 모든 호스트가 아니라 중앙에서 수행하려는 경우.

- **네트워크 격리**: 애플리케이션이 특정 송신 지점만 외부 백엔드와 통신할 수
  있는 제한된 네트워크 환경에서 실행되는 경우.

- **대규모 비용 최적화**: 백엔드로 데이터를 보내기 전에 완전한 트레이스
  데이터를 바탕으로 샘플링을 결정하거나 여러 소스에 걸쳐 집계해야 하는 경우.

## 더 단순한 패턴이 나은 경우

다음과 같은 경우에는 에이전트-게이트웨이 패턴이 필요하지 않을 수 있다.

- 애플리케이션이 OTLP를 사용해 텔레메트리를 백엔드로 직접 보낼 수 있다.
- 호스트별 메트릭이나 로그를 수집할 필요가 없다.
- 테일 기반 샘플링 같은 복잡한 처리가 필요하지 않다.
- 이 패턴이 주는 이점보다 운영의 단순함이 더 중요한 소규모 배포를 운영한다.

더 단순한 유스케이스에는 [에이전트](/docs/collector/deploy/agent/)만 또는 [게이트웨이](/docs/collector/deploy/gateway/)만 사용하는 방안을 고려한다.

## 구성 예시

다음 예시는 에이전트-게이트웨이 배포에서 에이전트와 게이트웨이의 일반적인 구성을 보여준다.

:::caution
모든 클라이언트가 로컬에 있을 때는 일반적으로 엔드포인트를 `localhost`에 바인딩하는 것이 바람직하지만, 이 문서의 예시 구성은 편의상 “지정되지 않은” 주소인 `0.0.0.0`을 사용한다. 컬렉터의 기본값은 `localhost`다. 엔드포인트 구성 값으로 둘 중 무엇을 선택할지에 관한 자세한 내용은 [서비스 거부 공격으로부터 보호하기](/docs/security/config-best-practices/#protect-against-denial-of-service-attacks)를 참고한다.
:::

### 부하 분산이 없는 에이전트 구성 예시

이 예시는 애플리케이션 텔레메트리와 호스트 메트릭을 수집해 게이트웨이로 전달하는 에이전트 구성을 보여준다. 테일 샘플링을 하거나, 누적 메트릭을 델타로 변환하거나, 다른 이유로 데이터 인식 라우팅이 필요하다면 데이터 인식 부하 분산 예시를 담은 [다음 구성](#example-agent-configuration-with-load-balancing)을 참고한다.

```yaml
receivers:
  # 애플리케이션에서 텔레메트리 수신
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317

  # 호스트 메트릭 수집
  host_metrics:
    scrapers:
      cpu:
      memory:
      disk:
      filesystem:
      network:

processors:
  # 호스트에 관한 리소스 속성을 감지해 추가
  resourcedetection:
    detectors: [env, system, docker]
    timeout: 5s

  # 메모리 문제 방지
  memory_limiter:
    check_interval: 1s
    limit_mib: 512

exporters:
  # 게이트웨이로 전송
  otlp:
    endpoint: otel-gateway:4317
    # 짧은 게이트웨이 중단을 흡수
    sending_queue:
      batch:
        sizer: items
        flush_timeout: 1s

service:
  pipelines:
    traces:
      receivers: [otlp]
      processors: [memory_limiter, resourcedetection]
      exporters: [otlp]
    metrics:
      receivers: [otlp, host_metrics]
      processors: [memory_limiter, resourcedetection]
      exporters: [otlp]
    logs:
      receivers: [otlp]
      processors: [memory_limiter, resourcedetection]
      exporters: [otlp]
```

<a id="example-agent-configuration-with-load-balancing"></a>

### 부하 분산을 사용하는 에이전트 구성 예시

이 예시는 로드 밸런싱 익스포터를 사용해 `traceID`를 기준으로 텔레메트리를 라우팅하도록 에이전트를 구성한다. 테일 기반 샘플링이나 누적-델타 메트릭 변환 같은 일부 처리에는 데이터 인식 라우팅이 필요하다.

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317

processors:
  memory_limiter:
    check_interval: 1s
    limit_mib: 512

exporters:
  # 트레이스 ID로 부하 분산
  load_balancing:
    resolver:
      dns:
        hostname: otel-gateway-headless
        port: 4317
    routing_key: traceID
    sending_queue:
      batch:
        sizer: items
        flush_timeout: 1s

service:
  pipelines:
    traces:
      receivers: [otlp]
      processors: [memory_limiter]
      exporters: [load_balancing]
```

### 게이트웨이 구성 예시

이 예시는 에이전트에서 데이터를 받아 테일 샘플링을 수행하고 백엔드로 내보내는 게이트웨이 구성을 보여준다.

```yaml
receivers:
  # 에이전트에서 수신
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317

processors:
  # 더 높은 한도로 메모리 문제 방지
  memory_limiter:
    check_interval: 1s
    limit_mib: 2048

  # 선택 사항: 테일 기반 샘플링
  tail_sampling:
    policies:
      # 오류가 있는 트레이스는 항상 샘플링
      - name: errors-policy
        type: status_code
        status_code: { status_codes: [ERROR] }
      # 그 밖의 트레이스는 10% 샘플링
      - name: probabilistic-policy
        type: probabilistic
        probabilistic: { sampling_percentage: 10 }

exporters:
  # 옵저버빌리티 백엔드로 내보내기
  otlp:
    endpoint: your-backend:4317
    headers:
      api-key: ${env:BACKEND_API_KEY}
    # 백엔드 중단을 흡수
    sending_queue:
      batch:
        sizer: items
        flush_timeout: 10s

service:
  pipelines:
    traces:
      receivers: [otlp]
      processors: [memory_limiter, tail_sampling]
      exporters: [otlp]
    metrics:
      receivers: [otlp]
      processors: [memory_limiter]
      exporters: [otlp]
    logs:
      receivers: [otlp]
      processors: [memory_limiter]
      exporters: [otlp]
```

## 에이전트와 게이트웨이의 프로세서

에이전트-게이트웨이 패턴에서는 데이터의 정확성이 유지되도록 텔레메트리를 주의해서 처리한다.

### 권장 처리

에이전트와 게이트웨이 모두 다음을 포함해야 한다.

- **Memory limiter 프로세서**: 메모리 사용량이 높을 때 백프레셔를 걸어 메모리
  부족 문제를 방지한다. 파이프라인의 첫 번째 프로세서로 구성한다. 에이전트는
  보통 더 작은 한도가 필요하고, 게이트웨이는 배치와 샘플링 작업에 더 많은
  메모리가 필요하다. 워크로드의 요구 사항과 사용 가능한 리소스에 따라 한도를
  조정한다.

- **배치**: 내보내기 전에 텔레메트리 데이터를 배치로 묶으면 효율을 높일 수
  있다. 에이전트는 지연 시간과 메모리 사용량을 최소화하도록 더 작은 배치
  크기와 짧은 타임아웃으로 구성한다. 게이트웨이는 처리량과 백엔드 효율을
  높이도록 더 큰 배치 크기와 긴 타임아웃으로 구성한다.

### 샘플링 고려 사항

- **확률적 샘플링**: 여러 컬렉터에 걸쳐 확률적 샘플링을 사용할 때는 일관된
  샘플링 결정을 위해 같은 해시 시드를 사용하게 한다.

- **테일 기반 샘플링**: 테일 기반 샘플링은 게이트웨이에만 구성한다. 프로세서가
  샘플링을 결정하려면 트레이스의 모든 스팬을 봐야 한다. 에이전트에서
  [`loadbalancingexporter`](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/exporter/loadbalancingexporter)를
  사용해 트레이스 ID별로 게이트웨이 인스턴스에 트레이스를 분산한다.

  :::caution
  테일 샘플링 프로세서는 한 트레이스의 모든 스팬이 같은 컬렉터 인스턴스에 도착해야만 정확하게 결정할 수 있다. 로드 밸런싱 익스포터는 트레이스 ID별 라우팅을 지원하지만, 여러 게이트웨이 인스턴스에서 테일 샘플링을 실행하는 것은 고급 구성이며, 백엔드가 바뀔 때 라우팅이 다시 분할되는 문제나 캐시와 결정의 일관성 같은 실질적인 주의 사항이 있다. 견고한 고정(sticky) 라우팅 전략이 없다면 신중하게 테스트하고 리소스가 충분한 단일 테일 샘플링 게이트웨이를 우선한다.
  :::

#### 테일 샘플링 아키텍처 예시

다음 다이어그램은 여러 게이트웨이 인스턴스에서 테일 기반 샘플링을 할 때 트레이스 ID 기반 부하 분산이 동작하는 방식을 보여준다.

`loadbalancingexporter`는 `traceID`를 사용해 어느 게이트웨이가 스팬을 받을지 결정한다.

- **traceID 0xf39**의 모든 스팬(어느 에이전트에서 왔든)은 Gateway 1로
  라우팅된다.
- **traceID 0x9f2**의 모든 스팬(어느 에이전트에서 왔든)은 Gateway 2로
  라우팅된다.
- **traceID 0x31c**의 모든 스팬(어느 에이전트에서 왔든)은 Gateway 3으로
  라우팅된다.

이 구성은 각 게이트웨이가 한 트레이스의 모든 스팬을 보게 해 정확한 테일 기반 샘플링 결정을 가능하게 한다.

```mermaid
graph LR
    subgraph Applications
        A1[App 1]
        A2[App 2]
        A3[App 3]
    end

    subgraph "Agent Collectors (DaemonSet)"
        AC1[Agent 1<br/>load_balancing]
        AC2[Agent 2<br/>load_balancing]
        AC3[Agent 3<br/>load_balancing]
    end

    subgraph "Gateway Collectors"
        GC1[Gateway 1<br/>tail_sampling]
        GC2[Gateway 2<br/>tail_sampling]
        GC3[Gateway 3<br/>tail_sampling]
    end

    subgraph Backends
        B1[Observability<br/>backend]
    end

    A1 -->|OTLP| AC1
    A2 -->|OTLP| AC2
    A3 -->|OTLP| AC3

    AC1 -->|traceID 0xf39| GC1
    AC1 -->|traceID 0x9f2| GC2
    AC1 -->|traceID 0x31c| GC3

    AC2 -->|traceID 0xf39| GC1
    AC2 -->|traceID 0x9f2| GC2
    AC2 -->|traceID 0x31c| GC3

    AC3 -->|traceID 0xf39| GC1
    AC3 -->|traceID 0x9f2| GC2
    AC3 -->|traceID 0x31c| GC3

    GC1 -->|OTLP| B1
    GC2 -->|OTLP| B1
    GC3 -->|OTLP| B1
```

### 그 밖의 처리 고려 사항

- **누적-델타 계산**: 누적-델타 메트릭 처리에는 데이터 인식 부하 분산이
  필요하다. 주어진 메트릭 시계열의 모든 포인트가 같은 게이트웨이 컬렉터에
  도달해야만 계산이 정확하기 때문이다. 에이전트-게이트웨이 배포에서
  [`cumulativetodelta` 프로세서](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/cumulativetodeltaprocessor)를
  사용할 때는 각 메트릭 스트림을 하나의 컬렉터로
  보내야 한다.

## 에이전트와 게이트웨이 간 통신

에이전트는 텔레메트리 데이터를 게이트웨이로 안정적으로 보내야 한다. 환경에 맞게 통신 프로토콜, 엔드포인트, 보안 설정을 구성한다.

### 프로토콜 선택

에이전트와 게이트웨이 간 통신에는 OTLP 프로토콜을 사용한다. OTLP는 OpenTelemetry 생태계 전반에서 호환성이 가장 좋다. 에이전트의 OTLP 익스포터가 게이트웨이의 OTLP 리시버로 데이터를 보내도록 구성한다.

쿠버네티스 환경에서는 엔드포인트 구성에 서비스 이름을 사용한다. 예를 들어 게이트웨이 서비스 이름이 `otel-gateway`라면 에이전트 익스포터에 `endpoint: otel-gateway:4317`을 구성한다.

### 재시도

에이전트와 게이트웨이 사이 또는 게이트웨이와 백엔드 사이의 일시적인 중단을 처리하도록 에이전트와 게이트웨이에 익스포터 큐와 재시도 설정(예: `retry_on_failure`나 `sending_queue` 설정)을 구성한다. 게이트웨이는 백엔드 중단을 처리하기 위해 더 큰 큐와 재시도 정책이 필요한 경우가 많다. 페이로드(payload)가 너무 커서 백엔드가 일시적으로 거부하는 일을 피하도록 배치에 `max_size`를 설정하는 것도 고려한다.

## 에이전트와 게이트웨이 스케일하기

텔레메트리 양이 늘어나면 컬렉터를 적절히 스케일해야 한다. 에이전트와 게이트웨이는 스케일 특성과 요구 사항이 다르다.

### 에이전트

에이전트는 각 호스트에서 실행되므로 보통 수평 스케일이 필요하지 않다. 대신 리소스 한도를 조정해 수직으로 스케일한다. CPU와 메모리 사용량은 컬렉터 [내부 메트릭](/docs/collector/internal-telemetry/)으로 모니터링할 수 있다.

### 게이트웨이

게이트웨이는 수직과 수평 모두로 스케일할 수 있다.

- **테일 샘플링을 사용하지 않는 경우**: 라운드 로빈 분배를 사용하는 아무 로드
  밸런서나 쿠버네티스 서비스를 사용한다. 모든 게이트웨이 인스턴스는 독립적으로
  동작한다.

  :::note
  메트릭을 내보내는 게이트웨이 인스턴스를 스케일할 때는 여러 컬렉터가 같은 시계열을 동시에 쓰지 않도록 배포가 단일 작성자 원칙을 따르게 한다. 자세한 내용은 [게이트웨이 배포 문서](/docs/collector/deploy/gateway/#multiple-collectors-and-the-single-writer-principle)를 참고한다.
  :::

- **테일 샘플링을 사용하는 경우**: `loadbalancingexporter`를 사용하는
  에이전트를 배포해 스팬을 트레이스 ID별로 라우팅하고, 한 트레이스의 모든
  스팬이 같은 게이트웨이 인스턴스로 가게 한다.

쿠버네티스에서 자동 스케일을 하려면 CPU나 메모리 메트릭을 기반으로 하는 [Horizontal Pod Autoscaling(HPA)](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/)을 사용한다. 워크로드 패턴에 따라 게이트웨이를 스케일하도록 HPA를 구성한다.

## 추가 자료

자세한 내용은 다음 문서를 참고한다.

- [컬렉터 벤치마크](/docs/collector/benchmarks/)
- [컬렉터 구성](/docs/collector/configuration/)
- [Cumulative-to-delta 프로세서](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/cumulativetodeltaprocessor)
- [로드 밸런싱 익스포터](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/exporter/loadbalancingexporter)
- [Memory limiter 프로세서](https://github.com/open-telemetry/opentelemetry-collector/tree/main/processor/memorylimiterprocessor)
- [테일 샘플링 프로세서](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/tailsamplingprocessor)
