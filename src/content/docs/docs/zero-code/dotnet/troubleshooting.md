---
title: .NET 자동 계측 문제 해결
sidebar:
  label: 문제 해결
---

<a id="general-steps"></a>

## 일반 단계

OpenTelemetry .NET 자동 계측에서 문제가 발생하면, 문제를 파악하는 데 도움이 되는 단계가 있다.

### 상세 로깅 활성화

상세 디버그 로그는 계측 문제 해결에 도움이 되며, 조사를 돕도록 이 프로젝트의 이슈에 첨부할 수 있다.

OpenTelemetry .NET 자동 계측의 상세 로그를 얻으려면, 계측 대상 프로세스가 시작되기 전에 [`OTEL_LOG_LEVEL`](/docs/zero-code/dotnet/configuration/#internal-logs) 환경 변수를 `debug`로 설정한다.

기본적으로 라이브러리는 미리 정의된 [위치](/docs/zero-code/dotnet/configuration/#internal-logs)에 로그 파일을 기록한다. 필요하면 `OTEL_DOTNET_AUTO_LOG_DIRECTORY` 환경 변수를 변경해 기본 위치를 바꾼다.

로그를 얻은 뒤에는 불필요한 오버헤드를 피하도록 `OTEL_LOG_LEVEL` 환경 변수를 제거하거나 덜 상세한 수준으로 설정한다.

### 호스트 트레이싱 활성화

[호스트 트레이싱](https://github.com/dotnet/runtime/blob/edd23fcb1b350cb1a53fa409200da55e9c33e99e/docs/design/features/host-tracing.md#host-tracing)을 사용하면 어셈블리를 찾지 못하는 문제 같은 여러 문제를 조사하는 데 필요한 정보를 수집할 수 있다. 다음 환경 변수를 설정한다.

```shell
COREHOST_TRACE=1
COREHOST_TRACEFILE=corehost_verbose_tracing.log
```

그런 다음 애플리케이션을 재시작해 로그를 수집한다.

## 흔한 문제

### 텔레메트리가 생성되지 않는다

텔레메트리가 생성되지 않는다. OpenTelemetry .NET 자동 계측 내부 로그 [위치](/docs/zero-code/dotnet/configuration/#internal-logs)에도 로그가 없다.

.NET 프로파일러가 연결되지 못해 로그가 전혀 출력되지 않을 수 있다.

가장 흔한 원인은 계측 대상 애플리케이션에 OpenTelemetry .NET 자동 계측 어셈블리를 로드할 권한이 없는 것이다.

### 'OpenTelemetry.AutoInstrumentation.Runtime.Native' 패키지를 설치할 수 없다

프로젝트에 NuGet 패키지를 추가할 때 다음과 비슷한 오류 메시지가 나타난다.

```text
Could not install package 'OpenTelemetry.AutoInstrumentation.Runtime.Native 1.6.0'. You are trying to install this package into a project that targets '.NETFramework,Version=v4.7.2', but the package does not contain any assembly references or content files that are compatible with that framework. For more information, contact the package author.
```

NuGet 패키지는 구식 `csproj` 프로젝트를 지원하지 않는다. NuGet 패키지 대신 자동 계측을 머신에 배포하거나, 프로젝트를 SDK 스타일 `csproj`로 마이그레이션한다.

### 성능 문제

CPU 사용량이 높으면, 환경 변수를 시스템 또는 사용자 범위에 설정해 자동 계측을 전역으로 활성화하지 않았는지 확인한다.

시스템 또는 사용자 범위를 의도적으로 사용한다면, [`OTEL_DOTNET_AUTO_EXCLUDE_PROCESSES`](/docs/zero-code/dotnet/configuration/#global-settings) 환경 변수로 애플리케이션을 자동 계측에서 제외한다.

### `dotnet` CLI 도구가 크래시된다

예를 들어 `dotnet run`으로 앱을 실행할 때 아래와 비슷한 오류 메시지가 나타난다.

```text
PS C:\Users\Administrator\Desktop\OTelConsole-NET6.0> dotnet run My.Simple.Console
Unhandled exception. System.Reflection.TargetInvocationException: Exception has been thrown by the target of an invocation.
---> System.Reflection.TargetInvocationException: Exception has been thrown by the target of an invocation.
---> System.TypeInitializationException: The type initializer for 'OpenTelemetry.AutoInstrumentation.Loader.Startup' threw an exception.
---> System.Reflection.TargetInvocationException: Exception has been thrown by the target of an invocation.
---> System.IO.FileNotFoundException: Could not load file or assembly 'Microsoft.Extensions.Configuration.Abstractions, Version=7.0.0.0, Culture=neutral, PublicKeyToken=adb9793829ddae60'. The system cannot find the file specified.
```

`v0.6.0-beta.1` 이하 버전에서는 `dotnet` CLI 도구를 계측할 때 문제가 있었다.

따라서 이런 버전을 사용한다면, 터미널 세션을 계측하기 전에 `dotnet build`를 실행하거나 별도의 터미널 세션에서 호출하기를 권한다.

자세한 내용은 [#1744](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/issues/1744)를 참고한다.

### 어셈블리 버전 충돌

아래와 비슷한 오류 메시지가 나타난다.

```text
Unhandled exception. System.IO.FileNotFoundException: Could not load file or assembly 'Microsoft.Extensions.DependencyInjection.Abstractions, Version=7.0.0.0, Culture=neutral, PublicKeyToken=adb9793829ddae60'. The system cannot find the file specified.

File name: 'Microsoft.Extensions.DependencyInjection.Abstractions, Version=7.0.0.0, Culture=neutral, PublicKeyToken=adb9793829ddae60'
   at Microsoft.AspNetCore.Builder.WebApplicationBuilder..ctor(WebApplicationOptions options, Action`1 configureDefaults)
   at Microsoft.AspNetCore.Builder.WebApplication.CreateBuilder(String[] args)
   at Program.<Main>$(String[] args) in /Blog.Core/Blog.Core.Api/Program.cs:line 26
```

OpenTelemetry .NET NuGet 패키지와 그 의존성은 OpenTelemetry .NET 자동 계측과 함께 배포된다.

의존성 버전 충돌을 처리하려면, 계측 대상 애플리케이션의 프로젝트 참조가 OpenTelemetry .NET 자동 계측과 같은 버전을 사용하도록 업데이트한다.

이런 충돌을 막는 간단한 방법은 애플리케이션에 `OpenTelemetry.AutoInstrumentation` 패키지를 추가하는 것이다. 추가 방법은 [OpenTelemetry.AutoInstrumentation NuGet 패키지 사용](/docs/zero-code/dotnet/nuget-packages/)을 참고한다.

자동 어셈블리 리디렉션이 충돌을 해결하지 못하거나 비활성화해야 하는 프레임워크 종속 독립 실행형 .NET 배포에서는 [AdditionalDeps와 shared-store 우회책](#additionaldeps-and-shared-store-workaround)을 사용한다.

또는 충돌하는 패키지만 프로젝트에 추가한다. OpenTelemetry .NET 자동 계측은 다음 의존성을 사용한다.

- [OpenTelemetry.AutoInstrumentation](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/blob/v1.21.0/src/OpenTelemetry.AutoInstrumentation/OpenTelemetry.AutoInstrumentation.csproj)

버전은 다음 위치에서 확인한다.

- [Directory.Packages.props](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/blob/v1.21.0/Directory.Packages.props)
- [src/Directory.Packages.props](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/blob/v1.21.0/src/Directory.Packages.props)
- [src/OpenTelemetry.AutoInstrumentation.Assemblies/Directory.Packages.props](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/blob/v1.21.0/src/OpenTelemetry.AutoInstrumentation.Assemblies/Directory.Packages.props)

어셈블리 리디렉션은 독립 실행형 배포에서는 기본으로 활성화되고 NuGet 패키지 배포에서는 비활성화된다. 이 동작은 [`OTEL_DOTNET_AUTO_REDIRECT_ENABLED`](/docs/zero-code/dotnet/configuration/#additional-settings) 설정으로 제어할 수 있다. NuGet 패키지에서 어셈블리 로딩 실패가 발생하면 이 설정을 명시적으로 활성화하지 않았는지 확인한다.

애플리케이션이 자동 계측이 사용하는 어셈블리의 바인딩 리디렉션을 이미 포함하고 있으면 이 자동 리디렉션이 실패할 수 있다. [#2833](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/issues/2833)을 참고한다. 기존 바인딩 리디렉션이 .NET 애플리케이션의 경우 [assembly_redirection_net.h](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/blob/v1.21.0/src/OpenTelemetry.AutoInstrumentation.Native/assembly_redirection_net.h), .NET Framework 애플리케이션의 경우 [assembly_redirection_netfx.h](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/blob/v1.21.0/src/OpenTelemetry.AutoInstrumentation.Native/assembly_redirection_netfx.h)에 나열된 버전으로의 리디렉션을 막지 않는지 확인한다. .NET 10 이상의 `UnsafeAccessorTypeAttribute` 메타데이터 리디렉션을 비롯한 해석 전략의 자세한 내용은 [어셈블리 충돌 해결](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/blob/v1.21.0/docs/assembly-conflict-resolution.md)을 참고한다.

위의 자동 리디렉션이 동작하려면, .NET Framework 애플리케이션 계측에 사용하는 어셈블리(설치 디렉터리의 `netfx` 폴더에 있는 것)를 Global Assembly Cache(GAC)에도 설치해야 하는 두 가지 특정 시나리오가 있다.

1. 도메인 중립으로 로드된 어셈블리의 [**몽키 패치 계측**](https://en.wikipedia.org/wiki/Monkey_patch).
2. 앱이 `netfx` 폴더에도 있는 일부 어셈블리의 다른 버전을 함께 배포하는 경우, 강력한 이름(strong-named) 애플리케이션의 어셈블리 리디렉션.

위 시나리오 중 하나에서 문제가 있으면 PowerShell 설치 모듈의 `Install-OpenTelemetryCore` 명령을 다시 실행해 필요한 GAC 설치가 업데이트되게 한다.

자동 계측의 GAC 사용에 관한 자세한 내용은 [pjanotti의 댓글](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/issues/1906#issuecomment-1376292814)을 참고한다.

자세한 내용은 [#2269](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/issues/2269)와 [#2296](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/issues/2296)을 참고한다.

<a id="additionaldeps-and-shared-store-workaround"></a>

#### AdditionalDeps와 shared-store 우회책

독립 실행형 배포판에는 배포판에 이미 있는 의존성으로부터 의존성 매니페스트와 shared-store 디렉터리를 생성하는 스크립트가 포함되어 있다. 자동 어셈블리 리디렉션이 충돌을 해결하지 못하거나 비활성화해야 하는 프레임워크 종속 독립 실행형 .NET 애플리케이션에 이 우회책을 사용한다.

애플리케이션을 시작하기 전에 쓰기 가능한 전용 출력 디렉터리를 정하고 운영체제에 맞는 스크립트를 실행한다.

Linux와 macOS:

```sh
"$OTEL_DOTNET_AUTO_HOME/generate-additional-deps.sh" \
  --output /var/lib/otel-dotnet-auto/additional-deps
```

Windows:

```powershell
& "$env:OTEL_DOTNET_AUTO_HOME\generate-additional-deps.ps1" `
    -OutputPath "C:\ProgramData\OpenTelemetry\additional-deps"
```

스크립트가 출력한 경로를 사용해 애플리케이션에 다음 환경 변수를 설정한다.

```text
DOTNET_ADDITIONAL_DEPS=<output>/AdditionalDeps
DOTNET_SHARED_STORE=<output>/store
```

애플리케이션에서 어셈블리 리디렉션도 비활성화해야 한다면 `OTEL_DOTNET_AUTO_REDIRECT_ENABLED=false`로 설정한다.

이 우회책에는 다음 제한 사항이 있다.

- 프레임워크 종속 독립 실행형 .NET 애플리케이션에만 적용된다. .NET Framework와 self-contained 애플리케이션은 사용할 수 없으며, NuGet 패키지 배포는 애플리케이션의 NuGet 그래프를 통해 의존성을 해석한다.
- 명시적 어셈블리 로딩과 사용자 정의 `AssemblyLoadContext` 구현은 생성된 의존성 그래프를 우회할 수 있다.
- 생성된 파일은 배포판의 아키텍처, 대상 프레임워크, 의존성 버전에 따라 달라진다. 계측을 업그레이드할 때마다 깨끗한 출력 디렉터리에 다시 생성한다. 서로 다른 버전의 파일을 섞지 않는다.
- 의존성 그래프는 애플리케이션 전체에 적용된다. 활성화한 뒤에는 애플리케이션을 검증한다. 특히 같은 의존성의 다른 버전을 참조하는 경우 그렇다.

자세한 내용은 업스트림의 [AdditionalDeps와 shared-store 우회책](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/blob/v1.21.0/docs/assembly-conflict-resolution.md#additionaldeps-and-shared-store-workaround)을 참고한다.

### AdditionalDeps의 어셈블리를 찾을 수 없다

#### 증상

다음과 비슷한 오류 메시지가 나타난다.

```text
An assembly specified in the application dependencies manifest (OpenTelemetry.AutoInstrumentation.AdditionalDeps.deps.json) was not found
```

다음 문제와 관련이 있을 수 있다.

- [#1744](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/issues/1744)
- [#2181](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/issues/2181)

## 기타 문제

이 페이지에 없는 문제가 발생하면 [일반 단계](#general-steps)를 참고해 추가 진단 정보를 수집한다. 문제 해결에 도움이 될 수 있다.
