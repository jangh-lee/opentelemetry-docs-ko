---
title: Python 자동 계측 문제 해결
sidebar:
  label: 문제 해결
---

## 설치 문제

### Python 패키지 설치 실패

Python 패키지 설치에는 `gcc`와 `gcc-c++`가 필요하며, CentOS 같은 slim 버전 Linux에서 실행한다면 이를 설치해야 할 수 있다.

<div class="otel-tabs">
<input type="radio" name="tabs-160" id="tab-160-1" checked /><label for="tab-160-1">CentOS</label>
<section>

```sh
yum -y install python3-devel
yum -y install gcc-c++
```

</section>
<input type="radio" name="tabs-160" id="tab-160-2" /><label for="tab-160-2">Debian/Ubuntu</label>
<section>

```sh
apt install -y python3-dev
apt install -y build-essential
```

</section>
<input type="radio" name="tabs-160" id="tab-160-3" /><label for="tab-160-3">Alpine</label>
<section>

```sh
apk add python3-dev
apk add build-base
```

</section>
</div>

<a id="bootstrap-using-uv"></a>

### uv를 사용한 부트스트랩

[uv](https://docs.astral.sh/uv/) 패키지 관리자를 사용할 때 `opentelemetry-bootstrap -a install`을 실행하면 오류가 나거나 예상치 못한 의존성 구성이 될 수 있다.

대신 OpenTelemetry requirements를 동적으로 생성해 `uv`로 설치할 수 있다.

먼저 필요한 패키지를 설치한다(또는 프로젝트 파일에 추가하고 `uv sync`를 실행한다).

```sh
uv add opentelemetry-distro opentelemetry-exporter-otlp
```

이제 자동 계측을 설치할 수 있다.

```sh
uv run opentelemetry-bootstrap -a requirements | uv add --requirement -
```

마지막으로 `uv run`으로 애플리케이션을 시작한다([에이전트 구성](/docs/zero-code/python/#configuring-the-agent) 참고).

```sh
uv run opentelemetry-instrument python myapp.py
```

`uv sync`를 실행하거나 기존 패키지를 업데이트할 때마다 자동 계측을 다시 설치해야 한다. 따라서 설치를 빌드 파이프라인에 포함하는 것이 좋다.

## 계측 문제

### reloader가 있는 Flask 디버그 모드에서 계측이 동작하지 않음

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

### pre-fork 서버 문제

워커가 여러 개인 Gunicorn 같은 pre-fork 서버는 다음과 같이 실행할 수 있다.

```sh
gunicorn myapp.main:app --workers 4
```

그러나 `--workers`를 둘 이상 지정하면 자동 계측을 적용했을 때 메트릭 생성이 깨질 수 있다. 워커(자식 프로세스)를 만드는 fork가 주요 OpenTelemetry SDK 컴포넌트가 가정하는 백그라운드 스레드와 잠금에서 자식 프로세스마다 불일치를 만들기 때문이다. 특히 `PeriodicExportingMetricReader`는 익스포터로 데이터를 주기적으로 플러시하려고 자체 스레드를 띄운다. [#2767](https://github.com/open-telemetry/opentelemetry-python/issues/2767) 이슈와 [#3307](https://github.com/open-telemetry/opentelemetry-python/issues/3307#issuecomment-1579101152) 이슈도 참고한다. fork 후 각 자식은 실제로 실행되지 않는 스레드 객체를 메모리에서 찾으며, 원래의 잠금은 자식마다 풀리지 않을 수 있다. [Python issue 6721](https://bugs.python.org/issue6721)에 설명된 fork와 교착 상태도 참고한다.

#### 해결 방법

서버가 fork한 뒤에 OpenTelemetry를 초기화하는 방법을 권장한다. 그러면 워커마다 자체 SDK 컴포넌트와 리소스를 가지므로, 백그라운드 스레드와 잠금을 공유하지 않고 메트릭 작성자마다 별도의 리소스 식별 정보를 갖는다.

OpenTelemetry Python SDK 1.44.0 이상에서는 SDK가 Python 프로세스마다 고유한 `service.instance.id` 리소스 속성을 자동으로 생성하고, fork된 자식 프로세스에서는 구성된 다른 프로세스 의존 리소스 속성과 함께 다시 생성한다. 따라서 선택적 프로세스 리소스 감지기를 활성화하지 않아도 워커마다 별도의 메트릭 스트림 식별 정보를 갖는다. 상속한 백그라운드 스레드를 복원하거나 잠금을 해결하지는 않는다. 그런 문제를 피하려면 fork 후에 SDK를 초기화한다. 여러 워커에 하나의 공유 `service.instance.id`를 구성하지 않는다. 메트릭 생산자는 [단일 작성자 원칙](/docs/specs/otel/metrics/data-model/#single-writer)을 따라야 한다.

OpenTelemetry를 사용하는 pre-fork 서버에는 몇 가지 우회 방법이 있다. 다음 표는 워커 여러 개로 pre-fork한 자동 계측 웹 서버 게이트웨이 스택별로 현재 지원하는 시그널 내보내기를 요약한다. 자세한 내용과 선택지는 아래를 참고한다.

| 워커가 여러 개인 스택 | 트레이스 | 메트릭 | 로그 |
| --------------------------- | ------ | ------- | ---- |
| Uvicorn                     | x      |         | x    |
| Gunicorn                    | x      |         | x    |
| Gunicorn + UvicornWorker    | x      | x       | x    |

##### Gunicorn과 UvicornWorker로 배포

워커가 여러 개인 서버를 자동 계측할 때 비동기 서버 게이트웨이 인터페이스(ASGI) 앱(FastAPI, Starlette 등)이면 `uvicorn.workers.UvicornWorker`를 사용하는 Gunicorn으로 배포하는 것을 권장한다. UvicornWorker 클래스는 백그라운드 프로세스와 스레드를 보존하면서 fork를 처리하도록 설계되었다. 예:

```sh
opentelemetry-instrument gunicorn \
  --workers 4 \
  --worker-class uvicorn.workers.UvicornWorker \
  --bind 0.0.0.0:8000 \
  myapp.main:app
```

##### 프로그래밍 방식 자동 계측 사용

`opentelemetry-instrument` 대신, 서버가 fork한 뒤 워커 프로세스 안에서 [프로그래밍 방식 자동 계측](https://github.com/open-telemetry/opentelemetry-python-contrib/blob/main/opentelemetry-instrumentation/README.rst#programmatic-auto-instrumentation)으로 OpenTelemetry를 초기화한다. 예:

```python
from opentelemetry.instrumentation.auto_instrumentation import initialize
initialize()

from your_app import app
```

FastAPI를 사용하면 계측 패치 방식 때문에 `FastAPI`를 임포트하기 전에 `initialize()`를 호출해야 한다. 예:

```python
from opentelemetry.instrumentation.auto_instrumentation import initialize
initialize()

from fastapi import FastAPI

app = FastAPI()

@app.get("/")
async def root():
    return {"message": "Hello World"}
```

그런 다음 다음 명령으로 서버를 실행한다.

```sh
uvicorn main:app --workers 2
```

##### Gunicorn post-fork로 프로그래밍 방식 자동 계측

Gunicorn을 사용하면 `opentelemetry-instrument` 대신 post-fork 훅(hook)에서 [프로그래밍 방식 자동 계측](https://github.com/open-telemetry/opentelemetry-python-contrib/blob/main/opentelemetry-instrumentation/README.rst#programmatic-auto-instrumentation)으로 OpenTelemetry를 초기화할 수 있다. 예를 들어 `your_app.py`와 같은 위치의 `gunicorn_config.py` 파일에 다음과 같이 작성한다.

```python
from opentelemetry.instrumentation.auto_instrumentation import initialize

def post_fork(server, worker):
    initialize()
```

그런 다음 다음과 같이 실행한다.

```sh
gunicorn --config gunicorn_config.py --workers=2 your_app:app
```

##### OTLP를 직접 받는 Prometheus 사용

OTLP 메트릭을 직접 받을 수 있는 최신 버전의 [Prometheus](/docs/languages/python/exporters/#prometheus-setup) 사용을 고려한다. 프로세스마다 `PeriodicExportingMetricReader`와 OTLP 워커 하나를 설정해 Prometheus 서버로 푸시한다. fork 환경에서는 `PrometheusMetricReader`를 사용하지 _않기를_ 권장한다. [#3747](https://github.com/open-telemetry/opentelemetry-python/issues/3747) 이슈를 참고한다.

##### 단일 워커 사용

또는 제로 코드 계측을 사용하는 pre-fork에서 단일 워커를 사용한다.

```sh
opentelemetry-instrument gunicorn your_app:app --workers 1
```

## 연결 문제

### gRPC 연결

Python gRPC 연결 문제를 디버깅하려면 다음 gRPC 디버그 환경 변수를 설정한다.

```sh
export GRPC_VERBOSITY=debug
export GRPC_TRACE=http,call_error,connectivity_state
opentelemetry-instrument python YOUR_APP.py
```
