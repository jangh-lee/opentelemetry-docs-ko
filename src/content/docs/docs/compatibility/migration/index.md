---
title: 마이그레이션
description: OpenTelemetry로 마이그레이션하는 방법
---

## OpenTracing과 OpenCensus

OpenTelemetry는 OpenTracing과 OpenCensus를 합쳐 만들었다. OpenTelemetry는 처음부터 [OpenTracing과 OpenCensus 모두의 다음 주 버전](https://www.cncf.io/blog/2019/05/21/a-brief-history-of-opentelemetry-so-far/)으로 여겨졌다. 그래서 OpenTelemetry 프로젝트의 [핵심 목표](https://medium.com/opentracing/merging-opentracing-and-opencensus-f0fe9c7ca6f0) 중 하나는 두 프로젝트와의 하위 호환성과 기존 사용자를 위한 마이그레이션 방안을 제공하는 것이다.

이 프로젝트 중 하나를 사용해 왔다면 [OpenTracing](/docs/compatibility/migration/opentracing/)과 [OpenCensus](/blog/2023/sunsetting-opencensus/#how-to-migrate-to-opentelemetry) 마이그레이션 가이드를 따를 수 있다

## Jaeger 클라이언트

[Jaeger 커뮤니티](https://www.jaegertracing.io/)는 클라이언트 라이브러리를 사용 중단(deprecated)했으며 OpenTelemetry API, SDK, 계측으로 [마이그레이션](https://www.jaegertracing.io/docs/latest/migration/)할 것을 권장한다.

Jaeger 백엔드는 v1.35부터 OpenTelemetry Protocol(OTLP)로 트레이스 데이터를 받을 수 있다. OpenTelemetry SDK와 컬렉터를 Jaeger 익스포터에서 OTLP 익스포터로 마이그레이션할 수 있다.
