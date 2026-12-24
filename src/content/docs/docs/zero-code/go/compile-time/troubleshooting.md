---
title: 문제 해결
description: Go 컴파일 타임 계측의 문제를 진단한다.
---

## 디버그 로깅 활성화

빌드 중에 도구가 하는 일을 보려면 디버그 모드를 활성화한다.

```sh
otelc --debug go build -o myapp .
```

`debug.log` 파일을 포함한 디버그 출력은 도구의 작업 디렉터리(기본값은 모듈의 `.otelc-build` 디렉터리)에 기록된다. 이를 살펴 어떤 규칙이 일치했고 어떤 계측이 주입되었는지 확인한다.

## 텔레메트리가 생성되지 않는다

1. 바이너리를 일반 `go build`가 아니라 `otelc`로 빌드했는지 확인한다.
2. 애플리케이션이 실제로 [지원 라이브러리](/docs/zero-code/go/compile-time/supported-libraries/)를 사용하는지, 의존하는 버전이 계측 규칙에 선언된 지원 범위 안에 있는지 확인한다.
3. 익스포터 구성을 확인한다. `OTEL_EXPORTER_OTLP_ENDPOINT`가 설정되지 않았거나 잘못되면 텔레메트리를 보낼 곳이 없다. `OTEL_LOG_LEVEL=debug`로 설정하면 내보내기 오류가 드러난다.
4. `OTEL_GO_ENABLED_INSTRUMENTATIONS`나 `OTEL_GO_DISABLED_INSTRUMENTATIONS`로 계측을 비활성화하지 않았는지 확인한다.

## 빌드 아티팩트 정리

빌드가 예상과 다르게 동작하면 이전 설정 및 빌드 단계에서 생성한 아티팩트를 제거하고 깨끗한 상태에서 다시 빌드한다.

```sh
otelc cleanup
```

## 도움 받기

- 버그는 [GitHub 이슈](https://github.com/open-telemetry/opentelemetry-go-compile-instrumentation/issues)
- 질문은 [GitHub 토론](https://github.com/open-telemetry/opentelemetry-go-compile-instrumentation/discussions)
- CNCF Slack의 [#otel-go-compt-instr-sig](https://cloud-native.slack.com/archives/C088D8GSSSF) 채널
