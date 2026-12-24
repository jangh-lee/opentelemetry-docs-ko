---
title: 웹
description: 웹 브라우저에서 실행되는 앱에서 OpenTelemetry 사용
---

OpenTelemetry Browser는 웹 애플리케이션용 SDK와 계측을 제공한다. 브라우저 이벤트를 로그 레코드로, 네트워크 요청을 스팬으로 수집하므로, 애플리케이션에서 일어나는 일을 브라우저 관점에서 조사할 수 있다.

:::caution
Browser SDK와 계측은 실험적이다. 릴리스에 호환되지 않는 변경이 포함될 수 있다. 현재의 설정과 구성은 [Browser 리포지터리 문서](https://github.com/open-telemetry/opentelemetry-browser)를 참고한다.
:::

## 기능

- 개별 계측 모듈로 탐색 및 리소스 타이밍, 사용자 동작, 오류, 콘솔 이벤트,
  Web Vitals를 수집한다.
- fetch와 XMLHttpRequest 요청을 트레이싱한다.
- OTLP/HTTP로 로그와 트레이스를 내보낸다.
- 구성 가능한 세션으로 텔레메트리를 연관 짓는다.

Browser SDK는 로그와 트레이스를 지원한다. 현재 메트릭 SDK는 제공하지 않는다.

## 시작하기

ECMAScript 모듈을 지원하는 번들러를 사용한다. 초기화 코드는 브라우저에서, 애플리케이션이나 다른 라이브러리가 브라우저 API를 수정하기 전에 실행한다.

### 패키지 설치

```sh
npm install @opentelemetry/browser-sdk @opentelemetry/browser-instrumentation @opentelemetry/api
```

### SDK 초기화

초기화 모듈을 만들고 애플리케이션의 브라우저 진입점에서 import한다.

```javascript
import { quickStartBrowserSdk } from '@opentelemetry/browser-sdk';
import { NavigationTimingInstrumentation } from '@opentelemetry/browser-instrumentation/experimental/navigation-timing';
import { FetchInstrumentation } from '@opentelemetry/browser-instrumentation/experimental/fetch';

const sdk = quickStartBrowserSdk({
  serviceName: 'my-web-app',
  serviceVersion: '1.0.0',
  exportUrl: 'http://localhost:4318',
  instrumentations: [
    new NavigationTimingInstrumentation(),
    new FetchInstrumentation(),
  ],
});
```

이 예시는 탐색 타이밍을 로그 레코드로, fetch 요청을 스팬으로 수집한다. SDK는 이를 `exportUrl` 아래의 `/v1/logs`와 `/v1/traces`로 보낸다. 배포할 때는 로컬 주소를 자신의 OTLP/HTTP 엔드포인트로 바꾼다.

CORS를 사용해 애플리케이션 출처(origin)의 요청을 받도록 수신 측을 구성한다. HTTPS 애플리케이션에는 HTTPS 텔레메트리 엔드포인트도 필요하다. [익스포터 구성](/docs/languages/js/exporters/#configure-cors-headers)을 참고한다. 브라우저 코드에 구성한 헤더는 사용자에게 보이므로, 비공개 자격 증명을 애플리케이션 번들에 넣지 않는다.

### Web Vitals 수집

Core Web Vitals를 수집하려면 `WebVitalsInstrumentation`을 import하고 SDK 초기화 예시의 `instrumentations` 배열에 `new WebVitalsInstrumentation()`을 추가한다.

```javascript
import { WebVitalsInstrumentation } from '@opentelemetry/browser-instrumentation/experimental/web-vitals';
```

이 계측은 `browser.web_vital` 로그 레코드를 내보낸다. `browser.web_vital.name`으로 레코드를 메트릭별로 묶고, 측정값은 `browser.web_vital.value`를 사용한다.

## 구성

`quickStartBrowserSdk`는 로그와 트레이스를 모두 구성한다. 옵션은 다음과 같다.

| 옵션 | 용도 |
| ------------------ | ------------------------------------------------- |
| `serviceName` | 텔레메트리를 생성하는 애플리케이션의 이름. |
| `serviceVersion` | 애플리케이션의 버전. |
| `exportUrl` | 로그와 트레이스의 기본 OTLP/HTTP 엔드포인트. |
| `exportHeaders` | 내보내기 요청에 포함할 헤더. |
| `instrumentations` | 등록할 계측 인스턴스. |
| `enabled` | 계측 없이 시작하려면 `false`로 설정한다. |
| `logLevel` | 진단 로깅 레벨. |

`logLevel`을 `DEBUG`나 그보다 상세한 레벨로 설정하면 SDK가 수신 측으로 계속 내보내면서 로그 레코드와 스팬을 브라우저 콘솔에도 출력한다. 기본 레벨은 `INFO`다.

사용자 동의를 기다리려면 `enabled`를 `false`로 설정한다. SDK는 계측을 활성화하지 않고 시작하며, 사용자가 선택을 바꾸면 `sdk.enable()`이나 `sdk.disable()`을 호출한다. 직접 만든 스팬과 로그 레코드는 계속 내보낸다.

사용자 정의 리소스, 프로세서, 익스포터나 시그널별 구성이 필요하면 `startBrowserSdk`를 사용한다. 이 패키지는 로그와 트레이스용 진입점도 따로 제공한다. [SDK 구성 레퍼런스](https://github.com/open-telemetry/opentelemetry-browser/blob/main/packages/sdk/README.md)를 참고한다.

교차 출처(cross-origin) 트레이스 전파는 익스포터 CORS와 별도로 구성한다. 트레이스 컨텍스트를 받아야 하는 대상은 fetch 계측의 `propagateTraceHeaderCorsUrls`에 설정하고, 해당 서버가 트레이스 헤더를 허용하도록 구성한다. 사용할 수 있는 모듈과 옵션은 [계측 레퍼런스](https://github.com/open-telemetry/opentelemetry-browser/blob/main/packages/instrumentation/README.md)를 참고한다.

## 세션

세션은 일정한 활동 기간의 스팬과 로그 레코드를 연관 짓는다. 세션 지원은 `@opentelemetry/browser-sdk/session`으로 사용할 수 있으며, 세션 매니저와 프로세서를 구성해야 한다. `quickStartBrowserSdk`를 호출하는 것만으로는 세션이 구성되지 않는다.

로컬 스토리지 세션 저장소는 페이지를 다시 로드해도 세션을 유지하며, 같은 출처의 탭끼리 공유한다. 세션 매니저는 최대 지속 시간과 비활성 타임아웃을 초 단위로 받는다. 이 타임아웃에는 기본값이 없다. 활동은 단순한 클릭이나 마우스 움직임이 아니라 세션 프로세서의 접근으로 측정한다. 세션 식별자는 연관 짓기 위한 것이지 인증용이 아니다.

[세션 관리 가이드](https://github.com/open-telemetry/opentelemetry-browser/blob/main/docs/session-management.md)를 따라 매니저를 초기화하고, 세션 프로세서를 내보내기 프로세서보다 먼저 등록한다. `startBrowserSdk`에서 사용자 정의 프로세서를 사용할 때는 가이드에서 설명한 대로 시그널마다 내보내기를 구성한다.

## 참고 자료

- [OpenTelemetry Browser 리포지터리](https://github.com/open-telemetry/opentelemetry-browser)
- [Browser SDK 구성](https://github.com/open-telemetry/opentelemetry-browser/blob/main/packages/sdk/README.md)
- [Browser 계측 레퍼런스](https://github.com/open-telemetry/opentelemetry-browser/blob/main/packages/instrumentation/README.md)
- [세션 관리 가이드](https://github.com/open-telemetry/opentelemetry-browser/blob/main/docs/session-management.md)
- [Browser 로드맵](https://github.com/open-telemetry/opentelemetry-browser/blob/main/docs/roadmap.md)
