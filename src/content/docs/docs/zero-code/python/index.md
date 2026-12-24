---
title: Python 제로 코드 계측
sidebar:
  label: Python
---

Python 자동 계측은 어떤 Python 애플리케이션에도 연결할 수 있는 Python 에이전트를 사용한다. 이 에이전트는 주로 [monkey patching](https://en.wikipedia.org/wiki/Monkey_patch)으로 런타임에 라이브러리 함수를 수정해, 여러 인기 라이브러리와 프레임워크의 텔레메트리 데이터를 캡처한다.

## 준비

다음 명령을 실행해 필요한 패키지를 설치한다.

```sh
pip install opentelemetry-distro opentelemetry-exporter-otlp
opentelemetry-bootstrap -a install
```

`opentelemetry-distro` 패키지는 API, SDK, `opentelemetry-bootstrap` 도구와 `opentelemetry-instrument` 도구를 설치한다.

:::note
자동 계측이 동작하려면 distro 패키지를 설치해야 한다. `opentelemetry-distro` 패키지에는 흔한 옵션 일부를 사용자 대신 자동으로 구성하는 기본 distro가 들어 있다. 자세한 내용은 [OpenTelemetry distro](/docs/languages/python/distro/)를 참고한다.
:::

`opentelemetry-bootstrap -a install` 명령은 활성 `site-packages` 폴더에 설치된 패키지 목록을 읽고, 해당하는 계측 라이브러리가 있으면 설치한다. 예를 들어 `flask` 패키지를 이미 설치했다면 `opentelemetry-bootstrap -a install`을 실행할 때 `opentelemetry-instrumentation-flask`가 설치된다. OpenTelemetry Python 에이전트는 monkey patching으로 이 라이브러리의 함수를 런타임에 수정한다.

인자 없이 `opentelemetry-bootstrap`을 실행하면 설치를 권장하는 계측 라이브러리를 나열한다. 자세한 내용은 [`opentelemetry-bootstrap`](https://github.com/open-telemetry/opentelemetry-python-contrib/tree/main/opentelemetry-instrumentation#opentelemetry-bootstrap)을 참고한다.

:::caution[`uv`를 사용하는 경우]
[uv](https://docs.astral.sh/uv/) 패키지 관리자를 사용하면 `opentelemetry-bootstrap -a install`을 실행할 때 어려움을 겪을 수 있다. 자세한 내용은 [uv를 사용한 부트스트랩](/docs/zero-code/python/troubleshooting/#bootstrap-using-uv)을 참고한다.
:::

<a id="configuring-the-agent"></a>

## 에이전트 구성

에이전트는 다양하게 구성할 수 있다.

한 가지 방법은 CLI의 구성 속성으로 에이전트를 구성하는 것이다.

```sh
opentelemetry-instrument \
    --traces_exporter console,otlp \
    --metrics_exporter console \
    --service_name your-service-name \
    --exporter_otlp_endpoint 0.0.0.0:4317 \
    python myapp.py
```

또는 환경 변수로 에이전트를 구성할 수 있다.

```sh
OTEL_SERVICE_NAME=your-service-name \
OTEL_TRACES_EXPORTER=console,otlp \
OTEL_METRICS_EXPORTER=console \
OTEL_EXPORTER_OTLP_TRACES_ENDPOINT=0.0.0.0:4317
opentelemetry-instrument \
    python myapp.py
```

전체 구성 옵션은 [에이전트 구성](/docs/zero-code/python/configuration/)을 참고한다.

## 지원하는 라이브러리와 프레임워크

[Flask](https://github.com/open-telemetry/opentelemetry-python-contrib/tree/main/instrumentation/opentelemetry-instrumentation-flask)와 [Django](https://github.com/open-telemetry/opentelemetry-python-contrib/tree/main/instrumentation/opentelemetry-instrumentation-django)를 비롯한 여러 인기 Python 라이브러리가 자동 계측된다. 전체 목록은 [레지스트리](/ecosystem/registry/?language=python&component=instrumentation)를 참고한다.

## 문제 해결

일반적인 문제 해결 절차와 특정 문제의 해결 방법은 [문제 해결](/docs/zero-code/python/troubleshooting/)을 참고한다.
