---
title: 구성
description: Linux 호스트의 OpenTelemetry 자동 계측이 컬렉터나 백엔드를 가리키도록 설정한다.
---

시스템 패키지를 [설치](/docs/platforms/linux/installation/)하면 [OpenTelemetry Injector](https://github.com/open-telemetry/opentelemetry-injector)가 지원 애플리케이션을 계측하고, 기본적으로 `localhost`로 OTLP를 사용해 텔레메트리를 내보낸다. OTLP/gRPC는 `4317` 포트, OTLP/HTTP는 `4318` 포트다. 이 페이지는 로컬 컬렉터를 거치거나 직접 전송해 텔레메트리를 백엔드로 보내는 방법과 각각의 SDK 구성 방법을 설명한다.

<a id="run-a-local-collector"></a>

## 로컬 컬렉터 실행(권장)

권장 구성은 호스트에서 [OpenTelemetry 컬렉터](/docs/collector/)를 실행해 `localhost`에서 텔레메트리를 받고 백엔드로 전달하는 것이다. 이렇게 하면 호스트의 모든 애플리케이션이 하나의 송신 지점과 하나의 자격 증명 세트를 공유하고, 데이터가 호스트를 벗어나기 전에 배치, 재시도, 리소스 보강, 속성 제거 같은 처리를 한곳에서 적용할 수 있다.

:::note
컬렉터는 아직 기본 메타패키지에 포함되지 않으므로 당분간은 별도로 설치해 실행한다. 설정하려면 [Linux에 컬렉터 설치](/docs/collector/install/binary/linux/)를 따른 다음, 백엔드용 익스포터를 [구성](/docs/collector/configuration/)한다.
:::

로컬 컬렉터를 실행하지 않는다면, 다음 섹션의 설명대로 SDK가 백엔드로 직접 내보내도록 구성한다.

## SDK 구성

이 섹션의 모든 SDK 설정은 인젝터 환경 파일 `/etc/opentelemetry/injector/default_env.conf`에 넣는다. 인젝터는 이 파일의 모든 변수를 계측하는 모든 프로세스에 적용한다. 다만 프로세스가 자체 환경에 해당 변수를 이미 설정한 경우는 예외다. 변경 사항을 적용하려면 애플리케이션을 재시작한다.

### 구성 파일 사용

SDK를 구성하는 권장 방법은 [선언적 구성](/docs/languages/sdk-configuration/declarative-configuration/) 파일이다. 처음부터 직접 작성해야 하는 경우는 드물다. 각 언어 패키지는 `/etc/opentelemetry/<language>/otel-config.yaml`에 참조 파일을 제공하며, 여기서 `<language>`는 `java`, `nodejs`, `dotnet`, `python` 중 하나다. 스키마는 모든 언어에서 같지만, 각 참조 파일에는 해당 SDK에 필요한 섹션만 들어 있다. 참조 파일을 원하는 위치에 복사하거나 수정해 사용한다.

참조 파일은 OTLP/HTTP로 내보내며 익스포터 엔드포인트, 헤더, 서비스 이름을 표준 환경 변수에서 읽는다. 따라서 전송 대상은 `default_env.conf`에 설정한다.

<div class="otel-tabs">
<input type="radio" name="tabs-127" id="tab-127-1" checked /><label for="tab-127-1">Local Collector</label>
<section>

`OTEL_EXPORTER_OTLP_ENDPOINT`가 설정되지 않으면 참조 파일은 `http://localhost:4318`로 내보내며, 여기서 로컬 컬렉터가 OTLP/HTTP를 수신한다. 아무것도 설정할 필요가 없다.

</section>
<input type="radio" name="tabs-127" id="tab-127-2" /><label for="tab-127-2">Backend</label>
<section>

엔드포인트와 백엔드에 필요한 헤더(예: API 키)를 설정한다.

```ini
OTEL_EXPORTER_OTLP_ENDPOINT=https://otlp.example.com
OTEL_EXPORTER_OTLP_HEADERS=api-key=REPLACE_ME
```

참조 파일은 `OTEL_EXPORTER_OTLP_ENDPOINT` 뒤에 `/v1/traces` 같은 시그널 경로를 붙인다. 이 변수에는 OTLP/HTTP 엔드포인트의 기본 URL을 설정한다.

</section>
</div>

그런 다음 `default_env.conf`에 `OTEL_CONFIG_FILE`을 추가해 구성 파일을 활성화한다.

```ini
OTEL_CONFIG_FILE=/etc/opentelemetry/config.yaml
```

:::note
.NET의 경우 파일 기반 구성에는 `OTEL_EXPERIMENTAL_FILE_BASED_CONFIGURATION_ENABLED=true`도 필요하다. 이 설정이 없으면 구성 파일은 아무 알림 없이 무시된다.
:::

`OTEL_CONFIG_FILE`을 설정하면 SDK는 구성 파일이 명시적으로 읽는 것을 제외한 다른 `OTEL_*` 환경 변수를 무시한다. 샘플링 같은 나머지 항목은 구성 파일에서 설정한다.

### 환경 변수 사용

구성 파일을 사용하지 않으려면 `default_env.conf`에 표준 OpenTelemetry [환경 변수](/docs/languages/sdk-configuration/)를 설정한다. `OTEL_EXPORTER_OTLP_PROTOCOL`이 없으면 Python 자동 계측은 OTLP/gRPC로 내보내고 다른 언어는 OTLP/HTTP를 사용하므로, 이 값을 명시적으로 설정한다.

<div class="otel-tabs">
<input type="radio" name="tabs-128" id="tab-128-1" checked /><label for="tab-128-1">Local Collector</label>
<section>

SDK는 이미 기본적으로 `localhost`로 내보낸다. 모든 언어를 컬렉터의 OTLP/HTTP 포트로 보내려면 다음과 같이 설정한다.

```ini
OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318
OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
```

</section>
<input type="radio" name="tabs-128" id="tab-128-2" /><label for="tab-128-2">Backend</label>
<section>

엔드포인트, 프로토콜, 백엔드에 필요한 헤더(예: API 키)를 설정한다.

```ini
OTEL_EXPORTER_OTLP_ENDPOINT=https://otlp.example.com
OTEL_EXPORTER_OTLP_HEADERS=api-key=REPLACE_ME
OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
```

</section>
</div>

`OTEL_RESOURCE_ATTRIBUTES`나 샘플러 설정 같은 다른 SDK 동작도 같은 방식으로 구성할 수 있다.

:::note
`default_env.conf`의 변수는 계측되는 모든 프로세스에 적용된다. 여기에 `OTEL_SERVICE_NAME`을 설정하면 모든 애플리케이션이 같은 서비스 이름을 보고한다. 애플리케이션마다 이름을 지정하려면, systemd 유닛의 `Environment=`처럼 애플리케이션 자체 환경에 `OTEL_SERVICE_NAME`을 설정한다.
:::

## 다음 단계

- [OpenTelemetry 컬렉터](/docs/collector/)를 자세히 알아본다.
- 사용할 수 있는 [SDK 환경 변수](/docs/languages/sdk-configuration/)를 살펴본다.
