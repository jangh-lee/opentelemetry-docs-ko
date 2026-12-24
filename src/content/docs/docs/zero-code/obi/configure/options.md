---
title: OBI 전역 구성 속성
description: OBI 코어에 적용되는 전역 구성 속성을 설정한다.
sidebar:
  label: 전역 속성
---

:::note
이 페이지는 Config v1 필드 이름, 예시, 환경 변수를 사용한다. Config v2는 [Config v2 레퍼런스](/docs/zero-code/obi/configure/config-v2/)를 참고한다. 기존 파일을 변환하려면 [마이그레이션 가이드](/docs/zero-code/obi/configure/migrate-to-config-v2/)를 사용한다.
:::

Config v1은 계속 지원하지만 버그 수정이나 새 기능은 제공되지 않는다. 새 구성에는 Config v2를 사용한다.

OBI는 환경 변수나 YAML 구성 파일로 구성할 수 있다. 구성 파일은 `-config` 커맨드라인 인자나 `OTEL_EBPF_CONFIG_PATH` 환경 변수로 전달한다. 환경 변수는 구성 파일의 속성보다 우선한다. 예를 들어 다음 커맨드라인에서 `OTEL_EBPF_LOG_LEVEL` 옵션은 config.yaml 안의 `log_level` 설정을 덮어쓴다.

**config 인자:**

```sh
OTEL_EBPF_LOG_LEVEL=debug obi -config /path/to/config.yaml
```

**config 환경 변수:**

```sh
OTEL_EBPF_LOG_LEVEL=debug OTEL_EBPF_CONFIG_PATH=/path/to/config.yaml obi
```

구성 파일 템플릿은 [예시 YAML 구성 파일](/docs/zero-code/obi/configure/example/)을 참고한다.

OBI는 HTTP 및 gRPC 애플리케이션의 트레이스를 생성, 변환, 내보내는 컴포넌트 파이프라인으로 이루어진다. YAML 구성에서 각 컴포넌트는 자체 최상위 섹션을 가진다.

OBI는 선택적으로 네트워크 수준 메트릭도 제공한다. 자세한 내용은 [네트워크 메트릭 문서](/docs/zero-code/obi/network/)를 참고한다.

다음 섹션에서는 OBI 구성 전체에 적용되는 전역 구성 속성을 설명한다.

예를 들면 다음과 같다.

```yaml
trace_printer: json
shutdown_timeout: 30s
channel_buffer_len: 33
```

| YAML<br>환경 변수 | 설명 | 타입 | 기본값 |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------- | ---------- |
| _(YAML 없음)_<br>`OTEL_EBPF_AUTO_TARGET_EXE` | 실행 파일 전체 경로를 [Glob](https://en.wikipedia.org/wiki/Glob_(programming))으로 일치시켜 계측할 프로세스를 선택한다. | string | unset |
| _(YAML 없음)_<br>`OTEL_EBPF_AUTO_TARGET_LANGUAGE` | 감지한 프로그래밍 언어(glob 매처)로 계측할 프로세스를 선택한다. 예: `go`, `java`, `nodejs`. | string | unset |
| `open_port`<br>`OTEL_EBPF_OPEN_PORT` | 열린 포트로 계측할 프로세스를 선택한다. 쉼표로 구분한 포트와 포트 범위 목록을 받는다. | string | unset |
| `target_pids`<br>`OTEL_EBPF_TARGET_PID` | PID로 계측할 프로세스를 선택한다. YAML 목록, 단일 값, 쉼표로 구분한 환경 변수 목록을 받는다. | integer or integer list | unset |
| `shutdown_timeout`<br>`OTEL_EBPF_SHUTDOWN_TIMEOUT` | 정상 종료(graceful shutdown)의 타임아웃을 설정한다 | string | "10s" |
| `log_level`<br>`OTEL_EBPF_LOG_LEVEL` | 프로세스 로거의 상세 레벨을 설정한다. 유효한 값: `DEBUG`, `INFO`, `WARN`, `ERROR`. | string | `INFO` |
| `log_format`<br>`OTEL_EBPF_LOG_FORMAT` | 로거 출력 형식을 설정한다. 유효한 값: `text`, `json`. | string | `text` |
| `trace_printer`<br>`OTEL_EBPF_TRACE_PRINTER` | 계측한 트레이스를 지정한 형식으로 stdout에 출력한다. [트레이스 프린터 형식](#trace-printer-formats)을 참고한다. | string | `disabled` |
| `enforce_sys_caps`<br>`OTEL_EBPF_ENFORCE_SYS_CAPS` | 시작할 때 누락된 시스템 capability를 OBI가 처리하는 방식을 제어한다. | boolean | `false` |

## 헬스 체크 엔드포인트

OBI는 TCP나 Unix 도메인 소켓으로 `/healthz`를 노출할 수 있다. JSON 응답은 스키마 버전, 현재 Unix 시간, 프로세스 가동 시간을 알려 준다. 이 엔드포인트는 기본적으로 비활성화되어 있다.

`/healthz` 엔드포인트는 OBI 프로세스에 접근할 수 있음을 알려 준다. 애플리케이션 탐색, 프로브 연결, 텔레메트리 내보내기의 성공을 확인해 주지는 않는다.

```yaml
health_check:
  port: 8080
```

| YAML<br>환경 변수 | 설명 | 타입 | 기본값 |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------ | ----------- |
| `health_check.listen_address`<br>`OTEL_EBPF_HEALTH_CHECK_LISTEN_ADDRESS` | TCP 헬스 엔드포인트의 IP 주소. 외부 프로브가 접근해야 하면 `0.0.0.0`이나 `::`로 설정한다. | string | `127.0.0.1` |
| `health_check.port`<br>`OTEL_EBPF_HEALTH_CHECK_PORT` | 지정한 TCP 포트에 헬스 엔드포인트를 연다. `0`이면 TCP 헬스 체크를 비활성화한다. | int | `0` |
| `health_check.unix_socket_path`<br>`OTEL_EBPF_HEALTH_CHECK_UNIX_SOCKET_PATH` | 헬스 엔드포인트를 파일 시스템 절대 경로나 `@` 접두사가 붙은 추상 소켓에 바인딩한다. `port`보다 우선한다. | string | (unset) |

예를 들어 `unix_socket_path: /var/run/obi-health.sock`은 파일 시스템 소켓을 생성하고, `unix_socket_path: '@obi-health'`는 추상 소켓을 사용한다.

TCP 예시:

```sh
curl http://127.0.0.1:8080/healthz
```

Unix 도메인 소켓 예시:

```sh
curl --unix-socket /var/run/obi-health.sock http://localhost/healthz
```

## 실행 파일 이름 일치

이 속성은 [glob](https://en.wikipedia.org/wiki/Glob_(programming))을 받으며, 파일 시스템에서 실행 파일이 있는 디렉터리까지 포함한 전체 실행 커맨드라인과 일치시킨다. OBI는 프로세스 하나 또는 특성이 비슷한 여러 프로세스를 선택한다. 더 세밀한 프로세스 선택과 그룹화는 [서비스 탐색 문서](/docs/zero-code/obi/configure/service-discovery/)를 참고한다.

실행 파일 이름으로 계측할 때는 대상 시스템에서 실행 파일 하나에만 일치하는 모호하지 않은 이름을 고른다. 예를 들어 `OTEL_EBPF_AUTO_TARGET_EXE=*/server`를 설정했는데 이 Glob에 일치하는 프로세스가 둘이면 OBI는 둘 다 선택한다. 정확히 일치시키려면 대신 애플리케이션 전체 경로를 사용한다. 예를 들면 `OTEL_EBPF_AUTO_TARGET_EXE=/opt/app/server`나 `OTEL_EBPF_AUTO_TARGET_EXE=/server`이다.

`OTEL_EBPF_AUTO_TARGET_EXE`와 `OTEL_EBPF_OPEN_PORT` 속성을 둘 다 설정하면 OBI는 두 선택 조건에 모두 일치하는 실행 파일만 선택한다.

## 언어 일치

`OTEL_EBPF_AUTO_TARGET_LANGUAGE`를 사용하면 감지한 언어 런타임을 기준으로 프로세스를 지정한다.

예를 들면 다음과 같다.

```shell
OTEL_EBPF_AUTO_TARGET_LANGUAGE=go
```

glob 표현식도 사용할 수 있다.

```shell
OTEL_EBPF_AUTO_TARGET_LANGUAGE='java*'
```

이 옵션을 `OTEL_EBPF_AUTO_TARGET_EXE`나 `OTEL_EBPF_OPEN_PORT`와 함께 사용하면 프로세스는 구성한 모든 셀렉터를 만족해야 한다.

## 대상 PID 일치

특정 프로세스 ID만 계측하려면 `target_pids`(YAML)나 `OTEL_EBPF_TARGET_PID`(환경 변수)를 사용한다.

YAML 예시:

```yaml
target_pids: [1234, 5678]
```

```yaml
target_pids: 1234
```

환경 변수 예시:

```shell
OTEL_EBPF_TARGET_PID=1234,5678
```

정확한 프로세스 ID를 아는 상황에서 대상을 좁힌 문제 해결이나 통제된 릴리스에 유용하다.

## 열린 포트 일치

이 속성은 쉼표로 구분한 포트 또는 포트 범위 목록을 받는다. 실행 파일이 이 포트 중 하나라도 일치하면 OBI가 선택한다. 예:

```shell
OTEL_EBPF_OPEN_PORT=80,443,8000-8999
```

이 예시에서 OBI는 `80`, `443` 포트나 `8000`부터 `8999` 사이의 포트를 여는 실행 파일을 선택한다. 프로세스 하나 또는 특성이 비슷한 여러 프로세스를 선택할 수 있다. 더 세밀한 프로세스 선택과 그룹화는 [서비스 탐색 문서](/docs/zero-code/obi/configure/service-discovery/)의 안내를 따른다.

실행 파일이 여러 포트를 열면 그중 하나만 지정해도 OBI가 모든 애플리케이션 포트의 HTTP/S 및 gRPC 요청을 전부 계측한다. 현재는 특정 포트의 요청만 계측하도록 제한할 방법이 없다.

`1-65535`처럼 지정한 포트 범위가 넓으면 OBI는 그 범위의 포트를 하나라도 가진 모든 프로세스를 실행 대상으로 시도한다.

`OTEL_EBPF_AUTO_TARGET_EXE`와 `OTEL_EBPF_OPEN_PORT` 속성을 둘 다 설정하면 OBI는 두 선택 조건에 모두 일치하는 실행 파일만 선택한다.

<a id="trace-printer-formats"></a>

## 트레이스 프린터 형식

이 옵션은 계측한 트레이스를 다음 형식 중 하나로 표준 출력에 출력한다.

- **`disabled`**: 프린터를 비활성화한다
- **`text`**: 간결한 텍스트 한 줄을 출력한다
- **`json`**: 압축된 JSON 객체를 출력한다
- **`json_indent`**: 들여쓰기한 JSON 객체를 출력한다
- **`counter`**: 계측한 트레이스 수를 출력한다

## 시스템 capability

`enforce_sys_caps`를 true로 설정했는데 필요한 시스템 capability가 없으면 OBI는 시작을 중단하고 누락된 capability를 로그에 남긴다. 이 옵션을 `false`로 설정하면 누락된 capability를 로그에 남기기만 한다.
