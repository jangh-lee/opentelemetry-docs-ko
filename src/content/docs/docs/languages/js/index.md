---
title: JavaScript
description: JavaScript(Node.js와 브라우저)로 구현한 OpenTelemetry이다.
---

OpenTelemetry JavaScript 문서에 오신 것을 환영한다. 이 절에서는 JavaScript에서 OpenTelemetry API와 SDK로 메트릭, 로그, 트레이스 같은 텔레메트리 데이터를 생성하고 수집하는 방법을 소개한다.

이 문서들은 OpenTelemetry JavaScript를 시작하고 현재 기능과 상태를 이해하는 데 도움을 주기 위한 것이다.

<a id="status-and-releases"></a>

## 상태와 릴리스

OpenTelemetry JavaScript의 주요 기능 컴포넌트별 현재 상태는 다음과 같다.

| Traces | Metrics | Logs |
| ------------------- | -------------------- | ----------------- |
| [Stable](/docs/specs/otel/versioning-and-stability/#stable) | [Stable](/docs/specs/otel/versioning-and-stability/#stable) | [Development](/docs/specs/otel/versioning-and-stability/#development) |

[최신 릴리스](https://github.com/open-telemetry/opentelemetry-js/releases/latest)를 비롯한 릴리스는 [Releases](https://github.com/open-telemetry/opentelemetry-js/releases)를 참고한다.

:::caution
브라우저용 클라이언트 계측은 **실험적**이며 대부분 **명세되지 않았다**. 도움을 주고 싶다면 [Browser SIG](https://github.com/open-telemetry/opentelemetry-browser)에 연락한다.
:::

## 버전 지원

OpenTelemetry JavaScript는 Node.js의 모든 활성(active) 또는 유지 보수(maintenance) LTS 버전을 지원한다. 이전 버전의 Node.js도 동작할 수는 있지만 OpenTelemetry가 테스트하지는 않는다.

OpenTelemetry JavaScript에는 공식 지원 브라우저 목록이 없다. 주요 브라우저의 현재 지원 버전에서 동작하는 것을 목표로 한다.

OpenTelemetry JavaScript는 지원 기간을 2년으로 정한 DefinitelyTyped의 TypeScript 지원 정책을 따른다. 출시한 지 2년이 넘은 TypeScript 버전 지원은 OpenTelemetry JavaScript의 마이너 릴리스에서 중단한다.

런타임 지원에 관한 자세한 내용은 [이 개요](https://github.com/open-telemetry/opentelemetry-js#supported-runtimes)를 참고한다.

## 리포지터리

OpenTelemetry JavaScript는 다음 리포지터리로 구성된다.

- [opentelemetry-js](https://github.com/open-telemetry/opentelemetry-js): 핵심 배포판 API와 SDK를 담은 코어 리포지터리.
- [opentelemetry-js-contrib](https://github.com/open-telemetry/opentelemetry-js-contrib): API와 SDK의 핵심 배포판에 속하지 않는 기여물.

## 도움말과 피드백

OpenTelemetry JavaScript에 관한 질문은 [GitHub Discussions](https://github.com/open-telemetry/opentelemetry-js/discussions)나 [CNCF Slack](https://slack.cncf.io/)의 `#otel-js` 채널로 문의한다.

OpenTelemetry JavaScript에 기여하려면 [기여 안내](https://github.com/open-telemetry/opentelemetry-js/blob/main/CONTRIBUTING.md)를 참고한다
