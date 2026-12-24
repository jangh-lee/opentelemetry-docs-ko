---
title: 애플리케이션 서버 구성
description: Java 애플리케이션 서버에서 에이전트 경로를 정의하는 방법을 알아본다
sidebar:
  label: 앱 서버 구성
---

Java 애플리케이션 서버에서 실행되는 앱을 Java 에이전트로 계측할 때는 JVM 인자에 `javaagent` 경로를 추가해야 한다. 추가하는 방법은 서버마다 다르다.

## JBoss EAP / WildFly

standalone 구성 파일 끝에 `javaagent` 인자를 추가할 수 있다.

<div class="otel-tabs">
<input type="radio" name="tabs-131" id="tab-131-1" checked /><label for="tab-131-1">Linux</label>
<section>

```sh
# standalone.conf에 추가
JAVA_OPTS="$JAVA_OPTS -javaagent:/path/to/opentelemetry-javaagent.jar"
```

</section>
<input type="radio" name="tabs-131" id="tab-131-2" /><label for="tab-131-2">Windows</label>
<section>

```bat
rem Add to standalone.conf.bat
set "JAVA_OPTS=%JAVA_OPTS% -javaagent:<Drive>:\path\to\opentelemetry-javaagent.jar"
```

</section>
</div>

## Jetty

Java 에이전트 경로를 정의하려면 `-javaagent` 인자를 사용한다.

```shell
java -javaagent:/path/to/opentelemetry-javaagent.jar -jar start.jar
```

`jetty.sh` 파일로 Jetty를 시작한다면 `\<jetty_home\>/bin/jetty.sh` 파일에 다음 줄을 추가한다.

```shell
JAVA_OPTIONS="${JAVA_OPTIONS} -javaagent:/path/to/opentelemetry-javaagent.jar"
```

start.ini 파일로 JVM 인자를 정의한다면 `--exec` 옵션 뒤에 `javaagent` 인자를 추가한다.

```ini
#===========================================================
# Jetty start.ini 파일 예시
#-----------------------------------------------------------
--exec
-javaagent:/path/to/opentelemetry-javaagent.jar
```

## Glassfish / Payara

`asadmin` 도구로 Java 에이전트 경로를 추가한다.

<div class="otel-tabs">
<input type="radio" name="tabs-132" id="tab-132-1" checked /><label for="tab-132-1">Linux</label>
<section>

```sh
<server_install_dir>/bin/asadmin create-jvm-options "-javaagent\:/path/to/opentelemetry-javaagent.jar"
```

</section>
<input type="radio" name="tabs-132" id="tab-132-2" /><label for="tab-132-2">Windows</label>
<section>

```powershell
<server_install_dir>\bin\asadmin.bat create-jvm-options '-javaagent\:<Drive>\:\\path\\to\\opentelemetry-javaagent.jar'
```

</section>
</div>

관리 콘솔에서 `-javaagent` 인자를 추가할 수도 있다. 예를 들면 다음과 같다.

1.  <http://localhost:4848>에서 GlassFish Admin Console을 연다.
2.  **Configurations > server-config > JVM Settings**로 이동한다.
3.  **JVM Options > Add JVM Option**을 선택한다.
4.  에이전트 경로를 입력한다.
    `-javaagent:/path/to/opentelemetry-javaagent.jar`
5.  **Save**를 누르고 서버를 다시 시작한다.

도메인 디렉터리의 domain.xml 파일에 에이전트용 `<jmv-options>` 항목이 있는지 확인한다.

## Tomcat / TomEE

시작 스크립트에 Java 에이전트 경로를 추가한다. 구성 방법은 설치 방식에 따라 다르다.

**패키지 관리자로 설치한 경우**(apt-get/yum), `/etc/tomcat*/tomcat*.conf`에 추가한다.

```sh
JAVA_OPTS="$JAVA_OPTS -javaagent:/path/to/opentelemetry-javaagent.jar"
```

**다운로드해 설치한 경우**, `<tomcat>/bin/setenv.sh`(Linux) 또는 `<tomcat>/bin/setenv.bat`(Windows)를 만들거나 수정한다.

<div class="otel-tabs">
<input type="radio" name="tabs-133" id="tab-133-1" checked /><label for="tab-133-1">Linux</label>
<section>

```sh
# <tomcat_home>/bin/setenv.sh에 추가
CATALINA_OPTS="$CATALINA_OPTS -javaagent:/path/to/opentelemetry-javaagent.jar"
```

</section>
<input type="radio" name="tabs-133" id="tab-133-2" /><label for="tab-133-2">Windows</label>
<section>

```bat
rem Add to <tomcat_home>\bin\setenv.bat
set CATALINA_OPTS=%CATALINA_OPTS% -javaagent:"<Drive>:\path\to\opentelemetry-javaagent.jar"
```

</section>
</div>

**Windows 서비스로 설치한 경우**, `<tomcat>/bin/tomcat*w.exe`를 사용해 Java 탭의 Java Options에 `-javaagent:<Drive>:\path\to\opentelemetry-javaagent.jar`를 추가한다.

## WebLogic

도메인 시작 스크립트에 Java 에이전트 경로를 추가한다.

<div class="otel-tabs">
<input type="radio" name="tabs-134" id="tab-134-1" checked /><label for="tab-134-1">Linux</label>
<section>

```sh
# <domain_home>/bin/startWebLogic.sh에 추가
export JAVA_OPTIONS="$JAVA_OPTIONS -javaagent:/path/to/opentelemetry-javaagent.jar"
```

</section>
<input type="radio" name="tabs-134" id="tab-134-2" /><label for="tab-134-2">Windows</label>
<section>

```bat
rem Add to <domain_home>\bin\startWebLogic.cmd
set JAVA_OPTIONS=%JAVA_OPTIONS% -javaagent:"<Drive>:\path\to\opentelemetry-javaagent.jar"
```

</section>
</div>

관리 서버 인스턴스에는 관리 콘솔에서 `-javaagent` 인자를 추가한다.

Java 에이전트로 WebLogic JMX 메트릭을 수집하려면 도메인의 `PlatformMBeanServerUsed` JMX 설정이 `true`인지 확인한다(WebLogic Server 10.3.3.0 이상의 기본값). JVM에 `-Dcom.sun.management.jmxremote`도 전달한다면, WebLogic이 플랫폼 `MBeanServer`를 초기화하도록 `-Djavax.management.builder.initial=weblogic.management.jmx.mbeanserver.WLSMBeanServerBuilder`를 추가한다.

## WebSphere Liberty Profile

`jvm.options` 파일에 Java 에이전트 경로를 추가한다. 단일 서버는 `${server.config.dir}/jvm.options`를, 모든 서버는 `${wlp.install.dir}/etc/jvm.options`를 편집한다.

```ini
-javaagent:/path/to/opentelemetry-javaagent.jar
```

파일을 저장한 뒤 서버를 다시 시작한다.

## WebSphere Traditional

WebSphere Admin Console을 열고 다음 단계를 따른다.

1.  **Servers > Server type > WebSphere application servers**로 이동한다.
2.  서버를 선택한다.
3.  **Java and Process Management > Process Definition**으로 이동한다.
4.  **Java Virtual Machine**을 선택한다.
5.  **Generic JVM arguments**에 에이전트 경로를 입력한다.
    `-javaagent:/path/to/opentelemetry-javaagent.jar`.
6.  구성을 저장하고 서버를 다시 시작한다.

## 사전 정의된 JMX 메트릭 활성화

Java 에이전트에는 널리 쓰이는 여러 애플리케이션 서버용으로 사전 정의한 JMX 메트릭 구성이 포함되어 있다. JMX 메트릭 수집은 `otel.instrumentation.jmx.enabled` 계측 셀렉터로 제어한다(기본값 `true`). 번들로 제공하는 안정 JMX 메트릭은 자동으로 수집된다. 단, `runtime-telemetry`와 겹치는 JMX 기반 `jvm` 정의는 제외한다.

사전 정의된 애플리케이션 서버 메트릭은 현재 불안정(실험적) 상태이며, `otel.jmx.metrics.experimental.included` 시스템 속성으로 메트릭 이름 패턴을 지정해 옵트인해야 한다. 예를 들면 다음과 같다.

```bash
$ java -javaagent:path/to/opentelemetry-javaagent.jar \
     -Dotel.jmx.metrics.experimental.included=jetty.*,tomcat.*,weblogic.* \
     ... \
     -jar myapp.jar
```

다음 애플리케이션 서버에는 사전 정의된 JMX 메트릭 정의가 있다.

- [`jetty`](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/instrumentation/jmx-metrics/library/jetty.md)
- [`tomcat`](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/instrumentation/jmx-metrics/library/tomcat.md)
- [`weblogic`](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/instrumentation/jmx-metrics/library/weblogic.md)
- [`wildfly`](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/instrumentation/jmx-metrics/library/wildfly.md)

:::note
이 목록이 전부는 아니며, 다른 JMX 대상 시스템도 지원한다.
:::

각 애플리케이션 서버에서 추출하는 메트릭 목록은 앞의 이름을 선택하거나 [추가 세부 정보와 사용자 정의 기능](https://github.com/open-telemetry/opentelemetry-java-instrumentation/tree/main/instrumentation/jmx-metrics#predefined-metrics)을 참고한다.
