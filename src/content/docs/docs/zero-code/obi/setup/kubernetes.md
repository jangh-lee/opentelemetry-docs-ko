---
title: Kubernetes에 OBI 배포
description: Kubernetes에 OBI를 배포하는 방법을 알아본다.
sidebar:
  label: 쿠버네티스
---

:::note
이 문서는 필요한 모든 엔티티를 직접 설정해 Kubernetes에 OBI를 수동으로 배포하는 방법을 설명한다.

:::

## Kubernetes 메타데이터 추가 구성

OBI는 트레이스에 다음 Kubernetes 레이블을 덧붙일 수 있다.

- `k8s.namespace.name`
- `k8s.deployment.name`
- `k8s.statefulset.name`
- `k8s.replicaset.name`
- `k8s.daemonset.name`
- `k8s.node.name`
- `k8s.pod.name`
- `k8s.container.name`
- `k8s.pod.uid`
- `k8s.pod.start_time`
- `k8s.cluster.name`

메타데이터 추가을 활성화하려면 다음을 수행해야 한다.

- ServiceAccount를 생성하고, 파드와 ReplicaSet 모두에 list 및 watch 권한을
  부여하는 ClusterRole을 바인딩한다. 다음 예시 파일을 배포하면 된다.

  ```yaml
  apiVersion: v1
  kind: ServiceAccount
  metadata:
    name: obi
  ---
  apiVersion: rbac.authorization.k8s.io/v1
  kind: ClusterRole
  metadata:
    name: obi
  rules:
    - apiGroups: ['apps']
      resources: ['replicasets']
      verbs: ['list', 'watch']
    - apiGroups: ['']
      resources: ['pods', 'services', 'nodes']
      verbs: ['list', 'watch']
  ---
  apiVersion: rbac.authorization.k8s.io/v1
  kind: ClusterRoleBinding
  metadata:
    name: obi
  subjects:
    - kind: ServiceAccount
      name: obi
      namespace: default
  roleRef:
    apiGroup: rbac.authorization.k8s.io
    kind: ClusterRole
    name: obi
  ```

  (OBI를 다른 네임스페이스에 배포하면 `namespace: default` 값을 바꿔야 한다.)

- `OTEL_EBPF_KUBE_METADATA_ENABLE=true` 환경 변수나 `attributes.kubernetes.enable: true`
  YAML 구성으로 OBI를 구성한다.

- OBI 파드에 `serviceAccountName: obi` 속성을 잊지 말고 지정한다(뒤의 배포 예시
  참고).

선택적으로, YAML 구성 파일의 `discovery -> instrument` 섹션에서 계측할 Kubernetes 서비스를 선택한다. 자세한 내용은 [구성 문서](/docs/zero-code/obi/configure/options/)의 _서비스 탐색_ 섹션과 이 페이지의 [외부 구성 파일 제공](#providing-an-external-configuration-file) 섹션을 참고한다.

## OBI 배포

Kubernetes에 OBI를 배포하는 방법은 두 가지이다.

- 사이드카(sidecar) 컨테이너
- DaemonSet

:::note
커널 버전 6.6.128+, 6.12.75+, 6.18.14+, 6.19+에서 OBI v0.12.0+는 호스트의 `/sys/kernel/tracing` 디렉터리를 OBI 컨테이너의 같은 경로에 마운트해야 한다. 이 마운트가 없으면 OBI는 FIONREAD 보정 검사를 실행할 수 없고 트레이스 컨텍스트 전파를 자동으로 비활성화한다. 이 문서의 모든 배포 예시에는 이 마운트가 포함되어 있다. 자세한 내용은 [보안, 권한, capability](/docs/zero-code/obi/security/#required-host-mount-for-context-propagation)를 참고한다.
:::

### OBI를 사이드카 컨테이너로 배포

모든 호스트에 배포되지 않았을 수 있는 특정 서비스를 모니터링하려면 이 방식으로 OBI를 배포한다. 그러면 서비스 인스턴스마다 OBI 인스턴스 하나만 배포하면 된다.

OBI를 사이드카 컨테이너로 배포할 때의 구성 요구 사항은 다음과 같다.

- 파드의 모든 컨테이너가 프로세스 네임스페이스를 공유해야 한다
  (`shareProcessNamespace: true` 파드 변수)
- 자동 계측 컨테이너는 privileged 모드로 실행해야 한다
  (컨테이너 구성의 `securityContext.privileged: true` 속성).
  - 일부 Kubernetes 설치에서는 다음 `securityContext` 구성을 허용하지만, 모든
    컨테이너 런타임 구성에서 동작하지는 않을 수 있다. 일부 런타임은 컨테이너를
    격리하면서 일부 권한을 제거한다.

    ```yaml
    securityContext:
      runAsUser: 0
      capabilities:
        add:
          - SYS_ADMIN
          - SYS_RESOURCE # not required for kernels 5.11+
    ```

#### 파드의 모든 프로세스 계측(권장)

OBI가 `shareProcessNamespace: true`인 사이드카 컨테이너로 실행되면 파드의 PID 네임스페이스를 공유하며 그 파드 안의 프로세스만 볼 수 있다. 따라서 `OTEL_EBPF_AUTO_TARGET_EXE=*`를 사용하면 실행 파일 이름이나 포트를 일일이 지정하지 않고 파드의 모든 프로세스를 계측할 수 있다.

사이드카 배포에는 이 방식을 권장한다. 수정하지 않고도 여러 파드에서 동작하는 간단하고 재사용 가능한 구성이기 때문이다.

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: goblog
  labels:
    app: goblog
spec:
  replicas: 2
  selector:
    matchLabels:
      app: goblog
  template:
    metadata:
      labels:
        app: goblog
    spec:
      # 사이드카 계측 도구가 서비스 프로세스에 접근하는 데 필요하다
      shareProcessNamespace: true
      serviceAccountName: obi # required if you want kubernetes metadata decoration
      containers:
        # 계측할 서비스의 컨테이너
        - name: goblog
          image: mariomac/goblog:dev
          imagePullPolicy: IfNotPresent
          command: ['/goblog']
          ports:
            - containerPort: 8443
              name: https
        # OBI가 있는 사이드카 컨테이너(eBPF 자동 계측 도구)
        - name: obi
          image: otel/ebpf-instrument:v1.0.0
          securityContext: # Privileges are required to install the eBPF probes
            privileged: true
          env:
            # 파드의 모든 프로세스를 계측한다(와일드카드)
            - name: OTEL_EBPF_AUTO_TARGET_EXE
              value: '*'
            - name: OTEL_EXPORTER_OTLP_ENDPOINT
              value: 'http://otelcol:4318'
            # Kubernetes 메타데이터 추가을 원하면 필요하다
            - name: OTEL_EBPF_KUBE_METADATA_ENABLE
              value: 'true'
          volumeMounts:
            # 트레이스 컨텍스트 전파에 필요하다(보안 문서 참고)
            - name: tracefs
              mountPath: /sys/kernel/tracing
      volumes:
        - name: tracefs
          hostPath:
            path: /sys/kernel/tracing
            type: Directory
```

와일드카드 방식은 실행 파일 이름이나 포트를 일일이 지정하는 것보다 실수가 적다. 파드에 새 서비스를 추가할 때 OBI 구성을 갱신할 필요가 없기 때문이다. OBI는 (공유 PID 네임스페이스 때문에) 같은 파드 안의 프로세스에만 접근할 수 있으므로, 파드 밖의 프로세스를 실수로 계측할 위험이 없다.

#### 파드의 특정 프로세스 계측

파드 안에서 계측할 프로세스를 더 세밀하게 제어해야 하면 와일드카드 대신 실행 파일 이름이나 열린 포트를 지정할 수 있다.

다음 예시는 `goblog` 파드에 OBI 사이드카를 추가하고, 같은 네임스페이스의 `otelcol`에 있는 컬렉터(Collector)로 메트릭과 트레이스를 보낸다.

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: goblog
  labels:
    app: goblog
spec:
  replicas: 2
  selector:
    matchLabels:
      app: goblog
  template:
    metadata:
      labels:
        app: goblog
    spec:
      # 사이드카 계측 도구가 서비스 프로세스에 접근하는 데 필요하다
      shareProcessNamespace: true
      serviceAccountName: obi # required if you want kubernetes metadata decoration
      containers:
        # 계측할 서비스의 컨테이너
        - name: goblog
          image: mariomac/goblog:dev
          imagePullPolicy: IfNotPresent
          command: ['/goblog']
          ports:
            - containerPort: 8443
              name: https
        # OBI가 있는 사이드카 컨테이너(eBPF 자동 계측 도구)
        - name: obi
          image: otel/ebpf-instrument:v1.0.0
          securityContext: # Privileges are required to install the eBPF probes
            privileged: true
          env:
            # goblog 애플리케이션 컨테이너의 내부 포트
            - name: OTEL_EBPF_OPEN_PORT
              value: '8443'
            - name: OTEL_EXPORTER_OTLP_ENDPOINT
              value: 'http://otelcol:4318'
              # Kubernetes 메타데이터 추가을 원하면 필요하다
            - name: OTEL_EBPF_KUBE_METADATA_ENABLE
              value: 'true'
          volumeMounts:
            # 트레이스 컨텍스트 전파에 필요하다(보안 문서 참고)
            - name: tracefs
              mountPath: /sys/kernel/tracing
      volumes:
        - name: tracefs
          hostPath:
            path: /sys/kernel/tracing
            type: Directory
```

여러 구성 옵션에 관한 자세한 내용은 이 문서 사이트의 [구성](/docs/zero-code/obi/configure/options/) 섹션을 확인한다.

### OBI를 DaemonSet으로 배포

OBI는 DaemonSet으로도 배포할 수 있다. 다음 경우에는 이 방식을 권장한다.

- DaemonSet을 계측하려는 경우
- 하나의 OBI 인스턴스로 여러 프로세스, 나아가 클러스터의 모든 프로세스를
  계측하려는 경우

앞의 예시(`goblog` 파드)에서는 포트가 파드 내부에 있으므로 열린 포트로 계측할 프로세스를 선택할 수 없다. 동시에 서비스의 여러 인스턴스는 서로 다른 열린 포트를 가진다. 이 경우에는 애플리케이션 서비스의 실행 파일 이름으로 계측해야 한다(뒤의 예시 참고).

사이드카 시나리오의 권한 요구 사항에 더해, 같은 호스트에서 실행 중인 모든 프로세스에 접근할 수 있도록 자동 계측 파드 템플릿에 `hostPID: true` 옵션을 활성화해야 한다.

```yaml
---
apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: obi
  labels:
    app: obi
spec:
  selector:
    matchLabels:
      app: obi
  template:
    metadata:
      labels:
        app: obi
    spec:
      hostPID: true # Required to access the processes on the host
      serviceAccountName: obi # required if you want kubernetes metadata decoration
      containers:
        - name: autoinstrument
          image: otel/ebpf-instrument:v1.0.0
          securityContext:
            privileged: true
          env:
            # OTEL_EBPF_OPEN_PORT 대신 이름으로 실행 파일을 선택한다
            - name: OTEL_EBPF_AUTO_TARGET_EXE
              value: '*/goblog'
            - name: OTEL_EXPORTER_OTLP_ENDPOINT
              value: 'http://otelcol:4318'
              # Kubernetes 메타데이터 추가을 원하면 필요하다
            - name: OTEL_EBPF_KUBE_METADATA_ENABLE
              value: 'true'
          volumeMounts:
            # 트레이스 컨텍스트 전파에 필요하다(보안 문서 참고)
            - name: tracefs
              mountPath: /sys/kernel/tracing
      volumes:
        - name: tracefs
          hostPath:
            path: /sys/kernel/tracing
            type: Directory
```

### 비특권 OBI 배포

위 예시는 OBI를 `privileged: true`로 실행한다. 대신 활성화한 기능에 필요한 capability만 부여할 수도 있다. 이 방식이 동작하는지는 Kubernetes 버전, 컨테이너 런타임, 호스트 보안 정책에 따라 다르다.

다음 가이드는 주로 `GKE`, `kubeadm`, `k3s`, `microk8s`, `kind`에서 `containerd`를 실행해 수행한 테스트를 바탕으로 한다.

OBI를 비특권으로 실행하려면 `privileged:true` 설정을 Linux [capability](https://www.man7.org/linux/man-pages/man7/capabilities.7.html) 집합으로 바꿔야 한다. OBI에 필요한 전체 capability 목록은 [보안, 권한, capability](/docs/zero-code/obi/security/)를 참고한다.

v0.14.0부터 OBI는 호스트 정책이 `perf_event_open()`을 통한 PMU 접근을 차단하면 대부분의 프로브 연결에서 tracefs로 대체한다. Go 라이브러리 수준 컨텍스트 전파를 비롯해 `bpf_probe_write_user()`를 사용하는 기능에는 여전히 `CAP_SYS_ADMIN`이 필요하다. 기능별 capability와 호스트 정책 안내는 [보안](/docs/zero-code/obi/security/)을 참고한다.

비특권 OBI 컨테이너 구성의 예시는 다음과 같다.

```yaml
...
---
apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: obi
  namespace: obi-demo
  labels:
    k8s-app: obi
spec:
  selector:
    matchLabels:
      k8s-app: obi
  template:
    metadata:
      labels:
        k8s-app: obi
    spec:
      serviceAccount: obi
      hostPID: true           # <-- Important. Required in Daemonset mode so OBI can discover all monitored processes
      containers:
        - name: obi
          terminationMessagePolicy: FallbackToLogsOnError
          image: otel/ebpf-instrument:v1.0.0
          env:
            - name: OTEL_EBPF_TRACE_PRINTER
              value: "text"
            - name: OTEL_EBPF_KUBE_METADATA_ENABLE
              value: "autodetect"
            - name: KUBE_NAMESPACE
              valueFrom:
                fieldRef:
                  fieldPath: metadata.namespace
            ...
          securityContext:
            runAsUser: 0
            readOnlyRootFilesystem: true
            capabilities:
              add:
                - BPF                 # <-- Important. Required for most eBPF probes to function correctly.
                - SYS_PTRACE          # <-- Important. Allows OBI to access the container namespaces and inspect executables.
                - NET_RAW             # <-- Important. Allows OBI to use socket filters for http requests.
                - CHECKPOINT_RESTORE  # <-- Important. Allows OBI to open ELF files.
                - DAC_READ_SEARCH     # <-- Important. Allows OBI to open ELF files.
                - PERFMON             # <-- Important. Allows OBI to load BPF programs.
                #- SYS_RESOURCE       # <-- pre 5.11 only. Allows OBI to increase the amount of locked memory.
                #- SYS_ADMIN          # <-- Required for Go library-level context propagation and other features that use bpf_probe_write_user().
              drop:
                - ALL
          volumeMounts:
            - name: var-run-obi
              mountPath: /var/run/obi
            - name: cgroup
              mountPath: /sys/fs/cgroup
            - name: tracefs
              mountPath: /sys/kernel/tracing
      tolerations:
        - effect: NoSchedule
          operator: Exists
        - effect: NoExecute
          operator: Exists
      volumes:
        - name: var-run-obi
          emptyDir: { }
        - name: cgroup
          hostPath:
            path: /sys/fs/cgroup
        - name: tracefs
          hostPath:
            path: /sys/kernel/tracing
            type: Directory
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: some-service
  namespace: obi-demo
  ...
---
```

<a id="centralizing-kubernetes-metadata-with-k8s-cache"></a>

## k8s-cache로 Kubernetes 메타데이터 중앙화

OBI를 DaemonSet으로 실행하면 모든 OBI 파드가 메트릭과 트레이스에 덧붙일 메타데이터를 가져오려고 Kubernetes API 서버에 자체 `list` 및 `watch` 연결을 연다. 로컬 노드의 메타데이터뿐 아니라 클러스터 전체의 메타데이터를 가져온다. 이는 로컬 노드 밖의 정보를 보강하기 위해서이다. 예를 들어 클러스터의 노드 간에 요청을 보내는 스팬에 [peer](/docs/specs/semconv/registry/service/#service.peer.name) 속성을 추가한다. 대규모 클러스터에서는 이 팬아웃이 API 서버에 상당한 부하를 주어 클러스터 전체에 영향을 줄 수도 있다.

이를 피하기 위해 OBI는 `k8s-cache`라는 선택적 보조 서비스를 제공한다. 작은 Deployment로 실행되며, 모든 OBI 파드를 대신해 Kubernetes API를 한 번만 감시하고 gRPC로 OBI 인스턴스에 메타데이터를 스트리밍한다. 그러면 API 서버로 가는 OBI의 파드별 인포머 트래픽이 없어져 API 부하가 크게 줄어든다. 다만 OBI는 노드와 클러스터 메타데이터를 위해 Kubernetes API를 제한적으로 직접 조회할 수 있다.

`k8s-cache`는 항상 사용을 권장하며, 특히 다음 경우에 그렇다.

- 대규모 클러스터에서 OBI를 DaemonSet으로 실행한다.
- 같은 클러스터에서 OBI 레플리카를 많이 실행한다(큰 `Deployment`, 여러 사이드카
  등).
- Kubernetes API 서버가 부하를 받고 있거나 속도 제한을 받는다.

캐시 주소를 구성하지 않으면 각 OBI 인스턴스는 자체 로컬 프로세스 내 인포머를 유지하며, 소규모 클러스터에서는 이것으로 충분하다.

`k8s-cache`는 Kubernetes에서 OBI를 실행할 때만 의미가 있으며, 독립 실행형이나 도커 설정에서는 효과가 없다.

캐시를 사용하려면 캐시를 배포하고 `OTEL_EBPF_KUBE_META_CACHE_ADDRESS` 환경 변수(또는 YAML의 `attributes.kubernetes.meta_cache_address`)로 OBI가 그 `Service` 주소를 가리키게 한다. 가장 쉬운 방법은 OBI Helm 차트를 사용하는 것이다. `k8sCache.replicas`를 0이 아닌 값으로 설정하면 `Deployment`, `Service`, OBI 연결이 자동으로 설정된다.

수동으로 배포하려면, 캐시는 `ghcr.io/open-telemetry/opentelemetry-ebpf-instrumentation/opentelemetry-ebpf-k8s-cache` 컨테이너 이미지로 게시된다. 최소 매니페스트는 다음과 같다.

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: k8s-cache
spec:
  replicas: 1
  selector:
    matchLabels:
      app: k8s-cache
  template:
    metadata:
      labels:
        app: k8s-cache
    spec:
      serviceAccountName: obi # needs list/watch on pods, nodes, services
      containers:
        - name: k8s-cache
          image: ghcr.io/open-telemetry/opentelemetry-ebpf-instrumentation/opentelemetry-ebpf-k8s-cache:v1.0.0
          ports:
            - containerPort: 50055
              name: grpc
---
apiVersion: v1
kind: Service
metadata:
  name: k8s-cache
spec:
  selector:
    app: k8s-cache
  ports:
    - port: 50055
      name: grpc
      protocol: TCP
```

그런 다음 DaemonSet에서 OBI가 캐시를 가리키게 한다.

```yaml
env:
  - name: OTEL_EBPF_KUBE_METADATA_ENABLE
    value: 'true'
  - name: OTEL_EBPF_KUBE_META_CACHE_ADDRESS
    value: 'k8s-cache.default.svc:50055'
```

대개 레플리카 하나면 충분하다. 고가용성이 필요하면 같은 `Service` 뒤에서 레플리카를 여러 개 실행한다. 각 OBI 파드는 그중 하나에 연결하고 장애가 나면 다른 레플리카에 다시 연결한다. Helm으로 `k8s-cache`를 설정하는 자세한 방법은 [Helm 차트 가이드](/docs/zero-code/obi/setup/kubernetes-helm/#centralizing-kubernetes-metadata-with-k8s-cache)를 참고한다.

캐시 구성 옵션은 [Kubernetes 데코레이터](/docs/zero-code/obi/configure/metrics-traces-attributes/#kubernetes-decorator)를 참고한다.

<a id="providing-an-external-configuration-file"></a>

## 외부 구성 파일 제공

앞의 예시에서는 환경 변수로 OBI를 구성했다. 외부 YAML 파일로도 구성할 수 있다(이 사이트의 [구성](/docs/zero-code/obi/configure/options/) 섹션에 설명되어 있다).

파일로 구성을 제공할 때는, 원하는 구성을 담은 컨피그맵(ConfigMap)을 배포하고 OBI 파드에 마운트한 뒤 `OTEL_EBPF_CONFIG_PATH` 환경 변수로 참조하는 방법을 권장한다.

OBI YAML 설정을 담은 ConfigMap 예시:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: obi-config
data:
  obi-config.yml: |
    trace_printer: text
    otel_traces_export:
      endpoint: http://otelcol:4317
      sampler:
        name: parentbased_traceidratio
        arg: "0.01"
    routes:
      patterns:
        - /factorial/{num}
```

앞의 ConfigMap을 마운트해 접근하는 OBI DaemonSet 구성 예시:

```yaml
apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: obi
spec:
  selector:
    matchLabels:
      instrumentation: obi
  template:
    metadata:
      labels:
        instrumentation: obi
    spec:
      serviceAccountName: obi
      hostPID: true #important!
      containers:
        - name: obi
          image: otel/ebpf-instrument:v1.0.0
          imagePullPolicy: IfNotPresent
          securityContext:
            privileged: true
            readOnlyRootFilesystem: true
          # 앞의 ConfigMap을 폴더로 마운트한다
          volumeMounts:
            - mountPath: /config
              name: obi-config
            - mountPath: /var/run/obi
              name: var-run-obi
            - mountPath: /sys/kernel/tracing
              name: tracefs
          env:
            # 구성 파일 위치를 OBI에 알려 준다
            - name: OTEL_EBPF_CONFIG_PATH
              value: '/config/obi-config.yml'
      volumes:
        - name: obi-config
          configMap:
            name: obi-config
        - name: var-run-obi
          emptyDir: {}
        - name: tracefs
          hostPath:
            path: /sys/kernel/tracing
            type: Directory
```

## 시크릿 구성 제공

앞의 예시는 일반 구성에는 유효하지만, 비밀번호나 API 키 같은 비밀 정보를 전달하는 데 사용해서는 안 된다.

비밀 정보를 제공할 때는 Kubernetes 시크릿(Secret)을 배포하는 방법을 권장한다. 예를 들어 다음 시크릿에는 가상의 OpenTelemetry 컬렉터 자격 증명이 들어 있다.

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: otelcol-secret
type: Opaque
stringData:
  headers: 'Authorization=Bearer Z2hwX0l4Y29QOWhr....ScQo='
```

그러면 시크릿 값을 환경 변수로 사용할 수 있다. 앞의 DaemonSet 예시에 이어, OBI 컨테이너에 다음 `env` 섹션을 추가하면 된다.

```yaml
env:
  - name: OTEL_EXPORTER_OTLP_HEADERS
    valueFrom:
      secretKeyRef:
        key: otelcol-secret
        name: headers
```
