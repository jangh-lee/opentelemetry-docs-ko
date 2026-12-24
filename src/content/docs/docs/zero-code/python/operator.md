---
title: OpenTelemetry Operator로 자동 계측 주입
sidebar:
  label: Operator
---

Kubernetes에서 Python 서비스를 실행하면 [OpenTelemetry Operator](https://github.com/open-telemetry/opentelemetry-operator)를 활용해 각 서비스를 직접 수정하지 않고 자동 계측을 주입할 수 있다. [자세한 내용은 OpenTelemetry Operator 자동 계측 문서를 참고한다.](/docs/platforms/kubernetes/operator/automatic/)

<a id="python-specific-topics"></a>

## Python 전용 주제

### 바이너리 wheel이 있는 라이브러리

계측 대상이거나 계측 라이브러리에 필요한 일부 Python 패키지는 바이너리 코드를 포함할 수 있다. 예를 들어 `grpcio`와 `psutil`(`opentelemetry-instrumentation-system-metrics`에서 사용)이 그렇다.

바이너리 코드는 특정 C 라이브러리 버전(glibc 또는 musl)과 특정 Python 버전에 묶여 있다. [OpenTelemetry Operator](https://github.com/open-telemetry/opentelemetry-operator)는 glibc C 라이브러리 기반의 단일 Python 버전용 이미지를 제공한다. 이를 사용하려면 Python 자동 계측용 operator 도커 이미지를 직접 빌드해야 할 수 있다.

operator v0.113.0부터는 glibc 기반과 musl 기반 자동 계측을 모두 담은 이미지를 빌드하고 [런타임에 구성](/docs/platforms/kubernetes/operator/automatic/#annotations-python-musl)할 수 있다.

### Django 애플리케이션

Django처럼 자체 실행 파일로 실행하는 애플리케이션은 배포 파일에 환경 변수 두 개를 설정해야 한다.

- `PYTHONPATH`: Django 애플리케이션 루트 디렉터리 경로. 예: "/app"
- `DJANGO_SETTINGS_MODULE`: Django 설정 모듈 이름. 예: "myapp.settings"

### gevent 애플리케이션

OpenTelemetry Python 1.37.0/0.58b0 릴리스부터, 배포 파일에서 `OTEL_PYTHON_AUTO_INSTRUMENTATION_EXPERIMENTAL_GEVENT_PATCH` 환경 변수를 `patch_all`로 설정하면 자동 계측 코드가 자신을 초기화하기 전에 같은 이름의 gevent monkeypatch 메서드를 호출한다.
