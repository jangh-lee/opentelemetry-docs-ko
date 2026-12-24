---
title: 개발 환경 설정과 빌드, 서빙 등의 명령
description: 클라우드 IDE 및 로컬 환경 설정과 사이트 빌드, 서빙, 검사 명령
sidebar:
  label: 개발 환경 설정 등
---

:::caution[지원하는 빌드 환경]
빌드는 공식적으로 Linux 기반 환경과 macOS를 지원한다. [DevContainers](#devcontainers) 같은 다른 환경은 가능한 범위에서(best-effort) 지원한다. Windows에서 빌드하려면 Windows Subsystem for Linux 커맨드라인 [WSL](https://learn.microsoft.com/en-us/windows/wsl/install)을 사용해 Linux와 비슷한 단계를 따르면 된다.
:::

## 클라우드 IDE 설정

### Codespaces

GitHub [Codespaces](https://docs.github.com/en/codespaces)에서 작업하려면 다음과 같이 한다.

1. 웹사이트 리포지터리를 [포크](https://docs.github.com/en/get-started/quickstart/fork-a-repo)한다.
2. 포크에서 Codespace를 연다.

개발 환경은 [DevContainer](#devcontainers) 구성으로 초기화된다. 이제 [빌드](#build)하고 [서빙](#serve)하며 웹사이트 파일을 수정할 수 있다. 변경 사항을 제출하는 방법은 [콘텐츠 제출](/docs/contributing/pull-requests/)을 참고한다.

<a id="local-setup"></a>

## 로컬 설정

1.  <https://github.com/open-telemetry/opentelemetry.io>의 웹사이트 리포지터리를
    [포크](https://docs.github.com/en/get-started/quickstart/fork-a-repo)한 다음 [클론](https://docs.github.com/en/repositories/creating-and-managing-repositories/cloning-a-repository)한다.
2.  리포지터리 디렉터리로 이동한다.

    ```sh
    cd opentelemetry.io
    ```

3.  `.nvmrc` 파일에 고정된 Node.js 릴리스([active
    LTS](https://nodejs.org/en/about/previous-releases) 버전)를 설치한다. WSL을 포함한 Linux에서 Node.js 25 이상의
    공식 바이너리는 [`libatomic` 런타임이 필요하다](https://github.com/nodejs/node/blob/main/BUILDING.md#official-binary-platforms-and-toolchains).
    Debian과 Ubuntu에서는 먼저 `libatomic1` 패키지를 설치한다.

    Node 설치 관리에는 [nvm](https://github.com/nvm-sh/nvm/blob/master/README.md#installing-and-updating)을 권장한다. Linux에서는 다음을 실행한다.

    ```sh
    nvm install
    ```

    [Windows에 설치](https://docs.microsoft.com/windows/dev-environment/javascript/nodejs-on-windows)하려면 [nvm-windows](https://github.com/coreybutler/nvm-windows)를 사용한다. nvm-windows는 `.nvmrc`를 직접 읽지 않으므로, 다음 명령으로 고정된 버전을 전달한다. Windows PowerShell이 아니라 `cmd` 사용을 권장한다.

    ```bat
    for /f %v in (.nvmrc) do nvm install %v && nvm use %v
    ```

4.  devcontainer가 사용하는 [잠금 버전 그대로, 스크립트를 억제하는
    설정](/site/build/dependencies/#install-contracts)으로 npm 패키지와 그 밖의 필수 구성 요소를 받는다.

    ```sh
    npm run install:safe
    ```

    또는 npm 설정에서 라이프사이클 스크립트를 비활성화하지 않았다면 표준 설치를 사용한다.

    ```sh
    npm install
    ```

    두 설치 방식 모두 커밋된 `package-lock.json`에 고정된 의존성 버전을 사용하며, 실행되는 의존성 라이프사이클 스크립트는 검토된 허용 목록의 적용을 받는다. 관련 문서: [의존성 갱신](/site/build/dependencies/#updating), [다른 Hugo 버전으로 빌드](/site/build/dependencies/#hugo-update).

원하는 IDE를 실행한다. 이제 [빌드](#build)하고 [서빙](#serve)하며 웹사이트 파일을 수정할 수 있다. 변경 사항을 제출하는 방법은 [콘텐츠 제출](/docs/contributing/pull-requests/)을 참고한다.

<a id="build"></a>

### Build

사이트를 빌드하려면 다음을 실행한다.

```sh
npm run build
```

생성된 사이트 파일은 `public` 아래에 있다.

:::note[중요]
다음과 비슷한 빌드 또는 서빙 명령 **오류**가 보이는 경우:

```log
ERROR error building site: ...[long message]... TOCSS: failed to transform "/scss/main.scss" (text/x-scss)
```

또는:

```log
ERROR failed to load modules: module "github.com/FortAwesome/Font-Awesome" not found
```

대개 [로컬 설정](#local-setup)의 모든 단계를 마치지 않았기 때문이다. 특히 다음 명령을 (다시) 실행한다.

```sh
npm run install:safe
```
:::

<a id="serve"></a>

### Serve

사이트를 서빙하려면 다음을 실행한다.

```sh
npm run serve
```

사이트는 [localhost:1313](http://localhost:1313)에서 서빙된다.

serve 명령은 디스크가 아니라 메모리에서 파일을 서빙한다.

Netlify 리디렉션을 테스트하려면 PR의 [배포 미리보기](/docs/contributing/pull-requests/#site-deploys-and-pr-previews)를 사용한다.

macOS에서 `too many open files`나 `pipe failed` 같은 오류가 보이면 파일 디스크립터 한도를 늘려야 할 수 있다. [Hugo issue #6109](https://github.com/gohugoio/hugo/issues/6109)를 참고한다.

### 콘텐츠와 서브모듈

웹사이트는 다음 콘텐츠로 빌드된다.

- [Hugo](https://gohugo.io) 기본값에 따른 `content/`, `static/` 등의 파일.
- `config/_default/module-template.yaml`의 Hugo [config](https://github.com/open-telemetry/opentelemetry.io/tree/main/config)에 정의된
  마운트 지점. 마운트는 [content-modules](https://github.com/open-telemetry/opentelemetry.io/tree/main/content-modules) 아래의 git 서브모듈에서 직접 가져오거나
  `content-modules`의 전처리된 콘텐츠(`tmp/` 아래에 배치)이며, 그 외의
  위치는 없다.

### 서브모듈 변경

[content-modules](https://github.com/open-telemetry/opentelemetry.io/tree/main/content-modules) 서브모듈 안의 콘텐츠를 변경하면, 먼저 서브모듈의 리포지터리에 (서브모듈 변경을 담은) PR을 제출해야 한다. 서브모듈 PR이 승인된 뒤에야 서브모듈을 갱신해 변경 사항이 이 웹사이트에 반영되게 할 수 있다.

`content-modules` 변경은 서브모듈 내부에서 직접 하기보다 해당 서브모듈이 연결된 리포지터리에서 작업하는 것이 가장 관리하기 쉽다.

숙련된 기여자는 서브모듈에서 직접 작업할 수 있다. 그러면 (서브모듈) 변경 사항을 바로 빌드하고 서빙할 수 있다. 기본적으로 CI 스크립트는 호출할 때마다 서브모듈을 가져온다. 서브모듈에서 작업하는 동안 이 동작을 막으려면 환경 변수 `GET=no`를 설정한다. PR을 제출하기 전에 서브모듈에서 `git fetch --unshallow`도 실행해야 한다. 서브모듈은 기본적으로 999개 커밋 깊이로 클론된다. 다른 깊이를 쓰려면 서브모듈을 처음 클론하기 전에 `DEPTH`를 `DEPTH='--depth 5000'`처럼 Git 옵션으로 설정한다.

<a id="devcontainers"></a>

## DevContainer 지원

이 리포지터리는 [Development Containers](https://containers.dev/)에서 사용하도록 구성되어 있다. 다음과 같은 다양한 클라우드 및 로컬 IDE가 이를 지원한다(알파벳순).

- [Codespaces](https://docs.github.com/en/codespaces/setting-up-your-project-for-codespaces/adding-a-dev-container-configuration/introduction-to-dev-containers#about-dev-containers)
- [DevPod](https://devpod.sh/docs/developing-in-workspaces/devcontainer-json)
- [Ona (구 Gitpod)](https://ona.com/docs/ona/configuration/devcontainer/overview)
- [VSCode](https://code.visualstudio.com/docs/devcontainers/containers#_installation)

## 도구

### Code-excerpter

이 리포지터리의 소스 파일과 동기화를 유지해야 하는 코드 스니펫에는 [code-excerpter](https://github.com/chalin/code-excerpter)를 사용한다. 모든 로케일의 사이트 페이지에 코드 발췌를 넣을 수 있지만, 이를 사용하는 원본 콘텐츠는 `content/en` 아래에 영어로 작성한 뒤 로컬라이제이션 팀이 각 로케일에 반영한다.

영어 원본 페이지에서는 갱신 대상인 펜스 코드 블록 바로 앞에 파일 발췌 지시문을 둔다.

````md
<?code-excerpt path-base="content-modules/opentelemetry-java-examples/doc-snippets/getting-started"?>

<?code-excerpt "src/main/java/otel/DiceApplication.java" from="@SpringBootApplication"?>

```java
@SpringBootApplication
public class DiceApplication {
  public static void main(String[] args) {
    SpringApplication app = new SpringApplication(DiceApplication.class);
    app.setBannerMode(Banner.Mode.OFF);
    app.run(args);
  }
}
```
````

여러 발췌가 같은 디렉터리에서 오는 경우, 페이지 상단 근처에 선택적인 `path-base` 지시문을 한 번 사용한다. `code-excerpt` 지시문 문법의 자세한 내용은 [code-excerpter](https://github.com/chalin/code-excerpter) readme를 참고한다.

**펜스 코드가 아니라** 소스 파일이나 지시문을 편집한다. 그런 다음 다음 [npm 스크립트](/site/build/npm-scripts/)를 실행한다.

```sh
npm run fix:code-excerpts
```

코드 발췌가 최신인지 확인하려면 다음을 실행한다.

```sh
npm run check:code-excerpts
```
