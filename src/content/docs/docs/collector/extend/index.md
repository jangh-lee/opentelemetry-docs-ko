---
title: 컬렉터 확장하기
description: 사용자 정의 컴포넌트로 OpenTelemetry 컬렉터를 확장하는 방법
sidebar:
  label: 확장
---

OpenTelemetry 컬렉터는 확장할 수 있도록 설계되었다. 핵심 컬렉터에는 다양한 리시버, 프로세서, 익스포터가 포함되어 있지만, 사용자 정의 프로토콜을 지원하거나 특정 방식으로 데이터를 처리하거나 독점 백엔드로 데이터를 보내야 할 수 있다.

이 섹션에서는 [OpenTelemetry Collector Builder(OCB)](/docs/collector/extend/ocb/)를 사용해 컬렉터를 확장하고 사용자 정의 컴포넌트를 만드는 방법을 안내한다.
