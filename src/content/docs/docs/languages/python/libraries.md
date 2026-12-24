---
title: 계측 라이브러리 사용하기
sidebar:
  label: 라이브러리
---

앱을 개발할 때 작업 속도를 높이려고 서드파티 라이브러리와 프레임워크를 사용할 수
있다. 이때 OpenTelemetry로 앱을 계측한다면, 사용하는 서드파티 라이브러리와
프레임워크에 트레이스, 로그, 메트릭을 직접 추가하는 데 시간을 더 들이고 싶지 않을
것이다.

많은 라이브러리와 프레임워크는 이미 OpenTelemetry를 지원하거나 OpenTelemetry
[계측](/docs/concepts/instrumentation/libraries/)으로 지원되므로, 옵저버빌리티
백엔드로 내보낼 수 있는 텔레메트리를 생성할 수 있다.

서드파티 라이브러리나 프레임워크를 사용하는 앱 또는 서비스를 계측한다면, 다음
안내에 따라 의존성에 네이티브 계측 라이브러리와 계측 라이브러리를 사용하는 방법을
알아본다.

## 네이티브로 계측된 라이브러리 사용

라이브러리가 OpenTelemetry 지원을 기본 제공한다면, 앱에 OpenTelemetry SDK를
추가하고 설정하는 것만으로 그 라이브러리가 내보내는 트레이스, 메트릭, 로그를 얻을
수 있다.

라이브러리에 따라 계측을 위한 추가 구성이 필요할 수 있다. 자세한 내용은 해당
라이브러리의 문서를 참고한다.

- [Elasticsearch Python Client](https://www.elastic.co/guide/en/elasticsearch/client/python-api/current/opentelemetry.html)

:::note[도움을 기다립니다]
OpenTelemetry를 네이티브로 통합한 Python 라이브러리를 알고 있다면 [알려주기 바란다](https://github.com/open-telemetry/opentelemetry.io/issues/new/choose).
:::

## 계측 라이브러리 사용하기

라이브러리에 OpenTelemetry 네이티브 지원이 없다면 [계측 라이브러리](/docs/specs/otel/glossary/#instrumentation-library)를 사용해 라이브러리나 프레임워크의 텔레메트리 데이터를 생성할 수 있다.

예를 들어 [HTTPX용 계측 라이브러리](https://pypi.org/project/opentelemetry-instrumentation-httpx/)는 HTTP 요청에 따라 [스팬](/docs/concepts/signals/traces/#spans)을 자동으로 만든다.

## 준비

각 계측 라이브러리는 pip로 따로 설치할 수 있다. 예를 들면 다음과 같다.

```sh
pip install opentelemetry-instrumentation-{instrumented-library}
```

앞의 예시에서 `{instrumented-library}`는 계측의 이름이다.

개발 버전을 설치하려면 `opentelemetry-python-contrib` 리포지터리를 클론하거나 포크한 뒤, 다음 명령을 실행해 편집 가능 설치를 한다.

```sh
pip install -e ./instrumentation/opentelemetry-instrumentation-{integration}
```

설치한 뒤에는 계측 라이브러리를 초기화해야 한다. 라이브러리마다 보통 고유한 초기화 방법이 있다.

## HTTPX 계측 예시

`httpx` 라이브러리로 보내는 HTTP 요청을 계측하는 방법은 다음과 같다.

먼저 pip로 계측 라이브러리를 설치한다.

```sh
pip install opentelemetry-instrumentation-httpx
```

다음으로 instrumentor를 사용해 모든 클라이언트의 요청을 자동으로 트레이싱한다.

```python
import httpx
from opentelemetry.instrumentation.httpx import HTTPXClientInstrumentor

url = "https://some.url/get"
HTTPXClientInstrumentor().instrument()

with httpx.Client() as client:
     response = client.get(url)

async with httpx.AsyncClient() as client:
     response = await client.get(url)
```

### 계측 끄기

필요하면 `uninstrument_client` 메서드로 특정 클라이언트나 모든 클라이언트의 계측을 해제할 수 있다. 예를 들면 다음과 같다.

```python
import httpx
from opentelemetry.instrumentation.httpx import HTTPXClientInstrumentor

HTTPXClientInstrumentor().instrument()
client = httpx.Client()

# 특정 클라이언트의 계측 해제
HTTPXClientInstrumentor.uninstrument_client(client)

# 모든 클라이언트의 계측 해제
HTTPXClientInstrumentor().uninstrument()
```

## 사용할 수 있는 계측 라이브러리

OpenTelemetry가 제작한 계측 라이브러리의 전체 목록은 [opentelemetry-python-contrib](https://github.com/open-telemetry/opentelemetry-python-contrib/tree/main/instrumentation#readme) 리포지터리에서 볼 수 있다.

[레지스트리](/ecosystem/registry/?language=python&component=instrumentation)에서 더 많은 계측을 찾을 수도 있다.

## 다음 단계

계측 라이브러리를 설정한 뒤에는 코드에 직접 [계측](/docs/languages/python/instrumentation/)을 추가해 사용자 정의 텔레메트리 데이터를 수집할 수도 있다.

[텔레메트리 데이터를 내보낼](/docs/languages/python/exporters/) 적절한 익스포터를 구성해 하나 이상의 텔레메트리 백엔드로 보내는 것도 좋다.

[Python 제로 코드 계측](/docs/zero-code/python/)도 확인해 본다.
