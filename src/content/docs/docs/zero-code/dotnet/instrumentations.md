---
title: 사용할 수 있는 계측
description: OpenTelemetry .NET 자동 계측이 지원하는 라이브러리.
sidebar:
  label: 계측
---

OpenTelemetry .NET 자동 계측은 다양한 라이브러리를 지원한다.

## 계측

모든 계측은 모든 시그널 종류(트레이스, 메트릭, 로그)에 대해 기본으로 활성화된다.

`OTEL_DOTNET_AUTO_{SIGNAL}_INSTRUMENTATION_ENABLED` 환경 변수를 `false`로 설정하면 특정 시그널 종류의 모든 계측을 비활성화할 수 있다.

더 세밀하게 제어하려면 `OTEL_DOTNET_AUTO_{SIGNAL}_{0}_INSTRUMENTATION_ENABLED` 환경 변수를 `false`로 설정해 특정 시그널 종류의 특정 계측을 비활성화할 수 있다. 여기서 `{SIGNAL}`은 시그널 종류(예: `TRACES`)이고 `{0}`은 대소문자를 구분하는 계측 이름이다.

| 환경 변수 | 설명 | 기본값 | 상태 |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `OTEL_DOTNET_AUTO_INSTRUMENTATION_ENABLED` | 모든 계측을 활성화한다. | `true` | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_TRACES_INSTRUMENTATION_ENABLED` | 모든 트레이스 계측을 활성화한다. `OTEL_DOTNET_AUTO_INSTRUMENTATION_ENABLED`를 재정의한다. | `OTEL_DOTNET_AUTO_INSTRUMENTATION_ENABLED`의 현재 값을 상속 | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_TRACES_{0}_INSTRUMENTATION_ENABLED` | 특정 트레이스 계측을 활성화하는 구성 패턴이다. `{0}`은 활성화할 계측의 대문자 ID다. `OTEL_DOTNET_AUTO_TRACES_INSTRUMENTATION_ENABLED`를 재정의한다. | `OTEL_DOTNET_AUTO_TRACES_INSTRUMENTATION_ENABLED`의 현재 값을 상속 | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_METRICS_INSTRUMENTATION_ENABLED` | 모든 메트릭 계측을 비활성화한다. `OTEL_DOTNET_AUTO_INSTRUMENTATION_ENABLED`를 재정의한다. | `OTEL_DOTNET_AUTO_INSTRUMENTATION_ENABLED`의 현재 값을 상속 | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_METRICS_{0}_INSTRUMENTATION_ENABLED` | 특정 메트릭 계측을 활성화하는 구성 패턴이다. `{0}`은 활성화할 계측의 대문자 ID다. `OTEL_DOTNET_AUTO_METRICS_INSTRUMENTATION_ENABLED`를 재정의한다. | `OTEL_DOTNET_AUTO_METRICS_INSTRUMENTATION_ENABLED`의 현재 값을 상속 | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_LOGS_INSTRUMENTATION_ENABLED` | 모든 로그 계측을 비활성화한다. `OTEL_DOTNET_AUTO_INSTRUMENTATION_ENABLED`를 재정의한다. | `OTEL_DOTNET_AUTO_INSTRUMENTATION_ENABLED`의 현재 값을 상속 | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_LOGS_{0}_INSTRUMENTATION_ENABLED` | 특정 로그 계측을 활성화하는 구성 패턴이다. `{0}`은 활성화할 계측의 대문자 ID다. `OTEL_DOTNET_AUTO_LOGS_INSTRUMENTATION_ENABLED`를 재정의한다. | `OTEL_DOTNET_AUTO_LOGS_INSTRUMENTATION_ENABLED`의 현재 값을 상속 | [Experimental](/docs/specs/otel/versioning-and-stability/) |

## 트레이스 계측

**상태**: [Mixed](/docs/specs/otel/versioning-and-stability/). 트레이스는 안정 상태지만, 일부 계측 라이브러리는 안정된 시맨틱 컨벤션이 없어 Experimental 상태다.

| ID | 계측 대상 라이브러리 | 지원 버전 | 계측 방식 | 상태 |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ------------------------ | --------------------------------------------------------- |
| `ADONET`              | ADO.NET \[1\]                                                                                                                                                                                                             | \[2\]                  | bytecode                 | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `ASPNET` | ASP.NET (.NET Framework) MVC / WebApi \[3\] **.NET에서는 지원하지 않는다** | \* \[4\] | source & bytecode | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `ASPNETCORE` | ASP.NET Core **.NET Framework에서는 지원하지 않는다** | \* | source | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `AZURE`               | [Azure SDK](https://azure.github.io/azure-sdk/releases/latest/index.html)                                                                                                                                                 | \[5\]                  | source                   | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `ELASTICSEARCH`       | [Elastic.Clients.Elasticsearch](https://www.nuget.org/packages/Elastic.Clients.Elasticsearch)                                                                                                                             | \* \[6\]               | source                   | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `ELASTICTRANSPORT`    | [Elastic.Transport](https://www.nuget.org/packages/Elastic.Transport)                                                                                                                                                     | ≥0.4.16                | source                   | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `ENTITYFRAMEWORKCORE` | [Microsoft.EntityFrameworkCore](https://www.nuget.org/packages/Microsoft.EntityFrameworkCore) **.NET Framework에서는 지원하지 않는다** | ≥6.0.12 | source | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `GRAPHQL` | [GraphQL](https://www.nuget.org/packages/GraphQL) **.NET Framework에서는 지원하지 않는다** | ≥7.5.0 | source | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `GRPCNETCLIENT`       | [Grpc.Net.Client](https://www.nuget.org/packages/Grpc.Net.Client)                                                                                                                                                         | ≥2.52.0 & < 3.0.0      | source                   | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `HTTPCLIENT`          | [System.Net.Http.HttpClient](https://docs.microsoft.com/dotnet/api/system.net.http.httpclient) and [System.Net.HttpWebRequest](https://docs.microsoft.com/dotnet/api/system.net.httpwebrequest)                           | \*                     | source                   | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `KAFKA`               | [Confluent.Kafka](https://www.nuget.org/packages/Confluent.Kafka)                                                                                                                                                         | ≥1.4.0 & < 3.0.0 \[7\] | bytecode                 | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `MASSTRANSIT` | [MassTransit](https://www.nuget.org/packages/MassTransit) **.NET Framework에서는 지원하지 않는다** | ≥8.0.0 | source | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `MONGODB` | [MongoDB.Driver.Core](https://www.nuget.org/packages/MongoDB.Driver.Core) / [MongoDB.Driver](https://www.nuget.org/packages/MongoDB.Driver) | ≥2.7.0 | source 또는 bytecode \[8\] | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `MYSQLCONNECTOR`      | [MySqlConnector](https://www.nuget.org/packages/MySqlConnector)                                                                                                                                                           | ≥2.0.0                 | source                   | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `MYSQLDATA` | [MySql.Data](https://www.nuget.org/packages/MySql.Data) **.NET Framework에서는 지원하지 않는다** | ≥8.1.0 | source | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `NPGSQL` | [Npgsql](https://www.nuget.org/packages/Npgsql) | ≥6.0.0 | source & bytecode \[14\] | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `NSERVICEBUS` | [NServiceBus](https://www.nuget.org/packages/NServiceBus) | ≥8.0.0 & < 10.0.0 | source & bytecode | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `ORACLEMDA` | [Oracle.ManagedDataAccess.Core](https://www.nuget.org/packages/Oracle.ManagedDataAccess.Core) 및 [Oracle.ManagedDataAccess](https://www.nuget.org/packages/Oracle.ManagedDataAccess) **ARM64에서는 지원하지 않는다** | ≥23.4.0 | source | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `RABBITMQ` | [RabbitMQ.Client](https://www.nuget.org/packages/RabbitMQ.Client/) | ≥5.0.0 | source 또는 bytecode \[9\] | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `QUARTZ` | [Quartz](https://www.nuget.org/packages/Quartz) **Quartz 4.x는 .NET 10 이상에서만 지원하며, Quartz 3.x는 .NET Framework 4.7.1 이하에서 지원하지 않는다** | \[15\] | source | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `SQLCLIENT` | [Microsoft.Data.SqlClient](https://www.nuget.org/packages/Microsoft.Data.SqlClient), [System.Data.SqlClient](https://www.nuget.org/packages/System.Data.SqlClient) \[10\] 및 `System.Data`(.NET Framework에 포함) | \* \[11\] | source & bytecode \[12\] | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `SQLITE`              | [Microsoft.Data.Sqlite](https://www.nuget.org/packages/Microsoft.Data.Sqlite)                                                                                                                                             | ≥8.0.0 & < 12.0.0      | bytecode                 | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `STACKEXCHANGEREDIS` | [StackExchange.Redis](https://www.nuget.org/packages/StackExchange.Redis) | \[13\] | source & bytecode | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `WCFCLIENT` | WCF | \* | source & bytecode | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `WCFCORE` | [CoreWCF.Primitives](https://www.nuget.org/packages/CoreWCF.Primitives) **.NET Framework에서는 지원하지 않는다** | ≥1.8.0 | source | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `WCFSERVICE` | WCF **.NET에서는 지원하지 않는다**. | \* | source & bytecode | [Experimental](/docs/specs/otel/versioning-and-stability/) |

\[1\]: `DbCommand` 메서드를 다루는 범용 ADO.NET 계측이다. 재정의(override)한 메서드의 구현만 다룬다. 일반적으로 많은 구현이 C#의 `new` 키워드를 사용하는데, 이런 경우에는 별도의 구현이 필요하다. 이 계측은 `SQLCLIENT`, `NPGSQL`, `MYSQLDATA`, `MYSQLCONNECTOR`, `ORACLEMDA`, `SQLITE` 같은 전용 계측이 다루는 라이브러리는 다루지 않는다.

\[2\]: `System.Data.Common`(≥4.0.0, <12.0.0), .NET Framework용 `System.Data`(≥2.0.0, <5.0.0), `netstandard`(≥2.0.0, <3.0.0)를 지원한다.

\[3\]: 통합 파이프라인 모드만 지원한다.

\[4\]: `ASP.NET (.NET Framework) MVC / WebApi`는 ARM64에서 지원하지 않는다.

\[5\]: 2021년 10월 1일 이후에 릴리스된 `Azure.` 접두사 패키지.

\[6\]: `Elastic.Clients.Elasticsearch` 버전 ≥8.0.0, <8.10.0. 8.10.0 이상은 `Elastic.Transport` 계측이 지원한다.

\[7\]: `Confluent.Kafka`는 ARM64의 Windows와 Linux에서 1.8.2 이상, macOS에서 1.9.2 이상 버전을 지원한다.

\[8\]: `MongoDB.Driver`는 `3.7.0` 미만 버전에서만 바이트코드 계측이 필요하며, `3.7.0+`는 소스 계측만 사용한다.

\[9\]: `RabbitMq.Client`는 `5.*`와 `6.*` 버전에서만 바이트코드 계측이 필요하며, `7.0.0+`는 소스 계측만 사용한다.

\[10\]: `System.Data.SqlClient`는 [사용 중단(deprecated)](https://www.nuget.org/packages/System.Data.SqlClient/4.9.0#readme-body-tab)되었다.

\[11\]: `Microsoft.Data.SqlClient` v3.\*는 [이슈](https://github.com/open-telemetry/opentelemetry-dotnet/issues/4243) 때문에 .NET Framework에서 지원하지 않는다. `System.Data.SqlClient`는 4.8.5 버전부터 지원한다.

\[12\]: 바이트코드 계측은 컨텍스트 전파에만 사용하며, `OTEL_DOTNET_EXPERIMENTAL_SQLCLIENT_ENABLE_TRACE_CONTEXT_PROPAGATION`으로 구성할 수 있다.

\[13\]: `StackExchange.Redis` 버전 ≥2.13.26, <3.0.0은 .NET과 .NET Framework에서 지원한다. 버전 ≥3.5.15, <4.0.0은 .NET에서만 지원한다.

\[14\]: 바이트코드 계측은 컨텍스트 전파에만 사용하며, `OTEL_DOTNET_AUTO_NPGSQL_CONTEXT_PROPAGATION`으로 구성할 수 있다.

\[15\]: `Quartz` 버전 ≥3.4.0, <4.0.0을 지원하지만 Quartz 3.x 지원은 사용 중단(deprecated)되었다. 4.0.0 이상 버전은 .NET 10 이상에서만 지원한다.

## 메트릭 계측

**상태**: [Mixed](/docs/specs/otel/versioning-and-stability/). 메트릭은 안정 상태지만, 일부 계측은 안정된 시맨틱 컨벤션이 없어 Experimental 상태다.

| ID | 계측 대상 라이브러리 | 문서 | 지원 버전 | 계측 방식 | 상태 |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | -------------------- | --------------------------------------------------------- |
| `ASPNET` | ASP.NET Framework \[1\] **.NET에서는 지원하지 않는다** | [ASP.NET 메트릭](https://github.com/open-telemetry/opentelemetry-dotnet-contrib/blob/Instrumentation.AspNet-1.22.0/src/OpenTelemetry.Instrumentation.AspNet/README.md#list-of-metrics-produced) | \* | source & bytecode | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `ASPNETCORE` | ASP.NET Core **.NET Framework에서는 지원하지 않는다** | [ASP.NET Core 메트릭](https://github.com/open-telemetry/opentelemetry-dotnet-contrib/blob/Instrumentation.AspNetCore-1.22.0/src/OpenTelemetry.Instrumentation.AspNetCore/README.md#list-of-metrics-produced) | \* | source | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `HTTPCLIENT`  | [System.Net.Http.HttpClient](https://docs.microsoft.com/dotnet/api/system.net.http.httpclient) and [System.Net.HttpWebRequest](https://docs.microsoft.com/dotnet/api/system.net.httpwebrequest)                          | [HttpClient metrics](https://github.com/open-telemetry/opentelemetry-dotnet-contrib/blob/Instrumentation.Http-1.22.0/src/OpenTelemetry.Instrumentation.Http/README.md#list-of-metrics-produced)               | \*                 | source               | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `NETRUNTIME`  | .NET runtime                                                                                                                                                                                                             | [Runtime metrics](https://github.com/open-telemetry/opentelemetry-dotnet-contrib/blob/Instrumentation.Runtime-1.22.0/src/OpenTelemetry.Instrumentation.Runtime/README.md#metrics)                             | \*                 | source               | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `NPGSQL` | [Npgsql](https://www.nuget.org/packages/Npgsql) **.NET Framework에서는 지원하지 않는다** | [Npgsql 메트릭](https://www.npgsql.org/doc/diagnostics/metrics.html) | ≥6.0.0 | source | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `NSERVICEBUS` | [NServiceBus](https://www.nuget.org/packages/NServiceBus) | [NServiceBus 메트릭](https://docs.particular.net/samples/open-telemetry/prometheus-grafana/#reporting-metric-values) | ≥8.0.0 & < 10.0.0 | source & bytecode | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `PROCESS`     | [OpenTelemetry.Instrumentation.Process](https://www.nuget.org/packages/OpenTelemetry.Instrumentation.Process)                                                                                                            | [Process metrics](https://github.com/open-telemetry/opentelemetry-dotnet-contrib/blob/Instrumentation.Process-1.22.0-rc.1/src/OpenTelemetry.Instrumentation.Process/README.md#metrics)                        | \*                 | source               | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `QUARTZ` | [Quartz](https://www.nuget.org/packages/Quartz) **.NET 10 이상에서만 지원한다** | [Quartz 메트릭](https://www.quartz-scheduler.net/documentation/quartz-4.x/packages/opentelemetry-integration.html#metrics) | ≥4.0.0 | source | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `SQLCLIENT` | [Microsoft.Data.SqlClient](https://www.nuget.org/packages/Microsoft.Data.SqlClient), [System.Data.SqlClient](https://www.nuget.org/packages/System.Data.SqlClient) \[2\] 및 `System.Data`(.NET Framework에 포함) | [SqlClient 메트릭](https://github.com/open-telemetry/opentelemetry-dotnet-contrib/releases/tag/Instrumentation.SqlClient-1.22.0) | \* \[3\] | source | [Experimental](/docs/specs/otel/versioning-and-stability/) |

\[1\]: ASP.NET 메트릭은 `AspNet` 트레이스 계측도 활성화한 경우에만 생성된다.

\[2\]: `System.Data.SqlClient`는 [사용 중단(deprecated)](https://www.nuget.org/packages/System.Data.SqlClient/4.9.0#readme-body-tab)되었다.

\[3\]: `Microsoft.Data.SqlClient` v3.\*는 [이슈](https://github.com/open-telemetry/opentelemetry-dotnet/issues/4243) 때문에 .NET Framework에서 지원하지 않는다. `System.Data.SqlClient`는 4.8.5 버전부터 지원한다.

## 로그 계측

**상태**: [Experimental](/docs/specs/otel/versioning-and-stability/).

| ID | 계측 대상 라이브러리 | 지원 버전 | 계측 방식 | 상태 |
| --------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ------------------------ | --------------------------------------------------------- |
| `ILOGGER` | [Microsoft.Extensions.Logging](https://www.nuget.org/packages/Microsoft.Extensions.Logging) **.NET Framework에서는 지원하지 않는다** | ≥8.0.0 && < 12.0.0 | bytecode 또는 source \[1\] | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `LOG4NET` | [log4net](https://www.nuget.org/packages/log4net) \[2\] | ≥2.0.13 && < 4.0.0 | bytecode | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `NLOG`    | [NLog](https://www.nuget.org/packages/NLog) \[2\]                                                                               | ≥5.0.0 && < 7.0.0  | bytecode                 | [Experimental](/docs/specs/otel/versioning-and-stability/) |

\[1\]: ASP.NET Core 애플리케이션에서는 `ASPNETCORE_HOSTINGSTARTUPASSEMBLIES` 환경 변수를 `OpenTelemetry.AutoInstrumentation.AspNetCoreBootstrapper`로 설정하면 .NET CLR 프로파일러 없이 `LoggingBuilder` 계측을 활성화할 수 있다.

\[2\]: 계측은 트레이스 컨텍스트 주입과 로그 브리지를 모두 제공한다.

### 계측 옵션

| 환경 변수 | 설명 | 기본값 | 상태 |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | --------------------------------------------------------- |
| `OTEL_DOTNET_AUTO_ENTITYFRAMEWORKCORE_SET_DBSTATEMENT_FOR_TEXT` | Entity Framework Core 계측이 `db.statement` 속성으로 SQL 문을 전달할 수 있는지 여부다. 쿼리에는 민감한 정보가 들어 있을 수 있다. `false`로 설정하면 저장 프로시저를 실행할 때만 `db.statement`를 기록한다. | `false` | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_GRAPHQL_SET_DOCUMENT` | GraphQL 계측이 `graphql.document` 속성으로 원시 쿼리를 전달할 수 있는지 여부다. 쿼리에는 민감한 정보가 들어 있을 수 있다. | `false` | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_NPGSQL_CONTEXT_PROPAGATION` | Npgsql 계측이 비멀티플렉스 명령과 Npgsql 10 이상의 COPY 작업에서 `application_name`을 통해 W3C traceparent를 PostgreSQL로 전파하는지 여부다. \[3\] | `false` | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_ORACLEMDA_DATABASE_OPENTELEMETRY_TRACING` | Oracle Client 계측이 데이터베이스 OpenTelemetry 트레이싱을 활성화하고 컨텍스트를 서버로 전파하는지 여부다. \[1\] | `true` | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_ORACLEMDA_SET_DBSTATEMENT_FOR_TEXT` | Oracle Client 계측이 `db.statement` 속성으로 SQL 문을 전달할 수 있는지 여부다. 쿼리에는 민감한 정보가 들어 있을 수 있다. `false`로 설정하면 저장 프로시저를 실행할 때만 `db.statement`를 기록한다. | `false` | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_SQLCLIENT_SET_DBSTATEMENT_FOR_TEXT` | SQL Client 계측이 `db.statement` 속성으로 SQL 문을 전달할 수 있는지 여부다. 쿼리에는 민감한 정보가 들어 있을 수 있다. `false`로 설정하면 저장 프로시저를 실행할 때만 `db.statement`를 기록한다. **.NET Framework의 System.Data.SqlClient에서는 지원하지 않는다.** | `false` | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_TRACES_ASPNET_INSTRUMENTATION_CAPTURE_REQUEST_HEADERS` | 쉼표로 구분한 HTTP 헤더 이름 목록이다. ASP.NET 계측은 구성한 모든 헤더 이름의 HTTP 요청 헤더 값을 수집한다. | | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_TRACES_ASPNET_INSTRUMENTATION_CAPTURE_RESPONSE_HEADERS` | 쉼표로 구분한 HTTP 헤더 이름 목록이다. ASP.NET 계측은 구성한 모든 헤더 이름의 HTTP 응답 헤더 값을 수집한다. **IIS Classic 모드에서는 지원하지 않는다.** | | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_TRACES_ASPNETCORE_INSTRUMENTATION_CAPTURE_REQUEST_HEADERS` | 쉼표로 구분한 HTTP 헤더 이름 목록이다. ASP.NET Core 계측은 구성한 모든 헤더 이름의 HTTP 요청 헤더 값을 수집한다. | | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_TRACES_ASPNETCORE_INSTRUMENTATION_CAPTURE_RESPONSE_HEADERS` | 쉼표로 구분한 HTTP 헤더 이름 목록이다. ASP.NET Core 계측은 구성한 모든 헤더 이름의 HTTP 응답 헤더 값을 수집한다. | | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_TRACES_GRPCNETCLIENT_INSTRUMENTATION_CAPTURE_REQUEST_METADATA` | 쉼표로 구분한 gRPC 메타데이터 이름 목록이다. Grpc.Net.Client 계측은 구성한 모든 메타데이터 이름의 gRPC 요청 메타데이터 값을 수집한다. | | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_TRACES_GRPCNETCLIENT_INSTRUMENTATION_CAPTURE_RESPONSE_METADATA` | 쉼표로 구분한 gRPC 메타데이터 이름 목록이다. Grpc.Net.Client 계측은 구성한 모든 메타데이터 이름의 gRPC 응답 메타데이터 값을 수집한다. | | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_TRACES_HTTP_INSTRUMENTATION_CAPTURE_REQUEST_HEADERS` | 쉼표로 구분한 HTTP 헤더 이름 목록이다. HTTP Client 계측은 구성한 모든 헤더 이름의 HTTP 요청 헤더 값을 수집한다. | | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_TRACES_HTTP_INSTRUMENTATION_CAPTURE_RESPONSE_HEADERS` | 쉼표로 구분한 HTTP 헤더 이름 목록이다. HTTP Client 계측은 구성한 모든 헤더 이름의 HTTP 응답 헤더 값을 수집한다. | | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_EXPERIMENTAL_ASPNETCORE_DISABLE_URL_QUERY_REDACTION` | ASP.NET Core 계측이 `url.query` 속성 값의 민감 정보 삭제(redaction)를 끄는지 여부다. | `false` | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_EXPERIMENTAL_HTTPCLIENT_DISABLE_URL_QUERY_REDACTION` | HTTP 클라이언트 계측이 `url.full` 속성 값의 민감 정보 삭제를 끄는지 여부다. | `false` | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_EXPERIMENTAL_ASPNET_DISABLE_URL_QUERY_REDACTION` | ASP.NET 계측이 `url.query` 속성 값의 민감 정보 삭제를 끄는지 여부다. | `false` | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_EXPERIMENTAL_SQLCLIENT_ENABLE_TRACE_CONTEXT_PROPAGATION` | .NET Framework 전용. `SQLCLIENT` 계측이 SQL Server로의 컨텍스트 전파를 켜는지 여부다. | `false` | [Experimental](/docs/specs/otel/versioning-and-stability/) |
| `OTEL_DOTNET_AUTO_SQLCLIENT_NETFX_ILREWRITE_ENABLED`                              | \[2\]                                                                                                                                                                                                                                                                                                | `false`       | [Experimental](/docs/specs/otel/versioning-and-stability/) |

\[1\]: 이 기능은 `23.26.200` 이상 패키지에서만 지원한다. 또한 Oracle AI Database 26ai 서버가 필요하다.

\[2\]: `db.query.text`와 `db.query.summary`를 채우는 데 필요한 `SqlClient` 계측용 `CommandText`가 있도록, .NET Framework에서 `SqlCommand`의 IL 재작성을 활성화한다. 이전에는 `CommandText`를 저장 프로시저에서만 사용할 수 있었다. 이 설정을 활성화하면 원시 쿼리에서도 사용할 수 있다. 이 설정은 [`SqlEventSource`](https://github.com/dotnet/SqlClient/blob/v1.0.19239.1/src/Microsoft.Data.SqlClient/netfx/src/Microsoft/Data/SqlClient/SqlCommand.cs#L6369)가 내보내는 이벤트의 동작을 바꾸므로, 이 메커니즘을 사용한다면 애플리케이션의 다른 부분에 영향을 줄 수 있다.

\[3\]: OpenTelemetry Collector Contrib의 PostgreSQL 리시버는 [`db.server.query_sample` 이벤트](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/42f949127580c0d00088b785cd0b35842dc0ddb8/receiver/postgresqlreceiver/metadata.yaml)에서 이 값을 `postgresql.application_name`으로 노출한다. 쿼리 샘플 수집은 기본으로 비활성화되어 있으며 `pg_monitor`가 필요하다. [고정된 버전의 리시버 구성](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/42f949127580c0d00088b785cd0b35842dc0ddb8/receiver/postgresqlreceiver/README.md)을 참고한다. 전파는 계측하는 각 작업 전에 Npgsql의 동기 [`ExecuteInternalCommand` 경로](https://github.com/npgsql/npgsql/blob/d3768398c17877b3a916c3c4d87e8e11698991fc/src/Npgsql/Internal/NpgsqlConnector.cs#L2864-L2875)를 통해 `SET application_name`을 실행한다. Npgsql은 이 명령을 플러시하고 `CommandComplete`와 `ReadyForQuery` 응답을 기다리므로, 전파는 계측하는 작업마다 데이터베이스 왕복을 한 번 추가한다. 애플리케이션의 SQL은 변경하거나 앞에 덧붙이거나 결합하지 않는다. Npgsql이 사용자 작업을 끝낼 때, 아직 커넥터를 소유한 상태에서 계측이 같은 경로로 `RESET application_name`을 실행한다. 이 때문에 전파한 작업마다 정리용 왕복이 한 번 더 추가되며, 제어가 호출자에게 돌아가거나 커넥터가 다른 작업에 사용되기 전에 값이 연결을 열 때 구성한 세션 기본값으로 초기화된다. PostgreSQL의 [`RESET`](https://www.postgresql.org/docs/18/sql-reset.html)은 이후에 `SET`으로 지정한 값을 복원하지 않는다. 따라서 이 옵션을 활성화하면 애플리케이션 코드가 런타임에 `application_name`을 변경한 내용을 덮어쓸 수 있다. Npgsql의 [`EndUserAction` 라이프사이클](https://github.com/npgsql/npgsql/blob/d3768398c17877b3a916c3c4d87e8e11698991fc/src/Npgsql/Internal/NpgsqlConnector.cs#L2687-L2724)을 참고한다. 이 내부 명령은 PostgreSQL의 Simple Query 흐름을 사용하며, 이 흐름은 이전의 이름 없는 문(statement)과 포털을 폐기한다. Npgsql이 명시적으로 준비했거나 자동으로 준비한 문은 이름이 있으며 물리 연결에 계속 연결되어 있다. PostgreSQL의 [확장 쿼리 프로토콜 규칙](https://www.postgresql.org/docs/17/protocol-flow.html#PROTOCOL-FLOW-EXT-QUERY)과 Npgsql의 [준비된 문 문서](https://www.npgsql.org/doc/prepare.html)를 참고한다. `SET`과 `RESET`은 실제 PostgreSQL 문이므로, 짧은 실행 시간 동안 폴링하는 관찰자는 이론적으로 이를 샘플링할 수 있다. 트랜잭션이 실패한 상태에서는 `ROLLBACK`이 먼저 실행될 수 있도록 정리를 미루고, 복구 작업이 성공적으로 끝날 때 실행한다. Npgsql 10 이상의 COPY 작업은 [`TraceCopyStart` 라이프사이클](https://github.com/npgsql/npgsql/blob/d3768398c17877b3a916c3c4d87e8e11698991fc/src/Npgsql/Internal/NpgsqlConnector.cs#L2964-L2980)을 통해 다룬다. 멀티플렉싱은 지원하지 않는다. `application_name`은 물리 세션 상태인데, Npgsql은 하나의 [멀티플렉싱 루프](https://github.com/npgsql/npgsql/blob/d3768398c17877b3a916c3c4d87e8e11698991fc/src/Npgsql/MultiplexingDataSource.cs#L176-L199)에서 같은 커넥터에 여러 논리 명령을 쓸 수 있기 때문이다. 계측은 멀티플렉스 커넥터를 감지하면 안전하게 전파를 건너뛰고 경고를 한 번 기록한다.
