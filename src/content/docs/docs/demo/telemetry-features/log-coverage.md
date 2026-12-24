---
title: 서비스별 로그 지원 현황
sidebar:
  label: 로그 지원 현황
---

| 서비스 | 언어 | OTLP 로그 |
| --------------- | ---------- | --------- |
| Accounting      | .NET       | ✅        |
| Ad              | Java       | ✅        |
| Agent           | Python     | 🚧        |
| Cart            | .NET       | ✅        |
| Chatbot         | Python     | 🚧        |
| Checkout        | Go         | ✅        |
| Currency        | C++        | ✅        |
| Email           | Ruby       | ✅        |
| Flagd           | Go         | 🚧        |
| Flagd-ui        | Elixir     | 🚧        |
| Fraud Detection | Kotlin     | ✅        |
| Frontend        | TypeScript | ✅        |
| Frontend Proxy  | Envoy      | ✅        |
| Image Provider  | NGINX      | 🚧        |
| Load Generator  | Python     | ✅        |
| MCP             | Python     | 🚧        |
| Payment         | JavaScript | ✅        |
| Product Catalog | Go         | ✅        |
| Quote           | PHP        | ✅        |
| Recommendation  | Java       | ✅        |
| Shipping        | Rust       | ✅        |

Frontend 로그 지원 현황은 서버(`frontend`)와 브라우저(`frontend-web`) 모두에 적용된다. 브라우저 계측은 클릭, web vitals, 오류 같은 이벤트를 OTLP 로그로 내보낸다.

이모지 범례:

- 완료: ✅
- 해당 없음: 🔕
- (아직) 없음: 🚧
