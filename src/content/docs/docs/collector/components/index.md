---
title: 컴포넌트
description: OpenTelemetry 컬렉터 컴포넌트인 리시버, 프로세서, 익스포터, 커넥터, 익스텐션
---

OpenTelemetry 컬렉터는 텔레메트리 데이터를 처리하는 컴포넌트로 구성된다. 각 컴포넌트는 데이터 파이프라인에서 특정한 역할을 맡는다.

## 컴포넌트 유형

- **[리시버](/docs/collector/components/receiver/)** - 다양한 소스와 형식의 텔레메트리 데이터를
  수집한다
- **[프로세서](/docs/collector/components/processor/)** - 텔레메트리 데이터를 변환, 필터링, 보강한다
- **[익스포터](/docs/collector/components/exporter/)** - 텔레메트리 데이터를 옵저버빌리티 백엔드로 보낸다
- **[커넥터](/docs/collector/components/connector/)** - 두 파이프라인을 연결하며 익스포터와
  리시버 역할을 모두 한다
- **[익스텐션](/docs/collector/components/extension/)** - 헬스 체크 같은 추가 기능을
  제공한다
