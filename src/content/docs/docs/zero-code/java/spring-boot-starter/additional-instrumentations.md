---
title: Additional instrumentation
---

The OpenTelemetry Spring Boot starter provides
[out of the box instrumentation](/docs/zero-code/java/spring-boot-starter/out-of-the-box-instrumentation/) that you can
augment with additional instrumentations.

## Log4j2 Instrumentation

You have to add the OpenTelemetry appender to your `log4j2.xml` file:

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

You can find more configuration options for the OpenTelemetry appender in the
[Log4j](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/instrumentation/log4j/log4j-appender-2.17/library/README.md)
instrumentation library.

<div class="otel-tabs">
<input type="radio" name="tabs-136" id="tab-136-1" checked /><label for="tab-136-1">Properties</label>
<section>

Enables the configuration of the Log4j OpenTelemetry appender with an
`OpenTelemetry` instance:

```yaml
otel:
  instrumentation:
    log4j-appender:
      enabled: true # default: true
```

</section>
<input type="radio" name="tabs-136" id="tab-136-2" /><label for="tab-136-2">Declarative Configuration</label>
<section>

In [declarative configuration](/docs/zero-code/java/spring-boot-starter/declarative-configuration/), use the
centralized instrumentation lists to enable or disable Log4j:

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

## Instrumentation libraries

You can configure other instrumentations using
[OpenTelemetry instrumentation libraries](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/docs/supported-libraries.md#libraries--frameworks).
