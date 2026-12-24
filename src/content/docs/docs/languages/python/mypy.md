---
title: mypy 사용
---

[mypy](https://mypy-lang.org/)를 사용한다면 [네임스페이스 패키지](https://mypy.readthedocs.io/en/stable/command_line.html#cmdoption-mypy-no-namespace-packages)를 켜야 한다. 그러지 않으면 `mypy`가 올바르게 실행되지 않는다.

네임스페이스 패키지를 켜려면 다음 중 하나를 수행한다.

프로젝트 구성 파일에 다음을 추가한다.

```toml
[tool.mypy]
namespace_packages = true
```

또는 커맨드라인 스위치를 사용한다.

```shell
mypy --namespace-packages
```
