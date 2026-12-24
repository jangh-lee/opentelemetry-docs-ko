---
title: 지원 라이브러리
description: 기본으로 계측되는 라이브러리와 프레임워크.
---

이 도구는 다음 라이브러리와 프레임워크용 계측 패키지를 제공한다. 애플리케이션이나 그 의존성이 이 중 하나를 사용하면 빌드 타임에 해당 계측이 자동으로 주입된다.

| 라이브러리 또는 프레임워크 | import 경로 | 계측되는 작업 |
| ----------------------- | ---------------------------------------- | ------------------------------ |
| HTTP(표준 라이브러리) | `net/http` | 클라이언트와 서버 요청 |
| gRPC | `google.golang.org/grpc` | 클라이언트와 서버 호출 |
| SQL databases           | `database/sql`                           | Database calls                 |
| Gin                     | `github.com/gin-gonic/gin`               | Server requests                |
| Redis                   | `github.com/redis/go-redis/v9`           | Client commands                |
| MongoDB                 | `go.mongodb.org/mongo-driver/mongo`      | Client commands                |
| Kafka | `github.com/segmentio/kafka-go` | 생산 및 소비 메시지 |
| OpenAI                  | `github.com/openai/openai-go` (v1 – v3)  | Client calls                   |
| Anthropic               | `github.com/anthropics/anthropic-sdk-go` | Client calls                   |
| 쿠버네티스 클라이언트 | `k8s.io/client-go/tools/cache` | Informer 캐시 작업 |
| slog(표준 라이브러리) | `log/slog` | 로그 레코드 |
| Logrus                  | `github.com/sirupsen/logrus`             | Log records                    |

HTTP와 gRPC 계측은 서비스 간 자동 [컨텍스트 전파](/docs/concepts/context-propagation/)를 포함해 스팬과 메트릭을 생성한다. 계측은 라이브러리별 OpenTelemetry [시맨틱 컨벤션](/docs/specs/semconv/)을 따른다. Go 런타임 메트릭은 기본으로 수집되며, `OTEL_GO_DISABLED_INSTRUMENTATIONS`에 `runtimemetrics`를 추가하면 끌 수 있다.

지원하는 라이브러리 버전 범위는 각 계측의 규칙에 선언되어 있다. 권위 있는 최신 목록은 리포지터리의 [계측 패키지](https://github.com/open-telemetry/opentelemetry-go-compile-contrib/tree/main/instrumentation)를 참고한다.

## 라이브러리 요청

사용하는 라이브러리가 아직 계측되지 않으면 [기능 요청](https://github.com/open-telemetry/opentelemetry-go-compile-instrumentation/issues)을 등록한다. 직접 계측을 추가할 수도 있다. 리포지터리의 [계측 가이드](https://github.com/open-telemetry/opentelemetry-go-compile-contrib/blob/main/docs/instrument-guide.md)는 새 라이브러리의 규칙 정의와 훅 구현을 단계별로 설명한다.
