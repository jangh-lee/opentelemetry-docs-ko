---
title: Lambda 수동 계측
description: OpenTelemetry로 Lambda를 수동 계측한다
---

Lambda 자동 계측 문서에서 다루지 않는 언어에는 커뮤니티가 제공하는 독립 실행형 계측 레이어가 없다.

사용자는 선택한 언어의 일반 계측 안내를 따르고, 컬렉터 Lambda 레이어를 추가해 데이터를 보내야 한다.

## OTel 컬렉터 Lambda 레이어의 ARN 추가

[컬렉터 Lambda 레이어 안내](/docs/platforms/faas/lambda-collector/)를 참고해 애플리케이션에 레이어를 추가하고 컬렉터를 구성한다. 이 작업을 먼저 하는 것을 권장한다.

## OTel로 Lambda 계측

애플리케이션을 수동 계측하는 방법은 [언어별 계측 안내](/docs/languages/)를 참고한다.

## Lambda 게시

Lambda의 새 버전을 게시해 새 변경 사항과 계측을 배포한다.
