---
title: 서비스별 트레이스 지원 현황
sidebar:
  label: 트레이스 지원 현황
---

| 서비스 | 언어 | 계측 라이브러리 | 수동 스팬 생성 | 스팬 데이터 보강 | RPC 컨텍스트 전파 | 스팬 링크 | 배기지 | 리소스 감지 |
| --------------- | ---------- | ------------------------- | -------------------- | -------------------- | ----------------------- | ---------- | ------- | ------------------ |
| Accounting      | .NET       | ✅                        | ✅                   | 🚧                   | 🚧                      | 🚧         | 🚧      | ✅                 |
| Ad              | Java       | ✅                        | ✅                   | ✅                   | 🔕                      | 🔕         | 🔕      | 🚧                 |
| Agent           | Python     | ✅                        | 🚧                   | 🚧                   | 🔕                      | 🚧         | 🚧      | 🚧                 |
| Cart            | .NET       | ✅                        | ✅                   | ✅                   | 🔕                      | 🔕         | 🔕      | ✅                 |
| Chatbot         | Python     | ✅                        | 🚧                   | 🚧                   | 🔕                      | 🚧         | 🚧      | 🚧                 |
| Checkout        | Go         | ✅                        | ✅                   | ✅                   | 🔕                      | 🔕         | 🔕      | ✅                 |
| Currency        | C++        | 🔕                        | ✅                   | ✅                   | ✅                      | 🔕         | 🔕      | 🚧                 |
| Email           | Ruby       | ✅                        | ✅                   | ✅                   | 🔕                      | 🔕         | 🔕      | 🚧                 |
| Flagd-ui        | Elixir     | ✅                        | 🚧                   | 🚧                   | 🚧                      | 🚧         | 🚧      | 🚧                 |
| Fraud Detection | Kotlin     | ✅                        | 🚧                   | 🚧                   | 🚧                      | ✅         | 🚧      | 🚧                 |
| Frontend        | TypeScript | ✅                        | ✅                   | ✅                   | 🔕                      | ✅         | ✅      | ✅                 |
| Load Generator  | Python     | ✅                        | 🚧                   | 🚧                   | 🚧                      | 🚧         | 🚧      | 🚧                 |
| MCP             | Python     | ✅                        | 🚧                   | 🚧                   | 🔕                      | 🚧         | 🚧      | 🚧                 |
| Payment         | JavaScript | ✅                        | ✅                   | ✅                   | 🔕                      | 🔕         | ✅      | ✅                 |
| Product Catalog | Go         | ✅                        | 🔕                   | ✅                   | 🔕                      | 🔕         | 🔕      | ✅                 |
| Quote Service   | PHP        | ✅                        | ✅                   | ✅                   | 🔕                      | 🔕         | 🔕      | 🚧                 |
| Recommendation  | Java       | ✅                        | ✅                   | ✅                   | 🔕                      | 🔕         | 🔕      | 🚧                 |
| Shipping        | Rust       | ✅                        | ✅                   | ✅                   | ✅                      | 🔕         | 🔕      | ✅                 |

이모지 범례:

- 완료: ✅
- 해당 없음: 🔕
- (아직) 없음: 🚧
