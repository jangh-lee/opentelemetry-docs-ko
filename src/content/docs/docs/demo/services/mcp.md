---
title: MCP 서비스
sidebar:
  label: MCP
---

이 서비스는 [Agent 서비스](/docs/demo/services/agent/)와 다른 MCP 호환 클라이언트가 호출할 수 있도록 상점 작업을 [Model Context Protocol](https://modelcontextprotocol.io/) 도구로 노출한다. 각 도구는 HTTP로 frontend API를 호출하는 얇은 래퍼다.

[MCP 서비스 소스](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/mcp/)

## 계측 라이브러리

이 서비스는 `opentelemetry-instrument` 래퍼로 시작하지 않는다. `Dockerfile`은 스크립트를 직접 실행하며, 계측은 코드에서 설정한다.

```dockerfile
CMD ["python", "run.py"]
```

`run.py`에서는 [Traceloop SDK](https://www.traceloop.com/)가 OpenTelemetry SDK를 초기화하고 `opentelemetry-instrumentation-mcp`를 포함한 계측 라이브러리 묶음을 활성화한다. 그런 다음 HTTPX 계측을 명시적으로 활성화한다.

```python
Traceloop.init(
    app_name=os.getenv("OTEL_SERVICE_NAME", "mcp"),
)

HTTPXClientInstrumentor().instrument()
```

이 조합은 스팬을 직접 만들지 않고도 서비스의 양쪽을 모두 다룬다.

- `opentelemetry-instrumentation-mcp`: FastMCP 서버가 처리하는 인바운드 MCP 도구 호출의 스팬.
- `opentelemetry-instrumentation-httpx`: 각 도구가 frontend API로 보내는 아웃바운드 HTTP 호출의 클라이언트 스팬.

agent와 이 서비스는 같은 MCP 계측으로 계측되어 있으므로 컨텍스트가 MCP 전송 계층을 거쳐 전파되며, agent가 수행한 도구 호출이 이 서비스가 수행하는 작업과 같은 트레이스에 나타난다.

## 트레이스

### 트레이싱 초기화하기

`Traceloop.init()`은 배치 스팬 프로세서와 OTLP 익스포터를 갖춘 트레이서 프로바이더를 생성하고 전역 트레이서 프로바이더로 등록하므로, 위의 계측 라이브러리는 하나의 내보내기 파이프라인을 공유한다.

내보내기 엔드포인트는 `OTEL_EXPORTER_OTLP_ENDPOINT`가 아니라 `TRACELOOP_BASE_URL`에서 가져오며, Traceloop은 여기에 `/v1/traces`를 덧붙인다. Docker Compose에서는 OpenTelemetry 컬렉터의 OTLP/HTTP 포트를 가리킨다. `app_name` 인자는 `service.name` 리소스 속성이 되고, 추가 리소스 속성은 `OTEL_RESOURCE_ATTRIBUTES`에서 읽는다.

### 새 스팬 생성하기

이 서비스는 자체 스팬을 만들지 않는다. 도구는 FastMCP 서버에 감싸지 않은 채 등록하므로, 모든 스팬은 계측 라이브러리에서 나온다.

```python
self.mcp.tool("add_to_cart")(tools.add_to_cart)
```

서비스는 OpenTelemetry 트레이싱 API를 직접 사용하지 않는다. `start_as_current_span`을 호출하지 않고, `set_attribute`로 스팬을 보강하지도 않는다.

## 메트릭

### 메트릭 초기화하기

`TRACELOOP_METRICS_ENABLED=false`를 설정하지 않으면 `Traceloop.init()`은 메트릭도 구성한다. 주기적 내보내기 메트릭 리더를 갖춘 미터 프로바이더를 생성해 전역으로 등록하므로, HTTPX 계측 라이브러리가 생성하는 메트릭이 내보내진다.

### 사용자 정의 메트릭

이 서비스는 사용자 정의 메트릭을 정의하지 않는다. 미터를 가져오거나 자체 측정 도구를 만들지 않는다.

## 로그

서비스는 Python 표준 라이브러리 로거만 구성한다.

```python
logging.basicConfig(level=logging.INFO)
```

Traceloop의 로그 내보내기는 기본적으로 비활성화되어 있고, 서비스는 `LoggerProvider`나 `LoggingHandler`를 설정하지 않는다. 로그 레코드는 OTLP로 내보내지 않고 stdout에 기록되어 컨테이너 런타임이 수집하므로 트레이스와 연관되지 않는다. [로그 지원 현황표](/docs/demo/telemetry-features/log-coverage/)를 참고한다.

전체 환경 변수 목록과 문제 해결 절차는 [서비스 README](https://github.com/open-telemetry/opentelemetry-demo/tree/main/src/mcp#readme)를 참고한다.
