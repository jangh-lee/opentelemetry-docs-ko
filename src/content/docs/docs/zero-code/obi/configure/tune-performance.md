---
title: OBI 성능 구성
description: eBPF 트레이서 컴포넌트가 외부 프로세스의 HTTP 및 gRPC 서비스를 계측하고, 파이프라인의 다음 단계로 전달할 트레이스를 만드는 방식을 구성한다.
sidebar:
  label: 성능 튜닝
---

:::note
이 페이지는 Config v1 필드 이름과 예시를 사용한다. Config v2에서는 이 설정을 `capture.engine`과 프로토콜별 섹션에서 구성한다. [Config v2 레퍼런스](/docs/zero-code/obi/configure/config-v2/)를 참고한다. 기존 파일을 변환하려면 [마이그레이션 가이드](/docs/zero-code/obi/configure/migrate-to-config-v2/)를 사용한다.
:::

eBPF 트레이서로 OBI 성능을 세밀하게 조정할 수 있다.

이 컴포넌트는 YAML 구성의 `ebpf` 섹션이나 환경 변수로 구성할 수 있다.

| YAML<br>환경 변수 | 설명 | 타입 | 기본값 |
| ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------- |
| `wakeup_len`<p>`OTEL_EBPF_BPF_WAKEUP_LEN`</p> | OBI가 사용자 공간에 웨이크업 요청을 보내기 전에 eBPF 링 버퍼에 쌓는 메시지 수를 설정한다. [웨이크업 길이](#wake-up-length)를 참고한다. | int | 500 |
| `stats_wakeup_data_bytes`<p>`OTEL_EBPF_STATS_WAKEUP_DATA_BYTES`</p> | TCP 통계 링 버퍼가 사용자 공간 컨슈머를 깨우기 전까지 대기열에 쌓여야 하는 최소 바이트 수를 설정한다. [통계 웨이크업 임곗값](#stats-wake-up-threshold)을 참고한다. | int | 4096 |
| `traffic_control_backend`<p>`OTEL_EBPF_BPF_TC_BACKEND`</p> | 트래픽 제어 프로브를 연결하는 백엔드를 선택한다. 자세한 내용은 [트래픽 제어 백엔드](#traffic-control-backend) 섹션을 참고한다. | string | `auto` |
| `http_request_timeout`<p>`OTEL_EBPF_BPF_HTTP_REQUEST_TIMEOUT`</p> | OBI가 HTTP 요청을 타임아웃으로 간주하기까지의 시간 간격을 설정한다. 자세한 내용은 [HTTP 요청 타임아웃](#http-request-timeout) 섹션을 참고한다. | string | (0ms) |
| `high_request_volume`<p>`OTEL_EBPF_BPF_HIGH_REQUEST_VOLUME`</p> | OBI가 응답을 감지하는 즉시 텔레메트리 이벤트를 보낸다. 자세한 내용은 [대량 요청](#high-request-volume) 섹션을 참고한다. | boolean | (false) |
| `maps_config.global_scale_factor` | eBPF 맵 크기를 2의 거듭제곱 단위로 조정한다. 양수는 맵 크기를 늘리고, 음수는 줄이며, 0은 기본값을 유지한다. [eBPF 맵 크기 조정](#ebpf-map-resizing)을 참고한다. | int | 0 |

<a id="wake-up-length"></a>

## 웨이크업 길이

OBI는 eBPF 링 버퍼에 메시지를 쌓다가 이 값에 도달하면 사용자 공간에 웨이크업 요청을 보낸다.

부하가 큰 서비스에서는 이 옵션을 높게 설정해 CPU 오버헤드를 줄인다.

부하가 작은 서비스에서는 값이 크면 OBI가 메트릭을 제출하는 시점과 메트릭이 보이는 시점이 늦어질 수 있다.

<a id="stats-wake-up-threshold"></a>

## 통계 웨이크업 임곗값

`stats_wakeup_data_bytes`는 `wakeup_len`과 독립적으로 TCP 통계 링 버퍼를 제어한다. 값이 클수록 부하 상황에서 사용자 공간 웨이크업이 줄지만 메트릭 전달 지연이 늘어난다. 제출되는 모든 이벤트마다 컨슈머를 깨우려면 `0`으로 설정한다. 버퍼가 가득 차기 전에 대기 중인 이벤트를 비우도록 값은 링 버퍼 크기보다 충분히 작게 유지한다.

<a id="traffic-control-backend"></a>

## 트래픽 제어 백엔드

이 옵션은 트래픽 제어 프로브를 연결하는 백엔드를 선택한다. Linux 6.6은 파일 디스크립터 기반 트래픽 제어 연결 방식인 TCX 지원을 추가했다. TCX는 더 견고하고, qdisc를 명시적으로 관리할 필요가 없으며, 프로브를 결정론적으로 체이닝한다. 커널 6.6 이상에는 `tcx` 백엔드를 권장한다. `auto`로 설정하면 OBI가 커널에 가장 적합한 백엔드를 선택한다.

허용되는 백엔드: `tc`, `tcx`, `auto`. 값을 비워 두거나 설정하지 않으면 OBI는 `auto`를 사용한다.

<a id="http-request-timeout"></a>

## HTTP 요청 타임아웃

이 옵션은 OBI가 HTTP 요청을 타임아웃으로 간주하기 전까지 기다리는 시간을 설정한다. OBI는 타임아웃되어 응답이 돌아오지 않는 HTTP 트랜잭션을 보고할 수 있다. 0이 아닌 값으로 설정하면 자동 HTTP 요청 타임아웃이 활성화된다. 요청이 타임아웃되면 OBI는 HTTP 상태 코드 408을 보고한다. 연결 끊김이 타임아웃처럼 보일 수 있으므로, 이 값을 설정하면 평균 요청 시간이 늘 수 있다.

<a id="high-request-volume"></a>

## 대량 요청

이 옵션을 사용하면 OBI는 응답을 감지하는 즉시 텔레메트리 이벤트를 보낸다. 응답이 큰 요청은 시간 측정 정확도가 낮아지지만, 대량 처리 상황에서는 트레이스 이벤트 유실을 줄이는 데 도움이 된다.

<a id="ebpf-map-resizing"></a>

## eBPF 맵 크기 조정

`maps_config.global_scale_factor` 옵션은 eBPF 맵을 로드할 때 크기를 조정해 워크로드 특성에 맞게 성능을 튜닝할 수 있게 한다. 이 설정을 바꿔도 이미 로드된 맵의 크기는 변하지 않는다.

- **0보다 큰 값**은 맵 크기를 2의 거듭제곱 단위로 늘린다(예: `1`은 2배,
  `2`는 4배).
- **0보다 작은 값**은 맵 크기를 2의 거듭제곱 단위로 줄인다(예: `-1`은 1/2배,
  `-2`는 1/4배).
- <strong>기본값 `0`</strong>은 표준 맵 크기를 유지한다.
- 유효 범위: `-3`부터 `3`까지.

구성 예시:

```yaml
ebpf:
  maps_config:
    global_scale_factor: 1 # Double the default map sizes
```

리소스 제약 때문에 eBPF 메모리 사용량을 세심하게 조정해야 할 수 있는 컨테이너 환경이나 Kubernetes 환경에서 특히 유용하다.
