---
title: Python
description: OpenTelemetry의 Python 언어 구현.
---

OpenTelemetry Python 문서에 오신 것을 환영한다. 이 절에서는 OpenTelemetry API와 SDK를 사용해 Python에서 메트릭, 로그, 트레이스 같은 텔레메트리 데이터를 생성하고 수집하는 방법을 소개한다.

이 문서들은 시작하는 데 도움을 주고 OpenTelemetry Python의 현재 기능과 상태를 이해할 수 있게 하기 위한 것이다.

## 상태와 릴리스

OpenTelemetry Python의 주요 기능 컴포넌트의 현재 상태는 다음과 같다.

| Traces | Metrics | Logs |
| ------------------- | -------------------- | ----------------- |
| [Stable](/docs/specs/otel/versioning-and-stability/#stable) | [Stable](/docs/specs/otel/versioning-and-stability/#stable) | [Development](/docs/specs/otel/versioning-and-stability/#development) |

[최신 릴리스](https://github.com/open-telemetry/opentelemetry-python/releases/latest)를 비롯한 릴리스는 [Releases](https://github.com/open-telemetry/opentelemetry-python/releases)를 참고한다.

## 버전 지원

OpenTelemetry-Python은 Python 3.10 이상을 지원한다.

## 설치

API와 SDK 패키지는 PyPI에서 제공하며 pip로 설치할 수 있다.

```sh
pip install opentelemetry-api
pip install opentelemetry-sdk
```

이 밖에 다음과 같이 별도로 설치할 수 있는 익스텐션 패키지가 여러 개 있다.

```sh
pip install opentelemetry-exporter-{exporter}
pip install opentelemetry-instrumentation-{instrumentation}
```

이들은 각각 익스포터와 계측 라이브러리용이다. Jaeger, Zipkin, Prometheus, OTLP, OpenCensus 익스포터는 리포지터리의 [exporter](https://github.com/open-telemetry/opentelemetry-python/blob/main/exporter/) 디렉터리에서 찾을 수 있다. 계측과 추가 익스포터는 contrib 리포지터리의 [instrumentation](https://github.com/open-telemetry/opentelemetry-python-contrib/tree/main/instrumentation) 디렉터리와 [exporter](https://github.com/open-telemetry/opentelemetry-python-contrib/tree/main/exporter) 디렉터리에서 찾을 수 있다.

## 익스텐션

익스포터, 계측 라이브러리, 트레이서 구현 같은 관련 프로젝트는 [레지스트리](/ecosystem/registry/?s=python)에서 찾는다.

### 최신 개발 패키지 설치

아직 PyPI에 릴리스되지 않은 기능이 있다. 이런 경우에는 리포지터리에서 직접 패키지를 설치할 수 있다. 리포지터리를 클론한 뒤 [편집 가능 설치(editable install)](https://pip.pypa.io/en/stable/topics/local-project-installs/#editable-installs)를 하면 된다.

```sh
git clone https://github.com/open-telemetry/opentelemetry-python.git
cd opentelemetry-python
pip install -e ./opentelemetry-api -e ./opentelemetry-sdk -e ./opentelemetry-semantic-conventions
```

## 리포지터리와 벤치마크

- 메인 리포지터리: [opentelemetry-python](https://github.com/open-telemetry/opentelemetry-python)
- Contrib 리포지터리: [opentelemetry-python-contrib](https://github.com/open-telemetry/opentelemetry-python-contrib)
