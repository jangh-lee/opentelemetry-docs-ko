---
title: 언어별 API 및 SDK
description: OpenTelemetry 코드 계측은 널리 쓰이는 여러 프로그래밍 언어를 지원한다
---

OpenTelemetry 코드 [계측](/docs/concepts/instrumentation/)은 아래 [상태와 릴리스](#status-and-releases) 표에 나열된 언어를 지원한다. [다른 언어](/docs/languages/other/)용 비공식 구현도 있다. [레지스트리](/ecosystem/registry/)에서 찾을 수 있다.

Go, .NET, PHP, Python, Java, JavaScript에서는 [제로 코드 솔루션](/docs/zero-code/)을 사용해 코드 변경 없이 애플리케이션에 계측을 추가할 수 있다.

쿠버네티스를 사용한다면 [쿠버네티스용 OpenTelemetry Operator](/docs/platforms/kubernetes/operator/)로 애플리케이션에 [이러한 제로 코드 솔루션을 주입](/docs/platforms/kubernetes/operator/automatic/)할 수 있다.

<a id="status-and-releases"></a>

## 상태와 릴리스

OpenTelemetry의 주요 기능 컴포넌트의 현재 [상태](/docs/specs/otel/versioning-and-stability/)는 다음과 같다.

:::caution
API/SDK의 상태와 관계없이, 계측이 [시맨틱 컨벤션 명세](/docs/specs/semconv/)에서 [Experimental](/docs/specs/otel/document-status/)로 표시된 [시맨틱 컨벤션](/docs/concepts/semantic-conventions/)에 의존한다면, 데이터 흐름에 **호환성이 깨지는 변경**이 생길 수 있다.
:::

언어 | 트레이스 | 메트릭 | 로그 | 프로파일 |
| --- | --- | --- | --- | --- |
| [C++](/docs/languages/cpp/) | [Stable](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#stable) | [Stable](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#stable) | [Stable](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#stable) | - |
| [C#/.NET](/docs/languages/dotnet/) | [Stable](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#stable) | [Stable](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#stable) | [Stable](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#stable) | - |
| [Erlang/Elixir](/docs/languages/erlang/) | [Stable](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#stable) | [Development](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#development) | [Development](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#development) | - |
| [Go](/docs/languages/go/) | [Stable](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#stable) | [Stable](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#stable) | [Stable](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#stable) | - |
| [Java](/docs/languages/java/) | [Stable](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#stable) | [Stable](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#stable) | [Stable](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#stable) | [Development](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#development) |
| [JavaScript](/docs/languages/js/) | [Stable](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#stable) | [Stable](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#stable) | [Development](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#development) | - |
| [Kotlin](/docs/languages/kotlin/) | [Development](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#development) | [Development](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#development) | [Development](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#development) | - |
| [PHP](/docs/languages/php/) | [Stable](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#stable) | [Stable](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#stable) | [Stable](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#stable) | - |
| [Python](/docs/languages/python/) | [Stable](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#stable) | [Stable](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#stable) | [Development](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#development) | - |
| [Ruby](/docs/languages/ruby/) | [Stable](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#stable) | [Development](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#development) | [Development](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#development) | - |
| [Rust](/docs/languages/rust/) | [Beta](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#beta) | [Stable](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#stable) | [Stable](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#stable) | - |
| [Swift](/docs/languages/swift/) | [Stable](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#stable) | [Development](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#development) | [Development](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#development) | - |

## API 참조

특정 언어로 OpenTelemetry API와 SDK를 구현하는 Special Interest Group(SIG)은 개발자를 위한 API 참조도 게시한다. 다음 참조를 사용할 수 있다.

- [C++](https://opentelemetry-cpp.readthedocs.io/en/latest/)
- [.NET &mdash; 트레이싱](https://learn.microsoft.com/dotnet/api/system.diagnostics)
- [.NET &mdash; 메트릭](https://learn.microsoft.com/dotnet/api/system.diagnostics.metrics)
- [Erlang/Elixir](https://hexdocs.pm/opentelemetry_api/OpenTelemetry.html)
- [Go](https://pkg.go.dev/go.opentelemetry.io/otel)
- [Java &mdash; API로 텔레메트리 기록하기](/docs/languages/java/api/)
- [JavaScript](https://open-telemetry.github.io/opentelemetry-js/)
- [PHP](https://open-telemetry.github.io/opentelemetry-php/)
- [Python](https://opentelemetry-python.readthedocs.io/en/latest/#)
- [Ruby](https://www.rubydoc.info/gems/opentelemetry-api)
- [Rust](https://docs.rs/opentelemetry)

:::note
위 목록은 [`/api`](/api/)로도 접근할 수 있다.
:::
