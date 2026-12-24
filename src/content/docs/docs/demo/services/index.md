---
title: 서비스
---

요청 흐름을 시각적으로 보려면 [서비스 다이어그램](/docs/demo/architecture/)을 참고한다.

| 서비스 | 언어 | 설명 |
| ------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| [accounting](/docs/demo/services/accounting/) | .NET | 들어오는 주문을 처리하고 모든 주문의 합계를 계산한다(mock/). |
| [ad](/docs/demo/services/ad/) | Java | 주어진 컨텍스트 단어를 바탕으로 텍스트 광고를 제공한다. |
| [agent](/docs/demo/services/agent/) | Python | 내장 도구나 MCP가 제공하는 상점 도구를 사용하는 LangGraph 에이전트로 사용자 프롬프트를 보내는 AI 어시스턴트를 제공한다. |
| [cart](/docs/demo/services/cart/) | .NET | 사용자의 장바구니 품목을 Valkey에 저장하고 조회한다. |
| [chatbot](/docs/demo/services/chatbot/) | Python | 사용자 메시지를 agent 서비스로 전달하는 Gradio 기반 채팅 UI를 제공한다. |
| [checkout](/docs/demo/services/checkout/) | Go | 사용자 장바구니를 조회해 주문을 준비하고, 결제, 배송, 이메일 알림을 조율한다. |
| [currency](/docs/demo/services/currency/) | C++ | 금액을 다른 통화로 환산한다. 유럽중앙은행에서 가져온 실제 값을 사용한다. QPS가 가장 높은 서비스다. |
| [email](/docs/demo/services/email/) | Ruby | 사용자에게 주문 확인 이메일을 보낸다(mock/). |
| [flagd-ui](/docs/demo/services/flagd-ui/) | Elixir | 기능 플래그를 전환하고 편집할 수 있다. |
| [fraud-detection](/docs/demo/services/fraud-detection/) | Kotlin | 들어오는 주문을 분석해 사기 시도를 탐지한다(mock/). |
| [frontend](/docs/demo/services/frontend/) | TypeScript | 웹사이트를 제공하는 HTTP 서버를 노출한다. 가입이나 로그인이 필요 없으며 모든 사용자의 세션 ID를 자동으로 생성한다. |
| [frontend-proxy](/docs/demo/services/frontend-proxy/) | Envoy | 웹 스토어와 옵저버빌리티 UI를 하나의 포트로 제공하는 리버스 프록시다. |
| [image-provider](/docs/demo/services/image-provider/) | NGINX | frontend가 사용하는 상품 이미지를 정적으로 호스팅한다. |
| [Kafka](/docs/demo/services/kafka/) | Java | checkout 서비스를 accounting 서비스와 fraud detection 서비스에 연결하는 메시지 큐다. |
| [load-generator](/docs/demo/services/load-generator/) | Python | 실제 사용자의 쇼핑 흐름을 모방한 요청을 frontend에 계속 보낸다. |
| [mcp](/docs/demo/services/mcp/) | Python | agent와 다른 MCP 호환 클라이언트가 쓸 수 있도록 상점 도구를 Model Context Protocol로 노출한다. |
| [payment](/docs/demo/services/payment/) | JavaScript | 주어진 신용카드 정보로 지정한 금액을 청구하고(mock/) 트랜잭션 ID를 반환한다. |
| [product-catalog](/docs/demo/services/product-catalog/) | Go | JSON 파일의 상품 목록을 제공하며, 상품 검색과 개별 상품 조회 기능도 제공한다. |
| [quote](/docs/demo/services/quote/) | PHP | 배송할 품목 수를 바탕으로 배송비를 계산한다. |
| [recommendation](/docs/demo/services/recommendation/) | Java | 장바구니에 담긴 상품을 바탕으로 다른 상품을 추천한다. |
| [shipping](/docs/demo/services/shipping/) | Rust | 장바구니를 바탕으로 배송비를 추정한다. 주어진 주소로 품목을 배송한다(mock/). |
| [react-native-app](/docs/demo/services/react-native-app/) | TypeScript | 쇼핑 서비스 위에 UI를 제공하는 React Native 모바일 애플리케이션이다. |
