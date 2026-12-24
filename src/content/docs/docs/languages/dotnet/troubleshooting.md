---
title: 문제 해결
description: OpenTelemetry .NET의 문제를 해결하는 방법을 알아본다
---

OpenTelemetry .NET 리포지터리([opentelemetry-dotnet](https://github.com/open-telemetry/opentelemetry-dotnet), [opentelemetry-dotnet-contrib](https://github.com/open-telemetry/opentelemetry-dotnet-contrib))에서 배포하는 모든 컴포넌트는 누락된 측정값, 거부된 구성, 실패한 내보내기 같은 내부 상태를 [EventSource](https://learn.microsoft.com/dotnet/api/system.diagnostics.tracing.eventsource)로 보고한다. `EventSource` 이름은 모두 `OpenTelemetry-`로 시작한다. 예를 들면 `OpenTelemetry-Sdk`, `OpenTelemetry-Api`, `OpenTelemetry-Exporter-OpenTelemetryProtocol`이다.

## 자가 진단

이 이벤트는 [PerfView](https://github.com/microsoft/perfview)나 [`dotnet-trace`][] 같은 범용 도구로 수집할 수 있다. SDK에는 이 이벤트를 모두 구독해 읽기 쉬운 항목을 롤링 로그 파일, 콘솔, 또는 둘 다에 기록하는 자가 진단 기능도 있다.

이 페이지는 `OpenTelemetry` 패키지 1.20.0 버전부터 사용할 수 있는 `SelfDiagnosticsOptions`로 구성하는 자가 진단을 다룬다. `appsettings.json`에서 자동으로 바인딩하려면 1.21.0 버전 이상이 필요하다. 전체 참조는 opentelemetry-dotnet 리포지터리의 [자가 진단 문서](https://github.com/open-telemetry/opentelemetry-dotnet/blob/main/docs/troubleshooting/README.md)를 참고한다.

:::note[중요]
자가 진단은 SDK 자체를 진단한다. 텔레메트리 파이프라인이 아니므로 항목은 내보내지지 않고 OpenTelemetry 로그 레코드로 변환되지도 않는다. 애플리케이션 로그에는 `ILogger`와 익스포터를 사용한다.
:::

자가 진단은 기본적으로 꺼져 있다. <em>싱크(sink)</em>라고 하는 출력을 하나 이상 활성화하기 전에는 아무것도 기록되지 않는다. Blazor WebAssembly 같은 브라우저 기반 앱에서는 지원하지 않는다.

[.NET 자동 계측](/docs/zero-code/dotnet/)을 사용한다면 먼저 해당 [문제 해결 페이지](/docs/zero-code/dotnet/troubleshooting/)를 참고한다. 에이전트는 SDK 이벤트를 자체 로그에 이미 포함한다.

<a id="enable-with-environment-variables"></a>

## 환경 변수로 활성화하기

환경 변수를 사용하면 코드를 바꿀 필요가 없다. 프로세스를 시작하기 전에 설정한다.

원하는 디렉터리에 롤링 로그 파일을 쓴다. 디렉터리를 설정하기만 해도 파일 출력이 켜지며, 디렉터리가 없으면 생성된다.

```sh
export OTEL_DOTNET_SELF_DIAGNOSTICS_LOG_DIRECTORY=./otel-logs
```

```powershell
$env:OTEL_DOTNET_SELF_DIAGNOSTICS_LOG_DIRECTORY = "C:\otel-logs"
```

플랫폼의 [기본 로그 디렉터리](#default-log-directory)에 롤링 로그 파일을 쓴다.

```sh
export OTEL_DOTNET_SELF_DIAGNOSTICS_SINKS=file
```

`Debug` 항목을 포함해 콘솔에 쓴다.

```sh
export OTEL_DOTNET_SELF_DIAGNOSTICS_SINKS=stdout,stderr
export OTEL_LOG_LEVEL=debug
```

다른 환경 변수로 활성화한 출력을 끈다.

```sh
export OTEL_DOTNET_SELF_DIAGNOSTICS_SINKS=none
```

:::tip
기본 레벨인 `Warning`은 운영 환경에서 켜 둬도 안전하도록 정해졌다. 문제를 조사하는 동안에만 `Debug`로 낮춘다.
:::

`OTEL_LOG_LEVEL`은 레벨만 설정한다. 이것만으로는 아무 출력도 생기지 않는다.

<a id="enable-with-appsettingsjson"></a>

## appsettings.json으로 활성화하기

SDK는 애플리케이션 구성에서 `OpenTelemetry:SelfDiagnostics` 섹션을 자동으로 읽는다. `appsettings.json`을 로드하는 앱에서는 다음 설정 중 원하는 것을 추가한다.

```json
{
  "OpenTelemetry": {
    "SelfDiagnostics": {
      "MinimumLevel": "Debug",
      "LogDirectory": "/var/log/otel",
      "FileSizeLimitKilobytes": 4096,
      "MaxRetainedFiles": 5
    }
  }
}
```

기본 .NET 호스트의 `appsettings.json`처럼 구성이 다시 로드를 지원하면, 변경 사항은 재시작 없이 실행 중인 프로세스에 적용된다. 그래서 장애 중에 `Debug`로 전환했다가 나중에 되돌릴 수 있다. 환경 변수를 바꾸면 항상 재시작해야 한다.

설정이 두 곳 이상에 정의되어 있으면 일반적인 .NET 구성 순서가 적용된다. 기본 호스트에서는 환경 변수가 `appsettings.json`을 덮어쓰고, 명령줄 인수가 둘 다 덮어쓴다. 코드에서 지정한 설정은 이 모두를 덮어쓴다.

:::caution
`"MinimumLevel": "NotALevel"` 같은 잘못된 값은 구성을 로드하거나 다시 로드할 때 오류를 일으킨다. SDK가 마지막 유효 설정을 유지한다고 보장하지 않으므로, 실행 중인 애플리케이션의 구성 변경을 저장하기 전에 값을 확인한다.
:::

## 코드로 활성화하기

표준 .NET 옵션 패턴으로 `SelfDiagnosticsOptions`를 구성한다. 코드에서 지정한 설정은 환경 변수와 구성 파일보다 우선한다.

```csharp
using Microsoft.Extensions.Logging;
using OpenTelemetry.SelfDiagnostics;
using OpenTelemetry.Trace;

var builder = WebApplication.CreateBuilder(args);

builder.Services.Configure<SelfDiagnosticsOptions>(options =>
{
    options.MinimumLevel = LogLevel.Debug;
    options.LogDirectory = SelfDiagnosticsOptions.GetDefaultLogDirectory()
        ?? "/var/log/otel";
});

builder.Services.AddOpenTelemetry()
    .WithTracing(tracing => tracing.AddOtlpExporter());
```

`Sdk.CreateTracerProviderBuilder()`나 다른 `Sdk.Create*ProviderBuilder()` 메서드로 프로바이더를 만든다면, `ConfigureServices` 안에서 같은 `Configure` 호출을 한다. 자가 진단 설정은 프로세스 전체에 적용되므로 한 번만 구성한다.

## 설정

| 옵션 | 환경 변수 | 기본값 | 설명 |
| ------------------------ | -------------------------------------------- | ----------------- | -------------------------------------------------------------------------------------------------------- |
| `MinimumLevel` | `OTEL_LOG_LEVEL` | `Warning` | 수집하는 가장 낮은 레벨. [로그 레벨](#log-levels) 참고. |
| `LogDirectory` | `OTEL_DOTNET_SELF_DIAGNOSTICS_LOG_DIRECTORY` | 설정 안 됨 | 로그 파일 디렉터리. 설정하면 파일 출력이 켜진다. |
| `LogToStdout` | `OTEL_DOTNET_SELF_DIAGNOSTICS_SINKS` | `false` | 항목을 표준 출력에 쓴다. |
| `LogToStderr` | `OTEL_DOTNET_SELF_DIAGNOSTICS_SINKS` | `false` | 항목을 표준 오류에 쓴다. 두 콘솔 옵션이 모두 켜져 있으면 `Error` 이상은 여기에 기록한다. |
| `FileSizeLimitKilobytes` | 없음 | `10240` (10 MiB) | 새 로그 파일을 시작하는 크기. `0` 이하이면 크기 제한 없는 파일 하나를 사용한다. |
| `MaxRetainedFiles` | 없음 | `10` | 가장 오래된 파일을 삭제하기 전까지 보관하는 로그 파일 수. `0` 이하이면 모든 파일을 보관한다. |
| `EnvironmentVariables` | `OTEL_DOTNET_SELF_DIAGNOSTICS_ENV_VARS` | `KnownSafeValues` | 각 로그 파일에 `OTEL_*` 환경 변수를 어느 정도까지 기록할지 지정한다. [민감한 데이터](#sensitive-data) 참고. |

`OTEL_DOTNET_SELF_DIAGNOSTICS_SINKS`는 `file`, `stdout`, `stderr`, `console`(`stdout,stderr`의 줄임)을 쉼표로 구분한 목록이나 `none`을 받는다. 목록에 `file`이 없으면 로그 디렉터리를 설정해도 파일을 쓰지 않는다. 배포 환경에서 모든 서비스에 로그 디렉터리를 설정할 때 특정 서비스 하나만 제외할 수 있다.

<a id="default-log-directory"></a>

### 기본 로그 디렉터리

`OTEL_DOTNET_SELF_DIAGNOSTICS_SINKS=file`이고 로그 디렉터리를 설정하지 않으면, SDK는 높은 권한이 필요 없는 사용자별 디렉터리에 기록한다.

| 플랫폼 | 기본 경로 |
| ------------------ | ----------------------------------------------------------------------------------------------------------------- |
| Windows            | `%LOCALAPPDATA%\OpenTelemetry\dotnet-diagnostics`                                                                 |
| macOS              | `~/Library/Logs/OpenTelemetry/dotnet-diagnostics`                                                                 |
| Linux / 기타 Unix | `$XDG_STATE_HOME/opentelemetry/dotnet-diagnostics`, 설정되어 있지 않으면 `~/.local/state/opentelemetry/dotnet-diagnostics` |

코드에서는 `SelfDiagnosticsOptions.GetDefaultLogDirectory()`가 같은 경로를 반환한다. 사용할 수 있는 사용자별 디렉터리가 없으면 파일 출력은 꺼진 상태로 남고 SDK는 표준 오류에 경고를 쓴다. 이 경우에는 디렉터리를 명시적으로 설정한다.

<a id="log-levels"></a>

### 로그 레벨

`OTEL_LOG_LEVEL`은 `error`, `warn`, `info`, `debug`, `trace`, `none`과 .NET [`LogLevel`](https://learn.microsoft.com/dotnet/api/microsoft.extensions.logging.loglevel) 이름을 받는다. 값은 대소문자를 구분하지 않는다. OpenTelemetry 값은 `LogLevel` 이름에 대응한다. 예를 들어 `warn`은 `Warning`, `info`는 `Information`이다.

기본값은 `Warning`으로, OpenTelemetry 명세의 기본값인 `Information`과 다르다. 더 낮은 레벨은 훨씬 많은 출력을 만들지만, 문제를 조사할 때가 아니면 대개 큰 도움이 되지 않는다. 조사할 때는 `Debug`를 사용한다. 로드한 어셈블리와 버전도 각각 기록하므로, 어떤 빌드가 실행 중인지 가장 빠르게 확인할 수 있다.

## 출력 읽기

### 파일 서두(preamble)

각 로그 파일은 프로세스를 설명하는 서두로 시작하므로, 파일 하나만으로도 유용하다. 다음 예시는 줄여 쓴 것이다.

```text
=== OpenTelemetry .NET SDK self-diagnostics ===
SDK version          : 1.21.0
Runtime              : .NET 10.0.0
OS                   : Ubuntu 24.04.1 LTS
Process name         : MyCompany.MyService
Log directory        : /home/app/.local/state/opentelemetry/dotnet-diagnostics
...
Environment Variables (mode: KnownSafeValues):
OTEL_EXPORTER_OTLP_ENDPOINT_TRACES = [REDACTED]
OTEL_SERVICE_NAME = my-service
OTEL_TRACES_SAMPLER = parentbased_traceidratio
=== end preamble ===
```

서두에는 SDK가 인식하는지와 관계없이 설정된 모든 `OTEL_*` 환경 변수가 나열된다. 그래서 잘못 입력한 이름을 쉽게 찾을 수 있다. 예시에서 `OTEL_EXPORTER_OTLP_ENDPOINT_TRACES`는 `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT`여야 한다.

환경 변수의 값을 파싱할 수 없으면 `Configuration Warnings:` 블록에 변수 이름, 거부된 값, 허용되는 값이 표시된다.

콘솔 출력에는 서두 없이 로그 항목만 담긴다.

### 로그 항목

각 항목의 형식은 다음과 같다.

```text
[<timestamp>][<threadId>][<spanId>][<level>]  <message> {EventId} <traceparent>
```

예를 들면 다음과 같다.

```text
[2026-08-06T09:14:31.4471190Z][000014][00f067][Error]       OpenTelemetry-Exporter-OpenTelemetryProtocol: Exporter failed send data to collector to https://otlp.example.com:4317 endpoint. Data will not be sent. Exception: System.Net.Http.HttpRequestException: No connection could be made because the target machine actively refused it. {EventId: 2, EventName: FailedToReachCollector} <00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01>
```

메시지는 메시지를 기록한 `EventSource` 이름으로 시작하므로 어떤 컴포넌트를 살펴봐야 하는지 알 수 있다. 활성 스팬이 있었다면 항목 끝에 [W3C `traceparent`](https://www.w3.org/TR/trace-context/#traceparent-header)가 붙어 항목을 트레이스와 맞춰볼 수 있다.

로그 파일 이름은 `otel-dotnet-{pid}-{processName}-{processStartTime}-{index}.log`다. 파일이 `FileSizeLimitKilobytes`에 도달하면 SDK는 파일을 닫고 다음 파일을 시작한다. 파일 수가 `MaxRetainedFiles`를 초과하면 SDK는 가장 오래된 파일을 삭제한다. 이 한도는 프로세스 실행마다 따로 적용된다. 다른 프로세스나 같은 애플리케이션의 이전 실행에서 생긴 파일은 삭제되지 않으므로, 필요 없어지면 직접 삭제한다.

<a id="sensitive-data"></a>

## 민감한 데이터

파일 서두에는 프로세스의 `OTEL_*` 환경 변수가 포함되며, 그 네임스페이스 밖의 것은 포함되지 않는다. `EnvironmentVariables` 옵션 또는 `OTEL_DOTNET_SELF_DIAGNOSTICS_ENV_VARS`로 어느 정도까지 표시할지 제어한다.

| 모드 | 변수 값 | 표시 내용 |
| ----------------- | -------------- | -------------------------------------------------------------------------------------- |
| `None`            | `none`         | Nothing.                                                                               |
| `Names` | `names` | 변수 이름만 표시한다. |
| `KnownSafeValues` | `knownsafe` | 이름과, SDK가 안전하다고 아는 값을 표시한다. 그 밖의 값은 `[REDACTED]`다. 기본값이다. |
| `AllValues` | `all` | 모든 값을 마스킹 없이 표시한다. |

`KnownSafeValues`에서는 엔드포인트를 스킴, 호스트, 포트로만 줄여 표시하며, `OTEL_RESOURCE_ATTRIBUTES`는 `service.name`처럼 잘 알려진 키의 값만 유지한다.

`AllValues`로 작성한 파일은 API 키와 인증 헤더를 담을 수 있으므로 비밀로 취급한다. 상시로 켜지 말고 재현을 위한 한 번의 실행에만 활성화한다.

.NET 10 이상을 사용하는 Linux와 macOS에서는 SDK가 소유 사용자만 읽을 수 있도록 로그 디렉터리와 파일을 만든다. 로그 수집기 같은 다른 계정에는 접근 권한을 명시적으로 부여해야 한다.

## 버그 보고용 로그 수집하기

`Debug` 레벨의 자가 진단 로그는 버그 보고에 포함하면 가장 유용한 자료 중 하나다. 다음 설정으로 문제를 재현한다.

```sh
export OTEL_LOG_LEVEL=debug
export OTEL_DOTNET_SELF_DIAGNOSTICS_LOG_DIRECTORY=./otel-logs
```

그런 다음 [이슈를 등록](https://github.com/open-telemetry/opentelemetry-dotnet/issues/new/choose)하고 다음을 포함한다.

- 로그 파일.
- 최소 재현 예제(있는 경우).
- 기대한 동작과 실제 동작.
- 관련 항목을 찾는 데 도움이 되는 대략적인 장애 발생 시각.

:::note[중요]
로그를 공유하기 전에 검토한다. 환경 변수 값은 기본적으로 마스킹되지만, 로그 메시지에는 여전히 환경의 경로, 엔드포인트, 리소스 속성, 예외 세부 정보가 담길 수 있다.
:::

## OTEL_DIAGNOSTICS.json에서 마이그레이션

이전 버전의 SDK는 프로세스의 작업 디렉터리에 있는 `OTEL_DIAGNOSTICS.json` 파일로 자가 진단을 활성화했다. 이 파일은 여전히 동작하지만 사용 중단(deprecated)되었으며 향후 주 버전에서 제거된다.

1.21.0 버전부터 이 파일은 이 페이지에서 설명한 것과 같은 메커니즘을 사용한다. 그 결과는 다음과 같다.

- 출력은 단일 순환 `{executable}.{pid}.log` 파일 대신 롤링
  `otel-dotnet-*.log` 파일에 기록된다.
- `FormatMessage`는 무시된다. 메시지는 항상 서식이 적용된다.
- 환경 변수, `appsettings.json`, 코드 등 다른 방식으로 자가 진단 출력을
  구성하면 이 파일은 무시된다.

마이그레이션하려면 파일을 삭제하고 설정을 [`OpenTelemetry:SelfDiagnostics`](#enable-with-appsettingsjson) 섹션이나 [환경 변수](#enable-with-environment-variables)로 옮긴다.

| `OTEL_DIAGNOSTICS.json` | 대체 항목 |
| ----------------------- | ------------------------------------------------------------------------------------------ |
| `LogDirectory`          | `LogDirectory`                                                                             |
| `LogLevel` | `MinimumLevel`. `Informational`은 `Information`이 되고 `Verbose`는 `Debug`가 된다. |
| `FileSize` | `FileSizeLimitKilobytes`와 `MaxRetainedFiles`. 기존 크기는 모든 파일의 합계였다. |
