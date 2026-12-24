---
title: 공지
description: 특별 행사를 위한 공지나 배너를 만든다.
---

공지는 로케일의 `announcements` 섹션 아래에 있는 *일반 Hugo 페이지*다. 따라서 Hugo가 기본으로 제공하는 페이지 날짜(미래 또는 만료) 처리, 국제화 등을 활용해 빌드 날짜에 따라 배너를 자동으로 표시하거나 숨기고, 배너 순서를 정하고, 영어 배너로 대체하는 등의 작업을 처리한다.

> 공지는 현재 배너로만 사용한다. 나중에는 조금 더 일반적인 공지도 지원할 _수
> 있다._

## 공지 만들기

새 공지를 추가하려면 다음 명령을 사용해 해당 로컬라이제이션의 `announcements` 폴더 아래에 공지 Markdown 파일을 만든다.

```sh
hugo new --kind announcement content/YOUR-LOCALE/announcements/announcement-file-name.md
```

원하는 로케일과 파일 이름에 맞게 조정한다. 공지 문구는 페이지 본문으로 추가한다.

> 배너의 경우 공지 본문은 짧은 문구여야 한다.

:::note[로컬라이제이션의 경우]
**로케일별 공지 재정의**를 만든다면 영어 공지와 **같은 파일 이름**을 사용해야 한다.
:::

## 공지 목록

각 공지는 빌드 날짜가 공지의 `date`와 `expiryDate` 필드 사이에 있을 때 사이트 빌드에 나타난다. 이 필드가 없으면 각각 "지금"과 "영원히"로 간주한다.

공지는 Hugo의 [Regular pages](https://gohugo.io/methods/site/regularpages/) 함수가 정하는 표준 페이지 순서로 나타난다. 즉 `weight` 기준으로 "가장 가벼운" 공지가 먼저 나오고, weight가 같거나 지정되지 않으면 `date` 기준으로 가장 최근 공지가 먼저 나오는 식이다.

따라서 공지를 맨 위에 고정하려면 front matter에 음수 `weight`를 사용한다.

이 리포지터리 콘텐츠에서 버그나 문제를 발견했거나 개선을 요청하려면 [이슈를 생성](https://github.com/open-telemetry/opentelemetry.io/issues/new/choose)한다.

보안 문제를 발견했다면 이슈를 열기 전에 [보안 정책](https://github.com/open-telemetry/opentelemetry.io/security/policy)을 읽는다.

새 이슈를 보고하기 전에 [이슈 목록](https://github.com/open-telemetry/opentelemetry.io/issues?q=is%3Aissue+is%3Aopen+sort%3Aupdated-desc)을 검색해 이미 보고되었거나 수정된 이슈가 아닌지 확인한다.

새 이슈를 만들 때는 짧고 의미 있는 제목과 명확한 설명을 넣는다. 관련 정보를 최대한 많이 추가하고, 가능하면 테스트 케이스도 넣는다.
