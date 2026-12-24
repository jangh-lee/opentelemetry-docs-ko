---
title: 자동 계측 예시
sidebar:
  label: 예시
---

이 페이지는 OpenTelemetry에서 Python 자동 계측을 사용하는 방법을 보여 준다. 예시는 [OpenTracing 예시](https://github.com/yurishkuro/opentracing-tutorial/tree/master/python)를 바탕으로 한다. 이 페이지에서 사용하는 [소스 파일](https://github.com/open-telemetry/opentelemetry-python/tree/main/docs/examples/auto-instrumentation)은 `opentelemetry-python` 리포지터리에서 내려받거나 볼 수 있다.

이 예시는 세 가지 스크립트를 사용한다. 주된 차이는 계측 방식이다.

1. `server_manual.py`는 _수동으로_ 계측한다.
2. `server_automatic.py`는 _자동으로_ 계측한다.
3. `server_programmatic.py`는 _프로그래밍 방식으로_ 계측한다.

[_프로그래밍 방식_ 계측](#execute-the-programmatically-instrumented-server)은 애플리케이션에 최소한의 계측 코드를 추가해야 하는 계측 방식이다. 일부 계측 라이브러리만 프로그래밍 방식으로 사용할 때 계측 과정을 더 세밀하게 제어하는 추가 기능을 제공한다.

첫 번째 스크립트는 자동 계측 에이전트 없이 실행하고 두 번째는 에이전트와 함께 실행한다. 둘은 같은 결과를 만들어야 하며, 이는 자동 계측 에이전트가 수동 계측과 정확히 같은 일을 한다는 것을 보여 준다.

자동 계측은 [monkey-patching](https://stackoverflow.com/questions/5626193/what-is-monkey-patching?link-check=no&last-validated=2026-08-02)을 사용해 [계측 라이브러리](https://github.com/open-telemetry/opentelemetry-python-contrib/tree/main/opentelemetry-instrumentation)를 통해 런타임에 메서드와 클래스를 동적으로 다시 작성한다. 덕분에 OpenTelemetry를 애플리케이션 코드에 통합하는 작업량이 줄어든다. 아래에서 수동, 자동, 프로그래밍 방식으로 계측한 Flask 라우트의 차이를 볼 수 있다.

## 수동 계측 서버

`server_manual.py`

```python
@app.route("/server_request")
def server_request():
    with tracer.start_as_current_span(
        "server_request",
        context=extract(request.headers),
        kind=trace.SpanKind.SERVER,
        attributes=collect_request_attributes(request.environ),
    ):
        print(request.args.get("param"))
        return "served"
```

## 자동 계측 서버

`server_automatic.py`

```python
@app.route("/server_request")
def server_request():
    print(request.args.get("param"))
    return "served"
```

## 프로그래밍 방식 계측 서버

`server_programmatic.py`

```python
instrumentor = FlaskInstrumentor()

app = Flask(__name__)

instrumentor.instrument_app(app)
# instrumentor.instrument_app(app, excluded_urls="/server_request")
@app.route("/server_request")
def server_request():
    print(request.args.get("param"))
    return "served"
```

## 준비

다음 예시는 별도의 가상 환경에서 실행한다. 다음 명령을 실행해 자동 계측을 준비한다.

```sh
mkdir auto_instrumentation
cd auto_instrumentation
python -m venv venv
source ./venv/bin/activate
```

## 설치

다음 명령을 실행해 필요한 패키지를 설치한다. `opentelemetry-distro` 패키지는 몇 가지 다른 패키지에 의존한다. 예를 들어 직접 작성한 코드의 사용자 정의 계측을 위한 `opentelemetry-sdk`와, 프로그램을 자동 계측하는 데 도움이 되는 여러 명령을 제공하는 `opentelemetry-instrumentation`이 있다.

```sh
pip install opentelemetry-distro
pip install flask requests
```

`opentelemetry-bootstrap` 명령을 실행한다.

```shell
opentelemetry-bootstrap -a install
```

이어지는 예시는 계측 결과를 콘솔로 보낸다. OpenTelemetry 컬렉터 같은 다른 대상으로 텔레메트리를 보내려면 [OpenTelemetry Distro](/docs/languages/python/distro/) 설치와 구성 방법을 알아본다.

> **참고**: `opentelemetry-instrument`로 자동 계측을 사용하려면 환경 변수나
> 커맨드라인으로 구성해야 한다. 에이전트는 이 방법 외에는 수정할 수 없는 텔레메트리
> 파이프라인을 만든다. 텔레메트리 파이프라인을 더 사용자 정의해야 하면 에이전트를
> 쓰지 말고 OpenTelemetry SDK와 계측 라이브러리를 코드에 임포트해 거기에서
> 구성해야 한다. OpenTelemetry API를 임포트해 자동 계측을 확장할 수도 있다. 자세한
> 내용은 [API 레퍼런스](https://opentelemetry-python.readthedocs.io/en/latest/index.html)를
> 참고한다.

## 실행

이 섹션에서는 서버를 수동으로 계측하는 과정과 자동 계측 서버를 실행하는 과정을 안내한다.

## 수동 계측 서버 실행

이 예시를 구성하는 스크립트를 각각 실행하도록 별도의 콘솔 두 개에서 서버를 실행한다.

```sh
source ./venv/bin/activate
python server_manual.py
```

```sh
source ./venv/bin/activate
python client.py
```

`server_manual.py`를 실행하는 콘솔에는 계측으로 생성한 스팬이 JSON으로 표시된다. 스팬은 다음 예시와 비슷하게 보인다.

```json
{
  "name": "server_request",
  "context": {
    "trace_id": "0xfa002aad260b5f7110db674a9ddfcd23",
    "span_id": "0x8b8bbaf3ca9c5131",
    "trace_state": "{}"
  },
  "kind": "SpanKind.SERVER",
  "parent_id": null,
  "start_time": "2020-04-30T17:28:57.886397Z",
  "end_time": "2020-04-30T17:28:57.886490Z",
  "status": {
    "status_code": "OK"
  },
  "attributes": {
    "http.method": "GET",
    "http.server_name": "127.0.0.1",
    "http.scheme": "http",
    "host.port": 8082,
    "http.host": "localhost:8082",
    "http.target": "/server_request?param=testing",
    "net.peer.ip": "127.0.0.1",
    "net.peer.port": 52872,
    "http.flavor": "1.1"
  },
  "events": [],
  "links": [],
  "resource": {
    "telemetry.sdk.language": "python",
    "telemetry.sdk.name": "opentelemetry",
    "telemetry.sdk.version": "0.16b1"
  }
}
```

## 자동 계측 서버 실행

<kbd>Control+C</kbd>를 눌러 `server_manual.py` 실행을 중지하고, 대신 다음 명령을 실행한다.

```sh
opentelemetry-instrument --traces_exporter console --metrics_exporter none --logs_exporter none python server_automatic.py
```

이전에 `client.py`를 실행한 콘솔에서 다음 명령을 다시 실행한다.

```sh
python client.py
```

`server_automatic.py`를 실행하는 콘솔에는 계측으로 생성한 스팬이 JSON으로 표시된다. 스팬은 다음 예시와 비슷하게 보인다.

```json
{
  "name": "server_request",
  "context": {
    "trace_id": "0x9f528e0b76189f539d9c21b1a7a2fc24",
    "span_id": "0xd79760685cd4c269",
    "trace_state": "{}"
  },
  "kind": "SpanKind.SERVER",
  "parent_id": "0xb4fb7eee22ef78e4",
  "start_time": "2020-04-30T17:10:02.400604Z",
  "end_time": "2020-04-30T17:10:02.401858Z",
  "status": {
    "status_code": "OK"
  },
  "attributes": {
    "http.method": "GET",
    "http.server_name": "127.0.0.1",
    "http.scheme": "http",
    "host.port": 8082,
    "http.host": "localhost:8082",
    "http.target": "/server_request?param=testing",
    "net.peer.ip": "127.0.0.1",
    "net.peer.port": 48240,
    "http.flavor": "1.1",
    "http.route": "/server_request",
    "http.status_text": "OK",
    "http.status_code": 200
  },
  "events": [],
  "links": [],
  "resource": {
    "telemetry.sdk.language": "python",
    "telemetry.sdk.name": "opentelemetry",
    "telemetry.sdk.version": "0.16b1",
    "service.name": ""
  }
}
```

자동 계측이 수동 계측과 정확히 같은 일을 하므로 두 출력이 같은 것을 확인할 수 있다.

<a id="execute-the-programmatically-instrumented-server"></a>

## 프로그래밍 방식 계측 서버 실행

`opentelemetry-instrumentation-flask` 같은 계측 라이브러리를 단독으로 사용할 수도 있으며, 옵션을 사용자 정의할 수 있다는 장점이 있다. 다만 이 방식을 선택하면 `opentelemetry-instrument`로 애플리케이션을 시작하는 자동 계측은 사용하지 않아야 한다. 두 방식은 상호 배타적이다.

수동 계측과 마찬가지로, 이 예시를 구성하는 스크립트를 각각 실행하도록 별도의 콘솔 두 개에서 서버를 실행한다.

```sh
source ./venv/bin/activate
python server_programmatic.py
```

```sh
source ./venv/bin/activate
python client.py
```

결과는 수동 계측으로 실행한 것과 같아야 한다.

### 프로그래밍 방식 계측 기능 사용

일부 계측 라이브러리에는 프로그래밍 방식으로 계측할 때 더 정밀하게 제어하는 기능이 있으며, Flask 계측 라이브러리가 그중 하나이다.

이 예시에는 주석 처리된 줄이 있다. 다음과 같이 바꾼다.

```python
# instrumentor.instrument_app(app)
instrumentor.instrument_app(app, excluded_urls="/server_request")
```

예시를 다시 실행하면 서버 측에는 계측 결과가 나타나지 않아야 한다. `instrument_app`에 전달한 `excluded_urls` 옵션 때문에, URL이 `excluded_urls`에 전달한 정규 표현식과 일치하는 `server_request` 함수의 계측이 사실상 중지되기 때문이다.

## 디버깅 중 계측

Flask 앱에서는 다음과 같이 디버그 모드를 활성화할 수 있다.

```python
if __name__ == "__main__":
    app.run(port=8082, debug=True)
```

디버그 모드는 reloader를 활성화하므로 계측이 동작하지 않게 만들 수 있다. 디버그 모드를 활성화한 상태에서 계측하려면 `use_reloader` 옵션을 `False`로 설정한다.

```python
if __name__ == "__main__":
    app.run(port=8082, debug=True, use_reloader=False)
```

## 구성

자동 계측은 환경 변수의 구성을 사용할 수 있다.

## HTTP 요청 및 응답 헤더 캡처

[시맨틱 컨벤션](/docs/specs/semconv/http/http-spans/)에 따라 미리 정의한 HTTP 헤더를 스팬 속성으로 캡처할 수 있다.

캡처할 HTTP 헤더를 정의하려면 환경 변수 `OTEL_INSTRUMENTATION_HTTP_CAPTURE_HEADERS_SERVER_REQUEST`와 `OTEL_INSTRUMENTATION_HTTP_CAPTURE_HEADERS_SERVER_RESPONSE`에 HTTP 헤더 이름을 쉼표로 구분해 지정한다. 예:

```sh
export OTEL_INSTRUMENTATION_HTTP_CAPTURE_HEADERS_SERVER_REQUEST="Accept-Encoding,User-Agent,Referer"
export OTEL_INSTRUMENTATION_HTTP_CAPTURE_HEADERS_SERVER_RESPONSE="Last-Modified,Content-Type"
opentelemetry-instrument --traces_exporter console --metrics_exporter none --logs_exporter none python app.py
```

이 구성 옵션은 다음 HTTP 계측에서 지원한다.

- Aiohttp-server
- ASGI
- Django
- Falcon
- FastAPI
- Flask
- Pyramid
- Starlette
- Tornado
- WSGI

이 헤더가 있으면 스팬에 포함된다.

```json
{
  "attributes": {
    "http.request.header.user-agent": [
      "Mozilla/4.0 (compatible; MSIE 8.0; Windows NT 5.1; Trident/4.0)"
    ],
    "http.request.header.accept_encoding": ["gzip, deflate, br"],
    "http.response.header.last_modified": ["2022-04-20 17:07:13.075765"],
    "http.response.header.content_type": ["text/html; charset=utf-8"]
  }
}
```

### 캡처한 헤더 새니타이징

개인 식별 정보(PII), 세션 키, 비밀번호 같은 민감 데이터가 저장되지 않도록, 새니타이징할 HTTP 헤더 이름을 쉼표로 구분한 목록으로 `OTEL_INSTRUMENTATION_HTTP_CAPTURE_HEADERS_SANITIZE_FIELDS` 환경 변수에 설정한다. 정규 표현식을 사용할 수 있으며, 모든 헤더 이름은 대소문자를 구분하지 않고 일치시킨다.

예를 들어,

```sh
export OTEL_INSTRUMENTATION_HTTP_CAPTURE_HEADERS_SANITIZE_FIELDS=".*session.*,set-cookie"
```

위 설정은 스팬에서 `session-id`와 `set-cookie` 같은 헤더의 값을 `[REDACTED]`로 바꾼다.
