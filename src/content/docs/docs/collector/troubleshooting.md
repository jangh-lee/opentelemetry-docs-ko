---
title: 문제 해결
description: 컬렉터 문제 해결 권장 사항
---

이 페이지에서는 OpenTelemetry 컬렉터의 상태와 성능 문제를 해결하는 방법을 알아본다.

## 문제 해결 도구

컬렉터는 문제 디버깅에 사용할 수 있는 다양한 메트릭, 로그, 익스텐션을 제공한다.

### 내부 텔레메트리

컬렉터 자체의 [내부 텔레메트리](/docs/collector/internal-telemetry/)를 구성하고 사용해 성능을 모니터링할 수 있다.

### 로컬 익스포터

구성 검증이나 네트워크 디버깅 같은 일부 유형의 문제는 로컬 로그로 출력하도록 구성한 컬렉터에 소량의 테스트 데이터를 보내 확인할 수 있다. [로컬 익스포터](https://github.com/open-telemetry/opentelemetry-collector/tree/main/exporter#general-information)를 사용하면 컬렉터가 처리하는 데이터를 검사할 수 있다.

실시간 문제 해결에는 [`debug` 익스포터](https://github.com/open-telemetry/opentelemetry-collector/blob/main/exporter/debugexporter/README.md) 사용을 고려한다. 이 익스포터로 컬렉터가 데이터를 수신, 처리, 내보내는지 확인할 수 있다. 예를 들면 다음과 같다.

```yaml
receivers:
  zipkin:
exporters:
  debug:
service:
  pipelines:
    traces:
      receivers: [zipkin]
      processors: []
      exporters: [debug]
```

테스트를 시작하려면 Zipkin 페이로드를 만든다. 예를 들어 다음 내용의 `trace.json` 파일을 만든다.

```json
[
  {
    "traceId": "5982fe77008310cc80f1da5e10147519",
    "parentId": "90394f6bcffb5d13",
    "id": "67fae42571535f60",
    "kind": "SERVER",
    "name": "/m/n/2.6.1",
    "timestamp": 1516781775726000,
    "duration": 26000,
    "localEndpoint": {
      "serviceName": "api"
    },
    "remoteEndpoint": {
      "serviceName": "apip"
    },
    "tags": {
      "data.http_response_code": "201"
    }
  }
]
```

컬렉터를 실행한 상태에서 이 페이로드를 컬렉터로 보낸다.

```shell
curl -X POST localhost:9411/api/v2/spans -H'Content-Type: application/json' -d @trace.json
```

다음과 같은 로그 항목이 표시된다.

```shell
2023-09-07T09:57:43.468-0700    info    TracesExporter  {"kind": "exporter", "data_type": "traces", "name": "debug", "resource spans": 1, "spans": 2}
```

페이로드 전체가 출력되도록 `debug` 익스포터를 구성할 수도 있다.

```yaml
exporters:
  debug:
    verbosity: detailed
```

수정한 구성으로 앞의 테스트를 다시 실행하면 로그 출력은 다음과 같다.

```shell
2023-09-07T09:57:12.820-0700    info    TracesExporter  {"kind": "exporter", "data_type": "traces", "name": "debug", "resource spans": 1, "spans": 2}
2023-09-07T09:57:12.821-0700    info    ResourceSpans #0
Resource SchemaURL: https://opentelemetry.io/schemas/1.4.0
Resource attributes:
     -> service.name: Str(telemetrygen)
ScopeSpans #0
ScopeSpans SchemaURL:
InstrumentationScope telemetrygen
Span #0
    Trace ID       : 0c636f29e29816ea76e6a5b8cd6601cf
    Parent ID      : 1a08eba9395c5243
    ID             : 10cebe4b63d47cae
    Name           : okey-dokey
    Kind           : Internal
    Start time     : 2023-09-07 16:57:12.045933 +0000 UTC
    End time       : 2023-09-07 16:57:12.046058 +0000 UTC
    Status code    : Unset
    Status message :
Attributes:
     -> span.kind: Str(server)
     -> net.peer.ip: Str(1.2.3.4)
     -> peer.service: Str(telemetrygen)
```

### 컬렉터 컴포넌트 확인

다음 하위 명령으로 컬렉터 배포판에서 사용할 수 있는 컴포넌트와 안정성 수준을 나열한다. 출력 형식은 버전에 따라 바뀔 수 있다.

```shell
otelcol components
```

출력 예시:

```yaml
buildinfo:
  command: otelcol
  description: OpenTelemetry Collector
  version: 0.96.0
receivers:
  - name: opencensus
    stability:
      logs: Undefined
      metrics: Beta
      traces: Beta
  - name: prometheus
    stability:
      logs: Undefined
      metrics: Beta
      traces: Undefined
  - name: zipkin
    stability:
      logs: Undefined
      metrics: Undefined
      traces: Beta
  - name: otlp
    stability:
      logs: Beta
      metrics: Stable
      traces: Stable
processors:
  - name: resource
    stability:
      logs: Beta
      metrics: Beta
      traces: Beta
  - name: span
    stability:
      logs: Undefined
      metrics: Undefined
      traces: Alpha
  - name: probabilistic_sampler
    stability:
      logs: Alpha
      metrics: Undefined
      traces: Beta
exporters:
  - name: otlp
    stability:
      logs: Beta
      metrics: Stable
      traces: Stable
  - name: otlphttp
    stability:
      logs: Beta
      metrics: Stable
      traces: Stable
  - name: debug
    stability:
      logs: Development
      metrics: Development
      traces: Development
  - name: prometheus
    stability:
      logs: Undefined
      metrics: Beta
      traces: Undefined
connectors:
  - name: forward
    stability:
      logs-to-logs: Beta
      logs-to-metrics: Undefined
      logs-to-traces: Undefined
      metrics-to-logs: Undefined
      metrics-to-metrics: Beta
      traces-to-traces: Beta
extensions:
  - name: zpages
    stability:
      extension: Beta
  - name: health_check
    stability:
      extension: Beta
  - name: pprof
    stability:
      extension: Beta
```

### 익스텐션

다음은 컬렉터 디버깅을 위해 활성화할 수 있는 익스텐션이다.

#### 성능 프로파일러(pprof)

[pprof 익스텐션](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/extension/pprofextension/README.md)은 로컬에서 `1777` 포트로 사용할 수 있으며, 실행 중인 컬렉터를 프로파일링할 수 있다. 고급 유스케이스이며 대부분의 상황에서는 필요하지 않다.

#### zPages

[zPages 익스텐션](https://github.com/open-telemetry/opentelemetry-collector/tree/main/extension/zpagesextension/README.md)은 로컬에서 `55679` 포트로 노출되며, 컬렉터의 리시버와 익스포터에서 실시간 데이터를 검사하는 데 사용할 수 있다.

`/debug/tracez`에서 노출되는 TraceZ 페이지는 다음과 같은 트레이스 작업을 디버깅하는 데 유용하다.

- 지연 문제. 애플리케이션에서 느린 부분을 찾는다.
- 데드락과 계측 문제. 끝나지 않는 실행 중인 스팬을 식별한다.
- 오류. 어떤 유형의 오류가 어디에서 발생하는지 파악한다.

`zpages`에는 컬렉터가 직접 내보내지 않는 오류 로그가 있을 수 있다.

컨테이너 환경에서는 이 포트를 로컬에만 두지 않고 공용 인터페이스에 노출해야 할 수 있다. `endpoint`는 `extensions` 구성 섹션에서 설정한다.

```yaml
extensions:
  zpages:
    endpoint: 0.0.0.0:55679
```

<a id="checklist-for-debugging-complex-pipelines"></a>

## 복잡한 파이프라인 디버깅 체크리스트

텔레메트리가 여러 컬렉터와 네트워크를 거치면 문제를 격리하기 어려울 수 있다. 파이프라인에서 텔레메트리가 컬렉터나 다른 컴포넌트를 거치는 각 "홉"마다 다음을 확인하는 것이 중요하다.

- 컬렉터 로그에 오류 메시지가 있는가?
- 이 컴포넌트는 텔레메트리를 어떻게 수집하는가?
- 이 컴포넌트는 텔레메트리를 어떻게 수정하는가(예: 샘플링이나 마스킹)?
- 이 컴포넌트는 텔레메트리를 어떻게 내보내는가?
- 텔레메트리의 형식은 무엇인가?
- 다음 홉은 어떻게 구성되어 있는가?
- 데이터의 유입이나 유출을 막는 네트워크 정책이 있는가?

## 쿠버네티스 환경에서의 문제 해결

쿠버네티스에서 OpenTelemetry 컬렉터를 실행할 때는 [임시 디버그 컨테이너](https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/#ephemeral-container)를 사용해 컬렉터 관련 문제를 조사할 수 있다.

## 흔한 컬렉터 문제

이 절에서는 흔한 컬렉터 문제를 해결하는 방법을 다룬다.

### 컬렉터에 데이터 문제가 있는 경우

컬렉터와 그 컴포넌트에 데이터 문제가 생길 수 있다.

#### 컬렉터가 데이터를 버리는 경우

컬렉터가 데이터를 버리는 이유는 다양하지만, 가장 흔한 이유는 다음과 같다.

- 컬렉터의 크기 산정이 잘못되어 받는 속도만큼 빠르게 데이터를 처리하고 내보낼
  수 없다.
- 익스포터 대상을 사용할 수 없거나 데이터를 너무 느리게 받는다.

데이터 버림을 줄이려면 활성화한 익스포터에 [queued retry 옵션](https://github.com/open-telemetry/opentelemetry-collector/tree/main/exporter/exporterhelper#configuration)을 구성한다. 특히 [전송 큐 배치 설정](https://github.com/open-telemetry/opentelemetry-collector/tree/main/exporter/exporterhelper#sending-queue-batch-settings)을 구성한다.

#### 컬렉터가 데이터를 받지 않는 경우

컬렉터가 데이터를 받지 않는 이유는 다음과 같을 수 있다.

- 네트워크 구성 문제.
- 잘못된 리시버 구성.
- 잘못된 클라이언트 구성.
- 리시버가 `receivers` 섹션에 정의되어 있지만 어떤 `pipelines`에서도
  활성화되지 않았다.

컬렉터의 [로그](/docs/collector/internal-telemetry/#configure-internal-logs)와 [zPages](https://github.com/open-telemetry/opentelemetry-collector/blob/main/extension/zpagesextension/README.md)에서 잠재 문제를 확인한다.

#### 컬렉터가 데이터를 처리하지 않는 경우

처리 문제는 대부분 프로세서의 동작 방식을 잘못 이해했거나 프로세서를 잘못 구성해 생긴다. 예를 들면 다음과 같다.

- attributes 프로세서는 스팬의 "태그"에만 동작한다. 스팬 이름은 span 프로세서가
  처리한다.
- 트레이스 데이터용 프로세서(테일 샘플링 제외)는 개별 스팬에만 동작한다.

#### 컬렉터가 데이터를 내보내지 않는 경우

컬렉터가 데이터를 내보내지 않는 이유는 다음과 같을 수 있다.

- 네트워크 구성 문제.
- 잘못된 익스포터 구성.
- 대상을 사용할 수 없다.

컬렉터의 [로그](/docs/collector/internal-telemetry/#configure-internal-logs)와 [zPages](https://github.com/open-telemetry/opentelemetry-collector/blob/main/extension/zpagesextension/README.md)에서 잠재 문제를 확인한다.

데이터 내보내기가 동작하지 않는 원인은 방화벽, DNS, 프록시 문제 같은 네트워크 구성 문제인 경우가 많다. 컬렉터는 [프록시를 지원한다](https://github.com/open-telemetry/opentelemetry-collector/tree/main/exporter#proxy-support).

### 컬렉터에 제어 문제가 있는 경우

컬렉터가 시작에 실패하거나 예기치 않게 종료되거나 재시작할 수 있다.

#### 컬렉터가 종료되거나 재시작하는 경우

컬렉터가 종료되거나 재시작하는 원인은 다음과 같을 수 있다.

- [`memory_limiter` 프로세서](https://github.com/open-telemetry/opentelemetry-collector/blob/main/processor/memorylimiterprocessor/README.md)가
  없거나 잘못 구성되어 생기는 메모리 압박.
- 부하에 맞지 않는 크기 산정.
- 잘못된 구성. 예를 들어 사용 가능한 메모리보다 크게 설정한 큐 크기.
- 인프라 리소스 제한. 예를 들어 쿠버네티스.

#### Windows 도커 컨테이너에서 컬렉터가 시작하지 않는 경우

v0.90.1 이하에서는 컬렉터가 Windows 도커 컨테이너에서 시작하지 못하고 `The service process could not connect to the service controller` 오류 메시지를 낼 수 있다. 이 경우 `NO_WINDOWS_SERVICE=1` 환경 변수를 설정해, 컬렉터가 Windows 서비스로 실행하려 하지 않고 대화형 터미널에서 실행하는 것처럼 시작하도록 강제해야 한다.

### 컬렉터에 구성 문제가 있는 경우

컬렉터는 구성 문제 때문에 문제를 겪을 수 있다.

#### null 맵

여러 구성을 해석할 때는 나중 구성의 값이 null이어도 이전 구성의 값은 제거되고 나중 구성이 우선한다. 다음 방법으로 이 문제를 해결할 수 있다.

- 빈 맵은 `processors:` 대신 `processors: {}`처럼 `{}`로 표현한다.
- `processors:` 같은 빈 구성은 구성에서 생략한다.

자세한 내용은 [confmap 문제 해결](https://github.com/open-telemetry/opentelemetry-collector/blob/main/confmap/README.md#null-maps)을 참고한다.
