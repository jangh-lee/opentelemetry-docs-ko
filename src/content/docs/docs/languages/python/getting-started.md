---
title: 예제로 시작하기
description: 5분 안에 앱의 텔레메트리를 얻는다!
---

이 페이지에서는 Python에서 OpenTelemetry를 시작하는 방법을 설명한다.

간단한 Python 애플리케이션을 자동으로 계측해 [트레이스](/docs/concepts/signals/traces/), [메트릭](/docs/concepts/signals/metrics/), [로그](/docs/concepts/signals/logs/)를 콘솔로 내보내는 방법을 배운다.

## 사전 요구 사항

다음이 로컬에 설치되어 있는지 확인한다.

- [Python 3](https://www.python.org/)

:::note
Windows에서는 보통 `python3` 대신 `python`으로 Python을 실행한다. 다음 예시는 운영 체제에 맞는 명령을 보여준다.
:::

## 예제 애플리케이션

다음 예시는 기본적인 [Flask](https://flask.palletsprojects.com/) 애플리케이션을 사용한다. Flask를 쓰지 않아도 괜찮다. OpenTelemetry Python은 Django, FastAPI 같은 다른 웹 프레임워크와도 함께 쓸 수 있다. 지원하는 프레임워크용 라이브러리 전체 목록은 [레지스트리](/ecosystem/registry/?component=instrumentation&language=python)를 참고한다.

더 정교한 예시는 [예시](https://opentelemetry-python.readthedocs.io/en/stable/examples/)를 참고한다.

## 설치

먼저 새 디렉터리에 환경을 설정한다.

<div class="otel-tabs">
<input type="radio" name="tabs-117" id="tab-117-1" checked /><label for="tab-117-1">Linux/macOS</label>
<section>

```shell
mkdir otel-getting-started
cd otel-getting-started
python3 -m venv venv
source ./venv/bin/activate
```

</section>
<input type="radio" name="tabs-117" id="tab-117-2" /><label for="tab-117-2">Windows (PowerShell)</label>
<section>

```powershell
mkdir otel-getting-started
cd otel-getting-started
python -m venv venv
.\venv\Scripts\Activate.ps1
```

</section>
</div>

이제 Flask를 설치한다.

```shell
pip install flask
```

### HTTP 서버 만들고 실행하기

`app.py` 파일을 만들고 다음 코드를 추가한다.

```python
from random import randint
from flask import Flask, request
import logging

app = Flask(__name__)
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@app.route("/rolldice")
def roll_dice():
    player = request.args.get('player', default=None, type=str)
    result = str(roll())
    if player:
        logger.warning("%s is rolling the dice: %s", player, result)
    else:
        logger.warning("Anonymous player is rolling the dice: %s", result)
    return result


def roll():
    return randint(1, 6)
```

다음 명령으로 애플리케이션을 실행하고 웹 브라우저에서 <http://localhost:8080/rolldice>를 열어 동작하는지 확인한다.

```sh
flask run -p 8080
```

## 계측

제로 코드 계측은 텔레메트리 데이터를 대신 생성해 준다. 선택할 수 있는 방법은 여러 가지이며 [제로 코드 계측](/docs/zero-code/python/)에서 자세히 다룬다. 여기서는 `opentelemetry-instrument` 에이전트를 사용한다.

`opentelemetry-distro` 패키지를 설치한다. 이 패키지에는 OpenTelemetry API와 SDK, 그리고 아래에서 사용할 `opentelemetry-bootstrap`, `opentelemetry-instrument` 도구가 들어 있다.

```shell
pip install opentelemetry-distro
```

`opentelemetry-bootstrap` 명령을 실행한다.

```shell
opentelemetry-bootstrap -a install
```

이 명령은 Flask 계측을 설치한다.

## 계측한 앱 실행

이제 `opentelemetry-instrument`로 계측한 앱을 실행하고 우선 콘솔에 출력하게 할 수 있다.

<div class="otel-tabs">
<input type="radio" name="tabs-118" id="tab-118-1" checked /><label for="tab-118-1">Linux/macOS</label>
<section>

```shell
opentelemetry-instrument \
    --traces_exporter console \
    --metrics_exporter console \
    --logs_exporter console \
    --service_name dice-server \
    flask run -p 8080
```

</section>
<input type="radio" name="tabs-118" id="tab-118-2" /><label for="tab-118-2">Windows (PowerShell)</label>
<section>

```powershell
opentelemetry-instrument `
    --traces_exporter console `
    --metrics_exporter console `
    --logs_exporter console `
    --service_name dice-server `
    flask run -p 8080
```

</section>
</div>

웹 브라우저에서 <http://localhost:8080/rolldice>를 열고 페이지를 몇 번 새로 고친다. 잠시 후 다음과 같은 스팬이 콘솔에 출력된다.

<details>
<summary>예시 출력 보기</summary>

```json
{
    "name": "/rolldice",
    "context": {
        "trace_id": "0xdb1fc322141e64eb84f5bd8a8b1c6d1f",
        "span_id": "0x5c2b0f851030d17d",
        "trace_state": "[]"
    },
    "kind": "SpanKind.SERVER",
    "parent_id": null,
    "start_time": "2023-10-10T08:14:32.630332Z",
    "end_time": "2023-10-10T08:14:32.631523Z",
    "status": {
        "status_code": "UNSET"
    },
    "attributes": {
        "http.method": "GET",
        "http.server_name": "127.0.0.1",
        "http.scheme": "http",
        "net.host.port": 8080,
        "http.host": "localhost:8080",
        "http.target": "/rolldice?rolls=12",
        "net.peer.ip": "127.0.0.1",
        "http.user_agent": "curl/8.1.2",
        "net.peer.port": 58419,
        "http.flavor": "1.1",
        "http.route": "/rolldice",
        "http.status_code": 200
    },
    "events": [],
    "links": [],
    "resource": {
        "attributes": {
            "telemetry.sdk.language": "python",
            "telemetry.sdk.name": "opentelemetry",
            "telemetry.sdk.version": "1.17.0",
            "service.name": "dice-server",
            "telemetry.auto.version": "0.38b0"
        },
        "schema_url": ""
    }
}
{
    "body": "Anonymous player is rolling the dice: 3",
    "severity_number": "<SeverityNumber.WARN: 13>",
    "severity_text": "WARNING",
    "attributes": {
        "otelSpanID": "5c2b0f851030d17d",
        "otelTraceID": "db1fc322141e64eb84f5bd8a8b1c6d1f",
        "otelServiceName": "dice-server"
    },
    "timestamp": "2023-10-10T08:14:32.631195Z",
    "trace_id": "0xdb1fc322141e64eb84f5bd8a8b1c6d1f",
    "span_id": "0x5c2b0f851030d17d",
    "trace_flags": 1,
    "resource": "BoundedAttributes({'telemetry.sdk.language': 'python', 'telemetry.sdk.name': 'opentelemetry', 'telemetry.sdk.version': '1.17.0', 'service.name': 'dice-server', 'telemetry.auto.version': '0.38b0'}, maxlen=None)"
}
```

</details>

생성된 스팬은 `/rolldice` 라우트로 들어온 요청의 수명을 추적한다.

요청 처리 중에 내보낸 로그 줄에는 같은 트레이스 ID와 스팬 ID가 들어 있으며, 로그 익스포터를 통해 콘솔로 내보내진다.

엔드포인트에 요청을 몇 번 더 보낸 다음, 잠시 기다리거나 앱을 종료하면 콘솔 출력에서 다음과 같은 메트릭을 볼 수 있다.

<details>
<summary>예시 출력 보기</summary>

```json
{
  "resource_metrics": [
    {
      "resource": {
        "attributes": {
          "service.name": "unknown_service",
          "telemetry.auto.version": "0.34b0",
          "telemetry.sdk.language": "python",
          "telemetry.sdk.name": "opentelemetry",
          "telemetry.sdk.version": "1.13.0"
        },
        "schema_url": ""
      },
      "schema_url": "",
      "scope_metrics": [
        {
          "metrics": [
            {
              "data": {
                "aggregation_temporality": 2,
                "data_points": [
                  {
                    "attributes": {
                      "http.flavor": "1.1",
                      "http.host": "localhost:5000",
                      "http.method": "GET",
                      "http.scheme": "http",
                      "http.server_name": "127.0.0.1"
                    },
                    "start_time_unix_nano": 1666077040061693305,
                    "time_unix_nano": 1666077098181107419,
                    "value": 0
                  }
                ],
                "is_monotonic": false
              },
              "description": "measures the number of concurrent HTTP requests that are currently in-flight",
              "name": "http.server.active_requests",
              "unit": "requests"
            },
            {
              "data": {
                "aggregation_temporality": 2,
                "data_points": [
                  {
                    "attributes": {
                      "http.flavor": "1.1",
                      "http.host": "localhost:5000",
                      "http.method": "GET",
                      "http.scheme": "http",
                      "http.server_name": "127.0.0.1",
                      "http.status_code": 200,
                      "net.host.port": 5000
                    },
                    "bucket_counts": [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                    "count": 1,
                    "explicit_bounds": [
                      0, 5, 10, 25, 50, 75, 100, 250, 500, 1000
                    ],
                    "max": 1,
                    "min": 1,
                    "start_time_unix_nano": 1666077040063027610,
                    "sum": 1,
                    "time_unix_nano": 1666077098181107419
                  }
                ]
              },
              "description": "measures the duration of the inbound HTTP request",
              "name": "http.server.duration",
              "unit": "ms"
            }
          ],
          "schema_url": "",
          "scope": {
            "name": "opentelemetry.instrumentation.flask",
            "schema_url": "",
            "version": "0.34b0"
          }
        }
      ]
    }
  ]
}
```

</details>

## 자동 계측에 수동 계측 추가

자동 계측은 인바운드와 아웃바운드 HTTP 요청처럼 시스템 경계에서 텔레메트리를 수집하지만, 애플리케이션 내부에서 일어나는 일은 포착하지 못한다. 이를 위해서는 [수동 계측](/docs/languages/python/instrumentation/)을 직접 작성해야 한다. 수동 계측을 자동 계측과 간단히 연결하는 방법은 다음과 같다.

### 트레이스

먼저 `app.py`를 수정해 트레이서를 초기화하고, 이 트레이서로 자동 생성된 트레이스의 자식 트레이스를 만드는 코드를 넣는다.

```python
from random import randint
from flask import Flask

from opentelemetry import trace

# Acquire a tracer
tracer = trace.get_tracer("diceroller.tracer")

app = Flask(__name__)

@app.route("/rolldice")
def roll_dice():
    return str(roll())

def roll():
    # 현재 스팬의 자식인 새 스팬을 만든다
    with tracer.start_as_current_span("roll") as rollspan:
        res = randint(1, 6)
        rollspan.set_attribute("roll.value", res)
        return res
```

이제 앱을 다시 실행한다.

<div class="otel-tabs">
<input type="radio" name="tabs-119" id="tab-119-1" checked /><label for="tab-119-1">Linux/macOS</label>
<section>

```shell
opentelemetry-instrument \
    --traces_exporter console \
    --metrics_exporter console \
    --logs_exporter console \
    --service_name dice-server \
    flask run -p 8080
```

</section>
<input type="radio" name="tabs-119" id="tab-119-2" /><label for="tab-119-2">Windows (PowerShell)</label>
<section>

```powershell
opentelemetry-instrument `
    --traces_exporter console `
    --metrics_exporter console `
    --logs_exporter console `
    --service_name dice-server `
    flask run -p 8080
```

</section>
</div>

서버에 요청을 보내면 콘솔로 내보낸 트레이스에 스팬 두 개가 보이고, `roll`이라는 스팬은 자동으로 생성된 스팬을 부모로 등록한다.

<details>
<summary>예시 출력 보기</summary>

```json
{
    "name": "roll",
    "context": {
        "trace_id": "0x6f781c83394ed2f33120370a11fced47",
        "span_id": "0x623321c35b8fa837",
        "trace_state": "[]"
    },
    "kind": "SpanKind.INTERNAL",
    "parent_id": "0x09abe52faf1d80d5",
    "start_time": "2023-10-10T08:18:28.679261Z",
    "end_time": "2023-10-10T08:18:28.679560Z",
    "status": {
        "status_code": "UNSET"
    },
    "attributes": {
        "roll.value": "6"
    },
    "events": [],
    "links": [],
    "resource": {
        "attributes": {
            "telemetry.sdk.language": "python",
            "telemetry.sdk.name": "opentelemetry",
            "telemetry.sdk.version": "1.17.0",
            "service.name": "dice-server",
            "telemetry.auto.version": "0.38b0"
        },
        "schema_url": ""
    }
}
{
    "name": "/rolldice",
    "context": {
        "trace_id": "0x6f781c83394ed2f33120370a11fced47",
        "span_id": "0x09abe52faf1d80d5",
        "trace_state": "[]"
    },
    "kind": "SpanKind.SERVER",
    "parent_id": null,
    "start_time": "2023-10-10T08:18:28.678348Z",
    "end_time": "2023-10-10T08:18:28.679677Z",
    "status": {
        "status_code": "UNSET"
    },
    "attributes": {
        "http.method": "GET",
        "http.server_name": "127.0.0.1",
        "http.scheme": "http",
        "net.host.port": 8080,
        "http.host": "localhost:8080",
        "http.target": "/rolldice?rolls=12",
        "net.peer.ip": "127.0.0.1",
        "http.user_agent": "curl/8.1.2",
        "net.peer.port": 58485,
        "http.flavor": "1.1",
        "http.route": "/rolldice",
        "http.status_code": 200
    },
    "events": [],
    "links": [],
    "resource": {
        "attributes": {
            "telemetry.sdk.language": "python",
            "telemetry.sdk.name": "opentelemetry",
            "telemetry.sdk.version": "1.17.0",
            "service.name": "dice-server",
            "telemetry.auto.version": "0.38b0"
        },
        "schema_url": ""
    }
}
```

</details>

`roll`의 `parent_id`가 `/rolldice`의 `span_id`와 같다. 즉 두 스팬은 부모-자식 관계다!

### 메트릭

이제 `app.py`를 수정해 미터를 초기화하고, 이 미터로 주사위 값별 굴림 횟수를 세는 카운터 측정 도구(instrument)를 만드는 코드를 넣는다.

```python
# 필요한 import 선언이다
from opentelemetry import trace
from opentelemetry import metrics

from random import randint
from flask import Flask, request
import logging

# Acquire a tracer
tracer = trace.get_tracer("diceroller.tracer")
# Acquire a meter.
meter = metrics.get_meter("diceroller.meter")

# 이제 측정에 사용할 카운터 측정 도구를 만든다
roll_counter = meter.create_counter(
    "dice.rolls",
    description="The number of rolls by roll value",
)

app = Flask(__name__)
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@app.route("/rolldice")
def roll_dice():
    # 현재 스팬의 자식인 새 스팬을 만든다
    with tracer.start_as_current_span("roll") as roll_span:
        player = request.args.get('player', default = None, type = str)
        result = str(roll())
        roll_span.set_attribute("roll.value", result)
        # 해당 주사위 값의 카운터에 1을 더한다
        roll_counter.add(1, {"roll.value": result})
        if player:
            logger.warning("%s is rolling the dice: %s", player, result)
        else:
            logger.warning("Anonymous player is rolling the dice: %s", result)
        return result

def roll():
    return randint(1, 6)
```

이제 앱을 다시 실행한다.

<div class="otel-tabs">
<input type="radio" name="tabs-120" id="tab-120-1" checked /><label for="tab-120-1">Linux/macOS</label>
<section>

```shell
opentelemetry-instrument \
    --traces_exporter console \
    --metrics_exporter console \
    --logs_exporter console \
    --service_name dice-server \
    flask run -p 8080
```

</section>
<input type="radio" name="tabs-120" id="tab-120-2" /><label for="tab-120-2">Windows (PowerShell)</label>
<section>

```powershell
opentelemetry-instrument `
    --traces_exporter console `
    --metrics_exporter console `
    --logs_exporter console `
    --service_name dice-server `
    flask run -p 8080
```

</section>
</div>

서버에 요청을 보내면 콘솔로 내보낸 roll 카운터 메트릭이 주사위 값별로 따로 집계된 것을 볼 수 있다.

<details>
<summary>예시 출력 보기</summary>

```json
{
  "resource_metrics": [
    {
      "resource": {
        "attributes": {
          "telemetry.sdk.language": "python",
          "telemetry.sdk.name": "opentelemetry",
          "telemetry.sdk.version": "1.17.0",
          "service.name": "dice-server",
          "telemetry.auto.version": "0.38b0"
        },
        "schema_url": ""
      },
      "scope_metrics": [
        {
          "scope": {
            "name": "opentelemetry.instrumentation.flask",
            "version": "0.38b0",
            "schema_url": ""
          },
          "metrics": [
            {
              "name": "http.server.active_requests",
              "description": "measures the number of concurrent HTTP requests that are currently in-flight",
              "unit": "requests",
              "data": {
                "data_points": [
                  {
                    "attributes": {
                      "http.method": "GET",
                      "http.host": "localhost:8080",
                      "http.scheme": "http",
                      "http.flavor": "1.1",
                      "http.server_name": "127.0.0.1"
                    },
                    "start_time_unix_nano": 1696926005694857000,
                    "time_unix_nano": 1696926063549782000,
                    "value": 0
                  }
                ],
                "aggregation_temporality": 2,
                "is_monotonic": false
              }
            },
            {
              "name": "http.server.duration",
              "description": "measures the duration of the inbound HTTP request",
              "unit": "ms",
              "data": {
                "data_points": [
                  {
                    "attributes": {
                      "http.method": "GET",
                      "http.host": "localhost:8080",
                      "http.scheme": "http",
                      "http.flavor": "1.1",
                      "http.server_name": "127.0.0.1",
                      "net.host.port": 8080,
                      "http.status_code": 200
                    },
                    "start_time_unix_nano": 1696926005695798000,
                    "time_unix_nano": 1696926063549782000,
                    "count": 7,
                    "sum": 6,
                    "bucket_counts": [
                      1, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0
                    ],
                    "explicit_bounds": [
                      0.0, 5.0, 10.0, 25.0, 50.0, 75.0, 100.0, 250.0, 500.0,
                      750.0, 1000.0, 2500.0, 5000.0, 7500.0, 10000.0
                    ],
                    "min": 0,
                    "max": 1
                  }
                ],
                "aggregation_temporality": 2
              }
            }
          ],
          "schema_url": ""
        },
        {
          "scope": {
            "name": "diceroller.meter",
            "version": "",
            "schema_url": ""
          },
          "metrics": [
            {
              "name": "dice.rolls",
              "description": "The number of rolls by roll value",
              "unit": "",
              "data": {
                "data_points": [
                  {
                    "attributes": {
                      "roll.value": "5"
                    },
                    "start_time_unix_nano": 1696926005695491000,
                    "time_unix_nano": 1696926063549782000,
                    "value": 3
                  },
                  {
                    "attributes": {
                      "roll.value": "6"
                    },
                    "start_time_unix_nano": 1696926005695491000,
                    "time_unix_nano": 1696926063549782000,
                    "value": 1
                  },
                  {
                    "attributes": {
                      "roll.value": "1"
                    },
                    "start_time_unix_nano": 1696926005695491000,
                    "time_unix_nano": 1696926063549782000,
                    "value": 1
                  },
                  {
                    "attributes": {
                      "roll.value": "3"
                    },
                    "start_time_unix_nano": 1696926005695491000,
                    "time_unix_nano": 1696926063549782000,
                    "value": 1
                  },
                  {
                    "attributes": {
                      "roll.value": "4"
                    },
                    "start_time_unix_nano": 1696926005695491000,
                    "time_unix_nano": 1696926063549782000,
                    "value": 1
                  }
                ],
                "aggregation_temporality": 2,
                "is_monotonic": true
              }
            }
          ],
          "schema_url": ""
        }
      ],
      "schema_url": ""
    }
  ]
}
```

</details>

## OpenTelemetry 컬렉터로 텔레메트리 보내기

[OpenTelemetry 컬렉터(Collector)](/docs/collector/)는 대부분의 프로덕션 배포에서 핵심 컴포넌트다. 컬렉터를 사용하면 좋은 경우는 다음과 같다.

- 여러 서비스가 텔레메트리 수신처 하나를 공유해 익스포터 교체 부담을
  줄이는 경우
- 여러 호스트에서 실행되는 여러 서비스의 트레이스를 모으는 경우
- 백엔드로 내보내기 전에 한곳에서 트레이스를 처리하는 경우

서비스가 하나뿐이거나 실험하는 경우가 아니라면 프로덕션 배포에서는 컬렉터를 사용하는 것이 좋다.

### 로컬 컬렉터 구성과 실행

먼저 다음 컬렉터 구성 코드를 파일로 저장한다. Linux/macOS에서는 `/tmp/otel-collector-config.yaml`에, Windows에서는 `$env:TEMP\otel-collector-config.yaml`에 저장한다.

```yaml
# otel-collector-config.yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
      http:
        endpoint: 0.0.0.0:4318
exporters:
  # 참고: v0.86.0 이전에는 `debug` 대신 `logging`을 사용한다.
  debug:
    verbosity: detailed
service:
  pipelines:
    traces:
      receivers: [otlp]
      exporters: [debug]
    metrics:
      receivers: [otlp]
      exporters: [debug]
    logs:
      receivers: [otlp]
      exporters: [debug]
```

그런 다음 docker 명령을 실행해 컬렉터를 내려받고 이 구성으로 실행한다.

<div class="otel-tabs">
<input type="radio" name="tabs-121" id="tab-121-1" checked /><label for="tab-121-1">Linux/macOS</label>
<section>

```shell
docker run -p 4317:4317 \
    -v /tmp/otel-collector-config.yaml:/etc/otel-collector-config.yaml \
    otel/opentelemetry-collector:latest \
    --config=/etc/otel-collector-config.yaml
```

</section>
<input type="radio" name="tabs-121" id="tab-121-2" /><label for="tab-121-2">Windows (PowerShell)</label>
<section>

```powershell
docker run -p 4317:4317 `
    -v "${env:TEMP}\otel-collector-config.yaml:/etc/otel-collector-config.yaml" `
    otel/opentelemetry-collector:latest `
    --config=/etc/otel-collector-config.yaml
```

</section>
</div>

이제 로컬에서 컬렉터 인스턴스가 실행되며 4317 포트에서 수신 대기한다.

### 스팬과 메트릭을 OTLP로 내보내도록 명령 수정

다음 단계에서는 스팬과 메트릭을 콘솔이 아니라 OTLP로 컬렉터에 보내도록 명령을 수정한다.

이를 위해 OTLP 익스포터 패키지를 설치한다.

```shell
pip install opentelemetry-exporter-otlp
```

`opentelemetry-instrument` 에이전트는 방금 설치한 패키지를 감지해, 다음 실행부터 기본적으로 OTLP로 내보낸다.

### 애플리케이션 실행

콘솔로 내보내지 않고 앞에서처럼 애플리케이션을 실행한다.

<div class="otel-tabs">
<input type="radio" name="tabs-122" id="tab-122-1" checked /><label for="tab-122-1">Linux/macOS</label>
<section>

```shell
opentelemetry-instrument --logs_exporter otlp flask run -p 8080
```

</section>
<input type="radio" name="tabs-122" id="tab-122-2" /><label for="tab-122-2">Windows (PowerShell)</label>
<section>

```powershell
opentelemetry-instrument --logs_exporter otlp flask run -p 8080
```

</section>
</div>

기본적으로 `opentelemetry-instrument`는 트레이스와 메트릭을 OTLP/gRPC로 내보내며 컬렉터가 수신 대기 중인 `localhost:4317`로 보낸다.

이제 `/rolldice` 경로에 접속하면 flask 프로세스가 아니라 컬렉터 프로세스에서 출력이 보이며, 다음과 비슷한 모습이다.

<details>
<summary>예시 출력 보기</summary>

```text
2022-06-09T20:43:39.915Z        DEBUG   debugexporter/debug_exporter.go:51  ResourceSpans #0
Resource labels:
     -> telemetry.sdk.language: STRING(python)
     -> telemetry.sdk.name: STRING(opentelemetry)
     -> telemetry.sdk.version: STRING(1.12.0rc1)
     -> telemetry.auto.version: STRING(0.31b0)
     -> service.name: STRING(unknown_service)
InstrumentationLibrarySpans #0
InstrumentationLibrary app
Span #0
    Trace ID       : 7d4047189ac3d5f96d590f974bbec20a
    Parent ID      : 0b21630539446c31
    ID             : 4d18cee9463a79ba
    Name           : roll
    Kind           : SPAN_KIND_INTERNAL
    Start time     : 2022-06-09 20:43:37.390134089 +0000 UTC
    End time       : 2022-06-09 20:43:37.390327687 +0000 UTC
    Status code    : STATUS_CODE_UNSET
    Status message :
Attributes:
     -> roll.value: INT(5)
InstrumentationLibrarySpans #1
InstrumentationLibrary opentelemetry.instrumentation.flask 0.31b0
Span #0
    Trace ID       : 7d4047189ac3d5f96d590f974bbec20a
    Parent ID      :
    ID             : 0b21630539446c31
    Name           : /rolldice
    Kind           : SPAN_KIND_SERVER
    Start time     : 2022-06-09 20:43:37.388733595 +0000 UTC
    End time       : 2022-06-09 20:43:37.390723792 +0000 UTC
    Status code    : STATUS_CODE_UNSET
    Status message :
Attributes:
     -> http.method: STRING(GET)
     -> http.server_name: STRING(127.0.0.1)
     -> http.scheme: STRING(http)
     -> net.host.port: INT(5000)
     -> http.host: STRING(localhost:5000)
     -> http.target: STRING(/rolldice)
     -> net.peer.ip: STRING(127.0.0.1)
     -> http.user_agent: STRING(curl/7.82.0)
     -> net.peer.port: INT(53878)
     -> http.flavor: STRING(1.1)
     -> http.route: STRING(/rolldice)
     -> http.status_code: INT(200)

2022-06-09T20:43:40.025Z        INFO    debugexporter/debug_exporter.go:56  MetricsExporter {"#metrics": 1}
2022-06-09T20:43:40.025Z        DEBUG   debugexporter/debug_exporter.go:66  ResourceMetrics #0
Resource labels:
     -> telemetry.sdk.language: STRING(python)
     -> telemetry.sdk.name: STRING(opentelemetry)
     -> telemetry.sdk.version: STRING(1.12.0rc1)
     -> telemetry.auto.version: STRING(0.31b0)
     -> service.name: STRING(unknown_service)
InstrumentationLibraryMetrics #0
InstrumentationLibrary app
Metric #0
Descriptor:
     -> Name: roll_counter
     -> Description: The number of rolls by roll value
     -> Unit:
     -> DataType: Sum
     -> IsMonotonic: true
     -> AggregationTemporality: AGGREGATION_TEMPORALITY_CUMULATIVE
NumberDataPoints #0
Data point attributes:
     -> roll.value: INT(5)
StartTimestamp: 2022-06-09 20:43:37.390226915 +0000 UTC
Timestamp: 2022-06-09 20:43:39.848587966 +0000 UTC
Value: 1
```

</details>

## 다음 단계

Python의 자동 계측에는 여러 옵션이 있다. 옵션과 구성 방법은 [제로 코드 계측](/docs/zero-code/python/)을 참고한다.

수동 계측에는 자식 스팬을 만드는 것 말고도 훨씬 많은 내용이 있다. 수동 계측 초기화와 사용할 수 있는 OpenTelemetry API의 다양한 부분은 [수동 계측](/docs/languages/python/instrumentation/)을 참고한다.

OpenTelemetry로 텔레메트리 데이터를 내보내는 방법은 여러 가지가 있다. 원하는 백엔드로 데이터를 내보내는 방법은 [익스포터](/docs/languages/python/exporters/)를 참고한다.

더 복잡한 예시를 살펴보려면 [OpenTelemetry Demo](/docs/demo/)를 본다. 여기에는 Python 기반 [Recommendation Service](/docs/demo/services/recommendation/)와 [Load Generator](/docs/demo/services/load-generator/)가 포함되어 있다.
