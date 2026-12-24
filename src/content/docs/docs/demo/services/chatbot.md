---
title: Chatbot 서비스
sidebar:
  label: Chatbot
---

이 서비스는 데모 AI 어시스턴트의 채팅 인터페이스를 제공한다. [Gradio](https://www.gradio.app/) 웹 UI를 제공하고, 사용자 메시지를 HTTP로 [Agent 서비스](/docs/demo/services/agent/)에 전달한 뒤 응답을 렌더링한다. 프런트엔드 프록시를 통해 `/chatbot`에서 노출된다.

[Chatbot 서비스 소스](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/chatbot/)

## 계측 라이브러리

이 서비스는 `opentelemetry-instrument` 래퍼로 시작하지 않는다. `Dockerfile`은 스크립트를 직접 실행하며, 계측은 코드에서 설정한다.

```dockerfile
CMD ["python", "run.py"]
```

[Agent](/docs/demo/services/agent/) 및 [MCP](/docs/demo/services/mcp/) 서비스와 달리, 이 서비스는 Traceloop SDK가 아니라 OpenTelemetry SDK를 직접 사용한다. HTTP 클라이언트 계측 라이브러리 두 개를 활성화한다.

```python
RequestsInstrumentor().instrument()
HTTPXClientInstrumentor().instrument()
```

에이전트 호출은 `requests`로 하므로, `opentelemetry-instrumentation-requests`가 이 호출의 클라이언트 스팬을 생성하고 나가는 요청에 트레이스 컨텍스트를 주입한다. 이것이 채팅 인터페이스를 에이전트에, 나아가 에이전트가 수행하는 LLM 호출과 도구 호출에 연결한다.

Gradio 서버 자체는 계측하지 않으므로, 브라우저에서 들어오는 요청은 서버 스팬을 생성하지 않는다. 이 서비스의 트레이스는 에이전트로 나가는 호출에서 시작한다.

## 트레이스

### 트레이싱 초기화하기

트레이싱은 `_configure_tracing`에서 명시적으로 구성하며, `run.py`가 임포트 시점에 이를 호출한다. 코드는 트레이서 프로바이더를 생성하고 OTLP 익스포터를 갖춘 배치 스팬 프로세서를 추가한 다음, 계측 라이브러리가 사용할 수 있도록 프로바이더를 전역으로 등록한다.

```python
def _configure_tracing() -> None:
    provider = TracerProvider()
    provider.add_span_processor(BatchSpanProcessor(OTLPSpanExporter()))
    trace.set_tracer_provider(provider)

    RequestsInstrumentor().instrument()
    HTTPXClientInstrumentor().instrument()
```

익스포터는 `opentelemetry.exporter.otlp.proto.http.trace_exporter`에서 임포트하므로, 이 서비스는 OTLP/HTTP로 내보낸다. 다른 데모 서비스 대부분은 gRPC로 내보내지만, Docker Compose는 이 서비스의 `OTEL_EXPORTER_OTLP_ENDPOINT`를 OpenTelemetry 컬렉터의 OTLP/HTTP 포트로 설정한다. 내보내기 엔드포인트, 리소스 속성, 서비스 이름은 모두 표준 OpenTelemetry 환경 변수에서 가져온다.

### 새 스팬 생성하기

이 서비스는 자체 스팬을 만들지 않는다. 트레이서를 가져오지 않고, `start_as_current_span`을 호출하지 않으며, `set_attribute`로 스팬을 보강하지 않는다. 모든 스팬은 `requests`와 HTTPX 계측 라이브러리에서 나온다.

## 메트릭

미터 프로바이더는 구성하지 않는다. 서비스는 트레이스 익스포터만 임포트하고 `metrics.set_meter_provider`를 호출하지 않으므로, `requests`와 HTTPX 계측 라이브러리가 생성할 수 있는 메트릭은 갈 곳이 없어 내보내지지 않는다. [메트릭 지원 현황표](/docs/demo/telemetry-features/metric-coverage/)를 참고한다.

## 로그

서비스는 Python 표준 라이브러리 로거만 구성한다.

```python
logging.basicConfig(level=logging.INFO)
```

에이전트 요청과 오류는 `chat_with_agent`에서 이 로거로 기록한다.

```python
logging.info(f"Sending request {payload} to Agent")
```

`LoggerProvider`나 `LoggingHandler`를 설정하지 않으므로, 이 레코드는 OTLP로 내보내지 않고 stdout으로 가서 컨테이너 런타임이 수집한다. 따라서 트레이스와 연관되지 않는다. [로그 지원 현황표](/docs/demo/telemetry-features/log-coverage/)를 참고한다.

전체 환경 변수 목록과 문제 해결 절차는 [서비스 README](https://github.com/open-telemetry/opentelemetry-demo/tree/main/src/chatbot#readme)를 참고한다.
