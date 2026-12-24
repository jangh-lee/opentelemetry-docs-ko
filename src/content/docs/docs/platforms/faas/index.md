---
title: Functions as a Service
description: OpenTelemetry는 여러 클라우드 벤더가 제공하는 Function-as-a-Service를 모니터링하는 다양한 방법을 지원한다
sidebar:
  label: FaaS
---

Functions as a Service(FaaS)는 [클라우드 네이티브 앱](https://glossary.cncf.io/cloud-native-apps/)을 위한 중요한 서버리스 컴퓨팅 플랫폼이다. 하지만 플랫폼마다 특성이 있어, 이런 애플리케이션의 모니터링 지침과 요구 사항은 보통 Kubernetes나 가상 머신에서 실행하는 애플리케이션과 조금 다르다.

FaaS 문서가 처음 다루는 벤더 범위는 Microsoft Azure, Google Cloud Platform(GCP), Amazon Web Services(AWS)다. AWS의 함수는 Lambda라고도 한다.

## 커뮤니티 자산

OpenTelemetry 커뮤니티는 현재 애플리케이션을 자동 계측할 수 있는 사전 빌드 Lambda 레이어와, 애플리케이션을 수동 또는 자동으로 계측할 때 사용할 수 있는 독립 실행형 컬렉터(Collector) Lambda 레이어를 제공한다.

릴리스 상태는 [OpenTelemetry-Lambda 리포지터리](https://github.com/open-telemetry/opentelemetry-lambda)에서 확인할 수 있다.
