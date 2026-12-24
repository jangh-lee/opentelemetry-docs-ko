---
title: 도커 배포
sidebar:
  label: 도커
---

## 사전 요구 사항

- 도커
- [Docker Compose](https://docs.docker.com/compose/install/) v2.0.0+
- Make(선택)
- 애플리케이션용 RAM 6 GB([최소 모드](#deployment-modes) 사용 시 약
  3 GB)
- 디스크 공간 14 GB

## 데모 받아서 실행하기

1.  Demo 리포지터리를 클론한다.

    ```shell
    git clone https://github.com/open-telemetry/opentelemetry-demo.git
    ```

2.  demo 폴더로 이동한다.

    ```shell
    cd opentelemetry-demo/
    ```

3.  데모를 시작한다[^1].

    <div class="otel-tabs">
    <input type="radio" name="tabs-25" id="tab-25-1" checked /><label for="tab-25-1">Make</label>
    <section>

    ```shell
    make start
    ```

    </section>
    <input type="radio" name="tabs-25" id="tab-25-2" /><label for="tab-25-2">Docker</label>
    <section>

    ```shell
    docker compose --env-file .env --env-file .env.override \
      -f compose.yaml -f compose.full.yaml \
      -f compose.observability.yaml -f compose.extras.yaml \
      up --force-recreate --remove-orphans --detach
    ```

    </section>
    </div>

    :::note
    인수 없이 `docker compose up`만 실행하면 `compose.yaml`만 로드한다. 웹 스토어는 시작되지만 Kafka나 옵저버빌리티 백엔드가 없어 텔레메트리를 볼 곳이 없다. 위처럼 파일을 명시적으로 지정하거나 `make start`를 사용한다.
    :::

    <a id="deployment-modes"></a>

    ### 배포 모드

    데모는 여러 배포 모드를 지원한다. 기본 `make start`는 모든 서비스와 옵저버빌리티 스택을 포함한 전체 데모를 실행한다. 다른 모드로는 리소스 사용량을 줄이거나 특정 컴포넌트를 제외할 수 있다.

    | 모드 | Make 타깃 | 설명 |
    | --- | --- | --- |
    | Full | `make start` | 모든 서비스와 옵저버빌리티 백엔드(기본값) |
    | Minimal | `make start-minimal` | Kafka와 이에 의존하는 서비스(`accounting`, `fraud-detection`, `kafka`)를 제외해 메모리 사용량을 약 3 GB로 줄임 |
    | No observability | `make start-no-o11y` | 옵저버빌리티 백엔드(Jaeger, Grafana, Prometheus, OpenSearch) 없이 모든 서비스 |
    | Minimal, no observability | `make start-minimal-no-o11y` | 옵저버빌리티 백엔드 없는 최소 서비스 |
    | Profiling | `make start-profiling` | eBPF 프로파일러와 프로파일링 데이터용 [Firepit](https://github.com/florianl/firepit) UI를 포함한 전체 모드 |
    | Agentic | `make start-agentic` | 데모와 상호작용하는 AI 에이전트, MCP 서버, 챗봇을 포함한 전체 모드 |

    예를 들어 최소 모드로 데모를 시작하려면 다음과 같이 한다.

    <div class="otel-tabs">
    <input type="radio" name="tabs-26" id="tab-26-1" checked /><label for="tab-26-1">Make</label>
    <section>

    ```shell
    make start-minimal
    ```

    </section>
    <input type="radio" name="tabs-26" id="tab-26-2" /><label for="tab-26-2">Docker</label>
    <section>

    ```shell
    docker compose --env-file .env --env-file .env.override \
      -f compose.yaml -f compose.observability.yaml -f compose.extras.yaml \
      up --force-recreate --remove-orphans --detach
    ```

    </section>
    </div>

    ### AI 에이전트와 함께 실행

    에이전트, MCP 서버, 챗봇은 기본적으로 시작하지 않는다. 추가하려면 다음과 같이 한다[^1].

    <div class="otel-tabs">
    <input type="radio" name="tabs-27" id="tab-27-1" checked /><label for="tab-27-1">Make</label>
    <section>

    ```shell
    make start-agentic
    ```

    </section>
    <input type="radio" name="tabs-27" id="tab-27-2" /><label for="tab-27-2">Docker</label>
    <section>

    ```shell
    docker compose --env-file .env --env-file .env.override \
      -f compose.yaml -f compose.full.yaml \
      -f compose.observability.yaml -f compose.extras.yaml \
      -f compose.agent.yaml \
      up --force-recreate --remove-orphans --detach
    ```

    </section>
    </div>

    그러면 <http://localhost:8080/chatbot/>에 Chatbot UI가 추가된다. 기본적으로 에이전트는 녹화된 LLM 응답을 재생하므로(`USE_VCR=True`) API 키가 필요 없다. 실제 LLM과 대화하려면 `.env.override`에 `LLM_BASE_URL`, `LLM_MODEL`, `API_KEY`를 설정한다.

    ### 연속 프로파일링과 함께 실행

    eBPF 프로파일러와 Firepit 프로파일링 UI를 추가하려면 다음과 같이 한다[^1].

    <div class="otel-tabs">
    <input type="radio" name="tabs-28" id="tab-28-1" checked /><label for="tab-28-1">Make</label>
    <section>

    ```shell
    make start-profiling
    ```

    </section>
    <input type="radio" name="tabs-28" id="tab-28-2" /><label for="tab-28-2">Docker</label>
    <section>

    ```shell
    docker compose --env-file .env --env-file .env.override \
      -f compose.yaml -f compose.full.yaml \
      -f compose.observability.yaml -f compose.profiling.yaml \
      -f compose.extras.yaml \
      up --force-recreate --remove-orphans --detach
    ```

    </section>
    </div>

    그러면 <http://localhost:8080/profiles/>에서 프로파일을 볼 수 있다.

4. (선택) 텔레메트리 정상 동작(sanity) 테스트를 실행한다.

    데모에는 각 서비스가 트레이스, 메트릭, 로그를 생성하고 그것이 예상 백엔드(Jaeger, Prometheus, OpenSearch)에 도달하는지 확인하는 텔레메트리 sanity 테스트 모음이 있다. 자세한 내용은 [test/telemetry/README.md](https://github.com/open-telemetry/opentelemetry-demo/blob/main/test/telemetry/README.md)를 참고한다.

    | 테스트 범위 | Make 타깃 | 시작 대상 |
    | --- | --- | --- |
    | Full | `make run-telemetry-tests` | Full deployment (`make start`) |
    | Minimal | `make run-telemetry-tests-minimal` | Minimal deployment (`make start-minimal`) |
    | Agentic | `make run-telemetry-tests-agentic` | Agentic 배포(에이전트, MCP, 챗봇 포함) |

    각 타깃은 `./test/telemetry`에서 테스트 이미지를 빌드하고, 해당 배포를 시작해 테스트를 실행한 다음 데모를 내린다.

    <div class="otel-tabs">
    <input type="radio" name="tabs-29" id="tab-29-1" checked /><label for="tab-29-1">Make</label>
    <section>

    ```shell
    make run-telemetry-tests
    ```

    </section>
    <input type="radio" name="tabs-29" id="tab-29-2" /><label for="tab-29-2">Docker</label>
    <section>

    ```shell
    # 테스트를 시작하기 전에 데모가 실행 중이어야 한다.
    docker build -t opentelemetry-demo-telemetry-tests ./test/telemetry
    docker run --rm --network opentelemetry-demo \
      --env-file .env --env-file .env.override \
      -e TEST_SCOPE=full \
      opentelemetry-demo-telemetry-tests
    ```

    </section>
    </div>

5. (선택) 프런트엔드 end-to-end 테스트를 실행한다[^1].

    Cypress 프런트엔드 테스트는 이미 실행 중인 데모를 대상으로 실행한다.

    <div class="otel-tabs">
    <input type="radio" name="tabs-30" id="tab-30-1" checked /><label for="tab-30-1">Make</label>
    <section>

    ```shell
    make run-frontend-tests
    ```

    </section>
    <input type="radio" name="tabs-30" id="tab-30-2" /><label for="tab-30-2">Docker</label>
    <section>

    ```shell
    docker compose --env-file .env --env-file .env.override \
      -f compose.yaml -f compose.full.yaml \
      -f compose.observability.yaml -f compose.extras.yaml \
      -f compose.tests.yaml \
      run frontendTests
    ```

    </section>
    </div>

## 웹 스토어와 텔레메트리 확인

이미지를 빌드하고 컨테이너를 시작하면 다음에 접근할 수 있다.

- 웹 스토어: <http://localhost:8080/>
- Load Generator UI: <http://localhost:8080/loadgen/>
- Flagd configurator UI: <http://localhost:8080/feature>
- 텔레메트리 문서(Weaver로 생성):
  <http://localhost:8080/telemetry/>

옵저버빌리티 스택이 실행 중일 때(즉 `*-no-o11y` 모드가 아닐 때)는 다음을 사용할 수 있다.

- Grafana: <http://localhost:8080/grafana/>
- Jaeger UI: <http://localhost:8080/jaeger/ui/>
- OpAMP UI: <http://localhost:8080/opamp/>

다음은 특정 배포 모드에서만 사용할 수 있다.

- Firepit UI(profiling 모드): <http://localhost:8080/profiles/>
- Chatbot(agentic 모드): <http://localhost:8080/chatbot/>

## 데모의 기본 포트 번호 변경

기본적으로 데모 애플리케이션은 모든 브라우저 트래픽을 위한 프록시를 8080 포트에 바인딩해 시작한다. 포트 번호를 바꾸려면 데모를 시작하기 전에 환경 변수 `ENVOY_PORT`를 설정한다.

- 예를 들어 8081 포트를 사용하려면 다음과 같이 한다[^1].

  <div class="otel-tabs">
  <input type="radio" name="tabs-31" id="tab-31-1" checked /><label for="tab-31-1">Make</label>
  <section>

```shell
ENVOY_PORT=8081 make start
```

    </section>
    <input type="radio" name="tabs-31" id="tab-31-2" /><label for="tab-31-2">Docker</label>
    <section>

    ```shell
    ENVOY_PORT=8081 docker compose --env-file .env --env-file .env.override \
      -f compose.yaml -f compose.full.yaml \
      -f compose.observability.yaml -f compose.extras.yaml \
      up --force-recreate --remove-orphans --detach
    ```

    </section>
    </div>

## 자체 백엔드 사용

이미 가진 옵저버빌리티 백엔드(예: 기존 Jaeger, Zipkin 인스턴스나 [원하는 벤더](/ecosystem/vendors/) 중 하나)의 데모 애플리케이션으로 웹 스토어를 사용하고 싶을 수 있다.

OpenTelemetry 컬렉터를 사용하면 텔레메트리 데이터를 여러 백엔드로 내보낼 수 있다. 데모 애플리케이션의 컬렉터는 여러 파일에서 구성을 겹쳐 쌓으며, 각 파일은 앞의 구성 위에 병합된다. 어떤 파일을 로드할지는 데모를 시작하는 방법에 따라 다르다.

- `otelcol-config.yml` — 기본 구성이며 항상 로드한다
- `otelcol-config-full.yml` — Kafka처럼 전체 데모에서만 실행되는 서비스의
  리시버를 추가한다
- `otelcol-config-observability.yml` — 번들 백엔드(Jaeger, Prometheus,
  OpenSearch)를 연결한다
- `otelcol-config-extras.yml` — 직접 추가하는 내용이며 항상 마지막에 로드한다

`make start`와 `make start-minimal`은 네 파일을 모두 로드한다. 옵저버빌리티 스택 없이 데모를 시작하면 더 적은 파일을 로드하지만, `otelcol-config-extras.yml`은 항상 마지막에 적용되므로 모든 모드에서 내 변경이 우선한다.

백엔드를 추가하려면 편집기로 [src/otel-collector/otelcol-config-extras.yml](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/otel-collector/otelcol-config-extras.yml) 파일을 연다.

- 먼저 새 익스포터를 추가한다. 예를 들어 백엔드가 OTLP over HTTP를
  지원하면 다음을 추가한다.

  ```yaml
  exporters:
    otlp_http/example:
      endpoint: <your-endpoint-url>
  ```

- 그런 다음 백엔드에 사용할 텔레메트리 파이프라인의 `exporters`를
  재정의한다.

  ```yaml
  service:
    pipelines:
      traces:
        exporters: [debug, otlp_grpc/jaeger, span_metrics, otlp_http/example]
  ```

:::note
컬렉터에서 YAML 값을 병합할 때 객체는 병합되고 배열은 대체된다. `span_metrics` 커넥터는 트레이스를 메트릭으로 잇는 역할을 하므로, 해당 파이프라인을 재정의할 때 트레이스 `exporters`와 메트릭 `receivers`에 반드시 유지해야 한다. 빠뜨리면 컬렉터가 비정상 종료한다. 다른 익스포터는 모두 선택 사항이며, 빠뜨리면 해당 백엔드로 데이터를 보내지 않을 뿐이다. 업스트림 익스포터 이름은 다음과 같다.

- **traces**: `debug`, `otlp_grpc/jaeger`, `span_metrics` _(필수)_
- **metrics**: `debug`, `otlp_http/prometheus`
- **logs**: `debug`, `opensearch`
:::

벤더 백엔드는 인증을 위한 추가 파라미터가 필요할 수 있으므로 해당 벤더 문서를 확인한다. 일부 백엔드는 다른 익스포터가 필요하며, 해당 익스포터와 문서는 [opentelemetry-collector-contrib/exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/exporter)에서 찾을 수 있다.

`otelcol-config-extras.yml`을 갱신한 뒤 `make start`를 실행해 데모를 시작한다. 잠시 후 트레이스가 내 백엔드에도 들어오는 것을 볼 수 있다.

[^1]: `docker-compose`는 사용 중단되었다. 자세한 내용은 [Compose V2로 마이그레이션](https://docs.docker.com/compose/)을 참고한다.
