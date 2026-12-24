---
title: Kubernetes에 중요한 컴포넌트
sidebar:
  label: 컴포넌트
---

[OpenTelemetry 컬렉터(Collector)](/docs/collector/)는 Kubernetes 모니터링을 돕는 다양한 리시버와 프로세서를 지원한다. 이 절에서는 Kubernetes 데이터를 수집하고 보강하는 데 가장 중요한 컴포넌트를 다룬다.

이 페이지에서 다루는 컴포넌트는 다음과 같다.

- [Kubernetes Attributes Processor](#kubernetes-attributes-processor): 들어오는
  애플리케이션 텔레메트리에 Kubernetes 메타데이터를 추가한다.
- [Kubeletstats Receiver](#kubeletstats-receiver): kubelet의 API 서버에서
  노드, 파드, 컨테이너 메트릭을 가져온다.
- [Filelog Receiver](#filelog-receiver): Kubernetes 로그와 stdout/stderr에
  기록되는 애플리케이션 로그를 수집한다.
- [Kubernetes Cluster Receiver](#kubernetes-cluster-receiver): 클러스터 수준
  메트릭과 엔티티 이벤트를 수집한다.
- [Kubernetes Objects Receiver](#kubernetes-objects-receiver): Kubernetes API
  서버에서 이벤트 같은 오브젝트를 수집한다.
- [Prometheus Receiver](#prometheus-receiver):
  [Prometheus](https://prometheus.io/) 형식의 메트릭을 수신한다.
- [Host Metrics Receiver](#host-metrics-receiver): Kubernetes 노드에서 호스트
  메트릭을 스크레이프한다.

애플리케이션의 트레이스, 메트릭, 로그에는 [OTLP 리시버](https://github.com/open-telemetry/opentelemetry-collector/tree/main/receiver/otlpreceiver)를 권장하지만, 데이터에 맞는 리시버라면 무엇이든 괜찮다.

<a id="kubernetes-attributes-processor"></a>

## Kubernetes Attributes Processor

| 배포 패턴 | 사용 가능 여부 |
| -------------------- | ------ |
| DaemonSet (agent)    | Yes    |
| Deployment (gateway) | Yes    |
| Sidecar              | No     |

Kubernetes Attributes Processor는 Kubernetes 파드를 자동으로 발견하고 메타데이터를 추출해, 추출한 메타데이터를 스팬, 메트릭, 로그에 리소스 속성으로 추가한다.

**Kubernetes Attributes Processor는 Kubernetes에서 실행되는 컬렉터에 가장 중요한 컴포넌트 중 하나다. 애플리케이션 데이터를 받는 컬렉터라면 모두 이 프로세서를 사용해야 한다.** Kubernetes Attributes Processor는 텔레메트리에 Kubernetes 컨텍스트를 추가하므로, 애플리케이션의 트레이스, 메트릭, 로그 시그널을 파드 메트릭과 트레이스 같은 Kubernetes 텔레메트리와 연관 지을 수 있다.

Kubernetes Attributes Processor는 Kubernetes API를 사용해 클러스터에서 실행 중인 모든 파드를 발견하고 IP 주소, 파드 UID, 주요 메타데이터를 기록해 둔다. 기본적으로 프로세서를 통과하는 데이터는 들어오는 요청의 IP 주소로 파드에 연결되지만, 다른 규칙을 구성할 수도 있다. 이 프로세서는 Kubernetes API를 사용하므로 특별한 권한이 필요하다(아래 예시 참고). [OpenTelemetry Collector Helm 차트](/docs/platforms/kubernetes/helm/collector/)를 사용한다면 [`kubernetesAttributes` 프리셋](/docs/platforms/kubernetes/helm/collector/#kubernetes-attributes-preset)으로 시작할 수 있다.

기본적으로 다음 속성이 추가된다.

- `k8s.namespace.name`
- `k8s.pod.name`
- `k8s.pod.uid`
- `k8s.pod.start_time`
- `k8s.deployment.name`
- `k8s.node.name`

Kubernetes Attributes Processor는 파드와 네임스페이스에 추가한 Kubernetes 레이블과 어노테이션을 사용해 트레이스, 메트릭, 로그에 사용자 정의 리소스 속성을 설정할 수도 있다.

```yaml
k8sattributes:
  auth_type: 'serviceAccount'
  extract:
    metadata: # extracted from the pod
      - k8s.namespace.name
      - k8s.pod.name
      - k8s.pod.start_time
      - k8s.pod.uid
      - k8s.deployment.name
      - k8s.node.name
    annotations:
      # 키가 `annotation-one`인 파드 어노테이션의 값을 추출해 키 `a1`의 리소스 속성으로 삽입한다
      - tag_name: a1
        key: annotation-one
        from: pod
      # 키가 `annotation-two`인 네임스페이스 어노테이션의 값을 정규 표현식으로 추출해 키 `a2`의 리소스로 삽입한다
      - tag_name: a2
        key: annotation-two
        regex: field=(?P<value>.+)
        from: namespace
    labels:
      # 키가 `label1`인 네임스페이스 레이블의 값을 추출해 키 `l1`의 리소스 속성으로 삽입한다
      - tag_name: l1
        key: label1
        from: namespace
      # 키가 `label2`인 파드 레이블의 값을 정규 표현식으로 추출해 키 `l2`의 리소스 속성으로 삽입한다
      - tag_name: l2
        key: label2
        regex: field=(?P<value>.+)
        from: pod
  pod_association: # How to associate the data to a pod (order matters)
    - sources: # First try to use the value of the resource attribute k8s.pod.ip
        - from: resource_attribute
          name: k8s.pod.ip
    - sources: # Then try to use the value of the resource attribute k8s.pod.uid
        - from: resource_attribute
          name: k8s.pod.uid
    - sources: # If neither of those work, use the request's connection to get the pod IP.
        - from: connection
```

컬렉터를 Kubernetes 데몬셋(DaemonSet)(에이전트)이나 Kubernetes 디플로이먼트(Deployment)(게이트웨이)로 배포할 때를 위한 특별한 구성 옵션도 있다. 자세한 내용은 [배포 시나리오](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/k8sattributesprocessor#deployment-scenarios)를 참고한다.

Kubernetes Attributes Processor의 구성 세부 사항은 [Kubernetes Attributes Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/k8sattributesprocessor)를 참고한다.

이 프로세서는 Kubernetes API를 사용하므로 올바르게 동작하려면 알맞은 권한이 필요하다. 대부분의 유스케이스에서는 컬렉터를 실행하는 서비스 어카운트에 ClusterRole로 다음 권한을 부여하는 것이 좋다.

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: collector
  namespace: <OTEL_COL_NAMESPACE>
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: otel-collector
rules:
  - apiGroups:
      - ''
    resources:
      - 'pods'
      - 'namespaces'
    verbs:
      - 'get'
      - 'watch'
      - 'list'
  - apiGroups:
      - 'apps'
    resources:
      - 'replicasets'
    verbs:
      - 'get'
      - 'list'
      - 'watch'
  - apiGroups:
      - 'extensions'
    resources:
      - 'replicasets'
    verbs:
      - 'get'
      - 'list'
      - 'watch'
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: otel-collector
subjects:
  - kind: ServiceAccount
    name: collector
    namespace: <OTEL_COL_NAMESPACE>
roleRef:
  kind: ClusterRole
  name: otel-collector
  apiGroup: rbac.authorization.k8s.io
```

<a id="kubeletstats-receiver"></a>

## Kubeletstats Receiver

| 배포 패턴 | 사용 가능 여부 |
| -------------------- | ------------------------------------------------------------------ |
| DaemonSet (agent)    | Preferred                                                          |
| 디플로이먼트(게이트웨이) | 가능. 단, 배포된 노드의 메트릭만 수집 |
| Sidecar              | No                                                                 |

각 Kubernetes 노드는 API 서버를 포함하는 kubelet을 실행한다. Kubeletstats Receiver는 API 서버를 통해 해당 kubelet에 연결해 노드와 노드에서 실행되는 워크로드의 메트릭을 수집한다.

인증 방법은 여러 가지가 있지만 보통 서비스 어카운트를 사용한다. 서비스 어카운트에는 Kubelet에서 데이터를 가져올 수 있는 적절한 권한도 필요하다(아래 참고). [OpenTelemetry Collector Helm 차트](/docs/platforms/kubernetes/helm/collector/)를 사용한다면 [`kubeletMetrics` 프리셋](/docs/platforms/kubernetes/helm/collector/#kubelet-metrics-preset)으로 시작할 수 있다.

기본적으로 파드와 노드의 메트릭을 수집하지만, 컨테이너와 볼륨 메트릭도 수집하도록 리시버를 구성할 수 있다. 메트릭 수집 주기도 구성할 수 있다.

```yaml
receivers:
  kubeletstats:
    collection_interval: 10s
    auth_type: 'serviceAccount'
    endpoint: '${env:K8S_NODE_NAME}:10250'
    insecure_skip_verify: true
    metric_groups:
      - node
      - pod
      - container
```

수집하는 메트릭의 세부 사항은 [기본 메트릭](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/receiver/kubeletstatsreceiver/documentation.md)을 참고한다. 구성 세부 사항은 [Kubeletstats Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/receiver/kubeletstatsreceiver)를 참고한다.

이 프로세서는 Kubernetes API를 사용하므로 올바르게 동작하려면 알맞은 권한이 필요하다. 대부분의 유스케이스에서는 컬렉터를 실행하는 서비스 어카운트에 ClusterRole로 다음 권한을 부여하는 것이 좋다.

```yaml
---
apiVersion: v1
kind: ServiceAccount
metadata:
  name: otel-collector
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: otel-collector
rules:
  - apiGroups: ['']
    resources: ['nodes/stats']
    verbs: ['get', 'watch', 'list']
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: otel-collector
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: otel-collector
subjects:
  - kind: ServiceAccount
    name: otel-collector
    namespace: default
```

<a id="filelog-receiver"></a>

## Filelog Receiver

| 배포 패턴 | 사용 가능 여부 |
| -------------------- | --------------------------------------------------------------- |
| DaemonSet (agent)    | Preferred                                                       |
| 디플로이먼트(게이트웨이) | 가능. 단, 배포된 노드의 로그만 수집 |
| 사이드카 | 가능. 단, 고급 구성에 해당 |

Filelog Receiver는 파일의 로그를 tail로 읽어 파싱한다. Kubernetes 전용 리시버는 아니지만 Kubernetes에서 로그를 수집하는 사실상의 표준 솔루션이다.

Filelog Receiver는 로그를 처리하기 위해 연쇄적으로 연결한 Operator들로 구성된다. 각 Operator는 타임스탬프나 JSON 파싱 같은 단순한 역할을 수행한다. Filelog Receiver 구성은 간단하지 않다. [OpenTelemetry Collector Helm 차트](/docs/platforms/kubernetes/helm/collector/)를 사용한다면 [`logsCollection` 프리셋](/docs/platforms/kubernetes/helm/collector/#logs-collection-preset)으로 시작할 수 있다.

Kubernetes 로그는 보통 몇 가지 표준 형식을 따르므로, Kubernetes용 일반적인 Filelog Receiver 구성은 다음과 같다.

```yaml
file_log:
  include:
    - /var/log/pods/*/*/*.log
  exclude:
    # 이름이 otel-collector인 모든 컨테이너의 로그를 제외한다
    - /var/log/pods/*/otel-collector/*.log
  start_at: end
  include_file_path: true
  include_file_name: false
  operators:
    # 컨테이너 로그를 파싱한다
    - type: container
      id: container-parser
```

Filelog Receiver의 구성 세부 사항은 [Filelog Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/receiver/filelogreceiver)를 참고한다.

Filelog Receiver 구성 외에도, Kubernetes에 설치한 OpenTelemetry 컬렉터는 수집하려는 로그에 접근할 수 있어야 한다. 보통은 컬렉터 매니페스트에 volumes와 volumeMounts를 추가해야 한다.

```yaml
---
apiVersion: apps/v1
kind: DaemonSet
...
spec:
  ...
  template:
    ...
    spec:
      ...
      containers:
        - name: opentelemetry-collector
          ...
          volumeMounts:
            ...
            # 컬렉터 컨테이너에 볼륨을 마운트한다
            - name: varlogpods
              mountPath: /var/log/pods
              readOnly: true
            - name: varlibdockercontainers
              mountPath: /var/lib/docker/containers
              readOnly: true
            ...
      volumes:
        ...
        # 컬렉터는 보통 파드 로그와 컨테이너 로그에 접근해야 한다
        - name: varlogpods
          hostPath:
            path: /var/log/pods
        - name: varlibdockercontainers
          hostPath:
            path: /var/lib/docker/containers
        ...
```

<a id="kubernetes-cluster-receiver"></a>

## Kubernetes Cluster Receiver

| 배포 패턴 | 사용 가능 여부 |
| -------------------- | -------------------------------------------------------- |
| 데몬셋(에이전트) | 가능. 단, 데이터가 중복됨 |
| 디플로이먼트(게이트웨이) | 가능. 단, 레플리카가 둘 이상이면 데이터가 중복됨 |
| Sidecar              | No                                                       |

Kubernetes Cluster Receiver는 Kubernetes API 서버를 사용해 클러스터 전체의 메트릭과 엔티티 이벤트를 수집한다. 파드 단계(phase), 노드 상태(condition) 등 클러스터 전반에 관한 질문에 답할 때 이 리시버를 사용한다. 이 리시버는 클러스터 전체의 텔레메트리를 수집하므로, 모든 데이터를 수집하는 데 클러스터 전체에서 인스턴스 하나만 있으면 된다.

인증 방법은 여러 가지가 있지만 보통 서비스 어카운트를 사용한다. 서비스 어카운트에는 Kubernetes API 서버에서 데이터를 가져올 수 있는 적절한 권한도 필요하다(아래 참고). [OpenTelemetry Collector Helm 차트](/docs/platforms/kubernetes/helm/collector/)를 사용한다면 [`clusterMetrics` 프리셋](/docs/platforms/kubernetes/helm/collector/#cluster-metrics-preset)으로 시작할 수 있다.

노드 상태의 경우 리시버는 기본적으로 `Ready`만 수집하지만, 더 많이 수집하도록 구성할 수 있다. `cpu`, `memory` 같은 할당 가능 리소스 집합을 보고하도록 구성할 수도 있다.

```yaml
k8s_cluster:
  auth_type: serviceAccount
  node_conditions_to_report:
    - Ready
    - MemoryPressure
  allocatable_types_to_report:
    - cpu
    - memory
```

수집하는 메트릭은 [기본 메트릭](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/receiver/k8sclusterreceiver/documentation.md)을 참고한다. 구성 세부 사항은 [Kubernetes Cluster Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/receiver/k8sclusterreceiver)를 참고한다.

이 프로세서는 Kubernetes API를 사용하므로 올바르게 동작하려면 알맞은 권한이 필요하다. 대부분의 유스케이스에서는 컬렉터를 실행하는 서비스 어카운트에 ClusterRole로 다음 권한을 부여하는 것이 좋다.

```yaml
---
apiVersion: v1
kind: ServiceAccount
metadata:
  name: otel-collector-opentelemetry-collector
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: otel-collector-opentelemetry-collector
rules:
  - apiGroups:
      - ''
    resources:
      - events
      - namespaces
      - namespaces/status
      - nodes
      - nodes/spec
      - pods
      - pods/status
      - replicationcontrollers
      - replicationcontrollers/status
      - resourcequotas
      - services
    verbs:
      - get
      - list
      - watch
  - apiGroups:
      - apps
    resources:
      - daemonsets
      - deployments
      - replicasets
      - statefulsets
    verbs:
      - get
      - list
      - watch
  - apiGroups:
      - extensions
    resources:
      - daemonsets
      - deployments
      - replicasets
    verbs:
      - get
      - list
      - watch
  - apiGroups:
      - batch
    resources:
      - jobs
      - cronjobs
    verbs:
      - get
      - list
      - watch
  - apiGroups:
      - autoscaling
    resources:
      - horizontalpodautoscalers
    verbs:
      - get
      - list
      - watch
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: otel-collector-opentelemetry-collector
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: otel-collector-opentelemetry-collector
subjects:
  - kind: ServiceAccount
    name: otel-collector-opentelemetry-collector
    namespace: default
```

<a id="kubernetes-objects-receiver"></a>

## Kubernetes Objects Receiver

| 배포 패턴 | 사용 가능 여부 |
| -------------------- | -------------------------------------------------------- |
| 데몬셋(에이전트) | 가능. 단, 데이터가 중복됨 |
| 디플로이먼트(게이트웨이) | 가능. 단, 레플리카가 둘 이상이면 데이터가 중복됨 |
| Sidecar              | No                                                       |

Kubernetes Objects 리시버는 pull 또는 watch 방식으로 Kubernetes API 서버에서 오브젝트를 수집한다. 가장 흔한 유스케이스는 Kubernetes 이벤트를 watch하는 것이지만, 모든 종류의 Kubernetes 오브젝트를 수집하는 데 사용할 수 있다. 이 리시버는 클러스터 전체의 텔레메트리를 수집하므로, 모든 데이터를 수집하는 데 클러스터 전체에서 인스턴스 하나만 있으면 된다.

현재 인증에는 서비스 어카운트만 사용할 수 있다. 서비스 어카운트에는 Kubernetes API 서버에서 데이터를 가져올 수 있는 적절한 권한도 필요하다(아래 참고). [OpenTelemetry Collector Helm 차트](/docs/platforms/kubernetes/helm/collector/)를 사용하면서 이벤트를 수집하려면 [`kubernetesEvents` 프리셋](/docs/platforms/kubernetes/helm/collector/#cluster-metrics-preset)으로 시작할 수 있다.

pull 방식으로 구성한 오브젝트의 경우, 리시버는 Kubernetes API를 사용해 클러스터의 모든 오브젝트 목록을 주기적으로 가져온다. 각 오브젝트는 별도의 로그로 변환된다. watch 방식으로 구성한 오브젝트의 경우, 리시버는 Kubernetes API와 스트림을 만들어 오브젝트가 변경될 때마다 갱신을 받는다.

클러스터에서 수집할 수 있는 오브젝트를 확인하려면 `kubectl api-resources`를 실행한다.

```console
kubectl api-resources
NAME                              SHORTNAMES   APIVERSION                             NAMESPACED   KIND
bindings                                       v1                                     true         Binding
componentstatuses                 cs           v1                                     false        ComponentStatus
configmaps                        cm           v1                                     true         ConfigMap
endpoints                         ep           v1                                     true         Endpoints
events                            ev           v1                                     true         Event
limitranges                       limits       v1                                     true         LimitRange
namespaces                        ns           v1                                     false        Namespace
nodes                             no           v1                                     false        Node
persistentvolumeclaims            pvc          v1                                     true         PersistentVolumeClaim
persistentvolumes                 pv           v1                                     false        PersistentVolume
pods                              po           v1                                     true         Pod
podtemplates                                   v1                                     true         PodTemplate
replicationcontrollers            rc           v1                                     true         ReplicationController
resourcequotas                    quota        v1                                     true         ResourceQuota
secrets                                        v1                                     true         Secret
serviceaccounts                   sa           v1                                     true         ServiceAccount
services                          svc          v1                                     true         Service
mutatingwebhookconfigurations                  admissionregistration.k8s.io/v1        false        MutatingWebhookConfiguration
validatingwebhookconfigurations                admissionregistration.k8s.io/v1        false        ValidatingWebhookConfiguration
customresourcedefinitions         crd,crds     apiextensions.k8s.io/v1                false        CustomResourceDefinition
apiservices                                    apiregistration.k8s.io/v1              false        APIService
controllerrevisions                            apps/v1                                true         ControllerRevision
daemonsets                        ds           apps/v1                                true         DaemonSet
deployments                       deploy       apps/v1                                true         Deployment
replicasets                       rs           apps/v1                                true         ReplicaSet
statefulsets                      sts          apps/v1                                true         StatefulSet
tokenreviews                                   authentication.k8s.io/v1               false        TokenReview
localsubjectaccessreviews                      authorization.k8s.io/v1                true         LocalSubjectAccessReview
selfsubjectaccessreviews                       authorization.k8s.io/v1                false        SelfSubjectAccessReview
selfsubjectrulesreviews                        authorization.k8s.io/v1                false        SelfSubjectRulesReview
subjectaccessreviews                           authorization.k8s.io/v1                false        SubjectAccessReview
horizontalpodautoscalers          hpa          autoscaling/v2                         true         HorizontalPodAutoscaler
cronjobs                          cj           batch/v1                               true         CronJob
jobs                                           batch/v1                               true         Job
certificatesigningrequests        csr          certificates.k8s.io/v1                 false        CertificateSigningRequest
leases                                         coordination.k8s.io/v1                 true         Lease
endpointslices                                 discovery.k8s.io/v1                    true         EndpointSlice
events                            ev           events.k8s.io/v1                       true         Event
flowschemas                                    flowcontrol.apiserver.k8s.io/v1beta2   false        FlowSchema
prioritylevelconfigurations                    flowcontrol.apiserver.k8s.io/v1beta2   false        PriorityLevelConfiguration
ingressclasses                                 networking.k8s.io/v1                   false        IngressClass
ingresses                         ing          networking.k8s.io/v1                   true         Ingress
networkpolicies                   netpol       networking.k8s.io/v1                   true         NetworkPolicy
runtimeclasses                                 node.k8s.io/v1                         false        RuntimeClass
poddisruptionbudgets              pdb          policy/v1                              true         PodDisruptionBudget
clusterrolebindings                            rbac.authorization.k8s.io/v1           false        ClusterRoleBinding
clusterroles                                   rbac.authorization.k8s.io/v1           false        ClusterRole
rolebindings                                   rbac.authorization.k8s.io/v1           true         RoleBinding
roles                                          rbac.authorization.k8s.io/v1           true         Role
priorityclasses                   pc           scheduling.k8s.io/v1                   false        PriorityClass
csidrivers                                     storage.k8s.io/v1                      false        CSIDriver
csinodes                                       storage.k8s.io/v1                      false        CSINode
csistoragecapacities                           storage.k8s.io/v1                      true         CSIStorageCapacity
storageclasses                    sc           storage.k8s.io/v1                      false        StorageClass
volumeattachments                              storage.k8s.io/v1                      false        VolumeAttachment
```

구성 세부 사항은 [Kubernetes Objects Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/receiver/k8sobjectsreceiver)를 참고한다.

이 프로세서는 Kubernetes API를 사용하므로 올바르게 동작하려면 알맞은 권한이 필요하다. 인증 방법은 서비스 어카운트뿐이므로 서비스 어카운트에 적절한 접근 권한을 부여해야 한다. 수집하려는 오브젝트는 모두 클러스터 롤에 이름을 추가해야 한다. 예를 들어 파드를 수집하려면 클러스터 롤은 다음과 같다.

```yaml
---
apiVersion: v1
kind: ServiceAccount
metadata:
  name: otel-collector-opentelemetry-collector
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: otel-collector-opentelemetry-collector
rules:
  - apiGroups:
      - ''
    resources:
      - pods
    verbs:
      - get
      - list
      - watch
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: otel-collector-opentelemetry-collector
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: otel-collector-opentelemetry-collector
subjects:
  - kind: ServiceAccount
    name: otel-collector-opentelemetry-collector
    namespace: default
```

<a id="prometheus-receiver"></a>

## Prometheus Receiver

| 배포 패턴 | 사용 가능 여부 |
| -------------------- | ------ |
| DaemonSet (agent)    | Yes    |
| Deployment (gateway) | Yes    |
| Sidecar              | No     |

Prometheus는 Kubernetes와 Kubernetes에서 실행되는 서비스 모두에서 흔히 쓰는 메트릭 형식이다. Prometheus 리시버는 이런 메트릭 수집을 대체할 수 있는 최소한의 드롭인 대체품이다. Prometheus의 [`scrape_config` 옵션](https://prometheus.io/docs/prometheus/latest/configuration/configuration/#scrape_config) 전체를 지원한다.

리시버가 지원하지 않는 고급 Prometheus 기능이 몇 가지 있다. 구성 YAML/코드에 다음 항목이 하나라도 있으면 리시버는 오류를 반환한다.

- `alert_config.alertmanagers`
- `alert_config.relabel_configs`
- `remote_read`
- `remote_write`
- `rule_files`

구성 세부 사항은 [Prometheus Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/receiver/prometheusreceiver)를 참고한다.

Prometheus 리시버는 [상태를 가지는(Stateful)](https://github.com/open-telemetry/opentelemetry-collector/blob/main/docs/standard-warnings.md#statefulness) 컴포넌트이므로, 사용할 때 고려해야 할 중요한 사항이 있다.

- 컬렉터 레플리카를 여러 개 실행해도 컬렉터는 스크레이프 작업을 오토스케일할
  수 없다.
- 같은 구성으로 컬렉터 레플리카를 여러 개 실행하면 대상을 여러 번
  스크레이프한다.
- 스크레이프 작업을 직접 샤딩하려면 레플리카마다 서로 다른 스크레이프 구성을
  설정해야 한다.

Prometheus 리시버 구성을 쉽게 할 수 있도록 OpenTelemetry Operator에는 [Target Allocator](/docs/platforms/kubernetes/operator/target-allocator/)라는 선택적 컴포넌트가 포함되어 있다. 이 컴포넌트로 컬렉터가 어떤 Prometheus 엔드포인트를 스크레이프해야 하는지 알려줄 수 있다.

리시버 설계에 관한 자세한 내용은 [Design](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/receiver/prometheusreceiver/DESIGN.md)을 참고한다.

<a id="host-metrics-receiver"></a>

## Host Metrics Receiver

| 배포 패턴 | 사용 가능 여부 |
| -------------------- | -------------------------------------------------------------- |
| DaemonSet (agent)    | Preferred                                                      |
| 디플로이먼트(게이트웨이) | 가능. 단, 배포된 노드의 메트릭만 수집 |
| Sidecar              | No                                                             |

Host Metrics Receiver는 다양한 스크레이퍼를 사용해 호스트의 메트릭을 수집한다. [Kubeletstats Receiver](#kubeletstats-receiver)와 일부 겹치므로, 둘 다 사용한다면 중복 메트릭을 비활성화하는 것이 좋을 수 있다.

Kubernetes에서 이 리시버가 제대로 동작하려면 `hostfs` 볼륨에 접근해야 한다. [OpenTelemetry Collector Helm 차트](/docs/platforms/kubernetes/helm/collector/)를 사용한다면 [`hostMetrics` 프리셋](/docs/platforms/kubernetes/helm/collector/#host-metrics-preset)으로 시작할 수 있다.

사용할 수 있는 스크레이퍼는 다음과 같다.

| 스크레이퍼 | 지원 OS | 설명 |
| ---------- | --------------------- | ------------------------------------------------------ |
| cpu | macOS를 제외한 모두[^1] | CPU 사용률 메트릭 |
| disk       | All except macOS[^1]  | Disk I/O metrics                                       |
| load | 모두 | CPU 부하 메트릭 |
| filesystem | 모두 | 파일 시스템 사용률 메트릭 |
| memory | 모두 | 메모리 사용률 메트릭 |
| network | 모두 | 네트워크 인터페이스 I/O 메트릭 및 TCP 연결 메트릭 |
| paging | 모두 | 페이징/스왑 공간 사용률 및 I/O 메트릭 |
| processes | Linux, macOS | 프로세스 수 메트릭 |
| process | Linux, macOS, Windows | 프로세스별 CPU, 메모리, 디스크 I/O 메트릭 |

[^1]:
    cgo 없이 컴파일하면 macOS에서 지원되지 않으며, Collector SIG가 릴리스하는
    이미지는 기본적으로 cgo 없이 컴파일한다.

수집하는 메트릭과 구성의 세부 사항은 [Host Metrics Receiver](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/receiver/hostmetricsreceiver)를 참고한다.

컴포넌트를 직접 구성해야 하고 컨테이너가 아니라 노드의 메트릭을 수집하려면 `hostfs` 볼륨을 반드시 마운트한다.

```yaml
---
apiVersion: apps/v1
kind: DaemonSet
...
spec:
  ...
  template:
    ...
    spec:
      ...
      containers:
        - name: opentelemetry-collector
          ...
          volumeMounts:
            ...
            - name: hostfs
              mountPath: /hostfs
              readOnly: true
              mountPropagation: HostToContainer
      volumes:
        ...
        - name: hostfs
          hostPath:
            path: /
      ...
```

그런 다음 Host Metrics Receiver가 `volumeMount`를 사용하도록 구성한다.

```yaml
receivers:
  host_metrics:
    root_path: /hostfs
    collection_interval: 10s
    scrapers:
      cpu:
      load:
      memory:
      disk:
      filesystem:
      network:
```

컨테이너에서 리시버를 사용하는 방법은 [컨테이너 내부에서 호스트 메트릭 수집(Linux 전용)](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/receiver/hostmetricsreceiver#collecting-host-metrics-from-inside-a-container-linux-only)을 참고한다.
