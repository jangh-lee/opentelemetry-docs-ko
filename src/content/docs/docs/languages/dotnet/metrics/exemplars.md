---
title: 이그젬플러 사용하기
description: OpenTelemetry .NET에서 이그젬플러로 메트릭과 트레이스를 연결하는 방법을 알아본다
sidebar:
  label: 이그젬플러
---

[이그젬플러(exemplar)](/docs/specs/otel/metrics/sdk/#exemplar)는 집계된 데이터의 예시 데이터 포인트다. 일반적인 집계에 구체적인 컨텍스트를 제공한다. 흔한 유스케이스 중 하나는 메트릭을 트레이스(및 로그)와 연관 짓는 것이다.

이 가이드는 프로메테우스, Jaeger, Grafana를 사용해 OpenTelemetry .NET의 이그젬플러로 메트릭과 트레이스를 연결하는 방법을 설명한다.

## 이그젬플러란?

이그젬플러는 집계 메트릭을 이루는 개별 측정값을 나타낸다. 이그젬플러로 다음을 할 수 있다.

- 메트릭을 측정 시점에 활성 상태였던 트레이스와 연결한다
- 집계 메트릭 안에서 이상치나 흥미로운 데이터 포인트를 찾는다
- 연관된 트레이스를 살펴보며 메트릭 변화의 원인을 더 잘 이해한다

## 이 가이드에서 사용하는 컴포넌트

- **OpenTelemetry .NET SDK**: 애플리케이션 계측
- **프로메테우스**: 이그젬플러를 지원하는 메트릭 백엔드
- **Jaeger**: 분산 트레이싱 백엔드
- **Grafana**: 메트릭과 트레이스를 조회하고 이그젬플러로 둘 사이를 오가는
  UI

## 준비

### Jaeger 설치 및 실행

1. Jaeger의
   [최신 바이너리 배포판](https://www.jaegertracing.io/download/)을
   내려받는다
2. 로컬 디렉터리에 압축을 푼다
3. `jaeger-all-in-one(.exe)` 실행 파일을 실행한다.

```shell
./jaeger-all-in-one --collector.otlp.enabled
```

### 프로메테우스 설치 및 실행

1. 프로메테우스 [최신 릴리스](https://prometheus.io/download/)를 내려받는다
2. 로컬 디렉터리에 압축을 푼다
3. 필요한 기능 플래그와 함께 프로메테우스를 실행한다.

```shell
./prometheus --enable-feature=exemplar-storage --web.enable-otlp-receiver
```

### Grafana 설치 및 구성

1. [운영체제별 안내](https://grafana.com/docs/grafana/latest/setup-grafana/installation/#supported-operating-systems)에
   따라 Grafana를 설치한다
2. Grafana 서버를 시작한다
3. 브라우저에서 [http://localhost:3000/](http://localhost:3000/)을 연다
4. 기본 자격 증명(admin/admin)으로 로그인한다
5. 데이터 소스를 구성한다.

#### Jaeger 데이터 소스

1. Configuration > Data sources로 이동한다
2. Jaeger 데이터 소스를 추가한다
3. "URL"을 `http://localhost:16686/`으로 설정한다
4. "Save & test"를 클릭한다

#### 프로메테우스 데이터 소스

1. Configuration > Data sources로 이동한다
2. Prometheus 데이터 소스를 추가한다
3. "URL"을 `http://localhost:9090`으로 설정한다
4. "Exemplars" 아래에서 "Internal link"를 활성화한다
5. "Data source"를 `Jaeger`로, "Label name"을 `trace_id`로 설정한다
6. "Save & test"를 클릭한다

## 애플리케이션 계측하기

이그젬플러를 활성화해 OpenTelemetry로 .NET 애플리케이션을 계측하는 예시는 다음과 같다.

```csharp
using System;
using System.Diagnostics;
using System.Threading;
using OpenTelemetry;
using OpenTelemetry.Metrics;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;

// 서비스 정보를 담은 리소스를 만든다
var resource = ResourceBuilder.CreateDefault()
    .AddService(serviceName: "exemplars-demo", serviceVersion: "1.0.0");

// tracer provider 생성
var tracerProvider = Sdk.CreateTracerProviderBuilder()
    .SetResourceBuilder(resource)
    .AddSource("MyCompany.MyProduct.MyLibrary")
    .AddOtlpExporter(options => options.Endpoint = new Uri("http://localhost:4317"))
    .Build();

// 이그젬플러를 지원하는 미터 프로바이더를 만든다
var meterProvider = Sdk.CreateMeterProviderBuilder()
    .SetResourceBuilder(resource)
    .AddMeter("MyCompany.MyProduct.MyLibrary")
    .SetExemplarFilter(ExemplarFilterType.TraceBased)  // Enable trace-based exemplars
    .AddOtlpExporter(options => options.Endpoint = new Uri("http://localhost:9090/api/v1/otlp"))
    .Build();

// 액티비티 소스와 미터를 만든다
var activitySource = new ActivitySource("MyCompany.MyProduct.MyLibrary");
var meter = new Meter("MyCompany.MyProduct.MyLibrary");

// 측정값을 기록할 히스토그램 측정 도구를 만든다
var histogram = meter.CreateHistogram<double>("MyHistogram", unit: "ms", description: "Example histogram");

var random = new Random();

// 샘플 데이터 생성
for (int i = 0; i < 100; i++)
{
    // 액티비티(스팬) 시작
    using (var activity = activitySource.StartActivity("ProcessData"))
    {
        // 액티비티에 속성 추가
        activity?.SetTag("iteration", i);

        // Simulate work
        var value = random.NextDouble() * 100;
        Thread.Sleep((int)value);

        // 측정값 기록 - ExemplarFilterType.TraceBased를 설정했고 활성 액티비티가
        // 있으므로 트레이스 컨텍스트를 담은 이그젬플러가 포함된다
        histogram.Record(value);
    }

    // 반복 사이에 대기
    Thread.Sleep(100);
}

Console.WriteLine("Application running and sending data. Press any key to exit.");
Console.ReadKey();

// 애플리케이션이 종료되기 전에 프로바이더를 해제한다.
// 남은 텔레메트리를 플러시하고 파이프라인을 종료한다.
meterProvider.Dispose();
tracerProvider.Dispose();
```

## Grafana에서 이그젬플러 보기

1. Grafana를 열고 Explore로 이동한다
2. 데이터 소스로 Prometheus를 선택한다
3. `MyHistogram_bucket` 메트릭을 쿼리한다
4. "Exemplars" 옵션을 켜고 쿼리를 새로 고친다

이그젬플러는 메트릭 차트에 마름모꼴 점으로 표시된다. 이그젬플러를 클릭하면 다음과 같은 세부 정보가 표시된다.

- 측정값이 기록된 시각
- 원시 값
- 트레이스 컨텍스트(trace_id)

trace_id 옆의 "Query with Jaeger"를 클릭하면 연관된 트레이스를 볼 수 있어, 그 측정값이 기록될 때 무슨 일이 있었는지 파악할 수 있다.

## OpenTelemetry .NET에서 이그젬플러가 동작하는 방식

SDK를 `SetExemplarFilter(ExemplarFilterType.TraceBased)`로 구성하면, SDK는 활성 스팬의 컨텍스트 안에서 발생한 메트릭 측정값에 트레이스 정보(트레이스 ID, 스팬 ID)를 첨부한다. 덕분에 메트릭 백엔드가 이 이그젬플러를 저장하고 해당 트레이스와 다시 연결할 수 있다.

기본적으로 모든 측정값이 이그젬플러로 저장되지는 않는다(비효율적이기 때문이다). 백엔드는 보통 샘플링 전략으로 어떤 측정값을 이그젬플러로 저장할지 결정한다.

이그젬플러에는 별도의 계측 API가 필요 없다. 일반 `System.Diagnostics.Metrics` 측정 도구 API를 계속 사용하면 된다. 이그젬플러 필터링을 활성화하고 백엔드가 지원하면 SDK와 내보내기 경로가 이그젬플러를 자동으로 첨부한다. 일반적인 API 사용법은 [메트릭 API](https://learn.microsoft.com/dotnet/api/system.diagnostics.metrics)를 참고한다.

## 이그젬플러와 뷰 기반 속성 필터링

:::note[`TagKeys`를 제한하면(또는 다른 방식으로 속성을 버리면)]
`View`로 버린 속성은 **집계된 메트릭** 스트림에서는 빠지지만, 같은 측정 도구에 대해 기록된 이그젬플러에서는 빠지지 **않는다**. 버려진 속성은 이그젬플러에 *필터링된 태그*로 보존된다.

속성을 버리는 목적이 **데이터 마스킹**(예: 민감한 데이터를 담은 속성 제거)이라면, 이그젬플러가 활성화된 상태에서는 `View`만으로는 **충분하지 않다**. 기본값인 `ExemplarFilterType.AlwaysOff`를 유지해 이그젬플러를 완전히 비활성화하거나, 사용자 정의 `ExemplarFilter` / `ExemplarReservoir`를 구성해 어떤 측정값을 샘플링할지 제어한다. 이에 대한 명세 설명은 [opentelemetry-specification#5073](https://github.com/open-telemetry/opentelemetry-specification/pull/5073)을 참고한다.
:::

## 더 알아보기

- [OpenTelemetry 이그젬플러 명세](/docs/specs/otel/metrics/sdk/#exemplar)
- [프로메테우스 이그젬플러](https://prometheus.io/docs/prometheus/latest/feature_flags/#exemplars-storage)
- [Jaeger 트레이싱](https://www.jaegertracing.io/)
- [Grafana 이그젬플러 문서](https://grafana.com/docs/grafana/latest/fundamentals/exemplars/)
