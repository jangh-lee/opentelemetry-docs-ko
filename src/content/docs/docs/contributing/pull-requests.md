---
title: 콘텐츠 제출
description: GitHub UI나 로컬 포크에서 새 콘텐츠 또는 변경한 콘텐츠를 제출하는 방법을 알아본다.
---

새 문서를 기여하거나 기존 문서를 개선하려면 [풀 리퀘스트](https://docs.github.com/en/pull-requests)(PR)를 제출한다.

- 변경이 작거나 [Git](https://docs.github.com/en/get-started/using-git/about-git)에 익숙하지 않다면
  [GitHub 사용](#changes-using-github)에서 페이지를 편집하는 방법을 알아본다.
- 그렇지 않으면 [로컬 포크에서 작업](#fork-the-repo)에서 자신의 로컬 개발
  환경에서 변경하는 방법을 알아본다.

<a id="using-ai"></a>

## 생성형 AI 기여 정책

:::caution[**처음 기여하는 사람**은 주의!]
[처음 기여하는 사람](/docs/contributing/#first-time-contributing)이라면 다음에 유의한다.

리포지터리에 대한 처음 3건의 기여는 주로 사람이 작성해야 하며, 약간의 AI 지원만 허용한다([AIL1](https://danielmiessler.com/blog/ai-influence-level-ail)). 즉 코드는 손으로 작성해야 하지만, 코드 자동 완성, 서식, 린트, 모범 사례 준수에는 AI의 도움을 받을 수 있다. PR 설명은 AI 개입 없이(AIL0) 전부 사람이 작성해야 한다.

물론 AI 도구로 질문하고 리포지터리, 프로젝트, 기여 방법 등을 배우는 것은 괜찮다.

이 요건은 기여하면서 배울 수 있게 돕고, 부족한 자원인 메인테이너와 승인자의 시간과 여력을 지키기 위해 두었다.

기여가 "한 번 들른(drive-by)" 것임이 분명하고 메인테이너 쪽에서 큰 추가 노력 없이 머지할 수 있으면, 메인테이너가 예외를 둘 수 있다.
:::

생성형 AI는 허용되지만, AI가 생성한 모든 콘텐츠를 **검토하고 _검증할_ 책임은 본인에게 있다** &mdash; 이해하지 못하는 내용은 제출하지 않는다!

자세한 내용은 [생성형 AI 기여 정책](https://github.com/open-telemetry/community/blob/main/policies/genai.md)을 참고한다.

## 기여 방법

다음 그림은 새 문서를 기여하는 방법을 보여준다.

```mermaid
flowchart LR
    subgraph first[How to contribute]
    direction TB
       T[ ] -.-
       B[Fork the repo in GitHub] --- C[Write docs in markdown<br>and build site with Hugo]
       C --- D[Push source to the fork]
       D --- E[Open a pull request]
       E --- F[Sign the <a href="../prerequisites/#cla">CNCF CLA</a>]
    end

classDef grey fill:#dddddd,stroke:#ffffff,stroke-width:px,color:#000000, font-size:15px;
classDef white fill:#ffffff,stroke:#000,stroke-width:px,color:#000,font-weight:bold
classDef spacewhite fill:#ffffff,stroke:#fff,stroke-width:0px,color:#000
class A,B,C,D,E,F,G,H grey
class S,T spacewhite
class first,second white
```

_그림 1. 새 콘텐츠 기여._

:::tip
콘텐츠가 아직 리뷰받을 준비가 되지 않았음을 메인테이너에게 알리려면 풀 리퀘스트 상태를 **Draft**로 설정한다. 메인테이너가 댓글을 달거나 개략적인 리뷰를 할 수는 있지만, 초안 상태를 해제하기 전에는 콘텐츠를 전체적으로 리뷰하지 않는다.
:::

<a id="changes-using-github"></a>

## GitHub 사용

<a id="page-edit-from-browser"></a>

### 브라우저에서 편집하고 제출

Git 워크플로에 익숙하지 않다면, 새 풀 리퀘스트(PR)를 준비하고 여는 더 쉬운 방법이 있다. 그림 2에 단계를 개괄했고 자세한 내용은 그 뒤에 이어진다.

```mermaid
flowchart LR
A([fa:fa-user New<br>Contributor]) --- id1[(open-telemetry/opentelemetry.io<br>GitHub)]
subgraph tasks[Changes using GitHub]
direction TB
    0[ ] -.-
    1[1\. Edit this page] --> 2[2\. Use GitHub markdown<br>editor to make changes]
    2 --> 3[3\. Fill in Propose file change]

end
subgraph tasks2[ ]
direction TB
4[4\. Select Propose file change] --> 5[5\. Select Create pull request] --> 6[6\. Fill in Open a pull request]
6 --> 7[7\. Select Create pull request]
end

id1 --> tasks --> tasks2

classDef grey fill:#dddddd,stroke:#ffffff,stroke-width:px,color:#000000, font-size:15px;
classDef white fill:#ffffff,stroke:#000,stroke-width:px,color:#000,font-weight:bold
classDef k8s fill:#326ce5,stroke:#fff,stroke-width:1px,color:#fff;
classDef spacewhite fill:#ffffff,stroke:#fff,stroke-width:0px,color:#000
class A,1,2,3,4,5,6,7 grey
class 0 spacewhite
class tasks,tasks2 white
class id1 k8s
```

_그림 2. GitHub로 PR을 여는 단계._

1. 문제가 보이는 페이지에서 오른쪽 내비게이션 패널의 **Edit this page**
   옵션을 선택한다.

1. 프로젝트 구성원이 아니면 GitHub가 리포지터리 포크를 만들겠다고
   제안한다. **Fork this repository**를 선택한다.

1. GitHub 편집기에서 변경한다.

1. **Propose file change** 양식을 작성한다.

1. **Propose file change**를 선택한다.

1. **Create pull request**를 선택한다.

1. **Open a pull request** 화면이 나타난다. 설명은 리뷰어가 변경 사항을
   이해하는 데 도움이 된다.

1. **Create pull request**를 선택한다.

풀 리퀘스트를 머지하기 전에 OpenTelemetry 커뮤니티 구성원이 리뷰하고 승인한다.

리뷰어가 변경을 요청하면 다음과 같이 한다.

1. **Files changed** 탭으로 이동한다.
1. 풀 리퀘스트가 변경한 파일에서 연필(편집) 아이콘을 선택한다.
1. 요청받은 변경을 한다. 코드 제안이 있으면 적용한다.
1. 변경 사항을 커밋한다.

리뷰가 끝나면 리뷰어가 PR을 머지하며, 몇 분 뒤 변경 사항이 반영된다.

<a id="fixing-prs-in-github"></a>

### PR 검사 실패 고치기

PR을 제출하면 GitHub가 몇 가지 빌드 검사를 실행한다. 서식 문제 같은 일부 검사 실패는 자동으로 고칠 수 있다.

PR에 다음 댓글을 추가한다.

```text
/fix
```

그러면 OpenTelemetry 봇이 빌드 문제를 고치려고 시도한다. 봇은 내 수정 명령으로 연결되는 진행 댓글을 답으로 달고, 같은 댓글을 결과로 갱신한다. 따라서 수정 명령마다 별도의 봇 댓글이 생긴다. 특정 실패를 해결하려면 다음 수정 명령 중 하나를 쓸 수도 있다.

```text
/fix:code-excerpts
/fix:dict
/fix:expired
/fix:filenames
/fix:format
/fix:i18n
/fix:l10n
/fix:link-cache
/fix:markdown
/fix:submodule
/fix:text
```

수정 명령은 댓글의 첫 줄이어야 하며, 뒤따르는 줄에 설명을 덧붙일 수 있다. 명령이 실행 중일 때 새 수정 명령을 내리면 진행 중인 실행이 취소되고 최신 명령이 적용된다. 가능하면 취소된 실행의 봇 댓글에 취소 사실이 표시된다.

:::tip[전문가 팁]
`fix` 명령은 로컬에서도 실행할 수 있다. 전체 수정 명령 목록은 `npm run -s '_list:fix:*'`를 실행해 확인한다.
:::

<a id="fork-the-repo"></a>

## 로컬에서 작업

Git에 더 익숙하거나 변경이 몇 줄을 넘으면 로컬 포크에서 작업한다.

컴퓨터에 [`git` installed][]인지 확인한다. Git용 사용자 인터페이스를 사용할 수도 있다.

그림 3은 로컬 포크에서 작업할 때 따르는 단계를 보여준다. 각 단계의 자세한 내용은 그 뒤에 이어진다.

```mermaid
flowchart LR
1[Fork the open-telemetry/opentelemetry<br>repository] --> 2[Create local clone<br>and set upstream]
subgraph changes[Your changes]
direction TB
S[ ] -.-
3[Create a branch<br>example: my_new_branch] --> 3a[Make changes using<br>a text editor] --> 4["Preview your changes<br>locally using Hugo<br>(localhost:1313)"]
end
subgraph changes2[Commit / Push]
direction TB
T[ ] -.-
5[Commit your changes] --> 6[Push commit to<br>origin/my_new_branch]
end

2 --> changes --> changes2

classDef grey fill:#dddddd,stroke:#ffffff,stroke-width:px,color:#000000, font-size:15px;
classDef white fill:#ffffff,stroke:#000,stroke-width:px,color:#000,font-weight:bold
classDef k8s fill:#326ce5,stroke:#fff,stroke-width:1px,color:#fff;
classDef spacewhite fill:#ffffff,stroke:#fff,stroke-width:0px,color:#000
class 1,2,3,3a,4,5,6 grey
class S,T spacewhite
class changes,changes2 white
```

_그림 3. 로컬 포크에서 작업해 변경하기._

### 리포지터리 포크

1. [`opentelemetry.io`](https://github.com/open-telemetry/opentelemetry.io/)
   리포지터리로
   이동한다.
1. **Fork**를 선택한다.

### 클론하고 upstream 설정

1. 터미널 창에서 포크를 클론하고 필요한 항목을 설치한다.

   ```shell
   git clone git@github.com:<your_github_username>/opentelemetry.io.git
   cd opentelemetry.io
   npm install
   ```

1. `open-telemetry/opentelemetry.io` 리포지터리를 `upstream` 원격으로
   설정한다.

   ```shell
   git remote add upstream https://github.com/open-telemetry/opentelemetry.io.git
   ```

1. `origin`과 `upstream` 리포지터리를 확인한다.

   ```shell
   git remote -v
   ```

   출력은 다음과 비슷하다.

   ```text
   origin	git@github.com:<your_github_username>/opentelemetry.io.git (fetch)
   origin	git@github.com:<your_github_username>/opentelemetry.io.git (push)
   upstream	https://github.com/open-telemetry/opentelemetry.io.git (fetch)
   upstream	https://github.com/open-telemetry/opentelemetry.io.git (push)
   ```

1. 포크의 `origin/main`과
   `open-telemetry/opentelemetry.io`의 `upstream/main`에서 커밋을 fetch한다.

   ```shell
   git fetch origin
   git fetch upstream
   ```

   이렇게 하면 변경을 시작하기 전에 로컬 리포지터리가 최신 상태가 된다. 포크를 upstream과 동기화 상태로 유지하려면 upstream의 변경을 정기적으로 origin에 push한다.

### 브랜치 만들기

1. 새 브랜치를 만든다. 이 예시는 기준 브랜치가 `upstream/main`이라고 가정한다.

   ```shell
   git checkout -b <my_new_branch> upstream/main
   ```

1. 코드 또는 텍스트 편집기로 변경한다.

언제든 `git status` 명령으로 변경한 파일을 확인할 수 있다.

### 변경 사항 커밋

풀 리퀘스트를 제출할 준비가 되면 변경 사항을 커밋한다.

1. 로컬 리포지터리에서 커밋해야 할 파일을 확인한다.

   ```shell
   git status
   ```

   출력은 다음과 비슷하다.

   ```text
   On branch <my_new_branch>
   Your branch is up to date with 'origin/<my_new_branch>'.

   Changes not staged for commit:
   (use "git add <file>..." to update what will be committed)
   (use "git checkout -- <file>..." to discard changes in working directory)

   modified:   content/en/docs/file-you-are-editing.md

   no changes added to commit (use "git add" and/or "git commit -a")
   ```

1. **Changes not staged for commit** 아래에 나열된 파일을 커밋에 추가한다.

   ```shell
   git add <your_file_name>
   ```

   파일마다 반복한다.

1. 모든 파일을 추가한 뒤 커밋을 만든다.

   ```shell
   git commit -m "Your commit message"
   ```

1. 로컬 브랜치와 새 커밋을 원격 포크에 push한다.

   ```shell
   git push origin <my_new_branch>
   ```

1. 변경 사항이 push되면 GitHub가 PR을 만들 수 있다고 알려준다.

<a id="open-a-pr"></a>

### 새 PR 열기

그림 4는 포크에서 [opentelemetry.io](https://github.com/open-telemetry/opentelemetry.io)로 PR을 여는 단계를 보여준다.

```mermaid
flowchart LR
subgraph first[ ]
direction TB
1[1\. Go to opentelemetry.io repository] --> 2[2\. Select New Pull Request]
2 --> 3[3\. Select compare across forks]
3 --> 4[4\. Select your fork from<br>head repository drop-down menu]
end
subgraph second [ ]
direction TB
5[5\. Select your branch from<br>the compare drop-down menu] --> 6[6\. Select Create Pull Request]
6 --> 7[7\. Add a description<br>to your PR]
7 --> 8[8\. Select Create pull request]
end

first --> second

classDef grey fill:#dddddd,stroke:#ffffff,stroke-width:px,color:#000000, font-size:15px;
classDef white fill:#ffffff,stroke:#000,stroke-width:px,color:#000,font-weight:bold
class 1,2,3,4,5,6,7,8 grey
class first,second white
```

_그림 4. 포크에서 다음 리포지터리로 PR을 여는 단계:_
[opentelemetry.io](https://github.com/open-telemetry/opentelemetry.io).

1. 웹 브라우저에서
   [`opentelemetry.io`](https://github.com/open-telemetry/opentelemetry.io)
   리포지터리로 이동한다.
1. **New Pull Request**를 선택한다.
1. **compare across forks**를 선택한다.
1. **head repository** 드롭다운 메뉴에서 내 포크를 선택한다.
1. **compare** 드롭다운 메뉴에서 내 브랜치를 선택한다.
1. **Create Pull Request**를 선택한다.
1. 풀 리퀘스트 설명을 추가한다.
   - **Title**(50자 이하): 변경 의도를 요약한다.
   - **Description**: 변경 사항을 더 자세히 설명한다.
     - 관련 GitHub 이슈가 있으면 설명에 `Fixes #12345`나
       `Closes #12345`를 넣어, PR 머지 후 GitHub 자동화가 해당 이슈를
       닫게 한다. 관련된 다른 PR이 있으면
       함께 링크한다.
     - 특정 사항에 조언을 원하면, 리뷰어가 생각해 보길 바라는 질문을
       설명에 넣는다.

1. **Create pull request** 버튼을 선택한다.

풀 리퀘스트는 [Pull requests](https://github.com/open-telemetry/opentelemetry.io/pulls)에서 볼 수 있다.

PR을 열면 GitHub가 자동 테스트를 실행하고 [Netlify](https://www.netlify.com/)로 미리보기 배포를 시도한다.

- Netlify 빌드가 실패하면 **Details**를 선택해 자세한 내용을 확인한다.
- Netlify 빌드가 성공하면 **Details**를 선택해 변경 사항이 적용된
  OpenTelemetry 웹사이트의 스테이징 버전을 연다. 리뷰어는 이렇게
  변경 사항을 확인한다.

다른 검사도 실패할 수 있다. [전체 PR 검사 목록](/docs/contributing/pr-checks/)을 참고한다.

<a id="fix-issues"></a>

### 문제 고치기

리포지터리에 변경을 제출하기 전에 다음 명령을 실행하고 (i) 보고된 문제를 해결하고, (ii) 스크립트가 변경한 파일을 커밋한다.

```sh
npm run test-and-fix
```

파일의 모든 문제를 따로 테스트하고 고치려면 다음을 실행한다.

```sh
npm run test # Checks but does not update any files
npm run fix  # May update files
```

사용 가능한 NPM 스크립트를 나열하려면 `npm run`을 실행한다. 풀 리퀘스트 검사와 오류를 자동으로 고치는 방법은 [PR 검사](/docs/contributing/pr-checks/)를 참고한다.

<a id="preview-locally"></a>

### 변경 사항 미리보기

변경 사항을 push하거나 풀 리퀘스트를 열기 전에 로컬에서 미리 본다. 미리보기로 빌드 오류나 Markdown 서식 문제를 잡을 수 있다.

Hugo로 사이트를 로컬에서 빌드하고 서빙하려면 다음 명령을 실행한다.

```shell
npm run serve
```

웹 브라우저에서 <http://localhost:1313>으로 이동해 로컬 미리보기를 확인한다. Hugo는 변경을 감시하다가 필요하면 사이트를 다시 빌드한다.

로컬 Hugo 인스턴스를 중지하려면 터미널로 돌아가 `Ctrl+C`를 입력하거나 터미널 창을 닫는다.

<a id="site-deploys-and-pr-previews"></a>

### 사이트 배포와 PR 미리보기

PR을 제출하면 Netlify가 변경 사항을 검토할 수 있도록 [배포 미리보기](https://www.netlify.com/blog/2016/07/20/introducing-deploy-previews-in-netlify/)를 만든다. PR이 머지되면 Netlify가 갱신된 사이트를 프로덕션 서버에 배포한다.

> **참고**: PR 미리보기에는 초안과 미래 날짜 페이지가 포함되지만 프로덕션
> 빌드에는 포함되지 않는다. 이런 페이지로의 링크는
> [`CHECK LINKS (production, internal)`](/docs/contributing/pr-checks/#check-links-production-internal)
> 검사가 잡아낸다.

배포 로그 등을 보려면 프로젝트 [대시보드](https://app.netlify.com/sites/opentelemetry/overview)를 방문한다. Netlify 로그인이 필요하다.

### PR 지침

PR이 머지되기까지 리뷰와 수정을 몇 차례 거치기도 한다. 이 과정을 모두에게 최대한 수월하게 만들 수 있도록 다음을 지켜 주기 바란다.

- 간단한 수정이 아니라면 **포크에서 작업한다**. 리포지터리 상단의
  [Fork](https://github.com/open-telemetry/opentelemetry.io/fork) 버튼을
  클릭하고 포크를 로컬에 클론한다. 준비가 되면 upstream 리포지터리에 PR을
  올린다.
- 포크의 **`main` 브랜치에서 작업하지 말고**, PR 전용 브랜치를
  만든다.
- 메인테이너가
  [풀 리퀘스트에 변경을 적용할 수 있게 허용](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/working-with-forks/allowing-changes-to-a-pull-request-branch-created-from-a-fork)한다.

### 리뷰어의 변경

리뷰어가 풀 리퀘스트에 커밋하기도 한다. 다른 변경을 하기 전에 그 커밋을 fetch한다.

1. 원격 포크에서 커밋을 fetch하고 작업 브랜치를 rebase한다.

   ```shell
   git fetch origin
   git rebase origin/<your-branch-name>
   ```

1. rebase한 뒤 새 변경 사항을 포크에 force-push한다.

   ```shell
   git push --force-with-lease origin <your-branch-name>
   ```

머지 충돌은 GitHub UI에서도 해결할 수 있다.

### 머지 충돌과 rebase

다른 기여자가 다른 PR에서 같은 파일의 변경을 커밋하면 머지 충돌이 생길 수 있다. PR의 모든 머지 충돌은 해결해야 한다.

1. 포크를 갱신하고 로컬 브랜치를 rebase한다.

   ```shell
   git fetch origin
   git rebase origin/<your-branch-name>
   ```

   그런 다음 변경 사항을 포크에 force-push한다.

   ```shell
   git push --force-with-lease origin <your-branch-name>
   ```

1. `open-telemetry/opentelemetry.io`의 `upstream/main`에서 변경 사항을 fetch하고
   브랜치를 rebase한다.

   ```shell
   git fetch upstream
   git rebase upstream/main
   ```

1. rebase 결과를 확인한다.

   ```shell
   git status
   ```

   그러면 여러 파일이 충돌 상태로 표시된다.

1. 충돌한 파일을 각각 열어 충돌 마커 `>>>`, `<<<`, `===`를 찾는다.
   충돌을 해결하고 충돌 마커를 삭제한다.

   자세한 내용은 [How conflicts are presented](https://git-scm.com/docs/git-merge#_how_conflicts_are_presented)를 참고한다.

1. 파일을 changeset에 추가한다.

   ```shell
   git add <filename>
   ```

1. rebase를 계속한다.

   ```shell
   git rebase --continue
   ```

1. 필요한 만큼 2~5단계를 반복한다.

   모든 커밋을 적용하고 나면 `git status` 명령에 rebase가 완료되었다고 표시된다.

1. 브랜치를 포크에 force-push한다.

   ```shell
   git push --force-with-lease origin <your-branch-name>
   ```

   풀 리퀘스트에 더 이상 충돌이 표시되지 않는다.

### 머지 요건

풀 리퀘스트는 다음 기준을 충족하면 머지된다.

- 승인자, 메인테이너, 기술 위원회 구성원, 해당 분야 전문가의 모든 리뷰가
  "Approved" 상태다.
- 해결되지 않은 대화가 없다.
- 승인자가 최소 한 명 승인했다.
- 실패한 PR 검사가 없다.
- PR 브랜치가 기준 브랜치에 대해 최신 상태다.
- 문서 페이지 변경이 [여러 로케일에 걸치지 않는다](/docs/contributing/localization/#prs-should-not-span-locales).

> **중요**
>
> 실패한 PR 검사를 너무 걱정하지 않아도 된다. 커뮤니티 구성원이 고치는
> 방법을 알려 주거나 대신 고쳐서 해결할 수 있도록
> 도와준다.
