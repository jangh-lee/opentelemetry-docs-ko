---
title: 프로메테우스와 Grafana로 내보내기
description: 메트릭을 프로메테우스로 내보내고 Grafana에서 시각화하는 방법을 알아본다
sidebar:
  label: 프로메테우스로 내보내기
---

이 가이드는 OpenTelemetry 메트릭을 프로메테우스로 내보내고 Grafana에서 시각화하는 방법을 설명한다.

## 사전 요구 사항

- 컴퓨터에 설치된 [.NET SDK](https://dotnet.microsoft.com/download)
- 내려받은 [프로메테우스](https://prometheus.io/download/)(설치 방법은
  아래에서 다룬다)
- 내려받은 [Grafana](https://grafana.com/docs/grafana/latest/installation/)
  (설치 방법은 아래에서 다룬다)

## OTLP로 내보내는 .NET 애플리케이션 만들기

먼저 [콘솔로 시작하기](/docs/languages/dotnet/metrics/getting-started-console/) 가이드를 따라 메트릭 수집의 기본을 익힌다.

새 콘솔 애플리케이션을 만든다.

```shell
dotnet new console --output getting-started-prometheus-grafana
cd getting-started-prometheus-grafana
```

OpenTelemetry OTLP Exporter 패키지를 설치한다.

```shell
dotnet add package OpenTelemetry.Exporter.OpenTelemetryProtocol
```

`Program.cs` 파일을 다음 코드로 업데이트한다.

```csharp
using System;
using System.Diagnostics.Metrics;
using System.Threading;
using OpenTelemetry;
using OpenTelemetry.Exporter;
using OpenTelemetry.Metrics;

// Define a meter
var myMeter = new Meter("MyCompany.MyProduct.MyLibrary", "1.0");

// 카운터 측정 도구 생성
var myFruitCounter = myMeter.CreateCounter<long>("MyFruitCounter");

// OTLP 내보내기를 포함해 OpenTelemetry MeterProvider를 구성한다
var meterProvider = Sdk.CreateMeterProviderBuilder()
    .AddMeter("MyCompany.MyProduct.MyLibrary")
    .AddOtlpExporter((exporterOptions, metricReaderOptions) =>
    {
        exporterOptions.Endpoint = new Uri("http://localhost:9090/api/v1/otlp/v1/metrics");
        exporterOptions.Protocol = OtlpExportProtocol.HttpProtobuf;
        metricReaderOptions.PeriodicExportingMetricReaderOptions.ExportIntervalMilliseconds = 1000;
    })
    .Build();

Console.WriteLine("Press any key to exit");

// 사용자가 키를 누를 때까지 메트릭을 계속 생성한다
while (!Console.KeyAvailable)
{
    myFruitCounter.Add(1, new("name", "apple"), new("color", "red"));
    myFruitCounter.Add(2, new("name", "lemon"), new("color", "yellow"));
    myFruitCounter.Add(1, new("name", "lemon"), new("color", "yellow"));
    myFruitCounter.Add(2, new("name", "apple"), new("color", "green"));
    myFruitCounter.Add(5, new("name", "apple"), new("color", "red"));
    myFruitCounter.Add(4, new("name", "lemon"), new("color", "yellow"));

    Thread.Sleep(300);
}

// 애플리케이션이 종료되기 전에 미터 프로바이더를 해제한다.
// 남은 메트릭을 플러시하고 메트릭 파이프라인을 종료한다.
meterProvider.Dispose();
```

이 애플리케이션을 실행하면 `http://localhost:9090/api/v1/otlp/v1/metrics`의 프로메테우스로 메트릭을 내보내려고 시도한다. 아직 프로메테우스를 설정하지 않았으므로 처음에는 실패한다. 설정은 다음 단계에서 한다.

## 프로메테우스 설정하기

프로메테우스는 메트릭을 스크레이프하고 저장할 수 있는 오픈 소스 모니터링 및 알림 시스템이다.

### 프로메테우스 설치 및 실행

1. [공식 사이트](https://prometheus.io/download/)에서 프로메테우스를 내려받는다
2. 컴퓨터의 원하는 위치에 압축을 푼다
3. OTLP 리시버를 활성화해 프로메테우스를 실행한다.

```shell
./prometheus --web.enable-otlp-receiver
```

:::note
`--web.enable-otlp-receiver` 플래그를 지정하면 프로메테우스가 OpenTelemetry 프로토콜(OTLP)로 메트릭을 받을 수 있다.
:::

### 프로메테우스에서 메트릭 보기

1. .NET 애플리케이션을 실행한다(이제 프로메테우스로 메트릭이 정상적으로
   내보내진다)
2. 웹 브라우저를 열고
   [http://localhost:9090/graph](http://localhost:9090/graph)로 이동한다
3. 표현식 입력창에 `MyFruitCounter_total`을 입력하고 Execute를 클릭한다

과일 이름과 색상 조합마다 카운터 값이 증가하는 그래프가 표시된다.

## Grafana 설정하기

Grafana는 기본 프로메테우스 UI보다 강력한 시각화 기능을 제공한다.

### Grafana 설치 및 실행

1. [공식 안내](https://grafana.com/docs/grafana/latest/installation/)에 따라
   Grafana를 설치한다
2. Grafana 서버를 시작한다(명령은 운영체제마다 다르다)
3. 브라우저에서 [http://localhost:3000](http://localhost:3000)으로 이동한다
4. 기본 자격 증명(사용자 이름: `admin`, 비밀번호: `admin`)으로 로그인하고
   메시지가 나타나면 새 비밀번호를 설정한다

### 프로메테우스를 데이터 소스로 구성하기

1. Grafana 왼쪽 사이드바의 Configuration(톱니바퀴) 아이콘에 마우스를 올리고
   "Data sources"를 클릭한다
2. "Add data source"를 클릭한다
3. "Prometheus"를 선택한다
4. URL을 `http://localhost:9090`으로 설정한다
5. 아래쪽의 "Save & Test"를 클릭한다

### 대시보드 만들기

1. 왼쪽 사이드바의 "+" 아이콘을 클릭하고 "Dashboard"를 선택한다
2. "Add new panel"을 클릭한다
3. 쿼리 편집기에 `rate(MyFruitCounter_total[5m])` 같은 PromQL 쿼리를 입력해
   지난 5분간의 초당 증가율을
   확인한다
4. "Apply"를 클릭해 패널을 대시보드에 추가한다
5. 오른쪽 위의 저장 아이콘을 클릭해 대시보드를 저장한다

## 메트릭 흐름 이해하기

```mermaid
flowchart LR
    App[.NET App] --> Exporter[OTLP Exporter]
    Exporter --> Prometheus[Prometheus Server]
    Prometheus --> Grafana[Grafana Dashboard]
```

1. .NET 애플리케이션이 OpenTelemetry 측정 도구로 메트릭을 수집한다
2. OTLP Exporter가 OTLP 프로토콜로 이 메트릭을 프로메테우스에 보낸다
3. 프로메테우스가 시계열 데이터베이스에 메트릭을 저장한다
4. Grafana가 프로메테우스를 쿼리해 대시보드에 메트릭을 시각화한다

## 더 알아보기

- [프로메테우스 문서](https://prometheus.io/docs/introduction/overview/)
- [Grafana 문서](https://grafana.com/docs/grafana/latest/)
- [PromQL 치트 시트](https://promlabs.com/promql-cheat-sheet/)
- [OpenTelemetry 프로토콜(OTLP) 명세](/docs/specs/otel/protocol/otlp/)
