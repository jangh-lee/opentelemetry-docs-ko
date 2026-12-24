---
title: OBI 설정
description: OBI를 설정하고 실행하는 방법을 알아본다.
sidebar:
  label: 설정
---

OBI를 설정하고 실행하는 방법은 여러 가지이다.

- [Helm으로 Kubernetes에 OBI 설정](/docs/zero-code/obi/setup/kubernetes-helm/)
- [Kubernetes에 OBI 설정](/docs/zero-code/obi/setup/kubernetes/)
- [도커에 OBI 설정](/docs/zero-code/obi/setup/docker/)
- [OBI를 독립 실행형 프로세스로 설정](/docs/zero-code/obi/setup/standalone/)

구성 옵션과 데이터 내보내기 모드는 [OBI 구성](/docs/zero-code/obi/configure/) 문서를 참고한다.

:::note
OBI로 트레이스를 생성하려면 [라우트 데코레이터](/docs/zero-code/obi/configure/routes-decorator/) 구성에 관한 문서 섹션을 반드시 읽는다. OBI는 코드를 수정하지 않고 애플리케이션을 자동 계측하므로, 자동으로 할당되는 서비스 이름과 URL이 예상과 다를 수 있다.
:::
