---
title: OpenTelemetry Demo 문서
sidebar:
  label: 데모
---

[OpenTelemetry Demo](/ecosystem/demo/) 문서에 오신 것을 환영한다. 데모를 설치하고 실행하는 방법과 OpenTelemetry가 실제로 동작하는 모습을 볼 수 있는 몇 가지 시나리오를 다룬다.

## 데모 실행

데모를 배포해 동작하는 모습을 보고 싶다면 여기에서 시작한다.

- [도커](/docs/demo/docker-deployment/)
- [Kubernetes](/docs/demo/kubernetes-deployment/)

## 언어 기능 참조

특정 언어의 계측이 어떻게 동작하는지 알고 싶다면 여기에서 시작한다.

| 언어 | 자동 계측 | 계측 라이브러리 | 수동 계측 |
| ---------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| .NET       | [Accounting Service](/docs/demo/services/accounting/)                                                           | [Cart Service](/docs/demo/services/cart/)                                                 | [Cart Service](/docs/demo/services/cart/)                                                               |
| C++        |                                                                                                      |                                                                                | [Currency Service](/docs/demo/services/currency/)                                                       |
| Elixir     |                                                                                                      | [Flagd-UI Service](/docs/demo/services/flagd-ui/)                                         |                                                                                              |
| Go         | [Checkout Service](/docs/demo/services/checkout/)                                                               | [Product Catalog Service](/docs/demo/services/product-catalog/)                           | [Checkout Service](/docs/demo/services/checkout/), [Product Catalog Service](/docs/demo/services/product-catalog/) |
| Java       | [Ad Service](/docs/demo/services/ad/), [Recommendation Service](/docs/demo/services/recommendation/)                       |                                                                                | [Ad Service](/docs/demo/services/ad/), [Recommendation Service](/docs/demo/services/recommendation/)               |
| JavaScript | [Payment Service](/docs/demo/services/payment/)                                                                 |                                                                                | [Payment Service](/docs/demo/services/payment/)                                                         |
| TypeScript |                                                                                                      | [Frontend](/docs/demo/services/frontend/), [React Native App](/docs/demo/services/react-native-app/) | [Frontend](/docs/demo/services/frontend/)                                                               |
| Kotlin     |                                                                                                      | [Fraud Detection Service](/docs/demo/services/fraud-detection/)                           |                                                                                              |
| PHP        |                                                                                                      | [Quote Service](/docs/demo/services/quote/)                                               | [Quote Service](/docs/demo/services/quote/)                                                             |
| Python     | [Agent Service](/docs/demo/services/agent/), [Chatbot Service](/docs/demo/services/chatbot/), [MCP Service](/docs/demo/services/mcp/) |                                                                                |                                                                                              |
| Ruby       |                                                                                                      | [Email Service](/docs/demo/services/email/)                                               | [Email Service](/docs/demo/services/email/)                                                             |
| Rust       |                                                                                                      | [Shipping Service](/docs/demo/services/shipping/)                                         | [Shipping Service](/docs/demo/services/shipping/)                                                       |

## 서비스 문서

각 서비스에 OpenTelemetry를 배포한 구체적인 방법은 여기에서 볼 수 있다.

- [Accounting 서비스](/docs/demo/services/accounting/)
- [Ad 서비스](/docs/demo/services/ad/)
- [Agent 서비스](/docs/demo/services/agent/)
- [Cart 서비스](/docs/demo/services/cart/)
- [Chatbot 서비스](/docs/demo/services/chatbot/)
- [Checkout 서비스](/docs/demo/services/checkout/)
- [Email 서비스](/docs/demo/services/email/)
- [Frontend](/docs/demo/services/frontend/)
- [Load Generator](/docs/demo/services/load-generator/)
- [MCP 서비스](/docs/demo/services/mcp/)
- [Payment 서비스](/docs/demo/services/payment/)
- [Product Catalog 서비스](/docs/demo/services/product-catalog/)
- [Quote 서비스](/docs/demo/services/quote/)
- [Recommendation 서비스](/docs/demo/services/recommendation/)
- [Shipping 서비스](/docs/demo/services/shipping/)
- [Image Provider 서비스](/docs/demo/services/image-provider/)
- [React Native 앱](/docs/demo/services/react-native-app/)

## 기능 플래그 시나리오

OpenTelemetry로 문제를 어떻게 해결할까? [기능 플래그로 활성화하는 시나리오](/docs/demo/feature-flags/)는 미리 구성한 문제를 따라가며, OpenTelemetry 데이터를 해석해 문제를 해결하는 방법을 보여준다.

## 참조

요구 사항과 기능 매트릭스 같은 프로젝트 참조 문서다.

- [아키텍처](/docs/demo/architecture/)
- [개발](/docs/demo/development/)
- [기능 플래그 참조](/docs/demo/feature-flags/)
- [메트릭 기능 매트릭스](/docs/demo/telemetry-features/metric-coverage/)
- [요구 사항](/docs/demo/requirements/)
- [스크린샷](/docs/demo/screenshots/)
- [서비스](/docs/demo/services/)
- [스팬 속성 참조](/docs/demo/telemetry-features/manual-span-attributes/)
- [테스트](/docs/demo/tests/)
- [트레이스 기능 매트릭스](/docs/demo/telemetry-features/trace-coverage/)
