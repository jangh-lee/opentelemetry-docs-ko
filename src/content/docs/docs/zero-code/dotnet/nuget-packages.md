---
title: OpenTelemetry.AutoInstrumentation NuGet 패키지 사용
sidebar:
  label: NuGet 패키지
---

다음 상황에서 NuGet 패키지를 사용한다.

1. 배포를 단순화한다. 예를 들어 단일 애플리케이션을 실행하는 컨테이너가 있다.
1. [`self-contained`](https://learn.microsoft.com/en-us/dotnet/core/deploying/#publish-as-self-contained) 애플리케이션의 계측을 지원한다.
1. 개발자가 NuGet 패키지로 자동 계측을 쉽게 실험할 수 있게 한다.
1. 애플리케이션이 사용하는 의존성과 자동 계측 사이의 버전 충돌을 해결한다.

## 제한 사항

NuGet 패키지는 자동 계측을 배포하는 편리한 방법이지만 모든 경우에 사용할 수는 없다. NuGet 패키지를 사용하지 않는 가장 흔한 이유는 다음과 같다.

1. 애플리케이션 프로젝트에 패키지를 추가할 수 없다. 예를 들어 패키지를 추가할 수 없는 서드파티의 애플리케이션이다.
1. 한 머신에 계측할 애플리케이션이 여러 개 설치된 경우 디스크 사용량이나 가상 머신 크기를 줄이려 한다. 이때는 머신에서 실행되는 모든 .NET 애플리케이션에 하나의 배포를 사용할 수 있다.
1. [SDK 스타일 프로젝트](https://learn.microsoft.com/en-us/nuget/resources/check-project-format#check-the-project-format)로 마이그레이션할 수 없는 레거시 애플리케이션이다.

## NuGet 패키지 사용

OpenTelemetry .NET으로 애플리케이션을 자동 계측하려면 프로젝트에 `OpenTelemetry.AutoInstrumentation` 패키지를 추가한다.

```shell
dotnet add [<PROJECT>] package OpenTelemetry.AutoInstrumentation
```

애플리케이션이 계측 가능한 패키지를 참조하지만 계측이 동작하는 데 다른 패키지가 필요하면, 빌드가 실패하고 누락된 계측 라이브러리를 추가하거나 해당 패키지의 계측을 건너뛰라는 안내가 나온다.

```shell
~packages/opentelemetry.autoinstrumentation.buildtasks/1.6.0/build/OpenTelemetry.AutoInstrumentation.BuildTasks.targets(29,5): error : OpenTelemetry.AutoInstrumentation: add a reference to the instrumentation package 'MongoDB.Driver.Core.Extensions.DiagnosticSources' version 1.4.0 or add 'MongoDB.Driver.Core' to the property 'SkippedInstrumentations' to suppress this error.
```

오류를 해결하려면 권장 계측 라이브러리를 추가하거나, 목록에 있는 패키지를 `SkippedInstrumentation` 속성에 추가해 계측을 건너뛴다. 예:

```xml
<PropertyGroup>
   <SkippedInstrumentations>MongoDB.Driver.Core;StackExchange.Redis</SkippedInstrumentations>
</PropertyGroup>
```

같은 속성을 CLI로 직접 지정할 수도 있다. 구분자 `;`는 '%3B'로 올바르게 이스케이프해야 한다는 점에 유의한다.

```powershell
dotnet build -p:SkippedInstrumentations=StackExchange.Redis%3BMongoDB.Driver.Core
```

.NET 애플리케이션과 함께 알맞은 네이티브 런타임 컴포넌트를 배포하려면, [런타임 식별자(RID)](https://learn.microsoft.com/en-us/dotnet/core/rid-catalog)를 지정해 `dotnet build`나 `dotnet publish`로 애플리케이션을 빌드한다. 이때 [_self-contained_ 또는 _framework-dependent_](https://learn.microsoft.com/en-us/dotnet/core/deploying/) 애플리케이션 중 어느 것을 배포할지 선택해야 할 수 있다. 두 유형 모두 자동 계측과 호환된다.

빌드 출력 폴더의 스크립트를 사용해 자동 계측을 활성화한 상태로 애플리케이션을 실행한다.

- Windows에서는 `instrument.cmd <application_executable>`을 사용한다
- Linux 또는 Unix에서는 `instrument.sh <application_executable>`을 사용한다

`dotnet` CLI로 애플리케이션을 실행한다면 스크립트 뒤에 `dotnet`을 추가한다.

- Windows에서는 `instrument.cmd dotnet <application>`을 사용한다
- Linux와 Unix에서는 `instrument.sh dotnet <application>`을 사용한다

스크립트는 전달받은 모든 명령줄 파라미터를 애플리케이션에 넘긴다.
