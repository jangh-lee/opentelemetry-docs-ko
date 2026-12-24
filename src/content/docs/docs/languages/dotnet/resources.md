---
title: OpenTelemetry .NET의 리소스
description: 리소스와 OpenTelemetry .NET에서의 사용법을 알아본다
sidebar:
  label: 리소스
---

[리소스](/docs/concepts/resources/)는 텔레메트리를 생성하는 엔티티를 리소스 속성으로 나타낸다. 예를 들어 쿠버네티스의 컨테이너에서 실행되며 텔레메트리를 생성하는 프로세스에는 프로세스 이름, 파드 이름, 네임스페이스, 그리고 디플로이먼트(Deployment) 이름이 있을 수 있다. 이 네 속성은 모두 리소스에 포함할 수 있다.

옵저버빌리티 백엔드에서 리소스 정보를 사용하면 흥미로운 동작을 더 잘 조사할 수 있다. 예를 들어 트레이스나 메트릭 데이터가 시스템의 지연을 나타내면 특정 컨테이너, 파드, 쿠버네티스 디플로이먼트로 범위를 좁힐 수 있다.

## 리소스란?

OpenTelemetry에서 리소스는 텔레메트리를 생성하는 엔티티의 변경 불가능한 표현이다. 예를 들어 리소스는 쿠버네티스 컨테이너, Linux나 Windows 프로세스, 또는 프로세스 안에서 실행되는 애플리케이션을 나타낼 수 있다.

리소스는 OpenTelemetry의 기본 개념으로, 텔레메트리 데이터의 출처를 설명하는 데 사용한다. 이 정보는 텔레메트리 데이터를 디버깅하고 분석하는 데 유용하다.

## 리소스 속성

리소스 속성은 리소스에 관한 메타데이터를 제공하는 키-값 쌍이다. OpenTelemetry는 리소스 속성에 대한 [시맨틱 컨벤션](/docs/specs/semconv/resource/)을 정의하며, 해당하는 경우 이를 사용해야 한다.

흔한 리소스 속성은 다음과 같다.

- `service.name`: 텔레메트리를 생성하는 서비스의 이름
- `service.version`: 서비스의 버전
- `service.namespace`: 서비스의 네임스페이스
- `service.instance.id`: 서비스 인스턴스의 고유 식별자
- `host.name`: 호스트 이름
- `deployment.environment`: 배포 환경(예: production,
  staging)

## 준비

[시작하기](/docs/languages/dotnet/getting-started/)의 안내를 따라 콘솔로 데이터를 내보내는 .NET 앱을 실행해 둔다.

<a id="adding-resources-with-environment-variables"></a>

## 환경 변수로 리소스 추가하기

`OTEL_RESOURCE_ATTRIBUTES` 환경 변수를 사용해 애플리케이션에 리소스를 주입할 수 있다. .NET SDK는 이 리소스를 자동으로 감지한다.

다음 예시는 `uname` 같은 unix 프로그램을 실행해 리소스 데이터를 생성하고, 환경 변수로 [Service](/docs/specs/semconv/resource/#service), [Host](/docs/specs/semconv/resource/host/), [OS](/docs/specs/semconv/resource/os/) 리소스 속성을 추가한다.

```console
$ env OTEL_RESOURCE_ATTRIBUTES="service.name=resource-tutorial-dotnet,service.namespace=tutorial,service.version=1.0,service.instance.id=`uuidgen`,host.name=`HOSTNAME`,host.type=`uname -m`,os.name=`uname -s`,os.version=`uname -r`" dotnet run

Activity.TraceId:          d1cbb7787440cc95b325835cb2ff8018
Activity.SpanId:           2ca007300fcb3068
Activity.TraceFlags:           Recorded
Activity.ActivitySourceName: tutorial-dotnet
Activity.DisplayName: SayHello
Activity.Kind:        Internal
Activity.StartTime:   2022-10-02T13:31:12.0175090Z
Activity.Duration:    00:00:00.0003920
Activity.Tags:
    foo: 1
    bar: Hello, World!
    baz: [1,2,3]
Resource associated with Activity:
    service.name: resource-tutorial-dotnet
    service.namespace: tutorial
    service.version: 1.0
    service.instance.id: 93B14BAD-813D-48EE-9FB1-2ADFD07C5E78
    host.name: myhost
    host.type: arm64
    os.name: Darwin
    os.version: 21.6.0
```

## 코드에서 리소스 추가하기

`ResourceBuilder`에 연결해 코드에서 사용자 정의 리소스를 추가할 수도 있다.

다음 예시는 [시작하기](/docs/languages/dotnet/getting-started/) 샘플을 바탕으로 코드에서 `environment.name`과 `team.name` 두 사용자 정의 리소스를 추가한다.

```csharp
using System.Diagnostics;
using System.Collections.Generic;

using OpenTelemetry;
using OpenTelemetry.Trace;
using OpenTelemetry.Resources;

var serviceName = "resource-tutorial-dotnet";
var serviceVersion = "1.0";

var resourceBuilder =
    ResourceBuilder
        .CreateDefault()
        .AddService(serviceName: serviceName, serviceVersion: serviceVersion)
        .AddAttributes(new Dictionary<string, object>
        {
            ["environment.name"] = "production",
            ["team.name"] = "backend"
        });

var sourceName = "tutorial-dotnet";

using var tracerProvider = Sdk.CreateTracerProviderBuilder()
    .AddSource(sourceName)
    .SetResourceBuilder(resourceBuilder)
    .AddConsoleExporter()
    .Build();

var MyActivitySource = new ActivitySource(sourceName);

using var activity = MyActivitySource.StartActivity("SayHello");
activity?.SetTag("foo", 1);
activity?.SetTag("bar", "Hello, World!");
activity?.SetTag("baz", new int[] { 1, 2, 3 });
```

이 예시에서는 `service.name`과 `service.version` 값도 코드에서 설정한다. 또한 `service.instance.id`에는 기본값이 지정된다.

[환경 변수로 리소스 추가하기](#adding-resources-with-environment-variables)와 같은 명령을 실행하되 이번에는 `service.name` `service.version`, `service.instance.id`를 빼면, 리소스 목록에서 `environment.name`과 `team.name` 리소스를 볼 수 있다.

```console
$ env OTEL_RESOURCE_ATTRIBUTES="service.namespace=tutorial,host.name=`HOSTNAME`,host.type=`uname -m`,os.name=`uname -s`,os.version=`uname -r`" dotnet run

Activity.TraceId:          d1cbb7787440cc95b325835cb2ff8018
Activity.SpanId:           2ca007300fcb3068
Activity.TraceFlags:           Recorded
Activity.ActivitySourceName: tutorial-dotnet
Activity.DisplayName: SayHello
Activity.Kind:        Internal
Activity.StartTime:   2022-10-02T13:31:12.0175090Z
Activity.Duration:    00:00:00.0003920
Activity.Tags:
    foo: 1
    bar: Hello, World!
    baz: [1,2,3]
Resource associated with Activity:
    environment.name: production
    team.name: backend
    service.name: resource-tutorial-dotnet
    service.namespace: tutorial
    service.version: 1.0
    service.instance.id: 28976A1C-BF02-43CA-BAE0-6E0564431462
    host.name: pcarter
    host.type: arm64
    os.name: Darwin
    os.version: 21.6.0
```

**참고**: 환경 변수와 코드 양쪽에서 리소스 속성을 설정하면 코드의 값이 우선한다.

## 다음 단계

구성에 추가할 수 있는 리소스 감지기가 더 있다. 예를 들어 [Cloud](/docs/specs/semconv/resource/cloud/) 환경이나 [Deployment](/docs/specs/semconv/resource/deployment-environment/)에 관한 세부 정보를 가져올 수 있다.

## 더 알아보기

OpenTelemetry의 리소스에 관한 자세한 내용은 [리소스 SDK 명세](/docs/specs/otel/resource/sdk/)를 참고한다.
