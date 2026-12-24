---
title: 시작하기
---

OpenTelemetry for Erlang/Elixir 시작하기 가이드에 오신 것을 환영한다! 이 가이드는 OpenTelemetry를 설치, 구성하고 데이터를 내보내는 기본 단계를 안내한다.

## Phoenix

이 부분에서는 Phoenix 웹 프레임워크에서 OpenTelemetry를 시작하는 방법을 설명한다.

### 사전 준비

Erlang, Elixir, PostgreSQL(또는 원하는 데이터베이스), Phoenix가 로컬에 설치되어 있는지 확인한다. Phoenix [설치 가이드](https://hexdocs.pm/phoenix/installation.html)를 따르면 필요한 것을 모두 갖출 수 있다.

### 예시 애플리케이션

다음 예시는 기본 [Phoenix](https://www.phoenixframework.org/) 웹 애플리케이션을 만들고 OpenTelemetry로 계측하는 과정을 안내한다. 만들게 될 코드의 전체 예시는 [opentelemetry-erlang-contrib/examples/roll_dice](https://github.com/open-telemetry/opentelemetry-erlang-contrib/tree/main/examples/roll_dice)에서 볼 수 있다.

추가 예시는 [opentelemetry-erlang-contrib 예시](https://github.com/open-telemetry/opentelemetry-erlang-contrib/tree/main/examples)에서 볼 수 있다.

### 초기 설정

`mix phx.new roll_dice`를 실행한다. "y"를 입력해 의존성을 설치한다.

### 의존성

Phoenix에 포함되지 않은 의존성 몇 가지가 더 필요하다.

- `opentelemetry_api`: 코드를 계측할 때 사용하는 인터페이스를 담고 있다.
  `Tracer.with_span`, `Tracer.set_attribute` 같은 것이 여기에
  정의되어 있다.
- `opentelemetry`: API에 정의된 인터페이스를 구현하는 SDK를 담고 있다. 이것이
  없으면 API의 모든 함수는 아무 동작도 하지 않는다(no-op).
- `opentelemetry_exporter`: 텔레메트리 데이터를 OpenTelemetry 컬렉터나 자체
  호스팅 또는 상용 서비스로 보낼 수 있게 한다.
- `opentelemetry_phoenix`: Phoenix가 만드는 Elixir `:telemetry` 이벤트에서
  OpenTelemetry 스팬을 생성한다.
- `opentelemetry_cowboy`: Phoenix가 사용하는 Cowboy 웹 서버가 만드는 Elixir
  `:telemetry` 이벤트에서 OpenTelemetry 스팬을
  생성한다.

```elixir
# mix.exs
def deps do
  [
    # 그 밖의 기본 의존성...
    {:opentelemetry_exporter, "~> 1.8"},
    {:opentelemetry, "~> 1.5"},
    {:opentelemetry_api, "~> 1.4"},
    {:opentelemetry_phoenix, "~> 2"},
    {:opentelemetry_cowboy, "~> 1"},
    {:opentelemetry_ecto, "~> 1.2"} # if using ecto
  ]
end
```

마지막 두 개는 애플리케이션을 시작할 때 설정도 해야 한다.

```elixir
# application.ex
@impl true
def start(_type, _args) do
  :opentelemetry_cowboy.setup()
  OpentelemetryPhoenix.setup(adapter: :cowboy2)
  OpentelemetryEcto.setup([:dice_game, :repo]) # if using ecto
end
```

또한 `endpoint.ex` 파일에 다음 줄이 있는지 확인한다.

```elixir
# endpoint.ex
plug Plug.Telemetry, event_prefix: [:phoenix, :endpoint]
```

프로젝트 구성에 `releases` 섹션을 추가해 `opentelemetry` 애플리케이션을 temporary로 구성해야 한다. 이렇게 하면 이 애플리케이션이 비정상으로 종료되더라도 `roll_dice` 애플리케이션은 종료되지 않는다.

```elixir
# mix.exs
def project do
  [
    app: :roll_dice,
    version: "0.1.0",
    elixir: "~> 1.14",
    elixirc_paths: elixirc_paths(Mix.env()),
    start_permanent: Mix.env() == :prod,
    releases: [
      roll_dice: [
        applications: [opentelemetry: :temporary]
      ]
    ],
    aliases: aliases(),
    deps: deps()
  ]
end
```

마지막으로 익스포터를 구성해야 한다. 개발 환경에서는 stdout 익스포터를 사용해 모든 것이 제대로 동작하는지 확인할 수 있다. OpenTelemetry의 `traces_exporter`를 다음과 같이 구성한다.

```elixir
# config/dev.exs
config :opentelemetry, traces_exporter: {:otel_exporter_stdout, []}
```

이제 새 `mix setup` 명령으로 의존성을 설치하고, 에셋을 빌드하고, 데이터베이스를 생성해 마이그레이션할 수 있다.

### 실행해 보기

`mix phx.server`를 실행한다.

모든 것이 잘 되었다면 브라우저에서 [`localhost:4000`](http://localhost:4000)에 접속할 수 있고, 터미널에 다음과 같은 줄이 많이 표시된다.

(형식이 조금 낯설어도 걱정하지 않아도 된다. 스팬은 [Erlang `record` 데이터 구조](https://www.erlang.org/doc/reference_manual/records.html)로 기록되며, [`otel_span.hrl`](https://github.com/open-telemetry/opentelemetry-erlang/blob/main/apps/opentelemetry/include/otel_span.hrl#L19)에 `span` 레코드 구조와 각 필드의 의미가 설명되어 있다.)

```shell
{span,64480120921600870463539706779905870846,11592009751350035697,[],
      undefined,<<"/">>,server,-576460731933544855,-576460731890088522,
      {attributes,128,infinity,0,
                  #{'http.status_code' => 200,
                    'http.client_ip' => <<"127.0.0.1">>,
                    'http.flavor' => '1.1','http.method' => <<"GET">>,
                    'http.scheme' => <<"http">>,'http.target' => <<"/">>,
                    'http.user_agent' =>
                        <<"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/112.0.0.0 Safari/537.36">>,
                    'net.transport' => 'IP.TCP',
                    'net.host.name' => <<"localhost">>,
                    'net.host.port' => 4000,'net.peer.port' => 62839,
                    'net.sock.host.addr' => <<"127.0.0.1">>,
                    'net.sock.peer.addr' => <<"127.0.0.1">>,
                    'http.route' => <<"/">>,'phoenix.action' => home,
                    'phoenix.plug' =>
                        'Elixir.RollDiceWeb.PageController'}},
      {events,128,128,infinity,0,[]},
      {links,128,128,infinity,0,[]},
      undefined,1,false,
      {instrumentation_scope,<<"opentelemetry_phoenix">>,<<"1.1.0">>,
                             undefined}}
```

이것은 원하는 서비스용 익스포터를 구성하면 직렬화되어 전송되는 원시 Erlang 레코드다.

### 주사위 굴리기

이제 주사위를 굴려 1에서 6 사이의 난수를 반환하는 API 엔드포인트를 만든다.

```elixir
# router.ex
scope "/api", RollDiceWeb do
  pipe_through :api

  get "/rolldice", DiceController, :roll
end
```

그리고 계측이 전혀 없는 기본 `DiceController`를 만든다.

```elixir
# lib/roll_dice_web/controllers/dice_controller.ex
defmodule RollDiceWeb.DiceController do
  use RollDiceWeb, :controller

  def roll(conn, _params) do
    send_resp(conn, 200, roll_dice())
  end

  defp roll_dice do
    to_string(Enum.random(1..6))
  end
end
```

원한다면 라우트를 호출해 결과를 확인한다. 터미널에는 여전히 텔레메트리가 일부 출력된다. 이제 `roll` 함수를 직접 계측해 그 텔레메트리를 보강할 차례다

`DiceController`에서는 난수를 생성하는 비공개 `dice_roll` 메서드를 호출한다. 꽤 중요한 작업이므로 트레이스에 담으려면 스팬으로 감싸야 한다.

```elixir
defmodule RollDiceWeb.DiceController do
  use RollDiceWeb, :controller
  require OpenTelemetry.Tracer, as: Tracer

  # ...snip

  defp roll_dice do
    Tracer.with_span("dice_roll") do
      to_string(Enum.random(1..6))
    end
  end
end
```

어떤 숫자가 생성되었는지도 알면 좋으므로, 그 값을 지역 변수로 뽑아 스팬의 속성으로 추가할 수 있다.

```elixir
defp roll_dice do
  Tracer.with_span("dice_roll") do
    roll = Enum.random(1..6)

    Tracer.set_attribute(:roll, roll)

    to_string(roll)
  end
end
```

이제 브라우저나 curl 등으로 [`localhost:4000/api/rolldice`](http://localhost:4000/api/rolldice)에 접속하면 응답으로 난수를 받고, 콘솔에는 스팬 3개가 표시된다.

<details>
<summary>전체 스팬 보기</summary>

```shell
*SPANS FOR DEBUG*
{span,224439009126930788594246993907621543552,5581431573601075988,[],
      undefined,<<"/api/rolldice">>,server,-576460729549928500,
      -576460729491912750,
      {attributes,128,infinity,0,
                  #{'http.request_content_length' => 0,
                    'http.response_content_length' => 1,
                    'http.status_code' => 200,
                    'http.client_ip' => <<"127.0.0.1">>,
                    'http.flavor' => '1.1','http.host' => <<"localhost">>,
                    'http.host.port' => 4000,'http.method' => <<"GET">>,
                    'http.scheme' => <<"http">>,
                    'http.target' => <<"/api/rolldice">>,
                    'http.user_agent' =>
                        <<"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/112.0.0.0 Safari/537.36">>,
                    'net.host.ip' => <<"127.0.0.1">>,
                    'net.transport' => 'IP.TCP',
                    'http.route' => <<"/api/rolldice">>,
                    'phoenix.action' => roll,
                    'phoenix.plug' => 'Elixir.RollDiceWeb.DiceController'}},
      {events,128,128,infinity,0,[]},
      {links,128,128,infinity,0,[]},
      undefined,1,false,
      {instrumentation_scope,<<"opentelemetry_cowboy">>,<<"0.2.1">>,
                             undefined}}

{span,237952789931001653450543952469252891760,13016664705250513820,[],
      undefined,<<"HTTP GET">>,server,-576460729422104083,-576460729421433042,
      {attributes,128,infinity,0,
                  #{'http.request_content_length' => 0,
                    'http.response_content_length' => 1258,
                    'http.status_code' => 200,
                    'http.client_ip' => <<"127.0.0.1">>,
                    'http.flavor' => '1.1','http.host' => <<"localhost">>,
                    'http.host.port' => 4000,'http.method' => <<"GET">>,
                    'http.scheme' => <<"http">>,
                    'http.target' => <<"/favicon.ico">>,
                    'http.user_agent' =>
                        <<"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/112.0.0.0 Safari/537.36">>,
                    'net.host.ip' => <<"127.0.0.1">>,
                    'net.transport' => 'IP.TCP'}},
      {events,128,128,infinity,0,[]},
      {links,128,128,infinity,0,[]},
      undefined,1,false,
      {instrumentation_scope,<<"opentelemetry_cowboy">>,<<"0.2.1">>,
                             undefined}}

{span,224439009126930788594246993907621543552,17387612312604368700,[],
      5581431573601075988,<<"dice_roll">>,internal,-576460729494399167,
      -576460729494359917,
      {attributes,128,infinity,0,#{roll => 2}},
      {events,128,128,infinity,0,[]},
      {links,128,128,infinity,0,[]},
      undefined,1,false,
      {instrumentation_scope,<<"dice_game">>,<<"0.1.0">>,undefined}}
```

</details>

##### 생성된 스팬

위 출력에는 스팬이 3개 있다. 스팬 이름은 튜플의 6번째 요소이며, 각 스팬은 아래에 설명한다.

###### `<<"/api/rolldice">>`

요청의 첫 번째 스팬, 즉 루트 스팬이다. 스팬 이름 옆의 `undefined`는 부모 스팬이 없다는 뜻이다. 아주 큰 음수 두 개는 `native` 시간 단위로 표현한 스팬의 시작 시각과 종료 시각이다. 궁금하다면 `System.convert_time_unit(-576460729491912750 - -576460729549928500, :native, :millisecond)`처럼 밀리초 단위의 소요 시간을 계산할 수 있다. `phoenix.plug`와 `phoenix.action`은 요청을 처리한 컨트롤러와 함수를 알려준다. 그런데 instrumentation_scope는 `opentelemetry_cowboy`다. opentelemetry_phoenix의 설정 함수에 `:cowboy2` 어댑터를 사용하겠다고 알려주면, 스팬을 추가로 만들지 않고 기존 cowboy 스팬에 속성을 덧붙인다. 덕분에 트레이스의 지연 시간 데이터가 더 정확해진다.

###### `<<"HTTP GET">>`

파비콘 요청이며, `'http.target' => <<"/favicon.ico">>` 속성에서 확인할 수 있다. `http.route`가 없어서 일반적인 이름이 붙은 것으로 _보인다_.

###### `<<"dice_roll">>`

비공개 메서드에 추가한 사용자 정의 스팬이다. 우리가 설정한 속성 `roll => 2` 하나만 있다. 또한 이 스팬은 `<<"/api/rolldice">>` 스팬과 같은 트레이스 `224439009126930788594246993907621543552`에 속하며, 부모 스팬 ID는 `<<"/api/rolldice">>` 스팬의 스팬 ID인 `5581431573601075988`이다. 즉 이 스팬은 그 스팬의 자식이며, 트레이싱 도구에서 렌더링하면 그 아래에 표시된다.

### 다음 단계

자동 생성된 계측을 자체 코드베이스의 [수동 계측](/docs/languages/erlang/instrumentation/)으로 보강한다. 그러면 애플리케이션이 내보내는 옵저버빌리티 데이터를 사용자 정의할 수 있다.

하나 이상의 텔레메트리 백엔드로 [텔레메트리 데이터를 내보내기](/docs/languages/erlang/exporters/) 위해 알맞은 익스포터도 구성해야 한다.

## Elli

이 섹션은 OpenTelemetry와 Elli HTTP 서버를 시작하는 방법을 설명한다.

### 사전 준비

Erlang과 [rebar3](https://rebar3.org)가 로컬에 설치되어 있는지 확인한다.

### 예시 애플리케이션

다음 예시는 기본 [Elli](https://github.com/elli-lib/elli) 웹 애플리케이션을 만들고 OpenTelemetry로 계측하는 과정을 안내한다. 만들게 될 코드의 전체 예시는 [opentelemetry-erlang-contrib/examples/roll_dice_elli](https://github.com/open-telemetry/opentelemetry-erlang-contrib/tree/main/examples/roll_dice_elli)에서 볼 수 있다. 전체 예시에는 여기에서 다루지 않는 HTML 인터페이스용 코드가 추가로 있다.

추가 예시는 [Erlang 예시 문서](https://github.com/open-telemetry/opentelemetry-erlang-contrib/tree/main/examples)에서 볼 수 있다.

### 초기 설정

`rebar3 new release roll_dice_elli`

### 의존성

Elli에 포함되지 않은 의존성 몇 가지가 더 필요하다.

- `opentelemetry_api`: 코드를 계측할 때 사용하는 인터페이스를 담고 있다.
  `Tracer.with_span`, `Tracer.set_attribute` 같은 것이 여기에
  정의되어 있다.
- `opentelemetry`: API에 정의된 인터페이스를 구현하는 SDK를 담고 있다. 이것이
  없으면 API의 모든 함수는 아무 동작도 하지 않는다(no-op).
- `opentelemetry_exporter`: 텔레메트리 데이터를 OpenTelemetry 컬렉터나 자체
  호스팅 또는 상용 서비스로 보낼 수 있게 한다.
- `opentelemetry_elli`: Elli 미들웨어로서 OpenTelemetry 스팬을 생성한다.
- `opentelemetry_api_experimental`: 메트릭 지원을 포함하는 API의 불안정한
  부분이다.
- `opentelemetry_experimental`: 메트릭 지원을 포함하는 SDK의 불안정한
  부분이다.

이것들은 `elli`와 함께 모두 rebar3 의존성과 Release에 포함할 Application에 추가한다.

```erlang
{deps, [elli,
        recon,
        opentelemetry_api,
        opentelemetry_exporter,
        opentelemetry,
        opentelemetry_elli,

        opentelemetry_api_experimental},
        opentelemetry_experimental}
       ]}.

{shell, [{apps, [opentelemetry_experimental, opentelemetry, roll_dice]},
         {config, "config/sys.config"}]}.

{relx, [{release, {roll_dice, "0.1.0"},
         [opentelemetry_exporter,
          opentelemetry_experimental,
          opentelemetry,
          recon,
          roll_dice,
          sasl]}
]}.
```

그리고 의존성은 Application의 `.app.src`인 `src/roll_dice.app.src`에 포함해야 한다.

```erlang
{application, roll_dice,
 [{description, "OpenTelemetry example application"},
  {vsn, "0.1.0"},
  {registered, []},
  {mod, {roll_dice_app, []}},
  {applications,
   [kernel,
    stdlib,
    elli,
    opentelemetry_api,
    opentelemetry_api_experimental,
    opentelemetry_elli
   ]},
  {env,[]},
  {modules, []},

  {licenses, ["Apache-2.0"]},
  {links, []}
 ]}.
```

### 구성

SDK와 실험적 SDK는 `config/sys.config`에서 구성한다.

```erlang
{opentelemetry,
 [{span_processor, batch},
  {traces_exporter, {otel_exporter_stdout, []}}]},

{opentelemetry_experimental,
 [{readers, [#{module => otel_metric_reader,
               config => #{export_interval_ms => 1000,
                           exporter => {otel_metric_exporter_console, #{}}}}]}]},
```

이 구성을 사용하면 완료된 스팬과 기록된 메트릭이 1초마다 콘솔에 출력된다.

### Elli 서버

HTTP 서버는 Application의 최상위 Supervisor인 `src/roll_dice_sup.erl`에서 시작한다.

```erlang
init([]) ->
    Port = list_to_integer(os:getenv("PORT", "3000")),

    ElliOpts = [{callback, elli_middleware},
                {callback_args, [{mods, [{roll_dice_handler, []}]}]},
                {port, Port}],

    ChildSpecs = [#{id => roll_dice_http,
                    start => {elli, start_link, [ElliOpts]},
                    restart => permanent,
                    shutdown => 5000,
                    type => worker,
                    modules => [roll_dice_handler]}],

    {ok, {SupFlags, ChildSpecs}}.
```

핸들러 `roll_dice_handler`에는 `GET` 요청을 받아 무작위 주사위 값을 반환하는 `handle` 함수가 필요하다.

```erlang
handle(Req, _Args) ->
    handle(Req#req.method, elli_request:path(Req), Req).

handle('GET', [~"rolldice"], _Req) ->
    Roll = do_roll(),
    {ok, [], erlang:integer_to_binary(Roll)}.
```

`do_roll/0`은 1에서 6 사이의 난수를 반환한다.

```erlang
-spec do_roll() -> integer().
do_roll() ->
    rand:uniform(6).
```

### 계측

계측의 첫 단계는 Elli 계측 라이브러리인 [otel_elli_middleware](https://github.com/open-telemetry/opentelemetry-erlang-contrib/tree/main/instrumentation/opentelemetry_elli)를 추가하는 것이다.

```erlang
{callback_args, [{mods, [{otel_elli_middleware, []},
                         {roll_dice_handler, []}]}]},
```

그런 다음 핸들러에서, 핸들러가 생성한 스팬의 이름을 HTTP 시맨틱 컨벤션에 맞게 갱신해야 한다.

```erlang
handle('GET', [~"rolldice"], _Req) ->
    ?update_name(~"GET /rolldice"),
    Roll = do_roll(),
    {ok, [], erlang:integer_to_binary(Roll)}.

handle_event(_Event, _Data, _Args) ->
    ok.

%%

-spec do_roll() -> integer().
do_roll() ->
    ?with_span(dice_roll, #{},
               fun(_) ->
                       Roll = rand:uniform(6),
                       ?set_attribute('roll.value', Roll),
                       ?counter_add(?ROLL_COUNTER, 1, #{'roll.value' => Roll}),
                       Roll
               end).
```

마지막으로 필요한 코드는 `roll_dice_app.erl`에서 측정 도구 `ROLL_COUNTER`를 만드는 것이다.

```erlang
-include_lib("opentelemetry_api_experimental/include/otel_meter.hrl").

start(_StartType, _StartArgs) ->
    create_instruments(),
    roll_dice_sup:start_link().

create_instruments() ->
    ?create_counter(?ROLL_COUNTER, #{description => ~"The number of rolls by roll value.",
                                     unit => '1'}).
```

### 실행해 보기

```text
rebar3 shell
```

이제 브라우저나 curl 등으로 [`localhost:3000/rolldice`](http://localhost:3000/rolldice)에 접속하면 응답으로 난수를 받고, 콘솔에는 스팬 3개와 메트릭 1개가 표시된다.

<details>
<summary>전체 스팬 보기</summary>

```text
roll_counter{roll.value=1} 1

{span,319413853664572622578356032097465423781,9329051549219651155,
{tracestate,[]},
4483837830122616505,true,dice_roll,internal,-576460743866039000,
-576460743861510287, {attributes,128,infinity,0,#{'roll.value' => 1}},
{events,128,128,infinity,0,[]}, {links,128,128,infinity,0,[]},
undefined,1,false,
{instrumentation_scope,<<"roll_dice">>,<<"0.1.0">>,undefined}}
{span,120980994633230227841304483210494731701,17581728945491241369,
{tracestate,[]}, undefined,undefined,<<"GET /">>,server,-576460745567307647,
-576460745552778124, {attributes,128,infinity,0, #{<<"http.flavor">> =>
<<"1.1">>, <<"http.host">> => <<"localhost:3000">>, <<"http.method">> =>
<<"GET">>, <<"http.response_content_length">> => 428, <<"http.status">> =>
200,<<"http.target">> => <<"/">>, <<"http.user_agent">> => <<"Mozilla/5.0 (X11;
Linux x86_64; rv:145.0) Gecko/20100101 Firefox/145.0">>, <<"net.host.ip">> =>
<<"127.0.0.1">>, <<"net.host.name">> => "rosa",<<"net.host.port">> => 3000,
<<"net.peer.ip">> => <<"127.0.0.1">>, <<"net.peer.name">> =>
<<"localhost:3000">>, <<"net.peer.port">> => 34112, <<"net.transport">> =>
<<"IP.TCP">>}}, {events,128,128,infinity,0,[]}, {links,128,128,infinity,0,[]},
{status,unset,<<>>}, 1,false,
{instrumentation_scope,<<"opentelemetry_elli">>,<<"0.2.0">>,undefined}}
{span,99954316162469909244758406078309269908,7583363800346194390,
{tracestate,[]}, undefined,undefined,<<"HTTP GET">>,server,-576460745388883955,
-576460745387339610, {attributes,128,infinity,0, #{<<"http.flavor">> =>
<<"1.1">>, <<"http.host">> => <<"localhost:3000">>, <<"http.method">> =>
<<"GET">>, <<"http.response_content_length">> => 457642, <<"http.status">> =>
200, <<"http.target">> => <<"/static/index.js">>, <<"http.user_agent">> =>
<<"Mozilla/5.0 (X11; Linux x86_64; rv:145.0) Gecko/20100101 Firefox/145.0">>,
<<"net.host.ip">> => <<"127.0.0.1">>, <<"net.host.name">> =>
"rosa",<<"net.host.port">> => 3000, <<"net.peer.ip">> => <<"127.0.0.1">>,
<<"net.peer.name">> => <<"localhost:3000">>, <<"net.peer.port">> => 34112,
<<"net.transport">> => <<"IP.TCP">>}}, {events,128,128,infinity,0,[]},
{links,128,128,infinity,0,[]}, {status,unset,<<>>}, 1,false,
{instrumentation_scope,<<"opentelemetry_elli">>,<<"0.2.0">>,undefined}}
{span,319413853664572622578356032097465423781,4483837830122616505,
{tracestate,[]}, 4897145615278856533,true,<<"GET
/rolldice">>,server,-576460743866475748, -576460743861225124,
{attributes,128,infinity,0, #{<<"http.flavor">> => <<"1.1">>, <<"http.host">> =>
<<"localhost:3000">>, <<"http.method">> => <<"GET">>,
<<"http.response_content_length">> => 1, <<"http.status">> => 200,
<<"http.target">> => <<"/rolldice">>, <<"http.user_agent">> => <<"Mozilla/5.0
(X11; Linux x86_64; rv:145.0) Gecko/20100101 Firefox/145.0">>, <<"net.host.ip">>
=> <<"127.0.0.1">>, <<"net.host.name">> => "rosa",<<"net.host.port">> => 3000,
<<"net.peer.ip">> => <<"127.0.0.1">>, <<"net.peer.name">> =>
<<"localhost:3000">>, <<"net.peer.port">> => 34112, <<"net.transport">> =>
<<"IP.TCP">>}}, {events,128,128,infinity,0,[]}, {links,128,128,infinity,0,[]},
{status,unset,<<>>}, 1,false,
{instrumentation_scope,<<"opentelemetry_elli">>,<<"0.2.0">>,undefined}}
```

</details>

## 다음 단계

[수동 계측](/docs/languages/erlang/instrumentation/)을 더해 계측을 보강한다.

하나 이상의 텔레메트리 백엔드로 [텔레메트리 데이터를 내보내기](/docs/languages/erlang/exporters/) 위해 알맞은 익스포터도 구성해야 한다.
