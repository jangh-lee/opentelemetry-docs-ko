---
title: OBI Config v1 YAML 예시
description: OBI용 Config v1 YAML 파일 예시.
sidebar:
  label: Config v1 YAML 예시
---

:::note
이 페이지는 Config v1 필드 이름과 예시를 사용한다. Config v2는 [Config v2 레퍼런스](/docs/zero-code/obi/configure/config-v2/)를 참고한다. 기존 파일을 변환하려면 [마이그레이션 가이드](/docs/zero-code/obi/configure/migrate-to-config-v2/)를 사용한다.
:::

## YAML 파일 예시

```yaml
discovery:
  instrument:
    - open_ports: 8443
log_level: DEBUG

ebpf:
  context_propagation: all

otel_traces_export:
  endpoint: http://localhost:4318

prometheus_export:
  port: 8999
  path: /metrics
```

이 구성에는 다음 옵션이 포함되어 있다.

- `discovery.instrument.open_ports`: 8443 포트에서 수신 대기하는 서비스를
  계측한다
- `log_level`: 로그 상세 레벨(verbosity)을 `DEBUG`로 설정한다
- `ebpf.context_propagation`: 지원하는 모든 캐리어를 사용해 컨텍스트 전파를
  활성화한다
- `otel_traces_export.endpoint`: `http://localhost:4318`의 OpenTelemetry 컬렉터로
  트레이스를 보낸다
- `prometheus_export`: `http://localhost:8999/metrics`에 메트릭을 노출한다
