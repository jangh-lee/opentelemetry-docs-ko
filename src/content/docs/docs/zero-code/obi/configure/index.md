---
title: OBI 구성
description: OBI를 구성하는 방법을 알아본다.
sidebar:
  label: 구성
---

[내보내기 모드](/docs/zero-code/obi/configure/export-modes/), 전역 속성, 컴포넌트 옵션을 설정해 OBI를 구성할 수 있다.

OBI가 내보내는 메트릭에 대한 정보는 [내보내는 메트릭](/docs/zero-code/obi/metrics/) 문서를 참고한다.

낮은 카디널리티의 라우트 데코레이터를 구성하려면 [라우트 데코레이터](/docs/zero-code/obi/configure/routes-decorator/) 문서를 참고한다. 최적의 결과를 얻는 데 매우 중요하다.

## 구성 버전

OBI v0.11.0 이상에서는 Config v2를 사용한다. Config v2는 독립 실행형 OBI와 OBI 컬렉터 리시버에서 동작하고, 공통 설정에 OpenTelemetry 선언적 구성 구조를 사용하며, OBI 전용 설정은 `extensions.obi` 아래에 둔다.

Config v2와 생성된 스키마는 안정 상태다. Config v1은 계속 지원하지만 버그 수정이나 새 기능은 제공하지 않는다.

- 새 구성을 작성하려면
  [Config v2 레퍼런스](/docs/zero-code/obi/configure/config-v2/)부터 시작한다.
- 기존 Config v1 파일을 변환하려면
  [Config v1에서 v2로 마이그레이션 가이드](/docs/zero-code/obi/configure/migrate-to-config-v2/)를
  따른다.

별도 언급이 없으면 이 섹션의 다른 페이지는 Config v1을 설명한다. 각 페이지에는 해당하는 Config v2 안내 링크가 있다.
