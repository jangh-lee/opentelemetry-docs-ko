---
title: 메트릭 측정 도구
description: OpenTelemetry .NET에서 제공하는 여러 메트릭 측정 도구 유형을 알아본다
sidebar:
  label: 측정 도구
---

이 가이드는 OpenTelemetry .NET에서 제공하는 여러 메트릭 측정 도구 유형과 효과적인 사용법을 설명한다.

## 메트릭 측정 도구 이해하기

OpenTelemetry는 서로 다른 종류의 데이터를 측정하는 여러 유형의 측정 도구를 제공한다.

| 측정 도구 유형 | 동작 | 일반적인 유스케이스 |
| --------------- | -------------------------------------------------- | --------------------------------- |
| Counter | 단조 증가하는 값 | 요청 수, 오류 수 |
| UpDownCounter | 증가하거나 감소할 수 있는 값 | 큐 크기, 활성 연결 수 |
| Histogram | 기록된 값의 분포 | 요청 처리 시간, 응답 크기 |
| Gauge | 특정 시점에 관측한 값 | CPU 사용량, 메모리 사용량 |

## 카운터

Counter는 시간에 따라 합산되며 절대 감소하지 않는 값을 기록한다. 요청 수, 완료된 작업 수, 오류 수처럼 증가만 하는 메트릭에 적합하다.

### 카운터 만들기

```csharp
using System.Diagnostics.Metrics;

// Create a meter
var meter = new Meter("MyCompany.MyProduct", "1.0.0");

// Create a counter
var requestCounter = meter.CreateCounter<long>("request_counter", "requests", "Counts the number of requests");
```

### 측정값 기록

```csharp
// Increment by 1
requestCounter.Add(1);

// 속성과 함께 증가
requestCounter.Add(1, new("endpoint", "/api/users"), new("method", "GET"));
```

## UpDownCounter

UpDownCounter는 증가와 감소가 모두 가능한 값을 기록하며, 특정 시점의 현재 값을 나타낸다. 큐 크기, 활성 연결 수, 리소스 풀 사용량 같은 값을 추적하는 데 유용하다.

### UpDownCounter 만들기

```csharp
// 업다운 카운터 생성
var activeConnectionsCounter = meter.CreateUpDownCounter<int>("active_connections", "connections", "Number of active connections");
```

### UpDownCounter 측정값 기록하기

```csharp
// Increment by 1
activeConnectionsCounter.Add(1);

// Decrement by 1
activeConnectionsCounter.Add(-1);

// With attributes
activeConnectionsCounter.Add(1, new("pool", "worker"), new("region", "west"));
```

## 히스토그램

Histogram은 값의 분포를 기록하며 개수, 합계, 최솟값, 최댓값, 백분위수 같은 통계를 수집한다. 처리 시간, 크기, 그 밖의 분포를 가진 값을 측정하는 데 적합하다.

### 히스토그램 만들기

```csharp
// Create a histogram
var requestDurationHistogram = meter.CreateHistogram<double>("request_duration", "ms", "Request duration in milliseconds");
```

### 히스토그램 측정값 기록하기

```csharp
// Record a duration
requestDurationHistogram.Record(213.5);

// With attributes
requestDurationHistogram.Record(42.3, new("endpoint", "/api/users"), new("method", "GET"));
```

## 관찰 가능 측정 도구

관찰 가능 측정 도구는 코드에서 측정값을 직접 기록하는 대신 메트릭을 수집할 때 필요에 따라 측정값을 수집한다. 주기적으로 샘플링하는 것이 더 나은 메트릭에 유용하다.

### 관찰 가능 카운터

```csharp
// 관찰 가능 카운터 생성
meter.CreateObservableCounter("processed_items_total", () =>
{
    // 내부 상태에서 현재 개수를 반환
    return new Measurement<long>(GetCurrentProcessedCount(), new("queue", "default"));
}, "items", "Total number of processed items");
```

### 관찰 가능 UpDownCounter

```csharp
// 관찰 가능 업다운 카운터 생성
meter.CreateObservableUpDownCounter("active_tasks", () =>
{
    // 내부 상태에서 현재 값을 반환
    return new[]
    {
        new Measurement<int>(GetHighPriorityTaskCount(), new("priority", "high")),
        new Measurement<int>(GetLowPriorityTaskCount(), new("priority", "low"))
    };
}, "tasks", "Current number of active tasks");
```

### 관찰 가능 게이지

```csharp
// 관찰 가능 게이지 생성
meter.CreateObservableGauge("cpu_usage", () =>
{
    // 현재 CPU 사용률 가져오기
    return new Measurement<double>(GetCurrentCpuUsage());
}, "%", "Current CPU usage percentage");
```

## 단위와 설명

측정 도구를 만들 때는 단위와 설명을 지정하는 것이 좋다.

```csharp
// 단위와 설명 지정
var requestSizeHistogram = meter.CreateHistogram<long>(
    name: "http.request.size",
    unit: "By",  // bytes
    description: "Size of HTTP request in bytes"
);
```

흔히 쓰는 단위는 다음과 같다.

- 시간: `ms`(밀리초), `s`(초), `min`(분)
- 바이트: `By`(바이트), `KiBy`(키비바이트), `MiBy`(메비바이트)
- 개수: 보통 단위가 없으며, `requests` 같은 특정 단위를 쓰기도 한다

## 모범 사례

1. **알맞은 측정 도구 선택** - 측정하려는 메트릭의 동작에 가장 잘 맞는
   측정 도구 유형을 고른다
2. **의미 있는 이름 사용** - 메트릭 이름은
   [시맨틱 컨벤션](/docs/specs/semconv/)을 따른다
3. **설명이 되는 속성 추가** - 속성으로 측정 대상의 서로 다른 측면을
   구분한다
4. **카디널리티에 유의** - 고유한 속성 조합이 너무 많으면 성능 문제가
   생길 수 있다
5. **측정 도구 재사용** - 측정 도구는 한 번만 만들어 애플리케이션 전체에서
   재사용한다
6. **단위와 설명 제공** - 더 나은 옵저버빌리티를 위해 항상 단위와 설명을
   지정한다

## 더 알아보기

- [OpenTelemetry 메트릭 측정 도구 명세](/docs/specs/otel/metrics/api/#instrument)
- [.NET 메트릭 API](https://learn.microsoft.com/en-us/dotnet/core/diagnostics/metrics-instrumentation)
