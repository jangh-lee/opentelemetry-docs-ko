---
title: 테스트
---

데모 리포지터리에는 두 가지 엔드 투 엔드 테스트 스위트가 있으며, 둘 다 루트 디렉터리에서 `make`로 실행한다.

## 프런트엔드 테스트

프런트엔드 테스트는 [Cypress](https://www.cypress.io/)를 사용해 홈 페이지 둘러보기, 상품 페이지 열기, 결제 완료 같은 주요 웹 스토어 흐름을 실행한다. 이 테스트는 이미 실행 중인 데모를 대상으로 한다.

```shell
make run-frontend-tests
```

## 텔레메트리 테스트

텔레메트리 테스트는 컨테이너로 실행하는 [pytest](https://docs.pytest.org/) 스위트로, 각 서비스가 전달해야 하는 시그널을 실제로 전달하는지 확인한다. 이 스위트는 서비스를 직접 검사하지 않고 데모에 포함된 백엔드를 쿼리한다. 트레이스는 Jaeger, 메트릭은 Prometheus, 로그는 OpenSearch를 사용한다. 각 서비스가 생성해야 하는 시그널은 [`test/telemetry/services.py`](https://github.com/open-telemetry/opentelemetry-demo/blob/main/test/telemetry/services.py)에 선언되어 있다.

이 타깃들은 각각 데모를 시작하고, 스위트를 실행한 뒤, 데모를 다시 중지한다. 따라서 데모를 중지한 상태에서 실행한다.

```shell
make run-telemetry-tests           # all services
make run-telemetry-tests-minimal   # minimal mode only
make run-telemetry-tests-agentic   # agent, mcp, and chatbot
```

자세한 내용은 [텔레메트리 새니티 테스트](https://github.com/open-telemetry/opentelemetry-demo/tree/main/test/telemetry)를 참고한다.
