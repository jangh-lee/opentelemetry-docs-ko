---
title: service.criticality를 사용한 테일 샘플링
sidebar:
  label: 테일 샘플링
---

이 예시는 [`service.criticality`](/docs/specs/semconv/resource/service/#service) 리소스 속성을 사용해 OpenTelemetry 컬렉터에서 지능적인 테일 샘플링 결정을 내리는 방법을 보여준다.

데모 애플리케이션은 각 서비스에 `service.criticality` 값을 할당해 운영 중요도별로 분류한다.

| 중요도 | 샘플링 비율 | 서비스 |
| ----------- | ------------- | ------------------------------------------------------------------------------------------ |
| `critical` | 100% | payment, checkout, frontend, frontend-proxy |
| `high` | 50% | cart, product-catalog, currency, shipping |
| `medium` | 10% | recommendation, ad, email |
| `low` | 1% | accounting, fraud-detection, image-provider, load-generator, quote, flagd, flagd-ui, Kafka |

## 컬렉터 구성

테일 샘플링을 활성화하려면 `otelcol-config-extras.yml`에 다음을 추가한다.

```yaml
processors:
  tail_sampling:
    decision_wait: 10s
    num_traces: 100000
    expected_new_traces_per_sec: 1000
    policies:
      # 정책 1: critical 서비스는 항상 샘플링(100%)
      - name: critical-services-always-sample
        type: string_attribute
        string_attribute:
          key: service.criticality
          values:
            - critical
          enabled_regex_matching: false
          invert_match: false

      # 정책 2: high 중요도 서비스의 50% 샘플링
      - name: high-criticality-probabilistic
        type: and
        and:
          and_sub_policy:
            - name: is-high-criticality
              type: string_attribute
              string_attribute:
                key: service.criticality
                values:
                  - high
            - name: probabilistic-50
              type: probabilistic
              probabilistic:
                sampling_percentage: 50

      # 정책 3: medium 중요도 서비스의 10% 샘플링
      - name: medium-criticality-probabilistic
        type: and
        and:
          and_sub_policy:
            - name: is-medium-criticality
              type: string_attribute
              string_attribute:
                key: service.criticality
                values:
                  - medium
            - name: probabilistic-10
              type: probabilistic
              probabilistic:
                sampling_percentage: 10

      # 정책 4: low 중요도 서비스의 1% 샘플링
      - name: low-criticality-probabilistic
        type: and
        and:
          and_sub_policy:
            - name: is-low-criticality
              type: string_attribute
              string_attribute:
                key: service.criticality
                values:
                  - low
            - name: probabilistic-1
              type: probabilistic
              probabilistic:
                sampling_percentage: 1

      # 정책 5: 중요도와 관계없이 오류 트레이스는 항상 샘플링
      - name: errors-always-sample
        type: status_code
        status_code:
          status_codes:
            - ERROR

      # 정책 6: critical/high 서비스의 느린 트레이스는 항상 샘플링
      - name: slow-critical-traces
        type: and
        and:
          and_sub_policy:
            - name: is-critical-or-high
              type: string_attribute
              string_attribute:
                key: service.criticality
                values:
                  - critical
                  - high
            - name: is-slow
              type: latency
              latency:
                threshold_ms: 5000

service:
  pipelines:
    traces:
      receivers: [otlp]
      processors:
        [
          resource_detection,
          memory_limiter,
          transform/sanitize_spans,
          gen_ai_normalizer,
          transform/redact_sensitive_data,
          redaction,
          tail_sampling,
        ]
      exporters: [otlp_grpc/jaeger, debug, span_metrics]
```

## 동작 방식

tail-sampling 프로세서는 완료된 트레이스를 구성한 정책에 따라 평가한다. 정책 중 **하나라도** 일치하면 트레이스를 샘플링한다.

- **critical 서비스**는 항상 샘플링해 결제 흐름, checkout, 사용자 대면
  서비스를 빠짐없이 볼 수 있게 한다.
- **high 중요도 서비스**는 50%를 샘플링해 옵저버빌리티와 데이터 양의 균형을
  맞춘다.
- **medium 및 low 중요도 서비스**는 점점 낮은 비율로 샘플링해 덜 중요한
  경로의 노이즈를 줄인다.
- **오류는 서비스 중요도와 관계없이 항상 수집**해 어떤 문제도 놓치지
  않게 한다.
- critical 및 high 중요도 서비스의 **느린 트레이스**(5초 초과)는 성능 병목을
  파악할 수 있도록 항상 샘플링한다.
