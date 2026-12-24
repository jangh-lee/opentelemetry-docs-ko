---
title: 관리
description: 대규모 OpenTelemetry 컬렉터 배포를 관리하는 방법
---

이 문서는 대규모 OpenTelemetry 컬렉터(Collector) 배포를 관리하는 방법을 설명한다.

이 페이지를 최대한 활용하려면 컬렉터를 설치하고 구성하는 방법을 알아야 한다. 이 주제는 다른 곳에서 다룬다.

- [빠른 시작](/docs/collector/quick-start/): OpenTelemetry 컬렉터를
  설치하는 방법.
- [구성](/docs/collector/configuration/): OpenTelemetry 컬렉터를 구성하고
  텔레메트리 파이프라인을 설정하는 방법.

## 기본 사항

대규모 텔레메트리 수집에서 에이전트를 관리하려면 체계적인 접근이 필요하다. 일반적인 에이전트 관리 작업은 다음과 같다.

1. 에이전트 정보와 구성 조회. 에이전트 정보에는 버전, 운영 체제 관련 정보,
   기능 등이 포함될 수 있다. 에이전트의 구성은 텔레메트리 수집 설정을 말하며,
   OpenTelemetry 컬렉터 [구성](/docs/collector/configuration/)이 그 예다.
1. 에이전트 업그레이드/다운그레이드와 에이전트 전용 패키지(기본 에이전트
   기능과 플러그인 포함) 관리.
1. 에이전트에 새 구성 적용. 환경 변화나 정책 변경 때문에 필요할 수 있다.
1. 에이전트의 상태 및 성능 모니터링. 일반적으로 CPU와 메모리 사용량, 그리고
   처리 속도나 백프레셔 관련 정보 같은 에이전트 전용 메트릭을 본다.
1. TLS 인증서 처리(폐기와 교체) 같은 컨트롤 플레인과 에이전트 사이의 연결
   관리.

모든 유스케이스에 위의 에이전트 관리 작업을 전부 지원해야 하는 것은 아니다. OpenTelemetry에서 작업 *4. 상태 및 성능 모니터링*은 OpenTelemetry를 사용해 수행하는 것이 이상적이다.

<a id="opamp"></a>

## OpAMP

옵저버빌리티 벤더와 클라우드 제공업체는 에이전트 관리를 위한 독점 솔루션을 제공한다. 오픈 소스 옵저버빌리티 분야에는 에이전트 관리에 사용할 수 있는 새로운 표준인 [Open Agent Management
Protocol](https://github.com/open-telemetry/opamp-spec)(OpAMP)이 있다.

[OpAMP 명세](/docs/specs/opamp/)는 텔레메트리 데이터 에이전트 무리를 관리하는 방법을 정의한다. 이 에이전트는 [OpenTelemetry 컬렉터](/docs/collector/), Fluent Bit 또는 다른 에이전트를 임의로 조합한 것일 수 있다.

:::note
여기서 "에이전트"라는 용어는 OpAMP에 응답하는 OpenTelemetry 컴포넌트를 통칭한다. 컬렉터일 수도 있고 SDK 컴포넌트일 수도 있다.
:::

OpAMP는 HTTP와 WebSocket 통신을 지원하는 클라이언트/서버 프로토콜이다.

- **OpAMP 서버**는 컨트롤 플레인의 일부이며 오케스트레이터 역할을 하면서
  텔레메트리 에이전트 무리를 관리한다.
- **OpAMP 클라이언트**는 데이터 플레인의 일부다. OpAMP의 클라이언트 측은
  [OpenTelemetry 컬렉터의 OpAMP
  지원](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/cmd/opampsupervisor/specification/README.md)처럼 프로세스 내부에 구현할 수 있다. 또는 프로세스
  외부에 구현할 수도 있다. 이 방식에서는 슈퍼바이저를 사용한다. 슈퍼바이저는
  OpAMP 서버와의 OpAMP 통신을 담당하고, 동시에 구성 적용이나 업그레이드 같은
  텔레메트리 에이전트 제어도 맡는다. 슈퍼바이저와 텔레메트리 에이전트 사이의
  통신은 OpAMP에 속하지 않는다.

구체적인 구성 예를 살펴보자.

![OpAMP 구성 예](../../../../assets/docs/collector/img/opamp.svg)

1. 다음을 수행하는 파이프라인으로 구성된 OpenTelemetry 컬렉터:
   - (A) 다운스트림 소스에서 시그널을 수신한다
   - (B) 업스트림 대상으로 시그널을 내보낸다. 컬렉터 자체에 대한
     텔레메트리(OpAMP `own_xxx` 연결 설정으로 표현)도 포함할 수 있다.
1. 서버 측 OpAMP를 구현하는 컨트롤 플레인과 클라이언트 측 OpAMP를 구현하는
   컬렉터(또는 컬렉터를 제어하는 슈퍼바이저) 사이의 양방향 OpAMP 제어 흐름.

### 직접 해 보기

[Go로 구현한 OpAMP 프로토콜](https://github.com/open-telemetry/opamp-go)을 사용해 간단한 OpAMP 구성을 직접 시험해 볼 수 있다. 다음 연습에는 Go 1.22 이상이 필요하다.

예제 OpAMP 서버로 간단한 OpAMP 컨트롤 플레인을 구성하고, [OpAMP
Supervisor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/cmd/opampsupervisor)를 사용해 OpenTelemetry 컬렉터를 여기에 연결한다.

#### 1단계 - OpAMP 서버 시작

`open-telemetry/opamp-go` 리포지터리를 클론한다.

```sh
git clone https://github.com/open-telemetry/opamp-go.git
```

`./opamp-go/internal/examples/server` 디렉터리에서 OpAMP 서버를 실행한다.

```console
$ go run .
2025/04/20 15:10:35.307207 [MAIN] OpAMP Server starting...
2025/04/20 15:10:35.308201 [MAIN] OpAMP Server running...
```

#### 2단계 - OpenTelemetry 컬렉터 설치

OpAMP Supervisor가 관리할 OpenTelemetry 컬렉터 바이너리가 필요하다. 이를 위해 [OpenTelemetry Collector Contrib](https://github.com/open-telemetry/opentelemetry-collector-releases/releases) 배포판을 설치한다. 컬렉터 바이너리를 설치한 경로는 아래 구성에서 `$OTEL_COLLECTOR_BINARY`로 지칭한다.

#### 3단계 - OpAMP Supervisor 설치

`opampsupervisor` 바이너리는 OpenTelemetry 컬렉터의 [`cmd/opampsupervisor` 태그가 붙은 릴리스](https://github.com/open-telemetry/opentelemetry-collector-releases/tags)에서 내려받을 수 있다. OS와 칩셋에 따라 이름이 붙은 에셋 목록이 있으므로 환경에 맞는 것을 내려받는다.

<div class="otel-tabs">
<input type="radio" name="tabs-11" id="tab-11-1" checked /><label for="tab-11-1">Linux (AMD 64)</label>
<section>

```sh
curl --proto '=https' --tlsv1.2 -fL -o opampsupervisor \
"https://github.com/open-telemetry/opentelemetry-collector-releases/releases/download/cmd%2Fopampsupervisor%2Fv0.159.0/opampsupervisor_0.159.0_linux_amd64"
chmod +x opampsupervisor
```

</section>
<input type="radio" name="tabs-11" id="tab-11-2" /><label for="tab-11-2">Linux (ARM 64)</label>
<section>

```sh
curl --proto '=https' --tlsv1.2 -fL -o opampsupervisor \
"https://github.com/open-telemetry/opentelemetry-collector-releases/releases/download/cmd%2Fopampsupervisor%2Fv0.159.0/opampsupervisor_0.159.0_linux_arm64"
chmod +x opampsupervisor
```

</section>
<input type="radio" name="tabs-11" id="tab-11-3" /><label for="tab-11-3">Linux (ppc64le) </label>
<section>

```sh
curl --proto '=https' --tlsv1.2 -fL -o opampsupervisor \
"https://github.com/open-telemetry/opentelemetry-collector-releases/releases/download/cmd%2Fopampsupervisor%2Fv0.159.0/opampsupervisor_0.159.0_linux_ppc64le"
chmod +x opampsupervisor
```

</section>
<input type="radio" name="tabs-11" id="tab-11-4" /><label for="tab-11-4">macOS (AMD 64)</label>
<section>

```sh
curl --proto '=https' --tlsv1.2 -fL -o opampsupervisor \
"https://github.com/open-telemetry/opentelemetry-collector-releases/releases/download/cmd%2Fopampsupervisor%2Fv0.159.0/opampsupervisor_0.159.0_darwin_amd64"
chmod +x opampsupervisor
```

</section>
<input type="radio" name="tabs-11" id="tab-11-5" /><label for="tab-11-5">macOS (ARM 64)</label>
<section>

```sh
curl --proto '=https' --tlsv1.2 -fL -o opampsupervisor \
"https://github.com/open-telemetry/opentelemetry-collector-releases/releases/download/cmd%2Fopampsupervisor%2Fv0.159.0/opampsupervisor_0.159.0_darwin_arm64"
chmod +x opampsupervisor
```

</section>
<input type="radio" name="tabs-11" id="tab-11-6" /><label for="tab-11-6">Windows (AMD 64)</label>
<section>

```sh
Invoke-WebRequest -Uri "https://github.com/open-telemetry/opentelemetry-collector-releases/releases/download/cmd%2Fopampsupervisor%2Fv0.159.0/opampsupervisor_0.159.0_windows_amd64.exe" -OutFile "opampsupervisor.exe"
Unblock-File -Path "opampsupervisor.exe"
```

</section>
</div>

#### 4단계 - OpAMP Supervisor 구성 파일 생성

다음 내용으로 `supervisor.yaml` 파일을 만든다.

```yaml
server:
  endpoint: wss://127.0.0.1:4320/v1/opamp
  tls:
    insecure_skip_verify: true

capabilities:
  accepts_remote_config: true
  reports_effective_config: true
  reports_own_metrics: false
  reports_own_logs: true
  reports_own_traces: false
  reports_health: true

agent:
  executable: $OTEL_COLLECTOR_BINARY

storage:
  directory: ./storage
```

:::note
`$OTEL_COLLECTOR_BINARY`를 반드시 실제 파일 경로로 바꾼다. 예를 들어 Linux나 macOS에서 컬렉터를 `/usr/local/bin/`에 설치했다면 `$OTEL_COLLECTOR_BINARY`를 `/usr/local/bin/otelcol`로 바꾼다.
:::

#### 5단계 - OpAMP Supervisor 실행

이제 슈퍼바이저를 실행한다. 슈퍼바이저는 OpenTelemetry 컬렉터를 실행한다.

```console
$ ./opampsupervisor --config=./supervisor.yaml
{"level":"info","ts":1745154644.746028,"logger":"supervisor","caller":"supervisor/supervisor.go:340","msg":"Supervisor starting","id":"01965352-9958-72da-905c-e40329c32c64"}
{"level":"info","ts":1745154644.74608,"logger":"supervisor","caller":"supervisor/supervisor.go:1086","msg":"No last received remote config found"}
```

모든 것이 정상이면 [http://localhost:4321/](http://localhost:4321/)에 접속해 OpAMP 서버 UI를 볼 수 있다. Supervisor가 관리하는 에이전트 목록에 컬렉터가 표시된다.

![OpAMP 구성 예](../../../../assets/docs/collector/img/opamp-server-ui.png)

#### 6단계 - OpenTelemetry 컬렉터를 원격으로 구성

서버 UI에서 컬렉터를 클릭하고 다음 내용을 `Additional Configuration` 상자에 붙여 넣는다.

```yaml
receivers:
  host_metrics:
    collection_interval: 10s
    scrapers:
      cpu:

exporters:
  # 참고: v0.86.0 이전에는 `debug` 대신 `logging`을 사용한다.
  debug:
    verbosity: detailed

service:
  pipelines:
    metrics:
      receivers: [host_metrics]
      exporters: [debug]
```

`Save and Send to Agent`를 클릭한다.

![OpAMP 추가 구성](../../../../assets/docs/collector/img/opamp-server-additional-config.png)

페이지를 새로 고쳐 에이전트 상태가 `Up: true`로 표시되는지 확인한다.

![OpAMP 에이전트](../../../../assets/docs/collector/img/opamp-server-agent.png)

컬렉터에서 내보낸 메트릭을 조회할 수 있다(레이블 값에 주목한다).

```console
$ curl localhost:8888/metrics
# HELP otelcol_exporter_send_failed_metric_points Number of metric points in failed attempts to send to destination. [alpha]
# TYPE otelcol_exporter_send_failed_metric_points counter
otelcol_exporter_send_failed_metric_points{exporter="debug",service_instance_id="01965352-9958-72da-905c-e40329c32c64",service_name="otelcol-contrib",service_version="0.124.1"} 0
# HELP otelcol_exporter_sent_metric_points Number of metric points successfully sent to destination. [alpha]
# TYPE otelcol_exporter_sent_metric_points counter
otelcol_exporter_sent_metric_points{exporter="debug",service_instance_id="01965352-9958-72da-905c-e40329c32c64",service_name="otelcol-contrib",service_version="0.124.1"} 132
# HELP otelcol_process_cpu_seconds Total CPU user and system time in seconds [alpha]
# TYPE otelcol_process_cpu_seconds counter
otelcol_process_cpu_seconds{service_instance_id="01965352-9958-72da-905c-e40329c32c64",service_name="otelcol-contrib",service_version="0.124.1"} 0.127965
...
```

컬렉터의 로그도 확인할 수 있다.

```console
$ cat ./storage/agent.log
{"level":"info","ts":"2025-04-20T15:11:12.996+0200","caller":"service@v0.124.0/service.go:199","msg":"Setting up own telemetry..."}
{"level":"info","ts":"2025-04-20T15:11:12.996+0200","caller":"builders/builders.go:26","msg":"Development component. May change in the future."}
{"level":"info","ts":"2025-04-20T15:11:12.997+0200","caller":"service@v0.124.0/service.go:266","msg":"Starting otelcol-contrib...","Version":"0.124.1","NumCPU":11}
{"level":"info","ts":"2025-04-20T15:11:12.997+0200","caller":"extensions/extensions.go:41","msg":"Starting extensions..."}
{"level":"info","ts":"2025-04-20T15:11:12.997+0200","caller":"extensions/extensions.go:45","msg":"Extension is starting..."}
{"level":"info","ts":"2025-04-20T15:11:13.022+0200","caller":"extensions/extensions.go:62","msg":"Extension started."}
{"level":"info","ts":"2025-04-20T15:11:13.022+0200","caller":"extensions/extensions.go:45","msg":"Extension is starting..."}
{"level":"info","ts":"2025-04-20T15:11:13.022+0200","caller":"healthcheckextension@v0.124.1/healthcheckextension.go:32","msg":"Starting health_check extension","config":{"Endpoint":"localhost:58760","TLSSetting":null,"CORS":null,"Auth":null,"MaxRequestBodySize":0,"IncludeMetadata":false,"ResponseHeaders":null,"CompressionAlgorithms":null,"ReadTimeout":0,"ReadHeaderTimeout":0,"WriteTimeout":0,"IdleTimeout":0,"Path":"/","ResponseBody":null,"CheckCollectorPipeline":{"Enabled":false,"Interval":"5m","ExporterFailureThreshold":5}}}
{"level":"info","ts":"2025-04-20T15:11:13.022+0200","caller":"extensions/extensions.go:62","msg":"Extension started."}
{"level":"info","ts":"2025-04-20T15:11:13.024+0200","caller":"healthcheck/handler.go:132","msg":"Health Check state change","status":"ready"}
{"level":"info","ts":"2025-04-20T15:11:13.024+0200","caller":"service@v0.124.0/service.go:289","msg":"Everything is ready. Begin running and processing data."}
{"level":"info","ts":"2025-04-20T15:11:14.025+0200","msg":"Metrics","resource metrics":1,"metrics":1,"data points":44}
```

## 기타 정보

- 블로그 게시물:
  - [Open Agent Management Protocol (OpAMP) 현황
    2023](/blog/2023/opamp-status/)
  - [OpenTelemetry OpAMP로 실행 중에 서비스 텔레메트리
    수정하기](/blog/2022/opamp/)
- YouTube 영상:
  - [OpAMP Supervisor로 매끄럽게 확장하기: 수천 개의 OpenTelemetry 컬렉터
    관리](https://www.youtube.com/watch?v=g8rtqqNTL9Q)
  - [Open Agent Management Protocol을 사용한 옵저버빌리티 원격
    제어](https://www.youtube.com/watch?v=t550FzDi054)
  - [OpAMP란 무엇이고 BindPlane이란 무엇인가](https://www.youtube.com/watch?v=N18z2dOJSd8)
  - [라이트닝 토크: OpAMP 프로토콜로 OpenTelemetry
    관리하기](https://www.youtube.com/watch?v=LUsfZFRM4yo)
