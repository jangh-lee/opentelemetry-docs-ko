---
title: 성능
description: OpenTelemetry 컬렉터의 성능을 측정하고 평가한다.
---

OpenTelemetry 컬렉터의 성능은 구성, 처리하는 텔레메트리의 특성과 양, 배포 환경에서 사용할 수 있는 리소스에 따라 달라진다.

이러한 요소가 리소스 소비와 텔레메트리 전달에 어떤 영향을 주는지 이해하면 구성과 배포를 근거 있게 결정할 수 있다.

## 성능 기준선 수립

컬렉터 구성을 최적화하기 전에 이후 측정값과 비교할 수 있는 기준선을 수립한다.

성능 기준선에는 알려진 워크로드에서의 리소스 소비와 텔레메트리 전달 상태가 담겨야 한다.

### 측정 항목

컬렉터 성능을 평가할 때는 다음을 고려한다.

- **CPU 사용량**: 컬렉터가 소비하는 연산 리소스.
- **메모리 사용량**: 텔레메트리를 수신, 처리, 내보내는 데 필요한 메모리.
- **처리량**: 단위 시간당 수신하고 내보낸 텔레메트리 항목 수.
- **텔레메트리 전달**: 텔레메트리가 성공적으로 내보내지는지, 거부되는지,
  내보내기에 실패하는지 여부.
- **큐 사용률**: 해당하는 경우, 익스포터 큐가 차 있는 정도.

컬렉터의 [내부 텔레메트리](/docs/collector/internal-telemetry/)를 사용해 이 지표를 관찰한다.

### 테스트 조건 정의

성능 측정 결과를 비교하고 재현할 수 있도록 다음을 기록한다.

- 컬렉터 버전과 배포판.
- 컬렉터 구성.
- 사용 가능한 CPU와 메모리 리소스.
- 텔레메트리 시그널, 데이터양, 워크로드 특성.
- 테스트 시간과 워밍업 기간.
- 내보내기 대상과 그 구성.

컬렉터 구성을 비교할 때는 테스트 조건을 일정하게 유지하고 구성 변수를 한 번에 하나만 바꾼다.

CPU나 메모리 사용량이 줄었더라도 컬렉터가 의도보다 적은 텔레메트리를 내보낸다면 성능이 개선되었다고 볼 수 없다.

## Telemetrygen으로 성능 측정

[Telemetrygen](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/cmd/telemetrygen)은 합성 트레이스, 메트릭, 로그를 생성하는 유틸리티다. 컬렉터 성능 평가용 통제된 워크로드를 만드는 데 사용할 수 있다.

다음 예제는 최소 컬렉터 구성으로 트레이스 처리의 기준선을 수립한다. 프로세서나 외부 텔레메트리 백엔드 없이 리소스 소비와 처리량을 측정한다.

### 사전 준비

- [OTLP 리시버](https://github.com/open-telemetry/opentelemetry-collector/tree/main/receiver/otlpreceiver)와
  [nop 익스포터](https://github.com/open-telemetry/opentelemetry-collector/tree/main/exporter/nopexporter)가
  포함된
  [OpenTelemetry 컬렉터 배포판](/docs/collector/distributions/).
- Telemetrygen.
- 도커.
- 컬렉터의 내부 메트릭을 가져올 `curl` 같은 도구.

실험 전반에서 컬렉터와 Telemetrygen의 버전을 고정해 사용한다. 이 버전을 측정값과 함께 기록한다.

### 컬렉터 구성

다음 구성으로 `collector-config.yaml` 파일을 만든다.

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317

exporters:
  nop:

service:
  telemetry:
    metrics:
      readers:
        - pull:
            exporter:
              prometheus:
                host: 0.0.0.0
                port: 8888

  pipelines:
    traces:
      receivers: [otlp]
      exporters: [nop]
```

이 구성은 다음 컴포넌트를 사용한다.

- OTLP 리시버는 gRPC로 트레이스를 받는다.
- nop 익스포터는 받은 텔레메트리를 외부 대상으로 전달하지 않고 버린다.
- 컬렉터는 8888 포트에서 내부 메트릭을 프로메테우스 형식으로 노출한다.

nop 익스포터를 사용하면 텔레메트리를 외부 백엔드로 내보낼 때 생기는 추가 네트워크 및 처리 오버헤드를 실험에서 배제할 수 있다.

### 컬렉터 시작

`<version>`을 평가하려는 컬렉터 버전으로 바꾸고 도커로 컬렉터를 실행한다.

```sh
docker run --rm -d \
  --name otel-collector \
  -p 127.0.0.1:4317:4317 \
  -p 127.0.0.1:8888:8888 \
  -v "$(pwd)/collector-config.yaml:/etc/otelcol-contrib/config.yaml:ro" \
  otel/opentelemetry-collector-contrib:<version>
```

컬렉터가 실행 중이고 내부 메트릭에 접근할 수 있는지 확인한다.

```sh
curl http://localhost:8888/metrics
```

텔레메트리를 생성하기 전에 유휴 상태에서 컬렉터의 리소스 소비를 관찰한다.

```sh
docker stats otel-collector
```

### 통제된 워크로드 생성

Telemetrygen으로 트레이스를 생성해 컬렉터의 OTLP 리시버로 보낸다.

먼저 짧은 워크로드를 생성해 컬렉터를 워밍업한다.

```sh
telemetrygen traces \
  --otlp-endpoint localhost:4317 \
  --otlp-insecure \
  --rate 1000 \
  --duration 30s
```

워밍업 기간이 끝나면 같은 속도로 더 오래 워크로드를 생성한다.

```sh
telemetrygen traces \
  --otlp-endpoint localhost:4317 \
  --otlp-insecure \
  --rate 1000 \
  --duration 2m
```

`--rate` 파라미터는 설정한 트레이스 생성 속도를 제어한다. 실제 처리량은 워크로드 특성과 Telemetrygen 및 컬렉터가 사용할 수 있는 리소스에 따라 달라진다.

트레이스 하나에는 스팬이 여러 개 있을 수 있다. 설정한 트레이스 생성 속도가 컬렉터가 수신하는 스팬 수와 같다고 가정하지 않는다.

`--otlp-insecure` 옵션은 이 로컬 실험을 위해 전송 보안을 비활성화한다. 신뢰할 수 없는 네트워크를 거쳐 텔레메트리를 보낼 때는 적절한 전송 보안을 사용한다.

### 성능 측정값 수집

워크로드가 실행되는 동안 다음 방법으로 컬렉터의 리소스 소비를 모니터링한다.

```sh
docker stats otel-collector
```

테스트 전반에 걸쳐 일정한 간격으로 CPU와 메모리 사용량을 기록한다. 한 번의 관측으로는 리소스 소비의 변동이나 최고치를 포착하지 못할 수 있다.

측정 대상 워크로드 전후에 컬렉터의 내부 메트릭을 가져온다.

```sh
curl -s http://localhost:8888/metrics > metrics-before.txt
```

```sh
curl -s http://localhost:8888/metrics > metrics-after.txt
```

첫 번째 스냅샷은 워밍업 기간 이후, 측정 대상 워크로드를 시작하기 전에 수집한다. 두 번째 스냅샷은 워크로드가 끝나고 텔레메트리 처리가 안정된 뒤에 수집한다.

다음 내부 메트릭 계열은 기준선을 평가하는 데 유용하다.

| Metric | 설명 |
| ------------------------------------ | ----------------------------------------------------- |
| `otelcol_process_cpu_seconds` | 컬렉터가 소비한 누적 CPU 시간. |
| `otelcol_process_memory_rss` | 컬렉터 프로세스의 상주 메모리 사용량. |
| `otelcol_receiver_accepted_spans` | 리시버가 수락한 스팬 수. |
| `otelcol_receiver_refused_spans` | 리시버가 거부한 스팬 수. |
| `otelcol_exporter_sent_spans` | 익스포터가 성공적으로 처리한 스팬 수. |
| `otelcol_exporter_send_failed_spans` | 익스포터가 보내지 못한 스팬 수. |

노출되는 메트릭 이름에는 컬렉터 버전과 프로메테우스 노출 설정에 따라 추가 접미사가 붙을 수 있다.

사용 가능한 메트릭과 구성에 대한 자세한 내용은 [컬렉터 내부 텔레메트리](/docs/collector/internal-telemetry/)를 참고한다.

### 결과 해석

누적 메트릭은 워크로드 전후 측정값의 차이를 계산한다.

예를 들어 평균 스팬 수집 처리량은 수락된 스팬의 증가분을 측정 시간(초)으로 나누어 계산한다.

다음을 평가한다.

- 워크로드 중 평균 및 최고 CPU 사용량.
- 워크로드 중 평균 및 최고 메모리 사용량.
- 리시버가 수락하고 거부한 스팬 수.
- 익스포터가 성공적으로 처리한 스팬 수.
- 실패한 내보내기 수.
- 측정 기간의 평균 스팬 처리량.

이 구성에서 컬렉터는 의도적으로 스팬을 필터링하거나 샘플링하지 않는다. 처리가 안정된 뒤 수락된 스팬과 익스포터가 성공적으로 처리한 스팬 사이에 예상 밖의 차이가 있으면 원인을 조사한다.

결과를 테스트 조건과 함께 기록한다. 리소스 소비와 처리량의 변동성을 고려해 실험을 여러 번 반복한다.

이후 구성 변경을 평가할 때 이 측정값을 기준으로 사용한다.

### 한계

이 예제는 최소 컬렉터 파이프라인의 기준선을 수립한다. 프로덕션 배포의 성능을 나타내지는 않는다.

다음 한계를 고려한다.

- nop 익스포터는 외부 텔레메트리 백엔드에서 발생하는 네트워크 오버헤드,
  지연, 백프레셔를 재현하지 않는다.
- 합성 텔레메트리는 프로덕션 워크로드의 특성을 반영하지 않을 수 있다.
- Telemetrygen과 컬렉터를 같은 호스트에서 실행하면 리소스 경합이 생길 수 있다.
- 프로세서가 없으므로 기준선에는 변환, 필터링, 샘플링 등 처리 작업이
  반영되지 않는다.

성능 측정값은 실험에 사용한 구성, 워크로드, 컬렉터 버전, 배포 환경에 한정된다.

### 정리

실험을 마치면 컬렉터를 중지한다.

```sh
docker stop otel-collector
```

## 구성 오버헤드 이해

성능 기준선을 수립하면 개별 구성 선택이 컬렉터의 리소스 소비, 처리량, 텔레메트리 전달에 어떤 영향을 주는지 평가할 수 있다.

다음 절에서는 구성 오버헤드의 흔한 원인과 변경을 평가할 때 고려할 성능 지표를 설명한다.

### 익스포터 큐잉과 배치 처리

배치 처리는 텔레메트리를 더 큰 내보내기 요청으로 묶어 네트워크 요청 빈도와 관련 처리 오버헤드를 줄인다. 하지만 메모리 소비와 텔레메트리 전달 지연이 늘어날 수도 있다.

전송 큐를 지원하는 익스포터는 익스포터 안에서 직접 배치 처리를 구성할 수 있다. 이 방식은 큐잉과 배치 처리 동작을 통합하므로 큐 용량, 배치 크기, 내보내기 동시성, 백프레셔를 제어할 수 있다.

익스포터 큐잉과 배치 처리를 평가할 때는 다음을 고려한다.

- 큐 용량과 크기 단위는 버퍼링할 수 있는 텔레메트리 양에 영향을 준다.
- 배치 크기와 플러시 타임아웃은 내보내기 요청 빈도와 텔레메트리 전달 지연에
  영향을 준다.
- 내보내기 동시성은 리소스 소비와 처리량에 영향을 준다.
- 큐와 배치 크기를 항목이나 바이트 단위로 측정하면 요청 수를 세는 방식보다
  처리 오버헤드가 추가로 생긴다.

이 설정을 수정할 때는 CPU 사용량, 메모리 소비, 텔레메트리 처리량, 큐 사용률, 내보내기 실패를 모니터링한다.

`batch` 프로세서는 사용 중단(deprecated)되었다. 지원되는 경우 익스포터 수준의 배치 처리를 우선 사용한다. 처리 파이프라인 안에서 배치 처리가 필요하다면 `queue_batch` 프로세서를 고려한다.

마이그레이션 안내와 추가 구성 고려 사항은 [컬렉터 배치 프로세서 사용 중단](/blog/2026/collector-batching-migration/)을 참고한다.

### 리소스 감지와 속성 처리

리소스 감지와 메타데이터 보강은 호스트, 클라우드, 쿠버네티스, 워크로드 정보 같은 인프라 컨텍스트를 텔레메트리에 추가한다. 성능 영향은 이 정보를 어떻게 발견하고 캐시하며 수신 텔레메트리에 붙이는지에 따라 달라진다.

[리소스 감지 프로세서](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/resourcedetectionprocessor)와
[쿠버네티스 속성 프로세서](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/k8sattributesprocessor)를
비롯한 여러 컬렉터 컴포넌트가 이 보강을 수행할 수 있다.

다음 성능 특성을 고려한다.

- **리소스 감지:** 감지기는 호스트나 클라우드 메타데이터 소스를 조회할 수
  있다. 외부 조회는 초기화 오버헤드를 일으키며 추가 네트워크 요청이 필요할 수
  있다. `refresh_interval`로 주기적 감지를 구성하면 런타임에도 이 작업이
  수행될 수 있다.
- **쿠버네티스 메타데이터 캐싱:** 쿠버네티스 속성 프로세서는 수신 텔레메트리를
  파드 메타데이터와 연결하기 위해 쿠버네티스 리소스의 인메모리 캐시를
  유지한다. 메모리 소비는 모니터링하는 리소스 수와 보관하는 메타데이터에 따라
  달라진다.
- **메타데이터 추출:** 쿠버네티스 레이블, 어노테이션, 워크로드 메타데이터를
  추가로 추출하면 유지하고 텔레메트리에 붙이는 정보의 양이 늘어난다. 다운스트림
  소비자에게 필요한 속성만 추출한다.
- **파드 연결:** 프로세서는 연결 규칙을 평가해 수신 텔레메트리를 쿠버네티스
  리소스와 매칭한다. 구성한 연결 소스와 일치하는 리소스 속성의 유무가 이 처리에
  영향을 준다.

쿠버네티스 배포에서는 적절한 경우 노드나 네임스페이스 기준으로 모니터링 대상 파드를 필터링하는 것을 고려한다. 예를 들어 데몬셋(DaemonSet)으로 배포한 에이전트는 노드 필터링으로 모니터링하는 쿠버네티스 리소스를 제한할 수 있다.

리소스 감지나 메타데이터 추출 설정을 바꿀 때는 컬렉터의 메모리 소비, CPU 사용량, 텔레메트리 처리량을 모니터링한다. 쿠버네티스 배포에서는 메타데이터 캐시 크기와 쿠버네티스 리소스 업데이트 양도 함께 고려한다.

### 텔레메트리 속성 변환

[transform 프로세서](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/transformprocessor)는
OpenTelemetry Transformation Language(OTTL)를 사용해 구성한 구문에 따라 텔레메트리를 수정한다.

변환은 텔레메트리 양과 수행하는 작업의 복잡도에 따라 처리 오버헤드를 일으킬 수 있다.

다음을 고려한다.

- 텔레메트리 항목마다 실행하는 변환 구문 수.
- 텔레메트리를 선택하는 데 사용하는 조건과 표현식의 복잡도.
- 속성값을 파싱, 변환, 조작하는 작업.
- 추가, 수정, 제거하는 속성 수.

예를 들어 들어오는 모든 스팬에 변환을 적용하는 것과 특정 조건에 맞는 스팬에만 적용하는 것은 처리 비용이 다르다.

변환을 평가할 때는 CPU 사용량, 메모리 소비, 텔레메트리 처리량, 텔레메트리 페이로드 크기 변화를 모니터링한다.

추가 안내는
[Transform 프로세서 문서](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/transformprocessor)와
[OTTL 문서](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/pkg/ottl)를 참고한다.

### 리시버 수집 간격

텔레메트리를 주기적으로 수집하는 리시버는 수집 간격과 수집하는 데이터양에 따라 리소스 소비 수준이 달라질 수 있다.

수집 간격이 짧으면 시간 해상도가 높아지지만, 수집 오버헤드와 이후 파이프라인 컴포넌트가 처리하는 텔레메트리 양도 늘어날 수 있다.

수집 간격이 길면 리소스 소비와 텔레메트리 양을 줄일 수 있지만 짧게 지속되는 변화를 파악하기 어려워질 수 있다.

리시버 수집 간격을 평가할 때는 다음을 고려한다.

- 텔레메트리 수집 빈도와 비용.
- 모니터링하는 리소스 수와 수집하는 메트릭 수.
- 텔레메트리 양이 이후 파이프라인 컴포넌트에 미치는 영향.
- 모니터링 유스케이스에 필요한 시간 해상도.

수집 간격을 수정할 때는 CPU 사용량, 메모리 소비, 수집한 텔레메트리 양, 텔레메트리 처리량을 모니터링한다.

수집 간격 설정은 리시버마다 다르다. 구성 예시는
[호스트 메트릭 리시버](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/receiver/hostmetricsreceiver)와
[프로메테우스 리시버](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/receiver/prometheusreceiver)를
참고한다.

## 관련 자료

- [컬렉터 내부 텔레메트리](/docs/collector/internal-telemetry/)
- [컬렉터 벤치마크](/docs/collector/benchmarks/)
- [컬렉터 문제 해결](/docs/collector/troubleshooting/)
