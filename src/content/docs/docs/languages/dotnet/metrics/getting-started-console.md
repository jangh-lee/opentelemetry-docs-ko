---
title: 메트릭 시작하기 - 콘솔
description: .NET 콘솔 애플리케이션에서 OpenTelemetry 메트릭을 사용하는 방법을 알아본다
sidebar:
  label: 콘솔
---

이 가이드는 콘솔 애플리케이션에서 몇 분 만에 OpenTelemetry .NET 메트릭을 시작하는 방법을 설명한다.

## 사전 요구 사항

- 컴퓨터에 설치된 [.NET SDK](https://dotnet.microsoft.com/download)

## 콘솔 애플리케이션 만들기

새 콘솔 애플리케이션을 만들고 실행한다.

```shell
dotnet new console --output getting-started
cd getting-started
dotnet run
```

다음 출력이 표시된다.

```text
Hello World!
```

## OpenTelemetry 메트릭 추가하기

OpenTelemetry Console Exporter 패키지를 설치한다.

```shell
dotnet add package OpenTelemetry.Exporter.Console
```

`Program.cs` 파일을 다음 코드로 업데이트한다.

```csharp
using System;
using System.Diagnostics.Metrics;
using OpenTelemetry;
using OpenTelemetry.Metrics;

// Define a meter
private static readonly Meter MyMeter = new("MyCompany.MyProduct.MyLibrary", "1.0");

// 카운터 측정 도구 생성
private static readonly Counter<long> MyFruitCounter = MyMeter.CreateCounter<long>("MyFruitCounter", "fruit", "Counts fruit by name and color");

// OpenTelemetry MeterProvider 구성
var meterProvider = Sdk.CreateMeterProviderBuilder()
    .AddMeter("MyCompany.MyProduct.MyLibrary")
    .AddConsoleExporter()
    .Build();

// 측정값 몇 개 기록
MyFruitCounter.Add(1, new("name", "apple"), new("color", "red"));
MyFruitCounter.Add(2, new("name", "lemon"), new("color", "yellow"));
MyFruitCounter.Add(1, new("name", "lemon"), new("color", "yellow"));
MyFruitCounter.Add(2, new("name", "apple"), new("color", "green"));
MyFruitCounter.Add(5, new("name", "apple"), new("color", "red"));
MyFruitCounter.Add(4, new("name", "lemon"), new("color", "yellow"));

Console.WriteLine("Press any key to exit");
Console.ReadKey();

// 애플리케이션이 종료되기 전에 미터 프로바이더를 해제한다.
// 남은 메트릭을 플러시하고 메트릭 파이프라인을 종료한다.
meterProvider.Dispose();
```

애플리케이션을 다시 실행하면(`dotnet run` 사용) 콘솔에 아래와 비슷한 메트릭 출력이 표시된다(메트릭은 프로그램이 끝날 때 나타난다).

```text
Export MyFruitCounter, Meter: MyCompany.MyProduct.MyLibrary/1.0
(2021-09-23T22:00:08.4399776Z, 2021-09-23T22:00:08.4510115Z) color:red name:apple LongSum
Value: 6
(2021-09-23T22:00:08.4399776Z, 2021-09-23T22:00:08.4510115Z) color:yellow name:lemon LongSum
Value: 7
(2021-09-23T22:00:08.4399776Z, 2021-09-23T22:00:08.4510115Z) color:green name:apple LongSum
Value: 2
```

축하한다! 이제 OpenTelemetry로 메트릭을 수집하고 있다.

## 동작 방식

### 미터

이 프로그램은 "MyCompany.MyProduct.MyLibrary"라는 이름의 [Meter](/docs/specs/otel/metrics/api/#meter) 인스턴스를 만든다. Meter는 메트릭 측정 도구를 만드는 진입점이다.

```csharp
private static readonly Meter MyMeter = new("MyCompany.MyProduct.MyLibrary", "1.0");
```

### Counter 측정 도구

그런 다음 Meter에서 [Counter](/docs/specs/otel/metrics/api/#counter) 측정 도구를 만든다. Counter는 감소하지 않는 값을 측정하는 데 사용한다.

```csharp
private static readonly Counter<long> MyFruitCounter = MyMeter.CreateCounter<long>("MyFruitCounter");
```

### 측정값 기록

카운터는 서로 다른 속성 조합으로 여러 메트릭 측정값을 보고하는 데 사용한다.

```csharp
MyFruitCounter.Add(1, new("name", "apple"), new("color", "red"));
```

### MeterProvider 구성

OpenTelemetry MeterProvider는 다음과 같이 구성된다.

1. 지정한 Meter의 측정 도구를 구독한다
2. 메트릭을 콘솔에 내보낸다

```csharp
var meterProvider = Sdk.CreateMeterProviderBuilder()
    .AddMeter("MyCompany.MyProduct.MyLibrary")
    .AddConsoleExporter()
    .Build();
```

MeterProvider는 기본 카디널리티 한도(속성 조합 2000개)를 적용해 측정값을 메모리에서 집계한다.

## 카디널리티가 높은 메트릭 처리하기

기본 한도인 2000보다 카디널리티가 높은 메트릭을 수집해야 한다면 카디널리티 한도를 사용자 정의할 수 있다.

```csharp
var meterProvider = Sdk.CreateMeterProviderBuilder()
    .AddMeter("MyCompany.MyProduct.MyLibrary")
    .AddView(instrumentName: "MyFruitCounter", new MetricStreamConfiguration { CardinalityLimit = 10 })
    .AddConsoleExporter()
    .Build();
```

## 메트릭 파이프라인

OpenTelemetry .NET의 메트릭 파이프라인은 다음 흐름을 따른다.

1. 측정 도구가 측정값을 기록한다
2. MeterProvider가 측정값을 받아 집계한다
3. MetricReader가 집계된 메트릭을 읽는다
4. 익스포터가 메트릭을 백엔드로 내보낸다

## OpenTelemetry .NET에 관한 특별 참고 사항

OpenTelemetry .NET의 메트릭은 [메트릭 API](/docs/specs/otel/metrics/api/) 대부분을 .NET 런타임 자체가 구현하는 다소 독특한 구현이다. 크게 보면 `System.Diagnostics.DiagnosticSource` 패키지에 의존하기만 해도 애플리케이션을 계측할 수 있다는 뜻이다.

## 더 알아보기

- [프로메테우스와 Grafana로 시작하기](/docs/languages/dotnet/metrics/getting-started-prometheus-grafana/)
- [측정 도구 더 알아보기](/docs/languages/dotnet/metrics/instruments/)
- [이그젬플러 사용하기](/docs/languages/dotnet/metrics/exemplars/)
