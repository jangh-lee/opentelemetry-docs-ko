---
title: 컬렉터 배포
description: OpenTelemetry 컬렉터를 배포할 때 적용할 수 있는 패턴
sidebar:
  label: 배포
---

OpenTelemetry 컬렉터는 단일 바이너리로 이루어지며 유스케이스에 따라 여러 방식으로 배포할 수 있다. 이 섹션에서는 일반적인 배포 패턴과 유스케이스, 장단점을 설명한다. 환경을 넘나들거나 백엔드가 여러 개인 시나리오에서 컬렉터를 구성하는 모범 사례도 제공한다. 배포 관련 보안 고려 사항은 [컬렉터 호스팅 모범 사례](/docs/security/hosting-best-practices/)를 참고한다.

## 추가 자료

- KubeCon NA 2021의 [OpenTelemetry 컬렉터 배포
  패턴](https://www.youtube.com/watch?v=WhRrwSHDBFs) 발표
  - 발표와 함께 제공되는 [배포 패턴](https://github.com/jpkrohling/opentelemetry-collector-deployment-patterns/)
