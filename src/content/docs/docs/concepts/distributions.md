---
title: 배포판
description: 배포판(distribution)은 포크와 혼동해서는 안 되며, OpenTelemetry 컴포넌트를 맞춤 구성한 버전이다.
---

OpenTelemetry 프로젝트는 여러 [시그널](/docs/concepts/signals/)을 지원하는 여러 [컴포넌트](/docs/concepts/components/)로 구성된다. OpenTelemetry의 참조 구현은 다음과 같이 제공된다.

- [언어별 계측 라이브러리](/docs/concepts/instrumentation/)
- [컬렉터 바이너리](/docs/concepts/components/#collector)

어떤 참조 구현이든 배포판으로 맞춤 구성할 수 있다.

## 배포판이란?

배포판은 OpenTelemetry 컴포넌트를 맞춤 구성한 버전이다. 배포판은 업스트림 OpenTelemetry 리포지터리를 일부 사용자 정의 사항과 함께 감싼 것이다. 배포판을 포크와 혼동해서는 안 된다.

배포판의 사용자 정의 사항에는 다음이 포함될 수 있다.

- 사용을 쉽게 하거나 특정 백엔드 또는 벤더용으로 맞추는 스크립트
- 백엔드, 벤더, 최종 사용자에게 필요한 기본 설정 변경
- 벤더나 최종 사용자에게 특화된 추가 패키징 옵션
- OpenTelemetry가 제공하는 것 이상의 테스트, 성능, 보안 커버리지
- OpenTelemetry가 제공하는 것 이상의 추가 기능
- OpenTelemetry가 제공하는 것보다 적은 기능

배포판은 크게 다음 범주로 나뉜다.

- **"Pure":** 업스트림과 같은 기능을 제공하며 100% 호환되는 배포판이다. 사용자
  정의는 보통 사용 편의성이나 패키징을 개선한다. 이런 사용자 정의는 백엔드, 벤더,
  최종 사용자에게 특화될 수 있다.
- **"Plus":** 추가 컴포넌트로 업스트림에 기능을 더한 배포판이다. OpenTelemetry
  프로젝트에 업스트림되지 않은 계측 라이브러리나 벤더 익스포터가 그 예다.
- **"Minus":** 업스트림 기능의 일부만 제공하는 배포판이다. 계측 라이브러리나
  OpenTelemetry 컬렉터 프로젝트에 있는 리시버, 프로세서, 익스포터, 익스텐션을
  제거하는 것이 그 예다. 지원 용이성과 보안 고려 사항을 높이려고 제공할 수 있다.

## 누가 배포판을 만들 수 있는가?

누구나 배포판을 만들 수 있다. 현재 여러 [벤더](/ecosystem/vendors/)가 [배포판](/ecosystem/distributions/)을 제공한다. 또한 최종 사용자는 OpenTelemetry 프로젝트에 업스트림되지 않은 [레지스트리](/ecosystem/registry/)의 컴포넌트를 사용하려면 배포판을 만드는 것을 고려할 수 있다.

## 기여인가, 배포판인가?

자체 배포판을 만드는 방법을 읽기 전에, OpenTelemetry 컴포넌트 위에 추가하려는 내용이 모두에게 유용해서 참조 구현에 포함해야 하는 것은 아닌지 스스로 물어본다.

- "사용 편의성"을 위한 스크립트를 일반화할 수 있는가?
- 기본 설정 변경이 모두에게 더 나은 선택이 될 수 있는가?
- 추가 패키징 옵션이 정말 특수한가?
- 테스트, 성능, 보안 커버리지가 참조 구현에도 적용될 수 있는가?
- 추가 기능이 표준의 일부가 될 수 있는지 커뮤니티에 확인했는가?

## 자체 배포판 만들기

### 컬렉터

자체 배포판을 만드는 방법은 다음 블로그 게시물에 안내되어 있다. ["Building your own OpenTelemetry Collector distribution"](https://medium.com/p/42337e994b63)

자체 배포판을 만든다면 [OpenTelemetry Collector Builder](https://github.com/open-telemetry/opentelemetry-collector/tree/main/cmd/builder)가 좋은 출발점이 될 수 있다.

### 언어별 계측 라이브러리

계측 라이브러리를 맞춤 구성하는 언어별 확장 메커니즘이 있다.

- [Java 에이전트](/docs/zero-code/java/agent/extensions/)

## 지침 준수

배포판에 로고와 이름 같은 OpenTelemetry 프로젝트 자산을 사용할 때는 [기여 조직을 위한 OpenTelemetry 마케팅
지침](https://github.com/open-telemetry/community/blob/main/marketing-guidelines.md)을 따르는지 확인한다.

OpenTelemetry 프로젝트는 현재 배포판을 인증하지 않는다. 앞으로 쿠버네티스 프로젝트와 비슷하게 배포판과 파트너를 인증할 수도 있다. 배포판을 평가할 때는 그 배포판을 사용해도 벤더 종속이 생기지 않는지 확인한다.

> 배포판에 대한 지원은 OpenTelemetry 작성자가 아니라 배포판 작성자가 제공한다.
