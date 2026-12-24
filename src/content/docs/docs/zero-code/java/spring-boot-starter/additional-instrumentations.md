---
title: 추가 계측
---

OpenTelemetry Spring Boot 스타터는 [기본 제공 계측](/docs/zero-code/java/spring-boot-starter/out-of-the-box-instrumentation/)을 제공하며, 여기에 추가 계측을 더해 보강할 수 있다.

## Log4j2 계측

`log4j2.xml` 파일에 OpenTelemetry appender를 추가해야 한다.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<Configuration status="WARN" packages="io.opentelemetry.instrumentation.log4j.appender.v2_17">
    <Appenders>
        <OpenTelemetry name="OpenTelemetryAppender"/>
    </Appenders>
    <Loggers>
        <Root>
            <AppenderRef ref="OpenTelemetryAppender" level="All"/>
        </Root>
    </Loggers>
</Configuration>
```

OpenTelemetry appender의 더 많은 구성 옵션은 [Log4j](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/instrumentation/log4j/log4j-appender-2.17/library/README.md) 계측 라이브러리에서 확인할 수 있다.

<div class="otel-tabs">
<input type="radio" name="tabs-136" id="tab-136-1" checked /><label for="tab-136-1">Properties</label>
<section>

`OpenTelemetry` 인스턴스로 Log4j OpenTelemetry appender를 구성하는 기능을 활성화한다.

```yaml
otel:
  instrumentation:
    log4j-appender:
      enabled: true # default: true
```

</section>
<input type="radio" name="tabs-136" id="tab-136-2" /><label for="tab-136-2">Declarative Configuration</label>
<section>

[선언적 구성](/docs/zero-code/java/spring-boot-starter/declarative-configuration/)에서는 중앙 집중식 계측 목록으로 Log4j를 활성화하거나 비활성화한다.

```yaml
otel:
  distribution:
    spring_starter:
      instrumentation:
        disabled:
          - log4j_appender
```

</section>
</div>

## 계측 라이브러리

[OpenTelemetry 계측 라이브러리](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/docs/supported-libraries.md#libraries--frameworks)를 사용해 다른 계측도 구성할 수 있다.
