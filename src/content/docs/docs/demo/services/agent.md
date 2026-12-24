---
title: Agent 서비스
sidebar:
  label: Agent
---

이 서비스는 데모의 AI 어시스턴트를 제공한다. 사용자 프롬프트를 받는 FastAPI 엔드포인트를 노출하고, 프롬프트를 LangGraph ReAct 에이전트로 보낸다. 상점 API는 내장 도구나 [MCP 서비스](/docs/demo/services/mcp/)에서 불러온 도구로 호출한다.

[Agent 서비스 소스](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/agent/)

## LLM 구성

기본적으로 이 서비스는 기록해 둔 LLM 응답을 재생하므로 실제 모델 없이도 데모가 동작한다. 실제 OpenAI 호환 LLM을 사용하려면 `.env.override` 파일에 다음 환경 변수를 채운다.

```text
LLM_BASE_URL=https://api.openai.com/v1
LLM_MODEL=gpt-4o-mini
API_KEY=<replace with API key>
USE_VCR=False
```

## 계측 라이브러리

이 서비스는 `opentelemetry-instrument` 래퍼로 시작하지 않는다. `Dockerfile`은 스크립트를 직접 실행하며, 계측은 코드에서 설정한다.

```dockerfile
CMD ["python", "run.py"]
```

`run.py`에서는 [Traceloop SDK](https://www.traceloop.com/)가 OpenTelemetry SDK를 초기화하고 생성형 AI 계측 라이브러리 묶음을 활성화한다. 그런 다음 기능 플래그 클라이언트를 설정하고 HTTPX 계측을 명시적으로 활성화한다. Traceloop이 아직 활성화하지 않았다면 OpenAI 계측도 명시적으로 활성화한다.

```python
Traceloop.init(
    app_name=os.getenv("OTEL_SERVICE_NAME", "agent"),
)

init_feature_flags()

HTTPXClientInstrumentor().instrument()

if not OpenAIInstrumentor().is_instrumented_by_opentelemetry:
    OpenAIInstrumentor().instrument()
```

FastAPI 계측은 `start_servers`에서 애플리케이션 객체가 만들어진 뒤에 적용한다.

```python
FastAPIInstrumentor.instrument_app(agent.app)
```

이들을 함께 사용하면 스팬을 직접 만들지 않아도 다음 스팬이 생성된다.

- `opentelemetry-instrumentation-fastapi`: `POST /prompt` 요청의 서버 스팬.
- `opentelemetry-instrumentation-httpx`: LLM API와 상점 도구가 사용하는 프런트엔드 API로 나가는 호출의 클라이언트 스팬.
- Traceloop 묶음, 특히 `opentelemetry-instrumentation-langchain`, `opentelemetry-instrumentation-openai`, `opentelemetry-instrumentation-mcp`: LangChain과 LangGraph 단계, LLM 호출, `MCP_ENABLED=True`일 때의 MCP 도구 호출 스팬.
- `openfeature-hooks-opentelemetry`: 기능 플래그 평가의 스팬 이벤트. [기능 플래그 평가](#feature-flag-evaluations)를 참고한다.

## 트레이스

### 트레이싱 초기화하기

`Traceloop.init()`은 배치 스팬 프로세서와 OTLP 익스포터를 갖춘 트레이서 프로바이더를 생성하고 전역 트레이서 프로바이더로 등록한다. 따라서 위의 계측 라이브러리는 하나의 내보내기 파이프라인을 공유한다.

내보내기 엔드포인트는 `OTEL_EXPORTER_OTLP_ENDPOINT`가 아니라 `TRACELOOP_BASE_URL`에서 가져오며, Traceloop은 여기에 `/v1/traces`를 덧붙인다. Docker Compose에서는 OpenTelemetry 컬렉터의 OTLP/HTTP 포트를 가리킨다. `app_name` 인자는 `service.name` 리소스 속성이 되고, 추가 리소스 속성은 `OTEL_RESOURCE_ATTRIBUTES`에서 읽는다.

### 새 스팬 생성하기

`run_agent` 메서드는 Traceloop의 `@workflow` 데코레이터로 감싸져 있으며, 이 데코레이터는 에이전트 실행 전체에 대한 스팬을 시작한다. 계측 라이브러리가 만드는 LLM 스팬과 도구 스팬은 이 스팬의 자식이 된다.

```python
@workflow(name="astronomy_shop_agent_workflow")
async def run_agent(self, input_prompt, history: List[Dict] | None = None):
```

이렇게 하면 `astronomy_shop_agent_workflow`라는 이름의 스팬이 생성된다. 프롬프트 하나가 여러 번의 추론과 도구 호출 차례를 일으킬 수 있으므로, 이 스팬이 에이전트 실행 한 번을 처음부터 끝까지 하나로 묶는다.

에이전트 자체는 이름을 명시해 생성한다.

```python
agent = create_agent(
    model,
    tools=tools,
    system_prompt=system_prompt,
    name="astronomy_shop_agent",
)
```

그 결과 LangGraph의 `invoke_agent` 스팬은 LangGraph 프레임워크의 기본 에이전트 이름 대신 `gen_ai.agent.name=astronomy_shop_agent`를 보고한다.

이 데코레이터를 제외하면 서비스는 OpenTelemetry 트레이싱 API를 직접 사용하지 않는다. `start_as_current_span`으로 스팬을 만들지 않고, `set_attribute`로 스팬을 보강하지도 않는다.

<a id="feature-flag-evaluations"></a>

### 기능 플래그 평가

서비스는 OpenFeature SDK를 통해 `aiSlowResponse`와 `aiRunawayAgent` [기능 플래그](/docs/demo/feature-flags/)를 읽는다. `init_feature_flags`에서 `FLAGD_PROTOCOL` 환경 변수는 서비스가 flagd에 연결하는 방식을 선택한다. flagd gRPC 프로바이더(`grpc`, 기본값) 또는 OFREP 프로바이더(`ofrep`)다. 그런 다음 OpenTelemetry `TracingHook`을 등록하므로, 각 플래그 평가가 활성 스팬의 이벤트로 기록된다.

```python
def init_feature_flags() -> None:
    protocol = (os.environ.get("FLAGD_PROTOCOL") or "grpc").strip().lower()
    host = os.environ.get("FLAGD_HOST") or "flagd"
    if protocol == "grpc":
        provider = FlagdProvider(
            host=host,
            port=int(os.environ.get("FLAGD_PORT") or 8013),
        )
    elif protocol == "ofrep":
        port = os.environ.get("FLAGD_OFREP_PORT") or "8016"
        provider = OFREPProvider(base_url=f"http://{host}:{port}")
    else:
        raise ValueError(
            f"Unsupported FLAGD_PROTOCOL: {protocol}. "
            "Supported values: grpc, ofrep"
        )
    api.set_provider(provider)
    api.add_hooks([TracingHook()])
```

### 프롬프트와 완성 콘텐츠

함께 제공되는 생성형 AI 계측은 OpenTelemetry [생성형 AI 시맨틱 컨벤션](/docs/specs/semconv/gen-ai/)을 따르며, 프롬프트와 완성 결과를 스팬 속성 `gen_ai.input.messages`와 `gen_ai.output.messages`로 기록한다. 프롬프트와 완성 콘텐츠가 내보내는 스팬에 담기지 않게 하려면 `TRACELOOP_TRACE_CONTENT=false`를 설정한다.

## 메트릭

### 메트릭 초기화하기

`TRACELOOP_METRICS_ENABLED=false`를 설정하지 않으면 `Traceloop.init()`은 메트릭도 구성한다. 주기적 내보내기 메트릭 리더를 갖춘 미터 프로바이더를 생성해 전역으로 등록하므로, FastAPI, HTTPX, OpenAI 계측 라이브러리가 내보내는 메트릭이 전송된다. 여기에는 LLM 호출의 `gen_ai.client.token.usage` 메트릭도 포함된다.

기록해 둔 LLM 응답을 재생할 때(`USE_VCR=True`)는 기록된 각 응답에 `usage` 블록이 들어 있으므로, 토큰 사용량 메트릭과 `gen_ai.usage.*` 스팬 속성이 계속 생성된다. 이 값은 LLM 제공업체가 보고한 값이 아니라 응답을 기록할 때 계산한 추정치다.

서비스는 `OTEL_PYTHON_SDK_INTERNAL_METRICS_ENABLED=true`도 설정해 Python SDK 자체의 [자체 옵저버빌리티 메트릭](/docs/specs/semconv/otel/sdk-metrics/)을 활성화한다.

### 사용자 정의 메트릭

이 서비스는 사용자 정의 메트릭을 정의하지 않는다. 미터를 가져오거나 자체 측정 도구를 만들지 않는다.

## 로그

서비스는 Python 표준 라이브러리 로거만 구성한다.

```python
logging.basicConfig(level=logging.INFO)
```

Traceloop의 로그 내보내기는 기본적으로 비활성화되어 있고, 서비스는 `LoggerProvider`나 `LoggingHandler`를 설정하지 않는다. 로그 레코드는 OTLP로 내보내지 않고 stdout에 기록되어 컨테이너 런타임이 수집하므로 트레이스와 연관되지 않는다. [로그 지원 현황표](/docs/demo/telemetry-features/log-coverage/)를 참고한다.

전체 환경 변수 목록과 문제 해결 절차는 [서비스 README](https://github.com/open-telemetry/opentelemetry-demo/tree/main/src/agent#readme)를 참고한다.
