---
title: 구성 및 설정
sidebar:
  label: 구성
---

<a id="configuration-methods"></a>

## 구성 방법

다음 방법으로 구성 설정을 적용하거나 편집할 수 있다. 환경 변수가 `App.config`나 `Web.config` 파일보다 우선한다.

1. 환경 변수

   환경 변수는 설정을 구성하는 주된 방법이다.

2. `App.config` 또는 `Web.config` 파일

   .NET Framework에서 실행되는 애플리케이션은 웹 구성 파일(`web.config`)이나 애플리케이션 구성 파일(`app.config`)로 `OTEL_*` 설정을 구성할 수 있다.

   ⚠️ `App.config`나 `Web.config`로는 `OTEL_`로 시작하는 설정만 지정할 수 있다. 단, 다음 설정은 지원하지 않는다.
   - `OTEL_DOTNET_AUTO_APP_DOMAIN_STRATEGY`
   - `OTEL_DOTNET_AUTO_HOME`
   - `OTEL_DOTNET_AUTO_EXCLUDE_PROCESSES`
   - `OTEL_DOTNET_AUTO_FAIL_FAST_ENABLED`
   - `OTEL_DOTNET_AUTO_[TRACES|METRICS|LOGS]_INSTRUMENTATION_ENABLED`
   - `OTEL_DOTNET_AUTO_[TRACES|METRICS|LOGS]_{INSTRUMENTATION_ID}_INSTRUMENTATION_ENABLED`
   - `OTEL_DOTNET_AUTO_LOG_DIRECTORY`
   - `OTEL_LOG_LEVEL`
   - `OTEL_DOTNET_AUTO_NETFX_REDIRECT_ENABLED` (사용 중단)
   - `OTEL_DOTNET_AUTO_REDIRECT_ENABLED`
   - `OTEL_DOTNET_AUTO_SQLCLIENT_NETFX_ILREWRITE_ENABLED`

   `OTEL_SERVICE_NAME` 설정 예시:

   ```xml
   <configuration>
   <appSettings>
       <add key="OTEL_SERVICE_NAME" value="my-service-name" />
   </appSettings>
   </configuration>
   ```

   :::note
   .NET Framework에서는 `Web.config`나 `App.config`의 `OTEL_*` 값이 시작 시점에 프로세스 수준 환경 변수로 승격되며, OTel SDK는 프로세스당 한 번만 초기화된다. 여러 애플리케이션이 하나의 워커 프로세스(Application Pool)를 공유할 수 있는 IIS에서는, 가장 먼저 시작한 애플리케이션이 해당 풀의 모든 애플리케이션 구성을 결정한다는 뜻이다.
   :::

3. 서비스 이름 자동 감지

   서비스 이름을 명시적으로 구성하지 않으면 자동으로 생성된다. 경우에 따라 유용할 수 있다.
   - 애플리케이션이 .NET Framework의 IIS에 호스팅되면 `SiteName\VirtualPath`가 된다. 예: `MySite\MyApp`
   - 그렇지 않으면 애플리케이션 [진입 어셈블리](https://learn.microsoft.com/en-us/dotnet/api/system.reflection.assembly.getentryassembly?view=net-7.0)의 이름을 사용한다.

구성에는 기본적으로 환경 변수를 사용하기를 권장한다. 다만 해당 설정이 지원한다면 다음과 같이 한다.

- ASP.NET 애플리케이션(.NET Framework) 구성에는 `Web.config`를 사용한다.
- Windows 서비스(.NET Framework) 구성에는 `App.config`를 사용한다.

<a id="global-settings"></a>

## 전역 설정

| 환경 변수 | 설명 | 기본값 | 상태 |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | --------------------------------------------------------- |
| `OTEL_DOTNET_AUTO_HOME`              | Installation location.                                                                                                                                                                                                                  |               | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_EXCLUDE_PROCESSES` | 프로파일러가 계측할 수 없는 실행 파일 이름이다. 쉼표로 구분한 여러 값을 지원한다. 예: `ReservedProcess.exe,powershell.exe`. 설정하지 않으면 프로파일러는 기본적으로 모든 프로세스에 연결된다. \[1\]\[2\] | | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_FAIL_FAST_ENABLED` | 자동 계측을 실행할 수 없을 때 프로세스를 실패시킬 수 있게 한다. 디버깅 목적으로 만든 것이며 프로덕션 환경에서는 사용하지 않아야 한다. \[1\] | `false` | [Experimental](/docs/specs/otel/versioning-and-stability/) |

\[1\] `OTEL_DOTNET_AUTO_FAIL_FAST_ENABLED`가 `true`이면 `OTEL_DOTNET_AUTO_EXCLUDE_PROCESSES`로 계측에서 제외한 프로세스는 조용히 계속 실행되지 않고 실패한다.

\[2\] `dotnet MyApp.dll`로 실행한 애플리케이션의 프로세스 이름은 `dotnet` 또는 `dotnet.exe`라는 점에 유의한다.

## 참고 자료

리소스는 텔레메트리를 생성하는 엔티티를 나타내는 불변 표현이다. 자세한 내용은 [리소스 시맨틱 컨벤션](/docs/specs/semconv/resource/)을 참고한다.

### 리소스 속성

| 환경 변수 | 설명 | 기본값 | 상태 |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `OTEL_RESOURCE_ATTRIBUTES` | 리소스 속성으로 사용할 키-값 쌍이다. 자세한 내용은 [리소스 SDK](/docs/specs/otel/resource/sdk/#specifying-resource-information-via-an-environment-variable)를 참고한다. | 자세한 내용은 [리소스 시맨틱 컨벤션](/docs/specs/semconv/resource/#semantic-attributes-with-sdk-provided-default-value)을 참고한다. | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_SERVICE_NAME` | [`service.name`](/docs/specs/semconv/resource/#service) 리소스 속성의 값을 설정한다. `OTEL_RESOURCE_ATTRIBUTES`에 `service.name`이 있으면 `OTEL_SERVICE_NAME` 값이 우선한다. | 구성 방법 섹션의 [서비스 이름 자동 감지](#configuration-methods)를 참고한다. | [Stable](/docs/specs/otel/versioning-and-stability/) |

### 리소스 감지기

| 환경 변수 | 설명 | 기본값 | 상태 |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | --------------------------------------------------------- |
| `OTEL_DOTNET_AUTO_RESOURCE_DETECTOR_ENABLED` | 모든 리소스 감지기를 활성화한다. | `true` | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_{0}_RESOURCE_DETECTOR_ENABLED` | 특정 리소스 감지기를 활성화하는 구성 패턴이다. `{0}`은 활성화할 리소스 감지기의 대문자 ID다. `OTEL_DOTNET_AUTO_RESOURCE_DETECTOR_ENABLED`를 재정의한다. | `true` | [Experimental](/docs/specs/otel/versioning-and-stability/) |

다음 리소스 감지기가 포함되어 있으며 기본으로 활성화된다.

| ID | 설명 | 문서 | 상태 |
| -------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `AZUREAPPSERVICE` | Azure App Service 감지기 | [Azure 리소스 감지기 문서](https://github.com/open-telemetry/opentelemetry-dotnet-contrib/blob/Resources.Azure-1.22.0-beta.1/src/OpenTelemetry.Resources.Azure/README.md) | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `AZURECONTAINERAPPS` | Azure Container Apps 감지기 | [Azure 리소스 감지기 문서](https://github.com/open-telemetry/opentelemetry-dotnet-contrib/blob/Resources.Azure-1.22.0-beta.1/src/OpenTelemetry.Resources.Azure/README.md) **.NET Framework에서는 지원하지 않는다** | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `CONTAINER` | 컨테이너 감지기 | [컨테이너 리소스 감지기 문서](https://github.com/open-telemetry/opentelemetry-dotnet-contrib/blob/Resources.Container-1.22.0-beta.1/src/OpenTelemetry.Resources.Container/README.md) **.NET Framework에서는 지원하지 않는다** | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `HOST` | 호스트 감지기 | [호스트 리소스 감지기 문서](https://github.com/open-telemetry/opentelemetry-dotnet-contrib/blob/Resources.Host-1.22.0-beta.1/src/OpenTelemetry.Resources.Host/README.md) | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OPERATINGSYSTEM` | 운영체제 감지기 | [운영체제 리소스 감지기 문서](https://github.com/open-telemetry/opentelemetry-dotnet-contrib/blob/Resources.OperatingSystem-1.22.0-beta.1/src/OpenTelemetry.Resources.OperatingSystem/README.md) | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `PROCESS` | 프로세스 감지기 | [프로세스 리소스 감지기 문서](https://github.com/open-telemetry/opentelemetry-dotnet-contrib/blob/Resources.Process-1.22.0-rc.1/src/OpenTelemetry.Resources.Process/README.md) | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `PROCESSRUNTIME` | 프로세스 런타임 감지기 | [프로세스 런타임 리소스 감지기 문서](https://github.com/open-telemetry/opentelemetry-dotnet-contrib/blob/Resources.ProcessRuntime-1.22.0-beta.1/src/OpenTelemetry.Resources.ProcessRuntime/README.md) | [Experimental](/docs/specs/otel/versioning-and-stability/) |

## 전파자

전파자(propagator)를 사용하면 애플리케이션이 컨텍스트를 공유할 수 있다. 자세한 내용은 [OpenTelemetry 명세](/docs/specs/otel/context/api-propagators/)를 참고한다.

| 환경 변수 | 설명 | 기본값 |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------- |
| `OTEL_PROPAGATORS` | 쉼표로 구분한 전파자 목록이다. 지원 옵션: `tracecontext`, `baggage`, `b3multi`, `b3`. 자세한 내용은 [OpenTelemetry 명세](https://github.com/open-telemetry/opentelemetry-specification/blob/v1.14.0/specification/sdk-environment-variables.md#general-sdk-configuration)를 참고한다. | `tracecontext,baggage` |

## 샘플러

샘플러를 사용하면 수집하고 내보낼 트레이스를 선택해, OpenTelemetry 계측이 유발할 수 있는 노이즈와 오버헤드를 제어할 수 있다. 자세한 내용은 [OpenTelemetry 명세](/docs/specs/otel/configuration/sdk-environment-variables/#general-sdk-configuration)를 참고한다.

| 환경 변수 | 설명 | 기본값 | 상태 |
| ------------------------- | ----------------------------------------------------- | ----------------------- | --------------------------------------------------- |
| `OTEL_TRACES_SAMPLER` | 트레이스에 사용할 샘플러 \[1\] | `parentbased_always_on` | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_TRACES_SAMPLER_ARG` | 샘플러 인자로 사용할 문자열 값 \[2\] | | [Stable](/docs/specs/otel/versioning-and-stability/) |

\[1\]: 지원하는 값은 다음과 같다.

- `always_on`,
- `always_off`,
- `traceidratio`,
- `parentbased_always_on`,
- `parentbased_always_off`,
- `parentbased_traceidratio`.

\[2\]: `traceidratio`와 `parentbased_traceidratio` 샘플러의 경우: 샘플링 확률로, [0..1] 범위의 숫자다. 예: "0.25". 기본값은 1.0이다.

## 이그젬플러

이그젬플러(exemplar)는 측정값이 기록될 때 활성 상태였던 트레이스 및 스팬과 연결된 샘플 측정값이다. 자세한 내용은 [OpenTelemetry .NET SDK 문서](https://github.com/open-telemetry/opentelemetry-dotnet/blob/core-1.22.0/docs/metrics/customizing-the-sdk/README.md#exemplars)를 참고한다.

| 환경 변수 | 설명 | 기본값 | 상태 |
| ------------------------------ | ------------------------------------------------ | ------------- | --------------------------------------------------- |
| `OTEL_METRICS_EXEMPLAR_FILTER` | 어떤 측정값이 이그젬플러가 될 수 있는지 선택한다. | `always_off` | [Stable](/docs/specs/otel/versioning-and-stability/) |

필터는 `always_off`, `always_on`, `trace_based`를 받는다. `trace_based` 필터는 샘플링된 스팬이 활성 상태일 때 기록된 측정값을 허용한다.

[파일 기반 구성](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/blob/v1.21.0/docs/file-based-configuration.md#exemplar-filter)에서는 `meter_provider.exemplar_filter`의 기본값이 `trace_based`다.

## 익스포터

익스포터는 텔레메트리를 출력한다.

| 환경 변수 | 설명 | 기본값 | 상태 |
| ----------------------- | ---------------------------------------------------------------------------------------------- | ------------- | --------------------------------------------------- |
| `OTEL_TRACES_EXPORTER` | 쉼표로 구분한 익스포터 목록이다. 지원 옵션: `otlp`, `console`, `none`. | `otlp` | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_METRICS_EXPORTER` | 쉼표로 구분한 익스포터 목록이다. 지원 옵션: `otlp`, `prometheus`, `console`, `none`. | `otlp` | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_LOGS_EXPORTER` | 쉼표로 구분한 익스포터 목록이다. 지원 옵션: `otlp`, `console`, `none`. | `otlp` | [Stable](/docs/specs/otel/versioning-and-stability/) |

### 트레이스 익스포터

| 환경 변수 | 설명 | 기본값 | 상태 |
| -------------------------------- | ---------------------------------------------------------------------------- | ------------- | --------------------------------------------------- |
| `OTEL_BSP_SCHEDULE_DELAY` | 연속한 두 내보내기 사이의 지연 간격(밀리초)이다. | `5000` | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_BSP_EXPORT_TIMEOUT` | 데이터를 내보내는 데 허용하는 최대 시간(밀리초)이다. | `30000` | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_BSP_MAX_QUEUE_SIZE` | 최대 큐 크기다. | `2048` | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_BSP_MAX_EXPORT_BATCH_SIZE` | 최대 배치 크기다. `OTEL_BSP_MAX_QUEUE_SIZE` 이하여야 한다. | `512` | [Stable](/docs/specs/otel/versioning-and-stability/) |

### 메트릭 익스포터

| 환경 변수 | 설명 | 기본값 | 상태 |
| ----------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------- | --------------------------------------------------- |
| `OTEL_METRIC_EXPORT_INTERVAL` | 두 내보내기 시도의 시작 사이 시간 간격(밀리초)이다. | OTLP 익스포터는 `60000`, 콘솔 익스포터는 `10000` | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_METRIC_EXPORT_TIMEOUT` | 데이터를 내보내는 데 허용하는 최대 시간(밀리초)이다. | OTLP 익스포터는 `30000`, 콘솔 익스포터는 없음 | [Stable](/docs/specs/otel/versioning-and-stability/) |

### 로그 익스포터

| 환경 변수 | 설명 | 기본값 | 상태 |
| ------------------------------------------------- | ------------------------------------------------------- | ------------- | --------------------------------------------------------- |
| `OTEL_DOTNET_AUTO_LOGS_INCLUDE_FORMATTED_MESSAGE` | 서식이 적용된 로그 메시지를 설정할지 여부다. | `false` | [Experimental](/docs/specs/otel/versioning-and-stability/) |

### OTLP

**상태**: [Stable](/docs/specs/otel/versioning-and-stability/)

OTLP 익스포터를 활성화하려면 `OTEL_TRACES_EXPORTER`/`OTEL_METRICS_EXPORTER`/`OTEL_LOGS_EXPORTER` 환경 변수를 `otlp`로 설정한다.

환경 변수로 OTLP 익스포터를 사용자 정의하는 방법은 [OTLP 익스포터 문서](https://github.com/open-telemetry/opentelemetry-dotnet/tree/core-1.22.0/src/OpenTelemetry.Exporter.OpenTelemetryProtocol#environment-variables)를 참고한다. 주요 환경 변수는 다음과 같다.

| 환경 변수 | 설명 | 기본값 | 상태 |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------- |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | OTLP 익스포터의 대상 엔드포인트다. 자세한 내용은 [OpenTelemetry 명세](/docs/specs/otel/protocol/exporter/)를 참고한다. | `http/protobuf`: `http://localhost:4318`, `grpc`: `http://localhost:4317` | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT` | `OTEL_EXPORTER_OTLP_ENDPOINT`와 같지만 트레이스에만 적용된다. | `http/protobuf`: `http://localhost:4318/v1/traces`, `grpc`: `http://localhost:4317` | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_EXPORTER_OTLP_METRICS_ENDPOINT` | `OTEL_EXPORTER_OTLP_ENDPOINT`와 같지만 메트릭에만 적용된다. | `http/protobuf`: `http://localhost:4318/v1/metrics`, `grpc`: `http://localhost:4317` | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_EXPORTER_OTLP_LOGS_ENDPOINT` | `OTEL_EXPORTER_OTLP_ENDPOINT`와 같지만 로그에만 적용된다. | `http/protobuf`: `http://localhost:4318/v1/logs`, `grpc`: `http://localhost:4317` | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_EXPORTER_OTLP_PROTOCOL` | OTLP 익스포터 전송 프로토콜이다. 지원하는 값은 `grpc`, `http/protobuf`다. [1] | `http/protobuf` | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_EXPORTER_OTLP_TRACES_PROTOCOL` | `OTEL_EXPORTER_OTLP_PROTOCOL`과 같지만 트레이스에만 적용된다. | `http/protobuf` | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_EXPORTER_OTLP_METRICS_PROTOCOL` | `OTEL_EXPORTER_OTLP_PROTOCOL`과 같지만 메트릭에만 적용된다. | `http/protobuf` | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_EXPORTER_OTLP_LOGS_PROTOCOL` | `OTEL_EXPORTER_OTLP_PROTOCOL`과 같지만 로그에만 적용된다. | `http/protobuf` | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_EXPORTER_OTLP_TIMEOUT` | 백엔드가 각 배치를 처리하기를 기다리는 최대 시간(밀리초)이다. | `10000` (10s) | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_EXPORTER_OTLP_TRACES_TIMEOUT` | `OTEL_EXPORTER_OTLP_TIMEOUT`과 같지만 트레이스에만 적용된다. | `10000` (10s) | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_EXPORTER_OTLP_METRICS_TIMEOUT` | `OTEL_EXPORTER_OTLP_TIMEOUT`과 같지만 메트릭에만 적용된다. | `10000` (10s) | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_EXPORTER_OTLP_LOGS_TIMEOUT` | `OTEL_EXPORTER_OTLP_TIMEOUT`과 같지만 로그에만 적용된다. | `10000` (10s) | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_EXPORTER_OTLP_COMPRESSION` | OTLP 익스포터의 압축 방식이다. 지원하는 값은 `gzip`, `none`이다. | `none` | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_EXPORTER_OTLP_TRACES_COMPRESSION` | `OTEL_EXPORTER_OTLP_COMPRESSION`과 같지만 트레이스에만 적용된다. | `none` | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_EXPORTER_OTLP_METRICS_COMPRESSION` | `OTEL_EXPORTER_OTLP_COMPRESSION`과 같지만 메트릭에만 적용된다. | `none` | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_EXPORTER_OTLP_LOGS_COMPRESSION` | `OTEL_EXPORTER_OTLP_COMPRESSION`과 같지만 로그에만 적용된다. | `none` | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_EXPORTER_OTLP_HEADERS` | 내보낼 때마다 함께 보내는 추가 HTTP 헤더의 쉼표 구분 목록이다. 예: `Authorization=secret,X-Key=Value`. | | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_EXPORTER_OTLP_TRACES_HEADERS` | `OTEL_EXPORTER_OTLP_HEADERS`와 같지만 트레이스에만 적용된다. | | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_EXPORTER_OTLP_METRICS_HEADERS` | `OTEL_EXPORTER_OTLP_HEADERS`와 같지만 메트릭에만 적용된다. | | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_EXPORTER_OTLP_LOGS_HEADERS` | `OTEL_EXPORTER_OTLP_HEADERS`와 같지만 로그에만 적용된다. | | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_EXPORTER_OTLP_CERTIFICATE` | 서버의 TLS 인증서를 검증하는 데 사용하는 CA 인증서 파일(PEM 형식) 경로다. \[3\] | | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_EXPORTER_OTLP_CLIENT_CERTIFICATE` | mTLS 인증용 클라이언트 인증서 파일(PEM 형식) 경로다. \[3\] | | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_EXPORTER_OTLP_CLIENT_KEY` | mTLS 인증용 클라이언트 개인 키 파일(PEM 형식) 경로다. \[3\] | | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_ATTRIBUTE_VALUE_LENGTH_LIMIT` | 허용하는 속성 값의 최대 크기다. | none | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_ATTRIBUTE_COUNT_LIMIT` | 허용하는 스팬 속성의 최대 개수다. | 128 | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_SPAN_ATTRIBUTE_VALUE_LENGTH_LIMIT` | 허용하는 속성 값의 최대 크기다. [메트릭에는 적용되지 않는다.](https://github.com/open-telemetry/opentelemetry-specification/blob/v1.15.0/specification/metrics/sdk.md#attribute-limits). | none | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_SPAN_ATTRIBUTE_COUNT_LIMIT` | 허용하는 스팬 속성의 최대 개수다. [메트릭에는 적용되지 않는다.](https://github.com/open-telemetry/opentelemetry-specification/blob/v1.15.0/specification/metrics/sdk.md#attribute-limits). | 128 | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_SPAN_EVENT_COUNT_LIMIT` | 허용하는 스팬 이벤트의 최대 개수다. | 128 | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_SPAN_LINK_COUNT_LIMIT` | 허용하는 스팬 링크의 최대 개수다. | 128 | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_EVENT_ATTRIBUTE_COUNT_LIMIT` | 스팬 이벤트당 허용하는 속성의 최대 개수다. | 128 | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_LINK_ATTRIBUTE_COUNT_LIMIT` | 스팬 링크당 허용하는 속성의 최대 개수다. | 128 | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_LOGRECORD_ATTRIBUTE_VALUE_LENGTH_LIMIT` | 허용하는 로그 레코드 속성 값의 최대 크기다. | none | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_LOGRECORD_ATTRIBUTE_COUNT_LIMIT` | 허용하는 로그 레코드 속성의 최대 개수다. | 128 | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_EXPORTER_OTLP_METRICS_TEMPORALITY_PREFERENCE` | 측정 도구(instrument) 종류에 따라 사용할 집계 시간성(temporality)이다. [2] | `cumulative` | [Stable](/docs/specs/otel/versioning-and-stability/) |

**[1]**: `OTEL_EXPORTER_OTLP_PROTOCOL` 관련 고려 사항:

- OpenTelemetry .NET 자동 계측의 기본값은 `http/protobuf`이며, OpenTelemetry .NET SDK의 기본값인 `grpc`와 다르다.
- .NET 10 이상에서 `grpc` OTLP 익스포터 프로토콜을 사용하려면 애플리케이션이 [`Grpc.Net.Client`](https://www.nuget.org/packages/Grpc.Net.Client/)를 참조해야 한다. 예를 들어 `.csproj` 파일에 `<PackageReference Include="Grpc.Net.Client" Version="2.65.0" />`을 추가한다.
- .NET Framework에서는 `grpc` OTLP 익스포터 프로토콜을 지원하지 않는다.

**[2]**: `OTEL_EXPORTER_OTLP_METRICS_TEMPORALITY_PREFERENCE`가 인식하는 값(대소문자 구분 없음)은 다음과 같다.

- `Cumulative`: 모든 측정 도구 종류에 누적 집계 시간성을 선택한다.
- `Delta`: Counter, Asynchronous Counter, Histogram 측정 도구 종류에는 델타 집계 시간성을, UpDownCounter와 Asynchronous UpDownCounter 측정 도구 종류에는 누적 집계를 선택한다.
- `LowMemory`: 이 구성은 Synchronous Counter와 Histogram에는 델타 집계 시간성을, Synchronous UpDownCounter, Asynchronous Counter, Asynchronous UpDownCounter 측정 도구 종류에는 누적 집계 시간성을 사용한다.
  - ⚠️ [명세](https://github.com/open-telemetry/opentelemetry-specification/blob/v1.35.0/specification/metrics/sdk_exporters/otlp.md?plain=1#L48)에 있는 이 값은 지원하지 않는다.

**[3]**: mTLS(상호 TLS) 구성 관련 고려 사항:

- mTLS는 .NET 10.0 이상에서만 지원한다.
- 모든 인증서 파일은 PEM 형식이어야 한다.
- mTLS를 사용할 때 `OTEL_EXPORTER_OTLP_ENDPOINT`는 `https://`를 사용해야 한다.
- .NET Framework에서는 mTLS를 지원하지 않는다.

### Prometheus

**상태**: [Experimental](/docs/specs/otel/versioning-and-stability/)

:::caution[주의: **프로덕션에서 사용하지 않는다**]
Prometheus 익스포터는 개발 내부 루프용이다. 프로덕션 환경에서는 OTLP 익스포터와, [`otlp` 리시버](https://github.com/open-telemetry/opentelemetry-collector/tree/v0.97.0/receiver/otlpreceiver) 및 [`prometheus` 익스포터](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.97.0/exporter/prometheusexporter)를 갖춘 [OpenTelemetry 컬렉터(Collector)](https://github.com/open-telemetry/opentelemetry-collector-releases)를 조합해 사용할 수 있다.
:::

Prometheus 익스포터를 활성화하려면 `OTEL_METRICS_EXPORTER` 환경 변수를 `prometheus`로 설정한다.

익스포터는 `http://localhost:9464/metrics`에 메트릭 HTTP 엔드포인트를 노출하며 응답을 300밀리초 동안 캐시한다.

자세한 내용은 [Prometheus Exporter HttpListener 문서](https://github.com/open-telemetry/opentelemetry-dotnet/tree/coreunstable-1.22.0-beta.1/src/OpenTelemetry.Exporter.Prometheus.HttpListener)를 참고한다.

<a id="additional-settings"></a>

## 추가 설정

| 환경 변수 | 설명 | 기본값 | 상태 |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | --------------------------------------------------------- |
| `OTEL_DOTNET_AUTO_TRACES_ENABLED`                   | Enables traces.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `true`                           | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_OPENTRACING_ENABLED`              | Enables OpenTracing tracer.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `false`                          | [Deprecated](/docs/specs/otel/versioning-and-stability/)   |
| `OTEL_DOTNET_AUTO_LOGS_ENABLED`                     | Enables logs.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | `true`                           | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_METRICS_ENABLED`                  | Enables metrics.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `true`                           | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_NETFX_REDIRECT_ENABLED` | **사용 중단(deprecated). .NET Framework 전용.** 기본 변수가 설정되지 않았을 때 `OTEL_DOTNET_AUTO_REDIRECT_ENABLED`의 대체 값이다. 대신 `OTEL_DOTNET_AUTO_REDIRECT_ENABLED`를 사용한다. | | [Deprecated](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_REDIRECT_ENABLED` | 어셈블리 참조를 자동 계측이 사용하는 버전 이상으로 리디렉션하게 한다. 독립 실행형(standalone) 배포에서는 기본값이 `true`이고, 그 밖의 배포(예: NuGet 패키지 배포)에서는 `false`다. | | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_TRACES_ADDITIONAL_SOURCES` | 시작 시 트레이서에 추가할 `System.Diagnostics.ActivitySource` 이름의 쉼표 구분 목록이다. 수동으로 계측한 스팬을 수집하는 데 사용한다. | | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_TRACES_ADDITIONAL_LEGACY_SOURCES` | 시작 시 트레이서에 추가할 레거시 소스 이름의 쉼표 구분 목록이다. `System.Diagnostics.ActivitySource` API를 사용하지 않고 만든 `System.Diagnostics.Activity` 객체를 수집하는 데 사용한다. | | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_FLUSH_ON_UNHANDLEDEXCEPTION` | [AppDomain.UnhandledException](https://docs.microsoft.com/dotnet/api/system.appdomain.unhandledexception) 이벤트가 발생할 때 텔레메트리 데이터를 플러시할지 제어한다. 텔레메트리 데이터가 누락되는 문제가 있고 처리되지 않은 예외도 발생한다고 의심되면 `true`로 설정한다. | `false` | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_METRICS_ADDITIONAL_SOURCES` | 시작 시 미터에 추가할 `System.Diagnostics.Metrics.Meter` 이름의 쉼표 구분 목록이다. 수동으로 만든 메트릭을 수집하는 데 사용한다. | | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_PLUGINS` | 콜론으로 구분한 `OpenTelemetry.AutoInstrumentation.PluginApi` 플러그인 타입 목록으로, [어셈블리 정규화 이름](https://docs.microsoft.com/dotnet/api/system.type.assemblyqualifiedname?view=net-6.0#system-type-assemblyqualifiedname)으로 지정한다. _참고: 타입 이름에 쉼표가 포함될 수 있으므로 이 목록은 콜론으로 구분해야 한다._ 플러그인 작성 방법은 [plugins.md](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/blob/v1.21.0/docs/plugins.md)를 참고한다. | | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_APP_DOMAIN_STRATEGY` | .NET Framework 전용. 자동 계측이 기본이 아닌 AppDomain을 처리하는 방식을 정의한다. 지원하는 값은 `LoaderOptimizationSingleDomain`, `AssemblyRedirect`, `None`이다. 자세한 내용은 [.NET Framework AppDomain 전략](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/blob/v1.21.0/docs/netfx-appdomain-strategy.md)을 참고한다. | `LoaderOptimizationSingleDomain` | [Experimental](/docs/specs/otel/versioning-and-stability/) |

## RuleEngine

RuleEngine은 지원되지 않는 시나리오에 대비해 OpenTelemetry API, SDK, 계측, 익스포터 어셈블리를 검증하는 기능이다. 크래시가 나는 대신 물러나게 함으로써 OpenTelemetry 자동 계측의 안정성을 높인다. .NET 10 이상에서 동작한다.

RuleEngine은 애플리케이션을 처음 실행할 때나, 배포가 바뀌거나 자동 계측 라이브러리를 업그레이드했을 때만 활성화한다. 한 번 검증하면 애플리케이션을 재시작할 때 규칙을 다시 검증할 필요가 없다.

| 환경 변수 | 설명 | 기본값 | 상태 |
| -------------------------------------- | ------------------- | ------------- | --------------------------------------------------------- |
| `OTEL_DOTNET_AUTO_RULE_ENGINE_ENABLED` | Enables RuleEngine. | `true`        | [Experimental](/docs/specs/otel/versioning-and-stability/) |

## .NET CLR 프로파일러

CLR은 다음 환경 변수로 프로파일러를 설정한다. 자세한 내용은 [.NET Runtime Profiler Loading](https://github.com/dotnet/runtime/blob/d8302cef7946be82775ba5b94a88ad8eee800714/docs/design/coreclr/profiling/Profiler%20Loading.md)을 참고한다.

| .NET Framework 환경 변수 | .NET 환경 변수 | 설명 | 필수 값 | 상태 |
| ----------------------------------- | -------------------------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `COR_ENABLE_PROFILING` | `CORECLR_ENABLE_PROFILING` | 프로파일러를 활성화한다. | `1` | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `COR_PROFILER` | `CORECLR_PROFILER` | 프로파일러의 CLSID다. | `{918728DD-259F-4A6A-AC2B-B85E1B658318}` | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `COR_PROFILER_PATH` | `CORECLR_PROFILER_PATH` | 프로파일러 경로다. | Linux glibc는 `$INSTALL_DIR/linux-x64/OpenTelemetry.AutoInstrumentation.Native.so`, Linux musl은 `$INSTALL_DIR/linux-musl-x64/OpenTelemetry.AutoInstrumentation.Native.so`, macOS는 `$INSTALL_DIR/osx-arm64/OpenTelemetry.AutoInstrumentation.Native.dylib` | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `COR_PROFILER_PATH_32` | `CORECLR_PROFILER_PATH_32` | 32비트 프로파일러 경로다. 비트 수별 경로가 일반 경로보다 우선한다. | Windows는 `$INSTALL_DIR/win-x86/OpenTelemetry.AutoInstrumentation.Native.dll` | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `COR_PROFILER_PATH_64` | `CORECLR_PROFILER_PATH_64` | 64비트 프로파일러 경로다. 비트 수별 경로가 일반 경로보다 우선한다. | Windows는 `$INSTALL_DIR/win-x64/OpenTelemetry.AutoInstrumentation.Native.dll` | [Experimental](/docs/specs/otel/versioning-and-stability/) |

.NET Framework에서는 OpenTelemetry .NET 자동 계측을 .NET CLR 프로파일러로 설정해야 한다.

.NET에서 .NET CLR 프로파일러는 바이트코드 계측에만 사용된다. 소스 계측만으로 충분하다면 다음 환경 변수를 해제하거나 제거할 수 있다.

```dotenv
COR_ENABLE_PROFILING
COR_PROFILER
COR_PROFILER_PATH_32
COR_PROFILER_PATH_64
CORECLR_ENABLE_PROFILING
CORECLR_PROFILER
CORECLR_PROFILER_PATH
CORECLR_PROFILER_PATH_32
CORECLR_PROFILER_PATH_64
```

## .NET 런타임

.NET에서 .NET CLR 프로파일러를 사용하지 않는다면 [`DOTNET_STARTUP_HOOKS`](https://github.com/dotnet/runtime/blob/main/docs/design/features/host-startup-hook.md) 환경 변수를 설정해야 한다.

| 환경 변수 | 필수 값 | 상태 |
| ---------------------- | -------------------------------------------------------------------- | --------------------------------------------------------- |
| `DOTNET_STARTUP_HOOKS` | `$INSTALL_DIR/net/OpenTelemetry.AutoInstrumentation.StartupHook.dll` | [Experimental](/docs/specs/otel/versioning-and-stability/) |

.NET CLR 프로파일러를 사용하는데 [`DOTNET_STARTUP_HOOKS`](https://github.com/dotnet/runtime/blob/main/docs/design/features/host-startup-hook.md) 환경 변수가 설정되지 않았으면, 프로파일러는 `OpenTelemetry.AutoInstrumentation.Native.dll` 파일 위치를 기준으로 한 적절한 디렉터리에서 `OpenTelemetry.AutoInstrumentation.StartupHook.dll`을 찾는다. 폴더 구조는 ZIP 아카이브 구조나 NuGet 패키지 구조(플랫폼 종속 또는 독립)와 일치할 수 있다. 시작 훅 어셈블리를 찾지 못하면 프로파일러 로딩이 중단된다.

프레임워크 종속 독립 실행형 .NET 배포에서는 어셈블리 버전 충돌에 대한 선택적 우회책으로 `DOTNET_ADDITIONAL_DEPS`와 `DOTNET_SHARED_STORE`를 구성할 수 있다. 배포판에 포함된 스크립트로 필요한 디렉터리를 생성한 다음, 두 변수를 생성된 경로로 설정한다. [AdditionalDeps와 shared-store 우회책](/docs/zero-code/dotnet/troubleshooting/#additionaldeps-and-shared-store-workaround)을 참고한다.

<a id="internal-logs"></a>

## 내부 로그

내부 로그의 기본 디렉터리 경로는 다음과 같다.

- Windows: `%ProgramData%\OpenTelemetry .NET AutoInstrumentation\logs`
- Linux: `/var/log/opentelemetry/dotnet`
- macOS: `/var/log/opentelemetry/dotnet`

기본 로그 디렉터리를 생성할 수 없으면 계측은 대신 현재 사용자의 [임시 폴더](https://docs.microsoft.com/dotnet/api/System.IO.Path.GetTempPath?view=net-6.0) 경로를 사용한다.

| 환경 변수 | 설명 | 기본값 | 상태 |
| -------------------------------- | ------------------------------------------------------------------------------------- | ---------------------------------------- | --------------------------------------------------------- |
| `OTEL_DOTNET_AUTO_LOG_DIRECTORY` | .NET Tracer 로그의 디렉터리다. | _기본 경로에 관한 앞의 설명을 참고한다_ | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_LOG_LEVEL` | SDK 로그 수준이다. (지원 값: `none`,`error`,`warn`,`info`,`debug`) | `info` | [Stable](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_LOGGER` | 자동 계측 진단 로그의 출력 대상이다. (지원 값: `none`,`file`,`console`) | `file` | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_LOG_FILE_SIZE` | 자동 계측이 만드는 로그 파일 하나의 최대 크기(바이트)다. | 10 485 760 (10 MB) | [Experimental](/docs/specs/otel/versioning-and-stability/) |

## OpAMP 클라이언트

| 환경 변수 | 설명 | 기본값 | 상태 |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------- | --------------------------------------------------------- |
| `OTEL_DOTNET_AUTO_OPAMP_ENABLED` | OpAMP 클라이언트를 활성화한다. | `false` | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_OPAMP_SERVER_URL`                       | OpAMP server URL.                                                                                | `https://localhost:4320/v1/opamp` | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_OPAMP_MAX_PENDING_CUSTOM_MESSAGES` | 전송을 기다릴 수 있는 사용자 정의 메시지의 최대 개수다. | `2048` | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_OPAMP_MAX_PENDING_CUSTOM_MESSAGE_BYTES` | 대기 중인 사용자 정의 메시지와 함께 큐에 들어간 상태 보고를 합한 최대 크기(바이트)다. | `67108864` (64 MiB) | [Experimental](/docs/specs/otel/versioning-and-stability/) |
