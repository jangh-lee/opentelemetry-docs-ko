---
title: 내부 텔레메트리
---

모든 OpenTelemetry 컬렉터 인스턴스의 상태는 자체 내부 텔레메트리를 확인해 점검할 수 있다. 이 텔레메트리와, 컬렉터를 [모니터링](#use-internal-telemetry-to-monitor-the-collector)하고 [문제를 해결](/docs/collector/troubleshooting/)하는 데 도움이 되도록 구성하는 방법을 알아본다.

:::caution
컬렉터는 내부 텔레메트리를 내보내는 방식을 구성하는 데 OpenTelemetry SDK의 [선언적 구성 스키마](https://github.com/open-telemetry/opentelemetry-configuration)를 사용한다. 이 스키마는 아직 [개발 중](/docs/specs/otel/document-status/)이며 향후 릴리스에서 **호환성이 깨지는 변경**이 있을 수 있다. 1.0 스키마 릴리스가 나올 때까지는 이전 스키마를 계속 지원하고, 1.0 이전 스키마를 제거하기 전에 사용자가 구성을 업데이트할 전환 기간을 제공할 예정이다. 자세한 내용과 진행 상황은 [이슈 #10808](https://github.com/open-telemetry/opentelemetry-collector/issues/10808)을 참고한다.
:::

<a id="activate-internal-telemetry-in-the-collector"></a>

## 컬렉터에서 내부 텔레메트리 활성화하기

기본적으로 컬렉터는 자체 텔레메트리를 두 가지 방식으로 노출한다.

- 내부 [메트릭](#configure-internal-metrics)은 Prometheus 인터페이스로
  노출되며 기본 포트는 `8888`이다.
- [로그](#configure-internal-logs)는 기본적으로 `stderr`로 출력된다.

### 리소스 속성 구성하기

컬렉터는 `service.name`, `service.version`, `service.instance.id`(무작위 생성) 리소스 속성을 내부 텔레메트리 시그널에 자동으로 붙인다. 속성 값을 `null`로 설정하면 비활성화할 수 있다(예: `service.name: null`).

컬렉터의 내부 텔레메트리 시그널(트레이스, 메트릭, 로그)에 리소스 속성을 추가하려면 `service::telemetry::resource` 아래에 설정한다.

```yaml
service:
  telemetry:
    resource:
      attribute_key: 'attribute_value'
```

<a id="configure-internal-metrics"></a>

### 내부 메트릭 구성하기

#### 내부 메트릭용 OTLP 익스포터

컬렉터가 내부 메트릭을 생성하고 노출하는 방식을 구성할 수 있다. 기본적으로 컬렉터는 자신에 관한 기본 메트릭을 생성하고, OpenTelemetry Go [Prometheus 익스포터](https://github.com/open-telemetry/opentelemetry-go/tree/main/exporters/prometheus)를 사용해 스크레이프할 수 있도록 `http://127.0.0.1:8888/metrics`에 노출한다.

다음 구성으로 컬렉터가 내부 메트릭을 OTLP 백엔드로 푸시하게 할 수 있다.

```yaml
service:
  telemetry:
    metrics:
      readers:
        - periodic:
            exporter:
              otlp:
                protocol: http/protobuf
                endpoint: https://backend:4318
```

사용할 수 있는 모든 옵션은 [OTLP 익스포터 옵션](#otlp-exporter-options)을 참고한다.

#### 내부 메트릭용 Prometheus 엔드포인트

또는 필요하면 Prometheus 엔드포인트를 특정 네트워크 인터페이스 하나나 모든 인터페이스에 노출할 수 있다. 컨테이너 환경에서는 이 포트를 공개 인터페이스에 노출해야 할 수 있다.

`service::telemetry::metrics` 아래에 Prometheus 구성을 설정한다.

```yaml
service:
  telemetry:
    metrics:
      readers:
        - pull:
            exporter:
              prometheus:
                host: '0.0.0.0'
                port: 8888
```

Prometheus 메트릭에 레이블을 추가하려면 `prometheus::with_resource_constant_labels`로 추가할 수 있다.

```yaml
prometheus:
  host: '0.0.0.0'
  port: 8888
  with_resource_constant_labels:
    included:
      - label_key
```

그런 다음 `service::telemetry::resource`에서 레이블을 참조한다.

```yaml
resource:
  label_key: label_value
```

#### 서비스 주소

:::note[내부 텔레메트리 구성 변경]
컬렉터 [v0.123.0](https://github.com/open-telemetry/opentelemetry-collector/releases/tag/v0.123.0)부터 `service::telemetry::metrics::address` 설정은 무시된다. 이전 버전에서는 다음과 같이 구성할 수 있었다.

```yaml
service:
  telemetry:
    metrics:
      address: 0.0.0.0:8888
```
:::

#### 메트릭 상세 레벨

`level` 필드를 다음 값 중 하나로 설정해 컬렉터 메트릭 출력의 상세 레벨(verbosity)을 조정할 수 있다.

- `none`: 텔레메트리를 수집하지 않는다.
- `basic`: 필수 서비스 텔레메트리.
- `normal`: 기본 레벨로, basic에 표준 지표를 더한다.
- `detailed`: 가장 상세한 레벨로, 차원과 뷰를 포함한다.

각 상세 레벨은 특정 메트릭이 출력되는 기준선을 나타낸다. 레벨별로 분류한 전체 메트릭 목록은 [내부 메트릭 목록](#lists-of-internal-metrics)을 참고한다.

메트릭 출력의 기본 레벨은 `normal`이다. 다른 레벨을 사용하려면 `service::telemetry::metrics::level`을 설정한다.

```yaml
service:
  telemetry:
    metrics:
      level: detailed
```

#### 메트릭 뷰

[`views`](/docs/specs/otel/metrics/sdk/#view)를 사용해 컬렉터의 메트릭이 출력되는 방식을 추가로 구성할 수 있다. 예를 들어 다음 구성은 `otelcol_process_uptime`이라는 메트릭이 새 이름 `process_uptime`과 새 설명으로 출력되도록 변경한다.

:::note
`without_type_suffix`와 `without_units`의 기본값이 `true`이므로, 컬렉터는 기본적으로 `otelcol_process_uptime`을 Prometheus 접미사 없이 내보낸다(예를 들어 `otelcol_process_uptime_seconds_total`로 내보내지 않는다). 내부 메트릭용 Prometheus 익스포터를 (`readers`를 사용해) 직접 구성하든 하지 않든 마찬가지다. 어느 경우든 뷰에서는 `instrument_name` 값으로 `otelcol_process_uptime`(OTLP 이름)을 사용한다. Prometheus 전용 접미사를 제어하려면 [단위 접미사](#unit-suffixes)를 참고한다.
:::

```yaml
service:
  telemetry:
    metrics:
      views:
        - selector:
            instrument_name: otelcol_process_uptime
            instrument_type:
          stream:
            name: process_uptime
            description: The amount of time the Collector has been up
```

`views`를 사용해 결과 집계, 속성, 카디널리티 한도도 변경할 수 있다. 전체 옵션 목록은 OpenTelemetry Configuration 스키마 [리포지터리](https://github.com/open-telemetry/opentelemetry-configuration/blob/main/snippets/View_kitchen_sink.yaml)의 예시를 참고한다.

<a id="configure-internal-logs"></a>

### 내부 로그 구성하기

로그 출력은 `stderr`에서 확인한다. 로그는 구성의 `service::telemetry::logs`에서 설정할 수 있다. [구성 옵션](https://github.com/open-telemetry/opentelemetry-collector/blob/main/service/telemetry/otelconftelemetry/config.go)은 다음과 같다.

| 필드 이름 | 기본값 | 설명 |
| ---------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `level` | `INFO` | 활성화할 최소 로깅 레벨을 설정한다. 그 밖의 가능한 값은 `DEBUG`, `WARN`, `ERROR`다. |
| `development` | `false` | 로거를 개발 모드로 전환한다. |
| `encoding` | `console` | 로거의 인코딩을 설정한다. 다른 가능한 값은 `json`이다. |
| `disable_caller` | `false` | 호출 함수의 파일 이름과 줄 번호를 로그에 표시하지 않는다. 기본적으로 모든 로그에 표시한다. |
| `disable_stacktrace` | `false` | 스택 트레이스 자동 캡처를 비활성화한다. 스택 트레이스는 개발 모드에서는 `WARN` 레벨 이상의 로그에, 프로덕션에서는 `ERROR` 레벨 이상의 로그에 캡처된다. |
| `sampling::enabled` | `true` | 샘플링 정책을 설정한다. |
| `sampling::tick` | `10s` | 로거가 각 샘플링에 적용하는 간격(초). |
| `sampling::initial` | `10` | 각 `sampling::tick`이 시작될 때 기록하는 메시지 수. |
| `sampling::thereafter` | `100` | `sampling::initial` 개의 메시지를 기록한 뒤의 메시지에 적용할 샘플링 정책을 설정한다. `sampling::thereafter`를 `N`으로 설정하면 `Nth` 메시지(N번째)마다 기록하고 나머지는 모두 버린다. `N`이 0이면 로거는 `sampling::initial` 개의 메시지를 기록한 뒤 모든 메시지를 버린다. |
| `output_paths` | `["stderr"]` | 로깅 출력을 기록할 URL 또는 파일 경로 목록. |
| `error_output_paths` | `["stderr"]` | 로거 오류를 기록할 URL 또는 파일 경로 목록. |
| `initial_fields` | | 로깅 컨텍스트를 보강하기 위해 모든 로그 항목에 추가하는 정적 키-값 쌍 모음. 기본적으로 초기 필드는 없다. |

Linux systemd 시스템에서는 `journalctl`로도 컬렉터의 로그를 볼 수 있다.

<div class="otel-tabs">
<input type="radio" name="tabs-10" id="tab-10-1" checked /><label for="tab-10-1">All logs</label>
<section>

```sh
journalctl | grep otelcol
```

</section>
<input type="radio" name="tabs-10" id="tab-10-2" /><label for="tab-10-2">Errors only</label>
<section>

```sh
journalctl | grep otelcol | grep Error
```

</section>
</div>

다음 구성으로 컬렉터의 내부 로그를 OTLP/HTTP 백엔드로 보낼 수 있다.

```yaml
service:
  telemetry:
    logs:
      processors:
        - batch:
            exporter:
              otlp:
                protocol: http/protobuf
                endpoint: https://backend:4318
```

사용할 수 있는 모든 옵션은 [OTLP 익스포터 옵션](#otlp-exporter-options)을 참고한다.

### 내부 트레이스 구성하기

컬렉터는 기본적으로 트레이스를 노출하지 않지만, 노출하도록 구성할 수 있다.

:::caution
내부 트레이싱은 실험적 기능이며, 출력되는 스팬 이름과 속성의 안정성은 보장하지 않는다.
:::

다음 구성으로 컬렉터의 내부 트레이스를 OTLP 백엔드로 보낼 수 있다.

```yaml
service:
  telemetry:
    traces:
      processors:
        - batch:
            exporter:
              otlp:
                protocol: http/protobuf
                endpoint: https://backend:4318
```

추가 옵션은 [구성 예시](https://github.com/open-telemetry/opentelemetry-configuration/blob/v0.3.0/examples/kitchen-sink.yaml)를 참고한다. 예시의 `tracer_provider` 섹션은 여기의 `traces`에 해당한다. OTLP 익스포터 옵션에 관한 자세한 내용은 [아래](#otlp-exporter-options)를 참고한다.

<a id="otlp-exporter-options"></a>

### OTLP 익스포터 옵션

세 시그널 모두의 OTLP 익스포터에 다음 [옵션](https://github.com/open-telemetry/opentelemetry-go-contrib/blob/otelconf/v0.23.0/otelconf/v0.3.0/generated_config.go#L256)을 사용할 수 있다. [메트릭용](#otlp-exporter-options-metrics) 추가 옵션도 있다.

- `metrics::readers[*]::periodic::exporter::otlp`
- `logs::processors[*]::batch::exporter::otlp`
- `traces::processors[*]::batch::exporter::otlp`

| 필드 이름 | 기본값 | 설명 |
| -------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `endpoint` | `localhost:4317` (gRPC), `localhost:4318` (http/protobuf) | 텔레메트리를 보낼 대상 URL. 예: `https://backend:4318`. `http/protobuf`에서는 URL의 경로가 익스포터에 그대로 전달된다. 경로를 지정하지 않으면 시그널별 기본 경로(`/v1/traces`, `/v1/metrics`, `/v1/logs`)를 사용한다. |
| `protocol` | (필수) | 전송 프로토콜. 지원 값: `grpc`, `http/protobuf`. |
| `compression` | | 전송 전에 적용하는 압축 알고리즘. 지원 값: `gzip`, `none`. |
| `timeout` | `10000` | 내보내기 시도마다 적용하는 타임아웃(밀리초). |
| `headers` | | 요청 헤더로 보낼 키-값 쌍 목록. 각 항목에는 `name` 필드와 `value` 필드가 필요하다. |
| `headers_list` | | [W3C Baggage](https://www.w3.org/TR/baggage/) 형식의 헤더(예: `key1=value1,key2=value2`). `headers`와 `headers_list`를 모두 설정하면 개별 헤더 단위로 `headers`가 우선한다. |
| `certificate` | | 서버 인증서를 검증하는 데 사용하는 PEM 인코딩 CA 인증서 파일의 경로. |
| `client_certificate` | | mTLS용 PEM 인코딩 클라이언트 인증서 파일의 경로. `client_key`를 설정하면 필수다. |
| `client_key` | | 클라이언트 인증서의 PEM 인코딩 개인 키 파일 경로. `client_certificate`를 설정하면 필수다. |
| `insecure` | `false` | `grpc` 프로토콜에만 적용된다. `true`이면 엔드포인트 스킴이 `http`나 `https`가 아닌 gRPC 연결의 TLS를 비활성화한다. `http/protobuf`는 이 옵션과 관계없이, 엔드포인트가 `http` 스킴을 사용하지 않는 한 TLS가 활성화된다. |

:::note
내부 OTLP 익스포터는 컬렉터가 사용하는 Go SDK에 구현되어 있다. Go SDK는 [환경 변수 기반 구성](/docs/languages/sdk-configuration/otlp-exporter/)을 지원하지만 컬렉터의 프로그래밍 방식 구성이 우선하므로, 예상치 못한 동작을 피하려면 컬렉터의 YAML 구성을 사용하는 것을 권장한다.
:::

<a id="otlp-exporter-options-metrics"></a>

#### 메트릭 추가 옵션

다음 [옵션](https://github.com/open-telemetry/opentelemetry-go-contrib/blob/otelconf/v0.23.0/otelconf/v0.3.0/generated_config.go#L288)은 OTLP 메트릭 익스포터(`metrics::readers[*].periodic.exporter.otlp`)에만 적용된다.

| 필드 이름 | 기본값 | 설명 |
| ------------------------ | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `temporality_preference` | `cumulative` | 메트릭 측정 도구의 집계 시간성(temporality). 지원 값: `cumulative`(모든 측정 도구), `delta`(카운터, 히스토그램, 관찰 가능 카운터는 델타, 나머지는 누적), `lowmemory`(카운터와 히스토그램은 델타, 나머지는 누적). |

## 내부 텔레메트리의 유형

OpenTelemetry 컬렉터는 자체 운영 메트릭을 명확하게 노출해 관찰 가능한 서비스의 모범이 되는 것을 목표로 한다. 또한 문제가 같은 호스트의 다른 프로세스 때문에 발생하는지 파악하는 데 도움이 되는 호스트 리소스 메트릭을 수집한다. 컬렉터의 특정 컴포넌트는 자체 사용자 정의 텔레메트리를 출력할 수도 있다. 이 섹션에서는 컬렉터 자체가 출력하는 여러 유형의 옵저버빌리티를 알아본다.

### 내부 메트릭으로 관찰할 수 있는 값 요약

컬렉터는 최소한 다음 값에 대한 내부 메트릭을 출력한다.

- 시작 이후의 프로세스 가동 시간과 CPU 시간.
- 프로세스 메모리와 힙 사용량.
- 리시버: 데이터 유형별로 수락하거나 거부한 항목 수.
- 프로세서: 들어오고 나가는 항목 수.
- 익스포터: 데이터 유형별로 익스포터가 전송한 항목, 큐에 넣지 못한 항목,
  전송하지 못한 항목 수.
- 익스포터: 큐 크기와 용량.
- HTTP/gRPC 요청과 응답의 수, 소요 시간, 크기.

더 자세한 목록은 다음 섹션에 있다.

### 메트릭 이름

이 섹션에서는 일부 내부 메트릭에 적용되는 특별한 명명 규칙을 설명한다.

<a id="otelcol-prefix"></a>

#### `otelcol_` 접두사

컬렉터 v0.106.1부터 내부 메트릭 이름은 출처에 따라 다르게 처리된다.

- 컬렉터 컴포넌트가 생성한 메트릭에는 `otelcol_` 접두사가 붙는다.
- 계측 라이브러리가 생성한 메트릭은 메트릭 이름에 명시적으로 접두사를 붙이지
  않는 한 기본적으로 `otelcol_` 접두사를 사용하지 않는다.

v0.106.1 이전 컬렉터 버전에서는 Prometheus 익스포터로 출력하는 모든 내부 메트릭에 출처와 관계없이 `otelcol_` 접두사가 붙는다. 컬렉터 컴포넌트와 계측 라이브러리의 메트릭이 모두 해당한다.

<a id="total-suffix"></a>

#### `_total` 접미사

Prometheus에만 있는 동작으로, Prometheus 익스포터는 Prometheus 명명 규칙을 따르기 위해 카운터(합계) 메트릭에 `_total` 접미사를 붙일 수 있다. 예를 들면 `otelcol_exporter_send_failed_spans_total`이다. 이 동작은 `without_type_suffix` 옵션으로 제어한다.

기본적으로 컬렉터는 `without_type_suffix: true`를 설정해 이 접미사를 비활성화하므로, 카운터는 `otelcol_exporter_send_failed_spans`처럼 "원래" 이름을 유지한다. 이 기본값은 `service::telemetry::metrics::readers` 구성 여부와 관계없이 적용된다. 해당 섹션을 생략하면 컬렉터가 설정하는 기본 Prometheus 익스포터가 `without_type_suffix: true`를 사용하고, 옵션을 설정하지 않은 채 Prometheus 리더를 직접 구성해도 [컬렉터 v1.58.0/v0.152.0](https://github.com/open-telemetry/opentelemetry-collector/releases/tag/v0.152.0)부터는 컬렉터가 `true`를 적용한다. 접미사를 다시 활성화하려면 `without_type_suffix: false`를 명시적으로 설정한다.

OTLP로 내보내는 내부 메트릭에는 이 동작이 없다. 이 페이지의 [내부 메트릭](#lists-of-internal-metrics)은 `otelcol_exporter_send_failed_spans`와 같은 OTLP 형식으로 나열한다.

<a id="unit-suffixes"></a>

#### `_seconds`와 그 밖의 단위 접미사

Prometheus 익스포터는 단위가 있는 메트릭에 단위 접미사를 덧붙일 수 있다. 예를 들어 `otelcol_process_uptime`(단위: 초)은 `otelcol_process_uptime_seconds_total`로 내보낼 수 있다. 단위 접미사 `_seconds`를 먼저 붙이고, 그다음 카운터 접미사 `_total`을 붙인다. 이 동작은 `without_units` 옵션으로 제어한다.

기본적으로 컬렉터는 하위 호환성을 위해 `without_units: true`를 설정해 단위 접미사를 비활성화하므로 `otelcol_process_uptime`이 그대로 사용된다. [`_total` 접미사](#total-suffix)와 마찬가지로 이 기본값은 `service::telemetry::metrics::readers` 지정 여부와 관계없이 적용된다. [컬렉터 v1.58.0/v0.152.0](https://github.com/open-telemetry/opentelemetry-collector/releases/tag/v0.152.0)부터는 옵션을 설정하지 않고 직접 구성한 Prometheus 리더도 기본값이 `true`다.

`without_units`(단위 접미사)와 `without_type_suffix`(카운터 접미사) 옵션은 짝을 이루므로 보통 함께 구성한다. 전체 Prometheus 방식 이름을 다시 사용하려면 둘 다 `false`로 설정한다.

```yaml
service:
  telemetry:
    metrics:
      readers:
        - pull:
            exporter:
              prometheus:
                host: '0.0.0.0'
                port: 8888
                without_type_suffix: false
                without_units: false
```

이 구성을 사용하면 `otelcol_process_uptime`이 `otelcol_process_uptime_seconds_total`로 내보내진다.

<a id="dots-v-underscores"></a>

#### 점(`.`)과 밑줄(`_`)

`http*`와 `rpc*` 메트릭은 계측 라이브러리에서 온다. 원래 이름에는 점(`.`)이 사용되었다. 컬렉터 v0.120.0 이전에는 Prometheus로 노출하는 내부 메트릭이 Prometheus 명명 규칙에 맞춰 점(`.`)을 밑줄(`_`)로 바꿨고, 그 결과 메트릭 이름이 `rpc_server_duration`과 같은 형태였다.

컬렉터 0.120.0 이상 버전은 Prometheus 3.0 스크레이퍼를 사용하므로, 점이 포함된 원래 `http*`와 `rpc*` 메트릭 이름이 유지된다. 이 페이지의 [내부 메트릭](#lists-of-internal-metrics)은 `rpc.server.call.duration`처럼 원래 형태로 나열한다. 자세한 내용은 [컬렉터 v0.120.0 릴리스 노트](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/CHANGELOG.md#v01200)를 참고한다.

<a id="lists-of-internal-metrics"></a>

### 내부 메트릭 목록

다음 표는 각 내부 메트릭을 상세 레벨(`basic`, `normal`, `detailed`)별로 묶은 것이다. 각 메트릭은 이름과 설명으로 식별하고 계측 유형으로 분류한다.

#### `basic` 레벨 메트릭

| 메트릭 이름 | 설명 | 타입 |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------- | ------------- |
| `otelcol_exporter_enqueue_failed_`<br>`log_records` | 익스포터가 큐에 넣지 못한 로그 수. | Counter |
| `otelcol_exporter_enqueue_failed_`<br>`metric_points` | 익스포터가 큐에 넣지 못한 메트릭 포인트 수. | Counter |
| `otelcol_exporter_enqueue_failed_`<br>`spans` | 익스포터가 큐에 넣지 못한 스팬 수. | Counter |
| `otelcol_exporter_in_flight_requests` | 재시도 백오프를 포함해 현재 처리 중인 내보내기 요청 수. | UpDownCounter |
| `otelcol_exporter_queue_capacity` | 전송 큐의 고정 용량(배치 단위). | Gauge |
| `otelcol_exporter_queue_size` | 전송 큐의 현재 크기(배치 단위). | Gauge |
| `otelcol_exporter_send_failed_`<br>`log_records` | 익스포터가 목적지로 보내지 못한 로그 수. | Counter |
| `otelcol_exporter_send_failed_`<br>`metric_points` | 익스포터가 목적지로 보내지 못한 메트릭 포인트 수. | Counter |
| `otelcol_exporter_send_failed_`<br>`spans` | 익스포터가 목적지로 보내지 못한 스팬 수. | Counter |
| `otelcol_exporter_sent_log_records` | 목적지로 성공적으로 보낸 로그 수. | Counter |
| `otelcol_exporter_sent_metric_points` | 목적지로 성공적으로 보낸 메트릭 포인트 수. | Counter |
| `otelcol_exporter_sent_spans` | 목적지로 성공적으로 보낸 스팬 수. | Counter |
| `otelcol_process_cpu_seconds` | 총 CPU 사용자 및 시스템 시간(초). | Counter |
| `otelcol_process_memory_rss` | 총 물리 메모리(resident set size, 바이트). | Gauge |
| `otelcol_process_runtime_heap_`<br>`alloc_bytes` | 할당된 힙 객체의 바이트 수('go doc runtime.MemStats.HeapAlloc' 참고). | Gauge |
| `otelcol_process_runtime_total_`<br>`alloc_bytes` | 힙 객체에 할당한 누적 바이트 수('go doc runtime.MemStats.TotalAlloc' 참고). | Counter |
| `otelcol_process_runtime_total_`<br>`sys_memory_bytes` | OS에서 얻은 메모리의 총 바이트 수('go doc runtime.MemStats.Sys' 참고). | Gauge |
| `otelcol_process_uptime` | 프로세스 가동 시간(초). | Counter |
| `otelcol_processor_incoming_items` | 프로세서에 전달된 항목 수. | Counter |
| `otelcol_processor_outgoing_items` | 프로세서가 내보낸 항목 수. | Counter |
| `otelcol_receiver_accepted_`<br>`log_records` | 성공적으로 수집해 파이프라인에 전달한 로그 수. | Counter |
| `otelcol_receiver_accepted_`<br>`metric_points` | 성공적으로 수집해 파이프라인에 전달한 메트릭 포인트 수. | Counter |
| `otelcol_receiver_accepted_spans` | 성공적으로 수집해 파이프라인에 전달한 스팬 수. | Counter |
| `otelcol_receiver_refused_`<br>`log_records` | 파이프라인에 전달하지 못한 로그 수. | Counter |
| `otelcol_receiver_refused_`<br>`metric_points` | 파이프라인에 전달하지 못한 메트릭 포인트 수. | Counter |
| `otelcol_receiver_refused_spans` | 파이프라인에 전달하지 못한 스팬 수. | Counter |
| `otelcol_scraper_errored_`<br>`metric_points` | 컬렉터가 스크레이프하지 못한 메트릭 포인트 수. | Counter |
| `otelcol_scraper_scraped_`<br>`metric_points` | 컬렉터가 스크레이프한 메트릭 포인트 수. | Counter |

#### 추가 `normal` 레벨 메트릭

| 메트릭 이름 | 설명 | 타입 |
| ------------------------------------------------------- | --------------------------------------------------------------- | --------- |
| `otelcol_processor_batch_batch_`<br>`send_size` | 전송한 배치의 단위 수. | Histogram |
| `otelcol_processor_batch_batch_size_`<br>`trigger_send` | 크기 트리거로 배치를 전송한 횟수. | Counter |
| `otelcol_processor_batch_metadata_`<br>`cardinality` | 처리 중인 고유한 메타데이터 값 조합의 수. | Counter |
| `otelcol_processor_batch_timeout_`<br>`trigger_send` | 타임아웃 트리거로 배치를 전송한 횟수. | Counter |

:::note[Batch 프로세서 메트릭 레벨 변경]
컬렉터 [v0.99.0](https://github.com/open-telemetry/opentelemetry-collector/releases/tag/v0.99.0)에서 모든 batch 프로세서 메트릭이 `basic`에서 `normal`(현재 레벨)로 올라갔다. 단, `otelcol_processor_batch_batch_send_size_bytes`는 도입 때부터 `detailed`였다. 다만 v0.109.0부터 v0.121.0까지는 이 메트릭들이 실수로 `basic`으로 되돌아갔다.
:::

#### 추가 `detailed` 레벨 메트릭

| 메트릭 이름 | 설명 | 타입 |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------- | --------- |
| `http.client.request.body.size` | HTTP 클라이언트 요청 본문의 크기를 측정한다. | Counter |
| `http.client.request.duration` | HTTP 클라이언트 요청의 소요 시간을 측정한다. | Histogram |
| `http.server.request.body.size` | HTTP 서버 요청 본문의 크기를 측정한다. | Counter |
| `http.server.request.duration` | HTTP 서버 요청의 소요 시간을 측정한다. | Histogram |
| `http.server.response.body.size` | HTTP 서버 응답 본문의 크기를 측정한다. | Counter |
| `otelcol_exporter_enqueue_size` | 전송 큐에 추가한 요청의 단위 수. | Histogram |
| `otelcol_exporter_enqueue_size_bytes` | 전송 큐에 추가한 요청의 바이트 수. | Histogram |
| `otelcol_processor_batch_batch_`<br>`send_size_bytes` | 전송한 배치의 바이트 수. | Histogram |
| `otelcol_processor_internal_duration` | 텔레메트리 데이터 배치를 프로세서에서 처리하는 데 걸린 시간. | Histogram |
| `rpc.client.call.duration` | 아웃바운드 원격 프로시저 호출(RPC)의 소요 시간을 측정한다. | Histogram |
| `rpc.server.call.duration` | 인바운드 원격 프로시저 호출(RPC)의 소요 시간을 측정한다. | Histogram |

#### 출력되는 메트릭의 소유권

일부 메트릭은 Collector SIG가 소유하지 않으며, 일부는 특정 컴포넌트에만 해당한다.

**`http*`및 `rpc` 메트릭**

이 메트릭은 Collector SIG의 관리 대상이 아니므로 아래 성숙도 수준의 적용을 받지 않는다.

**`rpc` 메트릭**

컬렉터의 내부 RPC 메트릭은 업스트림 [`otelgrpc`](https://github.com/open-telemetry/opentelemetry-go-contrib/tree/main/instrumentation/google.golang.org/grpc/otelgrpc) 계측에서 오며, 이 계측은 [OpenTelemetry RPC 시맨틱 컨벤션](/docs/specs/semconv/rpc/rpc-metrics/)을 따른다. 컬렉터가 출력하는 RPC 메트릭 집합은 릴리스마다 바뀌었다.

| 컬렉터 버전 | 출력하는 RPC 메트릭 |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| v0.146.x 이하 | `rpc.client.duration`, `rpc.server.duration`, `rpc.*.request.size`, `rpc.*.response.size`, `rpc.*.requests_per_rpc`, `rpc.*.responses_per_rpc` |
| v0.147.0 | `rpc.client.call.duration`, `rpc.server.call.duration`, `rpc.*.request.size`, `rpc.*.response.size`(`*_per_rpc` 메트릭은 사용 중단(deprecated)되어 더 이상 출력하지 않는다) |
| v0.148.0 이상 | `rpc.client.call.duration`, `rpc.server.call.duration`만 |

컬렉터 v0.148.0 이상은 RPC 크기 메트릭을 출력하지 않는다. [RPC 시맨틱 컨벤션 v1.40.0](https://github.com/open-telemetry/semantic-conventions/releases/tag/v1.40.0)은 정의가 모호하고 구현이 일관되지 않아 이 메트릭을 사용 중단했다.

**`otelcol_processor_batch_*` 메트릭**

이 메트릭은 `batchprocessor`에만 있다.

**`helper` 패키지 메트릭**

`otelcol_receiver_`, `otelcol_scraper_`, `otelcol_processor_`, `otelcol_exporter_` 메트릭은 각각의 `helper` 패키지에서 온다. 따라서 이 패키지를 사용하지 않는 일부 컴포넌트는 이 메트릭을 출력하지 않을 수 있다.

### 내부 로그로 관찰할 수 있는 이벤트

컬렉터는 다음 내부 이벤트를 로그로 남긴다.

- 컬렉터 인스턴스가 시작되거나 중지된다.
- 로컬 포화, 다운스트림 포화, 다운스트림 사용 불가 등 특정 이유의 스로틀링으로
  데이터 버리기가 시작된다.
- 스로틀링에 의한 데이터 버리기가 멈춘다.
- 유효하지 않은 데이터 때문에 데이터 버리기가 시작된다. 유효하지 않은 데이터의
  샘플이 포함된다.
- 유효하지 않은 데이터에 의한 데이터 버리기가 멈춘다.
- 정상 중지와 구별되는 크래시가 감지된다. 가능한 경우 크래시 데이터가
  포함된다.

## 텔레메트리 성숙도 수준

컬렉터 텔레메트리 수준은 컬렉터가 생성하는 모든 자체(first-party) 텔레메트리에 적용된다. OpenTelemetry Go를 포함한 서드파티 라이브러리에는 이 성숙도 수준이 적용되지 않는다.

### 트레이스

트레이싱 계측은 아직 활발히 개발 중이며, 스팬 이름, 첨부하는 속성, 계측하는 엔드포인트, 그 밖의 텔레메트리 측면이 바뀔 수 있다. 이 기능이 안정 단계에 이르기 전까지는 트레이싱 계측의 하위 호환성을 보장하지 않는다.

### 메트릭

컬렉터의 자체 메트릭은 다음 라이프사이클을 따른다.

```mermaid
stateDiagram-v2
    state StabilityLevels {
    InDevelopment --> Alpha
    Alpha --> Beta
    Beta --> Stable
    }

    InDevelopment: In Development

    StabilityLevels --> Deprecated
    Deprecated --> Removed
```

안정성 수준은 [OTEP-0232](https://github.com/open-telemetry/opentelemetry-specification/blob/v1.50.0/oteps/0232-maturity-of-otel.md)에서 파생된 시맨틱 컨벤션 [지침](/docs/specs/semconv/general/semantic-convention-groups/#group-stability)을 따른다. 컬렉터 메트릭은 `release_candidate` 수준을 건너뛴다.

deprecated와 deleted 단계는 안정성 수준이 아니라 라이프사이클 상태다.

OpenTelemetry Go 계측 라이브러리가 생성하는 메트릭을 포함한 서드파티 메트릭에는 이 성숙도 수준이 적용되지 않는다.

#### Development

개발 중인 메트릭은 아직 활발히 개발 중이며 어떤 릴리스에서든 바뀔 수 있다.

#### Alpha

알파 메트릭은 안정성을 보장하지 않는다. 이 메트릭은 언제든 수정되거나 삭제될 수 있다.

#### Beta

베타 메트릭은 릴리스 간에 여전히 바뀔 수 있지만, 컴포넌트 소유자는 호환성이 깨지는 변경을 최소화하려고 해야 한다. 이 단계는 더 폭넓은 사용을 장려하며 `stable` 이전의 마지막 단계다.

#### Stable

안정 메트릭은 변경되지 않는 것이 보장된다. 이는 다음을 의미한다.

- 사용 중단 표시가 없는 안정 메트릭은 삭제하거나 이름을 바꾸지 않는다.
- 안정 메트릭의 타입과 속성은 수정하지 않는다.

#### Deprecated

사용 중단된 메트릭은 삭제될 예정이지만 아직 사용할 수 있다. 이 메트릭의 설명에는 사용 중단된 버전에 관한 주석이 포함된다. 예를 들면 다음과 같다.

사용 중단 전:

```sh
# HELP otelcol_exporter_queue_size this counts things
# TYPE otelcol_exporter_queue_size counter
otelcol_exporter_queue_size 0
```

사용 중단 후:

```sh
# HELP otelcol_exporter_queue_size (Deprecated since 1.15.0) this counts things
# TYPE otelcol_exporter_queue_size counter
otelcol_exporter_queue_size 0
```

#### Deleted

삭제된 메트릭은 더 이상 게시되지 않으며 사용할 수 없다.

### 로그

개별 로그 항목과 그 형식은 릴리스마다 바뀔 수 있다. 현재는 안정성을 보장하지 않는다.

<a id="use-internal-telemetry-to-monitor-the-collector"></a>

## 내부 텔레메트리로 컬렉터 모니터링하기

이 섹션에서는 컬렉터의 자체 텔레메트리를 사용해 컬렉터를 모니터링하는 모범 사례를 권장한다.

### 모니터링

<a id="queue-length"></a>

#### 큐 길이

대부분의 익스포터는 [큐 및/또는 재시도 메커니즘](https://github.com/open-telemetry/opentelemetry-collector/blob/main/exporter/exporterhelper/README.md)을 제공하며, 컬렉터의 모든 프로덕션 배포에서 사용하는 것을 권장한다.

`otelcol_exporter_queue_capacity` 메트릭은 전송 큐의 용량(배치 단위)을 나타낸다. `otelcol_exporter_queue_size` 메트릭은 전송 큐의 현재 크기를 나타낸다. 이 두 메트릭으로 큐 용량이 워크로드를 감당할 수 있는지 확인한다.

다음 세 메트릭으로 전송 큐에 도달하지 못한 스팬, 메트릭 포인트, 로그 레코드의 수를 파악할 수 있다.

- `otelcol_exporter_enqueue_failed_spans`
- `otelcol_exporter_enqueue_failed_metric_points`
- `otelcol_exporter_enqueue_failed_log_records`

이런 실패는 처리되지 않은 요소로 큐가 가득 차서 발생할 수 있다. 전송 속도를 낮추거나 컬렉터를 수평으로 스케일해야 할 수 있다.

큐나 재시도 메커니즘은 모니터링을 위한 로깅도 지원한다. 로그에서 `Dropping data because sending_queue is full` 같은 메시지를 확인한다.

<a id="receive-failures"></a>

#### 수신 실패

`otelcol_receiver_refused_log_records`, `otelcol_receiver_refused_spans`, `otelcol_receiver_refused_metric_points`의 비율이 지속되면 클라이언트에 너무 많은 오류가 반환되었다는 뜻이다. 배포 방식과 클라이언트의 복원력에 따라 클라이언트의 데이터 손실을 의미할 수 있다.

`otelcol_exporter_send_failed_log_records`, `otelcol_exporter_send_failed_spans`, `otelcol_exporter_send_failed_metric_points`의 비율이 지속되면 컬렉터가 데이터를 예상대로 내보내지 못하고 있다는 뜻이다. 재시도가 있을 수 있으므로 이 메트릭이 곧 데이터 손실을 의미하지는 않는다. 그러나 실패율이 높으면 네트워크나 데이터를 받는 백엔드에 문제가 있을 수 있다.

<a id="data-flow"></a>

#### 데이터 흐름

데이터 유입은 `otelcol_receiver_accepted_log_records`, `otelcol_receiver_accepted_spans`, `otelcol_receiver_accepted_metric_points` 메트릭으로, 데이터 송신은 `otelcol_exporter_sent_log_records`, `otelcol_exporter_sent_spans`, `otelcol_exporter_sent_metric_points` 메트릭으로 모니터링할 수 있다.

텔레메트리가 없는 것을 데이터 손실로 해석하기 전에, 데이터가 언제 있어야 하는지를 먼저 확인한다. 유휴 서비스, 예약 작업, 배포 변경, 데이터 생성과 관찰 사이의 정상적인 지연을 고려한다.

구성한 리시버, 프로세서, 커넥터, 익스포터를 거치는 알려진 경로를 따라, 정해진 시간 범위에서 같은 시그널 유형의 개수를 비교한다. 필터링, 샘플링, 라우팅, 복제, 생성된 텔레메트리에 따라 유입 수와 송신 수의 예상 관계가 달라질 수 있다. 배치와 큐에 쌓인 작업 때문에 송신이 관찰 범위 이후로 지연될 수 있다. 개수 차이만으로는 데이터 손실이 입증되지 않으며, 수락한 데이터 대비 전송한 데이터의 비율 하나가 모든 파이프라인에 적용되지는 않는다.

지속적인 변화는 [큐 길이](#queue-length)와 컬렉터 로그로 조사해, 데이터가 전송을 기다리는지 버려지는지 확인한다. 재시도에 관한 주의 사항을 포함해 [수신 및 내보내기 실패](#receive-failures)를 확인한다.

가능하면 모니터링 대상 파이프라인이 실패해도 보고할 수 있는 경로로 컬렉터의 내부 텔레메트리를 수집해 관찰한다. 이 측정값 자체가 계속 도착하는지 확인한다. 모니터링 시스템에서 예상 활동과 관찰 지연을 반영한 평가 구간과 임곗값으로 데이터 누락 알림을 정의한다. OpenTelemetry는 텔레메트리를 제공하지만, 조용한 기간을 자동으로 추론하거나 이런 알림을 구성해 주지는 않는다.

컬렉터가 실행 중이라고 해서 텔레메트리가 전달되고 있다는 증거는 아니다. 내보내기 성공만으로 레코드가 안전하게 저장되었거나 백엔드 쿼리로 조회할 수 있다는 증거가 되지 않는다. 필요하다면 목적지에서 도착 여부와 쿼리 가시성을 확인한다.

애플리케이션 워크플로에서 누락된 텔레메트리에 관한 더 폭넓은 논의는 [텔레메트리 누락이 곧 시그널일 때](/blog/2026/when-missing-telemetry-is-the-signal/)를 참고한다.
