---
title: HTTP 계측 구성
sidebar:
  label: HTTP
---

<a id="capturing-http-request-and-response-headers"></a>

## HTTP 요청 및 응답 헤더 수집

[시맨틱 컨벤션](/docs/specs/semconv/http/http-spans/)에 따라 미리 정의한 HTTP 헤더를 스팬 속성으로 수집하도록 에이전트를 구성할 수 있다. 다음 속성으로 수집할 HTTP 헤더를 정의한다.

- 시스템 속성: `otel.instrumentation.http.client.capture-request-headers`
- 환경 변수: `OTEL_INSTRUMENTATION_HTTP_CLIENT_CAPTURE_REQUEST_HEADERS`

HTTP 헤더 이름을 쉼표로 구분한 목록이다. HTTP 클라이언트 계측은 구성된 모든 헤더 이름의 HTTP 요청 헤더 값을 수집한다.

- 시스템 속성: `otel.instrumentation.http.client.capture-response-headers`
- 환경 변수: `OTEL_INSTRUMENTATION_HTTP_CLIENT_CAPTURE_RESPONSE_HEADERS`

HTTP 헤더 이름을 쉼표로 구분한 목록이다. HTTP 클라이언트 계측은 구성된 모든 헤더 이름의 HTTP 응답 헤더 값을 수집한다.

- 시스템 속성: `otel.instrumentation.http.server.capture-request-headers`
- 환경 변수: `OTEL_INSTRUMENTATION_HTTP_SERVER_CAPTURE_REQUEST_HEADERS`

HTTP 헤더 이름을 쉼표로 구분한 목록이다. HTTP 서버 계측은 구성된 모든 헤더 이름의 HTTP 요청 헤더 값을 수집한다.

- 시스템 속성: `otel.instrumentation.http.server.capture-response-headers`
- 환경 변수: `OTEL_INSTRUMENTATION_HTTP_SERVER_CAPTURE_RESPONSE_HEADERS`

HTTP 헤더 이름을 쉼표로 구분한 목록이다. HTTP 서버 계측은 구성된 모든 헤더 이름의 HTTP 응답 헤더 값을 수집한다.

이 구성 옵션은 모든 HTTP 클라이언트 및 서버 계측에서 지원한다.

> **참고**: 표에 나열한 속성/환경 변수 이름은 아직 실험적이므로 변경될 수 있다.

## 서블릿 요청 파라미터 수집

Servlet API가 처리하는 요청에서, 미리 정의한 HTTP 요청 파라미터를 스팬 속성으로 수집하도록 에이전트를 구성할 수 있다. 다음 속성으로 수집할 서블릿 요청 파라미터를 정의한다.

- 시스템 속성: `otel.instrumentation.servlet.experimental.capture-request-parameters`
- 환경 변수: `OTEL_INSTRUMENTATION_SERVLET_EXPERIMENTAL_CAPTURE_REQUEST_PARAMETERS`

요청 파라미터 이름을 쉼표로 구분한 목록이다.

> **참고**: 표에 나열한 속성/환경 변수 이름은 아직 실험적이므로 변경될 수 있다.

<a id="configuring-known-http-methods"></a>

## 알려진 HTTP 메서드 구성

계측이 인식할 HTTP 요청 메서드 집합을 다르게 구성한다. 그 밖의 메서드는 모두 `_OTHER`로 처리된다.

- 시스템 속성: `otel.instrumentation.http.known-methods`
- 환경 변수: `OTEL_INSTRUMENTATION_HTTP_KNOWN_METHODS`
- 기본값: `CONNECT,DELETE,GET,HEAD,OPTIONS,PATCH,POST,PUT,TRACE`

알려진 HTTP 메서드를 쉼표로 구분한 목록이다.

<a id="enabling-experimental-http-telemetry"></a>

## 실험적 HTTP 텔레메트리 활성화

실험적 HTTP 텔레메트리 데이터를 추가로 수집하도록 에이전트를 구성할 수 있다.

- 시스템 속성: `otel.instrumentation.http.client.emit-experimental-telemetry`
- 환경 변수: `OTEL_INSTRUMENTATION_HTTP_CLIENT_EMIT_EXPERIMENTAL_TELEMETRY`
- 기본값: `false`

실험적 HTTP 클라이언트 텔레메트리를 활성화한다.

- 시스템 속성: `otel.instrumentation.http.server.emit-experimental-telemetry`
- 환경 변수: `OTEL_INSTRUMENTATION_HTTP_SERVER_EMIT_EXPERIMENTAL_TELEMETRY`
- 기본값: `false`

실험적 HTTP 서버 텔레메트리를 활성화한다.

클라이언트 스팬과 서버 스팬에는 다음 속성이 추가된다.

- `http.request.body.size`와 `http.response.body.size`: 각각 요청 본문과 응답
  본문의 크기.

클라이언트 메트릭으로는 다음 메트릭이 생성된다.

- [http.client.request.body.size](/docs/specs/semconv/http/http-metrics/#metric-httpclientrequestbodysize)
- [http.client.response.body.size](/docs/specs/semconv/http/http-metrics/#metric-httpclientresponsebodysize)

서버 메트릭으로는 다음 메트릭이 생성된다.

- [http.server.active_requests](/docs/specs/semconv/http/http-metrics/#metric-httpserveractive_requests)
- [http.server.request.body.size](/docs/specs/semconv/http/http-metrics/#metric-httpserverrequestbodysize)
- [http.server.response.body.size](/docs/specs/semconv/http/http-metrics/#metric-httpserverresponsebodysize)
