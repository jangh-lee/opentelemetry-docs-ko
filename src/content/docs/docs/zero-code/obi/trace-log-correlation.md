---
title: 트레이스-로그 상관관계
description: OBI가 애플리케이션 로그를 분산 트레이스와 연관 지어 디버깅과 문제 해결을 빠르게 하는 방식을 알아본다.
---

OpenTelemetry eBPF 계측(OBI)은 JSON 로그와 평문 로그에 트레이스 컨텍스트를 보강해 애플리케이션 로그를 분산 트레이스와 연관 짓는다. OBI는 로그를 내보내지 않는다. 보강한 로그는 같은 스트림에 다시 쓰고, 트레이스는 OTLP로 내보낸다.

## 개요

트레이스-로그 상관관계는 상호 보완적인 두 옵저버빌리티 시그널을 연결한다.

- **트레이스**: 서비스를 거치는 요청 흐름을 시간 정보 및 구조와 함께 보여 준다
- **로그**: 상세한 이벤트 정보와 애플리케이션 상태를 제공한다

OBI 트레이스-로그 상관관계를 사용하면 계측한 프로세스의 로그에 트레이스 컨텍스트가 자동으로 보강된다.

- **트레이스 ID**: 로그 항목을 분산 트레이스에 연결한다
- **스팬 ID**: 로그 항목을 특정 트레이스 스팬에 연결한다

덕분에 옵저버빌리티 백엔드는 애플리케이션 코드를 변경하지 않고도 로그를 원래 트레이스와 연관 지을 수 있다.

## 동작 방식

OBI는 eBPF를 사용해 커널 수준에서 애플리케이션 로그에 트레이스 컨텍스트를 주입한다.

1. **트레이스 캡처**: OBI는 트레이싱하는 모든 작업의 트레이스 컨텍스트(트레이스
   ID와 스팬 ID)를 캡처한다
2. **로그 가로채기**: OBI는 write 시스템 콜을 가로채 애플리케이션 로그를
   캡처한다
3. **컨텍스트 주입**: OBI는 JSON 객체에 `trace_id`와 `span_id` 필드를 주입하거나,
   선택한 평문 줄에 구성 가능한 `key=value` 필드를 추가한다
4. **트레이스 내보내기**: 로그는 기존 로깅 파이프라인으로 계속 흐른다
5. **백엔드 연결**: 옵저버빌리티 백엔드가 이 ID로 로그를 트레이스에 연결한다

### 기술적 접근 방식

OBI는 애플리케이션 바이너리를 수정하지 않고 커널 수준에서 상관관계를 처리한다.

- 커널 eBPF 프로브로 쓰기 작업을 가로챈다
- 성능을 위해 파일 디스크립터 캐싱을 유지한다
- JSON이나 평문을 쓰는 로깅 프레임워크와 함께 동작한다

OBI는 이미 있는 구성된 트레이스 필드와 스팬 필드를 유지한다. JSON 키는 문자 그대로 일치시킨다. 평문에서 OBI는 줄 시작이나 공백 뒤의 `name=value` 토큰을 인식한다. OpenTelemetry 트레이스를 직접 내보내는 것으로 감지한 서비스에는 OBI가 `trace_id`만 주입한다. eBPF가 생성한 스팬 ID로는 SDK 스팬을 식별할 수 없기 때문이다.

## 구성

로그를 트레이스와 연관 지으려면 트레이스를 내보내고, 선택한 워크로드의 로그에 트레이스 컨텍스트를 추가하도록 OBI를 구성한다. 구성 필드는 Config v1과 Config v2가 다르다. Config v2를 사용하면 [Config v2 레퍼런스](/docs/zero-code/obi/configure/config-v2/)를 참고한다. 기존 Config v1 파일을 변환하려면 [마이그레이션 가이드](/docs/zero-code/obi/configure/migrate-to-config-v2/)를 따른다.

### Config v1

```yaml
# 트레이스 내보내기를 활성화한다
otel_traces_export:
  endpoint: http://otel-collector:4318/v1/traces

# 계측할 서비스를 선택한다
discovery:
  instrument:
    - open_ports: '8380'

# 같은 서비스에 로그 보강을 활성화한다
ebpf:
  log_enricher:
    services:
      - service:
          - open_ports: '8380'
```

로그 보강 동작은 `ebpf.log_enricher`에서 추가로 구성할 수 있다.

- `cache_ttl`: 캐시한 파일 디스크립터의 유효 시간(TTL)
- `cache_size`: 캐시하는 파일 디스크립터의 최대 개수
- `async_writer_workers`: 비동기 writer 샤드 수
- `async_writer_channel_len`: 샤드당 대기열 크기
- `field_names`: 트레이스 ID와 스팬 ID를 인식하고 주입할 때 사용하는 필드 이름
- `plain_text.enabled`: JSON이 아닌 로그에 어노테이션을 붙일지 여부. 기본값은
  `true`
- `plain_text.placement`: 필드를 `prefix` 또는 `suffix`로 추가
- `plain_text.multiline`: 가로챈 각 쓰기에서 `first_line`, `last_line`,
  `each_line` 중 어디에 어노테이션을 붙일지 지정

예를 들면 다음과 같다.

```yaml
ebpf:
  log_enricher:
    field_names:
      trace_id: trace_id
      span_id: span_id
    plain_text:
      enabled: true
      placement: suffix
      multiline: first_line
```

v0.11.0부터 선택한 서비스에는 평문 보강이 기본적으로 활성화된다. JSON이 아닌 쓰기가 이전처럼 그대로 통과해야 하면 업그레이드하기 전에 `plain_text.enabled: false`를 설정한다. 필드 이름은 JSON 출력과 평문 출력에 적용되며, 비어 있지 않고 서로 달라야 하며 공백, `=`, 제어 문자를 포함할 수 없다.

#### 서비스 선택

OBI는 `ebpf.log_enricher.services`에 나열한 서비스의 JSON 로그와 평문 로그를 보강한다. 보강이 같은 프로세스를 따라가도록 서비스 셀렉터를 `discovery.instrument`와 일치시킨다.

### Config v2

Config v2에서는 OBI를 독립 실행형 프로세스로 실행할 때만 로그 트레이스 어노테이션을 사용할 수 있다. 기본적으로 비활성화되어 있다. `extensions.obi.correlation.log_trace_annotation`에서 구성한다.

```yaml
extensions:
  obi:
    correlation:
      log_trace_annotation:
        enabled: true
        field_names:
          trace_id: trace_id
          span_id: span_id
        plain_text:
          enabled: true
          placement: suffix
          multiline: first_line
```

Config v2의 캡처 선택이 로그 어노테이션 대상 워크로드를 결정한다. `log_trace_annotation.filter` 필드는 예약되어 있으며 비워 두어야 한다.

## 요구 사항

### 1. 지원 로그 형식

JSON 형식 로그에서 OBI는 JSON 객체에 `trace_id`와 `span_id` 필드를 주입한다.

**OBI 적용 전**:

```json
{ "level": "info", "message": "Request processed", "duration_ms": 125 }
```

**OBI 보강 후**:

```json
{
  "level": "info",
  "message": "Request processed",
  "duration_ms": 125,
  "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
  "span_id": "00f067aa0ba902b7"
}
```

평문 로그에서 OBI는 소문자 고정 폭 ID를 공백으로 구분한 `key=value` 필드로 추가한다. 배치 위치와 여러 줄 선택은 구성할 수 있다.

```text
request processed trace_id=4bf92f3577b34da6a3ce929d0e0e4736 span_id=00f067aa0ba902b7
```

줄 바꿈으로 구분한 JSON(NDJSON)은 구조화 JSON으로 처리한다. OBI는 각 객체 레코드를 독립적으로 보강하며, 유효한 NDJSON에는 평문 어노테이션을 적용하지 않는다. 여러 줄 선택은 가로챈 쓰기 한 번 안의 비어 있지 않은 물리적 줄을 대상으로 한다. OBI는 별도의 쓰기에 걸친 논리 이벤트를 재구성하지 않는다.

#### 런타임 버퍼링 제한 사항

로그 보강기는 로그 쓰기가 요청을 처리하는 스레드에서 일어날 때만 트레이스 컨텍스트를 볼 수 있다. stdout을 비동기로 버퍼링하는 런타임은 이 가정을 깰 수 있다.

- 도커의 Python은 흔히 `PYTHONUNBUFFERED=1`이 필요하다
- .NET `Console.Out`은 stdout이 파이프이면 기본적으로 버퍼링된다.
  `AutoFlush = true`인 `StreamWriter`를 사용한다
- ASP.NET Core의 기본 `Microsoft.Extensions.Logging.AddConsole()` 파이프라인은
  백그라운드 스레드에서 쓰므로 호환되지 않는다
- Java 가상 스레드 로그는 보강되지 않는다. 캐리어 커널 스레드가 여러 가상
  스레드의 작업을 실행할 수 있기 때문이다. 플랫폼 스레드 보강은 영향을 받지
  않는다

### 2. 트레이스 내보내기와 로그 보강 활성화

트레이스-로그 상관관계에는 트레이스 내보내기와 로그 보강이 모두 필요하다. Config v1에서는 다음과 같다.

```yaml
otel_traces_export:
  endpoint: http://collector:4318/v1/traces # Required

ebpf:
  log_enricher:
    services:
      - service:
          - open_ports: '8380' # Required
```

### 3. Linux 커널

트레이스-로그 상관관계에는 특정 커널 기능을 갖춘 Linux가 필요하다.

- **Linux 커널 6.0+**(트레이스-로그 상관관계에 필수)
- 지원 아키텍처: x86_64, ARM64
- **BPFFS 마운트**: 커널에 BPF 파일 시스템이 `/sys/fs/bpf`에 마운트되어 있어야
  한다
- **보안 lockdown이 아닌 커널**: security lockdown 모드로 실행 중이 아닌 커널이
  필요하다(대부분의 프로덕션 배포판에서 일반적이다)

### 4. 지원 로그를 출력하는 프레임워크

애플리케이션은 JSON이나 평문을 출력하도록 구성한 로깅 프레임워크를 사용할 수 있다. 다음 JSON 예시는 구조화 필드를 생성한다.

<div class="otel-tabs">
<input type="radio" name="tabs-156" id="tab-156-1" checked /><label for="tab-156-1">Python</label>
<section>

```python
import json
import logging

class JSONFormatter(logging.Formatter):
    def format(self, record):
        log_entry = {
            'timestamp': self.formatTime(record),
            'level': record.levelname,
            'message': record.getMessage(),
            'module': record.module,
        }
        return json.dumps(log_entry)

logger = logging.getLogger()
handler = logging.StreamHandler()
handler.setFormatter(JSONFormatter())
logger.addHandler(handler)
```

</section>
<input type="radio" name="tabs-156" id="tab-156-2" /><label for="tab-156-2">Go (using zap)</label>
<section>

```go
import "go.uber.org/zap"

logger, _ := zap.NewProduction() // Outputs JSON by default
defer logger.Sync()
logger.Info("Request processed", zap.Duration("duration", 125*time.Millisecond))
```

</section>
<input type="radio" name="tabs-156" id="tab-156-3" /><label for="tab-156-3">Java (using Logback)</label>
<section>

```xml
<appender name="FILE" class="ch.qos.logback.core.ConsoleAppender">
  <encoder class="net.logstash.logback.encoder.LogstashEncoder"/>
</appender>
```

</section>
<input type="radio" name="tabs-156" id="tab-156-4" /><label for="tab-156-4">Node.js (using pino)</label>
<section>

```javascript
const pino = require('pino');
const logger = pino();
logger.info({ duration_ms: 125 }, 'Request processed');
```

</section>
</div>

### 5. 로그 전송 파이프라인

OBI는 로그를 제자리에서 보강한다. 기존 로그 전달 도구나 컬렉터를 사용해 로그를 백엔드로 전송한다.

OBI가 원래 줄을 억제하면 컨테이너 로그 파일에는 그 자리에 NUL 바이트로 된 줄이 남는다. 8 KiB 이하의 쓰기라면 다운스트림에서 `^[\x00\s]*$`로 이 자리 표시자 줄을 걸러낸다. 예를 들어 OpenTelemetry 컬렉터의 `file_log` 리시버는 다음과 같이 구성한다.

```yaml
receivers:
  file_log:
    include:
      - /var/log/pods/*/*/*.log
    start_at: end
    operators:
      - type: container
      - type: filter
        expr: 'body matches "^[\\x00\\s]*$"'
```

CRI와 Docker JSON 로그 봉투는 NUL을 `\u0000`으로 인코딩한다. `container` 오퍼레이터는 필터가 실행되기 전에 본문을 디코딩한다.

## 성능 고려 사항

- **최소 오버헤드**: 상관관계 처리는 효율적인 파일 디스크립터 캐싱을 갖춘 eBPF
  커널 프로브를 사용한다
- **캐시 한도**: 파일 디스크립터 캐시는 메모리 사용이 무한정 늘지 않도록 크기와
  TTL 한도를 둔다
- **비동기 처리**: 로그 보강은 커널 링 버퍼 오버플로를 피하려고 비동기 워커를
  사용한다

## 알려진 제한 사항

- **쓰기 단위 여러 줄 선택**: OBI는 별도의 쓰기에 걸친 논리적 여러 줄 이벤트를
  재구성하지 않는다
- **파일 디스크립터 캐시**: 성능을 위해 캐시하며 TTL을 구성할 수 있다(기본값:
  30분)
- **스팬 범위만**: 스팬이 활성인 동안에만 로그를 보강한다. 스팬 범위 밖의 로그는
  보강되지 않는다.
- **쓰기당 8 KiB 한도**: OBI는 `write()`나 `writev()` 한 번에서 최대 처음
  8 KiB까지만 보강하고 억제한다. 나머지 바이트는 보강되지 않고 통과하며 자리
  표시자 줄 필터에 일치하지 않는다.
- **Java 가상 스레드**: 가상 스레드에서 쓴 로그는 보강되지 않는다.

## 문제 해결

### 로그에 트레이스 컨텍스트가 나타나지 않음

1. **구성한 형식 확인**: JSON 로그는 애플리케이션이 유효한 JSON을 출력하는지
   확인한다. 평문은 `plain_text.enabled`가 `true`인지 확인하고 배치 위치와 여러
   줄 설정을 점검한다.

   ```bash
   # 잘못된 형식의 JSON이 있는지 확인한다
   cat app.log | jq empty && echo "Valid JSON" || echo "Invalid JSON"
   ```

2. **트레이스 내보내기와 로그 보강 확인**:

   ```yaml
   otel_traces_export:
     endpoint: http://collector:4318/v1/traces

   ebpf:
     log_enricher:
       services:
         - service:
             - open_ports: '8380'
   ```

3. **Linux 커널 확인**: 트레이스-로그 상관관계에는 Linux가 필요하다

   ```bash
   uname -s  # Must return "Linux"
   ```

4. **로그 파이프라인 확인**: 로그 전달 도구가 로그를 백엔드로 보내는지 확인한다

## 다음 단계

- 트레이스와 메트릭의 [내보내기 대상](/docs/zero-code/obi/configure/export-data/)을 설정한다
- 중앙 처리를 위해 OBI를
  [컬렉터 리시버로](/docs/zero-code/obi/configure/collector-receiver/) 사용하는 방법을
  살펴본다
