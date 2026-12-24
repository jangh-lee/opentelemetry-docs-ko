---
title: 특정 계측 억제
sidebar:
  label: 계측 억제
---

## 에이전트 전체 비활성화

- 시스템 속성: `otel.javaagent.enabled`
- 환경 변수: `OTEL_JAVAAGENT_ENABLED`

에이전트를 완전히 비활성화하려면 값을 `false`로 설정한다.

## 특정 계측만 활성화

기본 자동 계측을 모두 비활성화하고 개별 계측만 선택해 다시 활성화할 수 있다. 시작 오버헤드를 줄이거나 어떤 계측을 적용할지 더 세밀하게 제어하려는 경우에 유용하다.

- 시스템 속성: `otel.instrumentation.common.default-enabled`
- 환경 변수: `OTEL_INSTRUMENTATION_COMMON_DEFAULT_ENABLED`

에이전트의 모든 계측을 비활성화하려면 `false`로 설정한다.

- 시스템 속성: `otel.instrumentation.[name].enabled`
- 환경 변수: `OTEL_INSTRUMENTATION_[NAME]_ENABLED`

원하는 계측을 개별로 활성화하려면 `true`로 설정한다.

:::caution
일부 계측은 다른 계측이 있어야 올바르게 동작한다. 계측을 선택적으로 활성화할 때는 전이 의존성도 활성화해야 한다. 이 의존 관계를 파악하는 일은 사용자의 몫이다. 이는 고급 사용법이며 대부분의 사용자에게는 권장하지 않는다.
:::

## 수동 계측만 활성화

`-Dotel.instrumentation.common.default-enabled=false -Dotel.instrumentation.opentelemetry-api.enabled=true -Dotel.instrumentation.opentelemetry-instrumentation-annotations.enabled=true`를 사용하면 모든 자동 계측을 억제하면서 `@WithSpan`과 일반 API 호출을 통한 수동 계측은 지원할 수 있다.

<a id="suppressing-specific-agent-instrumentation"></a>

## 특정 에이전트 계측 억제

특정 라이브러리의 에이전트 계측을 억제할 수 있다.

- 시스템 속성: `otel.instrumentation.[name].enabled`
- 환경 변수: `OTEL_INSTRUMENTATION_[NAME]_ENABLED`

특정 라이브러리의 에이전트 계측을 억제하려면 `false`로 설정한다. 여기서 `[name]`은 해당 계측 이름이다.

| 라이브러리/프레임워크 | 계측 이름 |
| ------------------------------------------------ | ------------------------------------------- |
| 추가 메서드 트레이싱 | `methods` |
| 추가 트레이싱 어노테이션 | `external-annotations` |
| Activej HTTP                                     | `activej-http`                              |
| Avaje Jex                                        | `avaje-jex`                                 |
| Akka Actor                                       | `akka-actor`                                |
| Akka HTTP                                        | `akka-http`                                 |
| Alibaba Druid                                    | `alibaba-druid`                             |
| Apache Axis2                                     | `axis2`                                     |
| Apache Camel                                     | `camel`                                     |
| Apache Cassandra                                 | `cassandra`                                 |
| Apache CXF                                       | `cxf`                                       |
| Apache DBCP                                      | `apache-dbcp`                               |
| Apache Dubbo                                     | `apache-dubbo`                              |
| Apache ElasticJob                                | `apache-elasticjob`                         |
| Apache Geode                                     | `geode`                                     |
| Apache HttpAsyncClient                           | `apache-httpasyncclient`                    |
| Apache HttpClient                                | `apache-httpclient`                         |
| Apache Iceberg                                   | `iceberg`                                   |
| Apache Kafka                                     | `kafka`                                     |
| Apache MyFaces                                   | `jsf-myfaces`                               |
| Apache Pekko Actor                               | `pekko-actor`                               |
| Apache Pekko HTTP                                | `pekko-http`                                |
| Apache Pulsar                                    | `pulsar`                                    |
| Apache RocketMQ                                  | `rocketmq-client`                           |
| Apache Shenyu                                    | `apache-shenyu`                             |
| Apache Struts 2                                  | `struts`                                    |
| Apache Tapestry                                  | `tapestry`                                  |
| Apache Tomcat                                    | `tomcat`                                    |
| Apache Wicket                                    | `wicket`                                    |
| Armeria                                          | `armeria`                                   |
| AsyncHttpClient (AHC)                            | `async-http-client`                         |
| AWS Lambda                                       | `aws-lambda`                                |
| AWS SDK                                          | `aws-sdk`                                   |
| Azure SDK                                        | `azure-core`                                |
| Clickhouse Client                                | `clickhouse`                                |
| Couchbase                                        | `couchbase`                                 |
| C3P0                                             | `c3p0`                                      |
| Dropwizard Views                                 | `dropwizard-views`                          |
| Dropwizard Metrics                               | `dropwizard-metrics`                        |
| Eclipse Grizzly                                  | `grizzly`                                   |
| Eclipse Jersey                                   | `jersey`                                    |
| Eclipse Jetty                                    | `jetty`                                     |
| Eclipse Jetty HTTP Client                        | `jetty-httpclient`                          |
| Eclipse Metro                                    | `metro`                                     |
| Eclipse Mojarra                                  | `jsf-mojarra`                               |
| Eclipse Vert.x HttpClient                        | `vertx-http-client`                         |
| Eclipse Vert.x Kafka Client                      | `vertx-kafka-client`                        |
| Eclipse Vert.x Redis Client                      | `vertx-redis-client`                        |
| Eclipse Vert.x RxJava                            | `vertx-rx-java`                             |
| Eclipse Vert.x SQL Client                        | `vertx-sql-client`                          |
| Eclipse Vert.x Web                               | `vertx-web`                                 |
| Elasticsearch API client                         | `elasticsearch-api-client`                  |
| Elasticsearch client                             | `elasticsearch-transport`                   |
| Elasticsearch REST client                        | `elasticsearch-rest`                        |
| Failsafe                                         | `failsafe`                                  |
| Finagle                                          | `finagle-http`                              |
| Google Guava                                     | `guava`                                     |
| Google HTTP client                               | `google-http-client`                        |
| Google Web Toolkit                               | `gwt`                                       |
| Grails                                           | `grails`                                    |
| GraphQL Java                                     | `graphql-java`                              |
| GRPC                                             | `grpc`                                      |
| Helidon                                          | `helidon`                                   |
| Hibernate                                        | `hibernate`                                 |
| Hibernate Reactive                               | `hibernate-reactive`                        |
| HikariCP                                         | `hikaricp`                                  |
| InfluxDB                                         | `influxdb`                                  |
| Java HTTP Client                                 | `java-http-client`                          |
| Java HTTP Server                                 | `java-http-server`                          |
| Java `HttpURLConnection`                         | `http-url-connection`                       |
| Java JDBC                                        | `jdbc`                                      |
| Java JDBC `DataSource`                           | `jdbc-datasource`                           |
| Java RMI                                         | `rmi`                                       |
| Java Runtime                                     | `runtime-telemetry`                         |
| Java Servlet                                     | `servlet`                                   |
| java.util.concurrent | `executors` |
| java.util.logging | `java-util-logging` |
| Javalin                                          | `javalin`                                   |
| JAX-RS (Client)                                  | `jaxrs-client`                              |
| JAX-RS (Server)                                  | `jaxrs`                                     |
| JAX-WS                                           | `jaxws`                                     |
| JBoss Logging Appender                           | `jboss-logmanager-appender`                 |
| JBoss Logging MDC                                | `jboss-logmanager-mdc`                      |
| JFinal                                           | `jfinal`                                    |
| JMS                                              | `jms`                                       |
| Jodd HTTP                                        | `jodd-http`                                 |
| JSP                                              | `jsp`                                       |
| K8s Client                                       | `kubernetes-client`                         |
| Ktor                                             | `ktor`                                      |
| kotlinx.coroutines | `kotlinx-coroutines` |
| Log4j Appender                                   | `log4j-appender`                            |
| Log4j MDC (1.x)                                  | `log4j-mdc`                                 |
| Log4j Context Data (2.x)                         | `log4j-context-data`                        |
| Logback Appender                                 | `logback-appender`                          |
| Logback MDC                                      | `logback-mdc`                               |
| Micrometer                                       | `micrometer`                                |
| MongoDB                                          | `mongo`                                     |
| MyBatis                                          | `mybatis`                                   |
| NATS Client                                      | `nats`                                      |
| Netflix Hystrix                                  | `hystrix`                                   |
| Netty                                            | `netty`                                     |
| OkHttp                                           | `okhttp`                                    |
| OpenLiberty                                      | `liberty`                                   |
| OpenAI                                           | `openai`                                    |
| OpenSearch Java                                  | `opensearch-java`                           |
| OpenSearch REST                                  | `opensearch-rest`                           |
| OpenTelemetry Extension Annotations              | `opentelemetry-extension-annotations`       |
| OpenTelemetry Instrumentation Annotations        | `opentelemetry-instrumentation-annotations` |
| OpenTelemetry API                                | `opentelemetry-api`                         |
| Oracle UCP                                       | `oracle-ucp`                                |
| OSHI (Operating System and Hardware Information) | `oshi`                                      |
| Payara                                           | `payara`                                    |
| Play Framework                                   | `play`                                      |
| Play WS HTTP Client                              | `play-ws`                                   |
| Powerjob                                         | `powerjob`                                  |
| Quarkus                                          | `quarkus`                                   |
| Quartz                                           | `quartz`                                    |
| R2DBC                                            | `r2dbc`                                     |
| RabbitMQ Client                                  | `rabbitmq`                                  |
| Ratpack                                          | `ratpack`                                   |
| ReactiveX RxJava                                 | `rxjava`                                    |
| Reactor                                          | `reactor`                                   |
| Reactor Kafka                                    | `reactor-kafka`                             |
| Reactor Netty                                    | `reactor-netty`                             |
| Redis Jedis                                      | `jedis`                                     |
| Redis Lettuce                                    | `lettuce`                                   |
| Rediscala                                        | `rediscala`                                 |
| Redisson                                         | `redisson`                                  |
| Restlet                                          | `restlet`                                   |
| Scala ForkJoinPool                               | `scala-fork-join`                           |
| Spark Web Framework                              | `spark`                                     |
| Spring Batch                                     | `spring-batch`                              |
| Spring Boot Actuator Autoconfigure               | `spring-boot-actuator-autoconfigure`        |
| Spring Cloud AWS                                 | `spring-cloud-aws`                          |
| Spring Cloud Gateway                             | `spring-cloud-gateway`                      |
| Spring Core                                      | `spring-core`                               |
| Spring Data                                      | `spring-data`                               |
| Spring JMS                                       | `spring-jms`                                |
| Spring Integration                               | `spring-integration`                        |
| Spring Kafka                                     | `spring-kafka`                              |
| Spring Pulsar                                    | `spring-pulsar`                             |
| Spring RabbitMQ                                  | `spring-rabbit`                             |
| Spring RMI                                       | `spring-rmi`                                |
| Spring Scheduling                                | `spring-scheduling`                         |
| Spring Security Config                           | `spring-security-config`                    |
| Spring Web                                       | `spring-web`                                |
| Spring WebFlux                                   | `spring-webflux`                            |
| Spring Web MVC                                   | `spring-webmvc`                             |
| Spring Web Services                              | `spring-ws`                                 |
| Spymemcached                                     | `spymemcached`                              |
| Tomcat JDBC                                      | `tomcat-jdbc`                               |
| Twilio SDK                                       | `twilio`                                    |
| Twitter Finatra                                  | `finatra`                                   |
| Undertow                                         | `undertow`                                  |
| Vaadin                                           | `vaadin`                                    |
| Vibur DBCP                                       | `vibur-dbcp`                                |
| XXL-JOB                                          | `xxl-job`                                   |
| ZIO                                              | `zio`                                       |

**참고:** 환경 변수를 사용할 때는 대시(`-`)를 밑줄(`_`)로 바꿔야 한다. 예를 들어 `akka-actor` 라이브러리의 트레이스를 억제하려면 `OTEL_INSTRUMENTATION_AKKA_ACTOR_ENABLED`를 `false`로 설정한다.

<a id="suppressing-controller-andor-view-spans"></a>

## 컨트롤러 및 뷰 스팬 억제

일부 계측(예: Spring Web MVC 계측)은 컨트롤러 및 뷰 실행을 수집하는 [SpanKind.Internal](/docs/specs/otel/trace/api/#spankind) 스팬을 만든다. 이 스팬은 아래 구성 설정으로 억제할 수 있다. 계측 전체를 억제하면 부모 [SpanKind.Server](/docs/specs/otel/trace/api/#spankind) 스팬에서 `http.route`와 관련 스팬 이름을 수집하는 기능까지 비활성화되지만, 이 설정은 그렇지 않다.

- 시스템 속성: `otel.instrumentation.common.experimental.controller-telemetry.enabled`
- 환경 변수: `OTEL_INSTRUMENTATION_COMMON_EXPERIMENTAL_CONTROLLER_TELEMETRY_ENABLED`
- 기본값: `false`

컨트롤러 텔레메트리를 활성화하려면 `true`로 설정한다.

- 시스템 속성: `otel.instrumentation.common.experimental.view-telemetry.enabled`
- 환경 변수: `OTEL_INSTRUMENTATION_COMMON_EXPERIMENTAL_VIEW_TELEMETRY_ENABLED`
- 기본값: `false`

뷰 텔레메트리를 활성화하려면 `true`로 설정한다.

## 계측 스팬 억제 동작

이 에이전트가 계측하는 일부 라이브러리는 내부에서 더 낮은 수준의 라이브러리를 사용하는데, 그 라이브러리도 계측 대상이다. 그러면 보통 중복된 텔레메트리 데이터를 담은 중첩 스팬이 생긴다. 예:

- Reactor Netty HTTP 클라이언트 계측이 만든 스팬에는 Netty 계측이 만든 중복 HTTP 클라이언트 스팬이 생긴다.
- AWS SDK 계측이 만든 Dynamo DB 스팬에는 내부 HTTP 클라이언트 라이브러리(이것도 계측된다)가 만든 자식 HTTP 클라이언트 스팬이 생긴다.
- Tomcat 계측이 만든 스팬에는 범용 Servlet API 계측이 만든 중복 HTTP 서버 스팬이 생긴다.

Java 에이전트는 텔레메트리 데이터를 중복하는 중첩 스팬을 감지해 억제함으로써 이런 상황을 막는다. 억제 동작은 다음 구성 옵션으로 설정할 수 있다.

- 시스템 속성: `otel.instrumentation.experimental.span-suppression-strategy`
- 환경 변수: `OTEL_INSTRUMENTATION_EXPERIMENTAL_SPAN_SUPPRESSION_STRATEGY`

Java 에이전트의 스팬 억제 전략이다. 다음 세 가지 전략을 지원한다.

- `semconv`: 에이전트가 중복된 시맨틱 컨벤션을 억제한다. Java 에이전트의 기본 동작이다.
- `span-kind`: 에이전트가 같은 종류의 스팬을 억제한다(`INTERNAL` 제외).
- `none`: 에이전트가 아무것도 억제하지 않는다. **중복 텔레메트리 데이터가 많이 생기므로 디버깅 외의 목적으로는 이 옵션을 권장하지 않는다**.

예를 들어 내부에서 Reactor Netty HTTP 클라이언트를 사용하는 데이터베이스 클라이언트를 계측한다고 하자. Reactor Netty는 다시 Netty를 사용한다.

기본 `semconv` 억제 전략을 사용하면 중첩된 `CLIENT` 스팬 2개가 생긴다.

- 데이터베이스 클라이언트 계측이 내보낸, 데이터베이스 클라이언트 시맨틱 속성이 있는 `CLIENT` 스팬
- Reactor Netty 계측이 내보낸, HTTP 클라이언트 시맨틱 속성이 있는 `CLIENT` 스팬

Netty 계측은 Reactor Netty HTTP 클라이언트 계측과 중복되므로 억제된다.

`span-kind` 억제 전략을 사용하면 스팬 하나만 생긴다.

- 데이터베이스 클라이언트 계측이 내보낸, 데이터베이스 클라이언트 시맨틱 속성이 있는 `CLIENT` 스팬

Reactor Netty와 Netty 계측도 `CLIENT` 스팬을 내보내므로 둘 다 억제된다.

마지막으로 `none` 억제 전략을 사용하면 스팬 3개가 생긴다.

- 데이터베이스 클라이언트 계측이 내보낸, 데이터베이스 클라이언트 시맨틱 속성이 있는 `CLIENT` 스팬
- Reactor Netty 계측이 내보낸, HTTP 클라이언트 시맨틱 속성이 있는 `CLIENT` 스팬
- Netty 계측이 내보낸, HTTP 클라이언트 시맨틱 속성이 있는 `CLIENT` 스팬
