---
title: .NET 제로 코드 계측
description: .NET 애플리케이션과 서비스에서 트레이스와 메트릭을 보낸다.
sidebar:
  label: .NET
---

OpenTelemetry .NET 자동 계측을 사용하면 소스 코드를 수정하지 않고 .NET 애플리케이션과 서비스의 트레이스와 메트릭을 옵저버빌리티 백엔드로 보낼 수 있다.

서비스나 애플리케이션 코드를 계측하는 방법은 [수동 계측](/docs/languages/dotnet/instrumentation/)을 읽는다.

## 호환성

OpenTelemetry .NET 자동 계측은 [.NET](https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core)이 공식 지원하는 모든 운영체제와 버전에서 동작해야 한다.

[.NET Framework](https://dotnet.microsoft.com/download/dotnet-framework)의 최소 지원 버전은 `4.6.2`다.

지원하는 프로세서 아키텍처는 다음과 같다.

- x86
- AMD64 (x86-64)
- ARM64 ([Experimental](/docs/specs/otel/versioning-and-stability/))

:::note
ARM64 빌드는 CentOS 기반 이미지를 지원하지 않는다.
:::

CI 테스트는 다음 운영체제에서 실행된다.

- [Alpine x64](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/blob/v1.21.0/docker/alpine.dockerfile)
- [Alpine ARM64](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/blob/v1.21.0/docker/alpine.dockerfile)
- [Debian x64](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/blob/v1.21.0/docker/debian.dockerfile)
- [Debian ARM64](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/blob/v1.21.0/docker/debian-arm64.dockerfile)
- [CentOS Stream 9 x64](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/blob/v1.21.0/docker/centos-stream9.dockerfile)
- [macOS Sequoia 15 ARM64](https://github.com/actions/runner-images/blob/main/images/macos/macos-15-Readme.md)
- [Microsoft Windows Server 2022 x64](https://github.com/actions/runner-images/blob/main/images/windows/Windows2022-Readme.md)
- [Microsoft Windows Server 2025 x64](https://github.com/actions/runner-images/blob/main/images/windows/Windows2025-Readme.md)
- [Ubuntu 22.04 LTS x64](https://github.com/actions/runner-images/blob/main/images/ubuntu/Ubuntu2204-Readme.md)
- [Ubuntu 22.04 LTS ARM64](https://github.com/actions/partner-runner-images/blob/main/images/arm-ubuntu-22-image.md)

<a id="setup"></a>

## 준비

.NET 애플리케이션을 자동으로 계측하려면 운영체제에 맞는 설치 스크립트를 내려받아 실행한다.

### Linux와 macOS

`.sh` 스크립트를 내려받아 검증한 뒤 실행한다.

:::note
macOS에서는 [`coreutils`](https://formulae.brew.sh/formula/coreutils)가 필요하다.

스크립트는 자기 코드의 신뢰성을 스스로 보장할 수 없으므로, 내려받은 설치 프로그램은 실행하기 전에 검증해야 한다. 기본적으로 설치 프로그램은 [GitHub CLI](https://cli.github.com/)도 요구하며, 내려받은 ZIP 아카이브의 불변 릴리스와 아티팩트 증명(attestation)을 모두 검증한다. 아카이브 검증을 명시적으로 생략하려면 `SKIP_RELEASE_VERIFICATION=true`로 설정한다. 검증 생략은 권장하지 않는다.
:::

```shell
# 설치 프로그램을 비공개 디렉터리에 내려받는다
version="v1.21.0"
repository="open-telemetry/opentelemetry-dotnet-instrumentation"
release_workflow="$repository/.github/workflows/release.yml"
download_dir="$(mktemp -d "${TMPDIR:-/tmp}/otel-dotnet-auto-installer.XXXXXX")"
installer="$download_dir/otel-dotnet-auto-install.sh"
trap 'rm -rf "$download_dir"' 0

# 내려받기, 검증, 설치 프로그램 실행을 하나의 조건 체인으로 묶어
# 내려받기나 검증이 실패하면 설치 프로그램이 실행되지 않게 한다
curl -sSfL "https://github.com/$repository/releases/download/$version/otel-dotnet-auto-install.sh" -o "$installer" &&
  gh release verify-asset "$version" "$installer" --repo "$repository" &&
  gh attestation verify "$installer" \
    --repo "$repository" \
    --signer-workflow "$release_workflow" \
    --source-ref "refs/tags/$version" &&
  VERSION="$version" sh "$installer"

# 계측 스크립트에 실행 권한을 준다
chmod +x $HOME/.otel-dotnet-auto/instrument.sh

# 현재 셸 세션의 계측을 설정한다
. $HOME/.otel-dotnet-auto/instrument.sh

# 계측을 적용해 애플리케이션을 실행한다
OTEL_SERVICE_NAME=myapp OTEL_RESOURCE_ATTRIBUTES=deployment.environment.name=staging,service.version=1.0.0 ./MyNetApp
```

에어갭 환경에서는 아카이브를 옮기기 전에 검증하고, 설치 프로그램의 온라인 검증은 명시적으로 생략한다. 아카이브는 다음처럼 직접 지정할 수 있다.

```shell
SKIP_RELEASE_VERIFICATION=true LOCAL_PATH=<PATH_TO_ARCHIVE> sh ./otel-dotnet-auto-install.sh
```

또는 파일이 있는 폴더를 지정하면 설치 스크립트가 알맞은 파일을 결정한다.

```shell
SKIP_RELEASE_VERIFICATION=true DOWNLOAD_DIR=<PATH_TO_FOLDER_WITH_FILES> sh ./otel-dotnet-auto-install.sh
```

:::note[중요]
macOS에 [Homebrew](https://brew.sh/)가 설치되어 있으면 다음을 실행해 `coreutils`를 설치할 수 있다.

```shell
brew install coreutils
```
:::

### Windows (PowerShell)

Windows에서는 PowerShell 모듈을 관리자 권한으로 사용한다.

:::note[요구 사항]
Windows [PowerShell Desktop](https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_windows_powershell_5.1#powershell-editions)(v5.1)이 필요하다. PowerShell Core(v6.0 이상)를 포함한 다른 [버전](https://learn.microsoft.com/previous-versions/powershell/scripting/overview)은 현재 지원하지 않는다.

모듈은 자기 코드의 신뢰성을 스스로 보장할 수 없으므로, 내려받은 모듈은 가져오기(import) 전에 검증해야 한다. 기본적으로 설치에는 [GitHub CLI](https://cli.github.com/)가 필요하며, 불변 릴리스와 아티팩트 증명을 모두 검증한다. 명시적으로 생략하려면 `$skip_release_verification`을 `$true`로 설정한다. 이렇게 하면 Windows 아카이브용 `Install-OpenTelemetryCore`에도 `-SkipReleaseVerification`이 전달된다. 검증 생략은 권장하지 않는다.
:::

```powershell
# PowerShell 5.1이 필요하다
#Requires -PSEdition Desktop

$version = "v1.21.0"
$repository = "open-telemetry/opentelemetry-dotnet-instrumentation"
$release_workflow = "$repository/.github/workflows/release.yml"
$skip_release_verification = $false

# Program Files 접근 제어로 보호되는 고유한 디렉터리를 사용한다.
$program_files = [System.Environment]::GetFolderPath([System.Environment+SpecialFolder]::ProgramFiles)
$download_dir = Join-Path $program_files "OpenTelemetry .NET AutoInstrumentation Download $([System.Guid]::NewGuid().ToString("N"))"
$download_path = Join-Path $download_dir "OpenTelemetry.DotNet.Auto.psm1"
$module_url = "https://github.com/$repository/releases/download/$version/OpenTelemetry.DotNet.Auto.psm1"

New-Item -ItemType Directory -Path $download_dir -ErrorAction Stop | Out-Null

try {
    Invoke-WebRequest -Uri $module_url -OutFile $download_path -UseBasicParsing

    if ($skip_release_verification) {
        Write-Warning "Release verification is skipped. Downloaded PowerShell code and binaries will not be verified."
    }
    else {
        $github_cli = Get-Command gh.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
        if (-not $github_cli) {
            throw "The GitHub CLI ('gh') is required. Install it from https://cli.github.com/ or explicitly set `$skip_release_verification to `$true."
        }

        & $github_cli.Source release verify-asset $version $download_path --repo $repository
        if ($LASTEXITCODE -ne 0) {
            throw "GitHub release verification failed for the PowerShell module."
        }

        & $github_cli.Source attestation verify $download_path `
            --repo $repository `
            --signer-workflow $release_workflow `
            --source-ref "refs/tags/$version"
        if ($LASTEXITCODE -ne 0) {
            throw "GitHub artifact attestation verification failed for the PowerShell module."
        }
    }

    # 검증에 성공한 뒤에만 모듈을 가져온다.
    Import-Module $download_path

    # 미리 내려받은 Windows 아카이브로 설치하려면 다음을 추가한다:
    # -LocalPath "C:\Path\To\OpenTelemetry.zip"
    Install-OpenTelemetryCore -SkipReleaseVerification:$skip_release_verification -ErrorAction Stop

    # 업데이트와 제거에 쓰도록 검증한 모듈을 캐시한다.
    Copy-Item -LiteralPath $download_path -Destination (Get-OpenTelemetryInstallDirectory) -Force
}
finally {
    if (Test-Path -LiteralPath $download_dir) {
        Remove-Item -LiteralPath $download_dir -Force -Recurse
    }
}

# 현재 PowerShell 세션의 계측을 설정한다
Register-OpenTelemetryForCurrentSession -OTelServiceName "MyServiceDisplayName"

# 계측을 적용해 애플리케이션을 실행한다
.\MyNetApp.exe

# 다음 명령으로 사용법 정보를 얻을 수 있다

# 사용할 수 있는 모든 명령을 나열한다
Get-Command -Module OpenTelemetry.DotNet.Auto

# 명령의 사용법 정보를 가져온다
Get-Help Install-OpenTelemetryCore -Detailed
```

## .NET 애플리케이션을 실행하는 Windows 서비스 계측

`OpenTelemetry.DotNet.Auto.psm1` PowerShell 모듈로 Windows 서비스의 자동 계측을 설정한다.

```powershell
# 모듈을 가져온다
Import-Module "OpenTelemetry.DotNet.Auto.psm1"

# 핵심 파일을 설치한다
Install-OpenTelemetryCore

# Windows 서비스 계측을 설정한다
Register-OpenTelemetryForWindowsService -WindowsServiceName "WindowsServiceName" -OTelServiceName "MyServiceDisplayName"
```

:::caution
`Register-OpenTelemetryForWindowsService`는 서비스를 재시작한다.
:::

### Windows 서비스 구성

:::note[중요]
구성을 변경한 뒤에는 Windows 서비스를 재시작해야 한다. PowerShell에서 `Restart-Service -Name $WindowsServiceName -Force`를 실행하면 된다.
:::

.NET Framework 애플리케이션은 `App.config`의 `appSettings`로 [가장 일반적인 `OTEL_` 설정](/docs/specs/otel/configuration/sdk-environment-variables/#general-sdk-configuration)(예: `OTEL_RESOURCE_ATTRIBUTES`)을 구성할 수 있다.

대안은 Windows 레지스트리에 Windows 서비스용 환경 변수를 설정하는 것이다.

특정 Windows 서비스(이름이 `$svcName`)의 레지스트리 키는 다음 위치에 있다.

```powershell
HKLM\SYSTEM\CurrentControlSet\Services\$svcName
```

환경 변수는 `Environment`라는 `REG_MULTI_SZ`(여러 줄 레지스트리 값)에 다음 형식으로 정의한다.

```dotenv
Var1=Value1
Var2=Value2
```

## IIS에 배포한 ASP.NET 애플리케이션 계측

:::note
다음 안내는 .NET Framework 애플리케이션에 적용된다.
:::

`OpenTelemetry.DotNet.Auto.psm1` PowerShell 모듈로 IIS의 자동 계측을 설정한다.

```powershell
# 모듈을 가져온다
Import-Module "OpenTelemetry.DotNet.Auto.psm1"

# 핵심 파일을 설치한다
Install-OpenTelemetryCore

# IIS 계측을 설정한다
Register-OpenTelemetryForIIS
```

:::caution
`Register-OpenTelemetryForIIS`는 IIS를 재시작한다.
:::

### ASP.NET 애플리케이션 구성

:::note
다음 안내는 .NET Framework 애플리케이션에 적용된다.
:::

ASP.NET 애플리케이션은 `Web.config`의 `appSettings`로 [가장 일반적인 `OTEL_` 설정](/docs/specs/otel/configuration/sdk-environment-variables/#general-sdk-configuration)(예: `OTEL_SERVICE_NAME`)을 구성할 수 있다.

서비스 이름을 명시적으로 구성하지 않으면 자동으로 생성된다. 애플리케이션이 .NET Framework의 IIS에 호스팅되면 `SiteName\VirtualDirectoryPath`를 사용한다. 예: `MySite\MyApp`

ASP.NET Core 애플리케이션은 `Web.config` 파일의 `<aspNetCore>` 블록 안에 [`<environmentVariable>`](https://docs.microsoft.com/aspnet/core/host-and-deploy/iis/web-config#set-environment-variables) 요소를 사용해 환경 변수로 구성을 설정할 수 있다.

:::note[중요]
구성을 변경한 뒤에는 IIS를 재시작해야 한다. `iisreset.exe`를 실행하면 된다.
:::

### 고급 구성

`applicationHost.config`에 [`<environmentVariables>`](https://docs.microsoft.com/iis/configuration/system.applicationhost/applicationpools/add/environmentvariables/)를 추가해 특정 애플리케이션 풀의 환경 변수를 설정할 수 있다.

IIS에 배포한 모든 애플리케이션에 공통 환경 변수를 설정하려면 `W3SVC`와 `WAS` Windows 서비스의 환경 변수를 설정하는 것을 고려한다.

:::tip
10.0 미만의 IIS 버전에서는 별도의 사용자를 만들고 그 사용자의 환경 변수를 설정한 뒤 애플리케이션 풀 사용자로 사용하는 방법을 고려할 수 있다.
:::

## NuGet 패키지

NuGet 패키지를 사용해 [`self-contained`](https://learn.microsoft.com/en-us/dotnet/core/deploying/#publish-as-self-contained) 애플리케이션을 계측할 수 있다. 자세한 내용은 [NuGet 패키지](/docs/zero-code/dotnet/nuget-packages/)를 참고한다.

## 컨테이너 계측

도커 컨테이너 계측 예는 GitHub의 [예제](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/tree/main/examples/demo)를 참고한다.

[쿠버네티스용 OpenTelemetry Operator](/docs/platforms/kubernetes/operator/)를 사용할 수도 있다.

## 에이전트 구성

전체 구성 옵션은 [구성 및 설정](/docs/zero-code/dotnet/configuration/)을 참고한다.

## 로그와 트레이스의 상관관계

:::note
OpenTelemetry .NET 자동 계측이 제공하는 로그와 트레이스의 자동 상관관계는 현재 `Microsoft.Extensions.Logging`을 사용하는 .NET 애플리케이션에서만 동작한다. 자세한 내용은 [#2310](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/issues/2310)을 참고한다.
:::

OpenTelemetry .NET SDK는 로그를 트레이스 데이터와 자동으로 연관 짓는다. 활성 트레이스의 컨텍스트에서 로그를 내보내면 트레이스 컨텍스트 [필드](/docs/specs/otel/logs/data-model/#trace-context-fields)인 `TraceId`, `SpanId`, `TraceState`가 자동으로 채워진다.

다음은 샘플 콘솔 애플리케이션이 만든 로그다.

```json
"logRecords": [
    {
        "timeUnixNano": "1679392614538226700",
        "severityNumber": 9,
        "severityText": "Information",
        "body": {
            "stringValue": "Success! Today is: {Date:MMMM dd, yyyy}"
        },
        "flags": 1,
        "traceId": "21df288eada1ce4ace6c40f39a6d7ce1",
        "spanId": "a80119e5a05fed5a"
    }
]
```

자세한 내용은 다음을 참고한다.

- [OpenTelemetry .NET SDK](https://github.com/open-telemetry/opentelemetry-dotnet/tree/main/docs/logs/correlation)
- [OpenTelemetry 명세](/docs/specs/otel/logs/data-model/#trace-context-fields)

## 지원하는 라이브러리와 프레임워크

OpenTelemetry .NET 자동 계측은 다양한 라이브러리를 지원한다. 전체 목록은 [계측](/docs/zero-code/dotnet/instrumentations/)을 참고한다.

## 문제 해결

애플리케이션의 텔레메트리를 표준 출력에서 직접 보려면, 애플리케이션을 실행하기 전에 다음 환경 변수의 값에 `console`을 추가한다.

- `OTEL_TRACES_EXPORTER`
- `OTEL_METRICS_EXPORTER`
- `OTEL_LOGS_EXPORTER`

일반적인 문제 해결 단계와 특정 문제의 해법은 [문제 해결](/docs/zero-code/dotnet/troubleshooting/)을 참고한다.

## 다음 단계

앱이나 서비스에 자동 계측을 구성한 뒤에는 사용자 정의 텔레메트리 데이터를 수집하기 위해 [사용자 정의 트레이스와 메트릭을 보내거나](/docs/zero-code/dotnet/custom/) [수동 계측](/docs/languages/dotnet/instrumentation/)을 추가할 수 있다.

## 제거

<a id="uninstall-unix"></a>

### Linux와 macOS

Linux와 macOS에서 설치 단계는 현재 셸 세션에만 영향을 주므로 명시적으로 제거할 필요가 없다.

<a id="uninstall-windows"></a>

### Windows (PowerShell)

Windows에서는 PowerShell 모듈을 관리자 권한으로 사용한다.

:::note[버전 참고]
Windows [PowerShell Desktop](https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_windows_powershell_5.1#powershell-editions)(v5.1)이 필요하다. PowerShell Core(v6.0 이상)를 포함한 다른 [버전](https://learn.microsoft.com/previous-versions/powershell/scripting/overview)은 현재 지원하지 않는다.
:::

```powershell
# PowerShell 5.1이 필요하다
#Requires -PSEdition Desktop

# 이전에 설치한 모듈을 가져온다
Import-Module "OpenTelemetry.DotNet.Auto.psm1"

# IIS를 이전에 등록했다면 등록을 해제한다
Unregister-OpenTelemetryForIIS

# Windows 서비스를 이전에 등록했다면 등록을 해제한다
Unregister-OpenTelemetryForWindowsService -WindowsServiceName "WindowsServiceName"

# 마지막으로 OpenTelemetry 계측을 제거한다
Uninstall-OpenTelemetryCore
```
