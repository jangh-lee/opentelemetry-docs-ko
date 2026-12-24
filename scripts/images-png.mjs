// PNG 도식의 글자 자리를 배경색으로 덮고 한글을 쓴다. 사용법: images-png.mjs <원본 그림 폴더> scripts/images-ko
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ?? import.meta.url)('playwright')
const [src, out] = process.argv.slice(2)
const g = 'guidance/reference-implementations/', o = 'zero-code/obi/'
// [덮을 상자 x,y,w,h, 줄들(‘|’로 구분), 글자 크기, 정렬(m/s), 굵기, 색]
const T = {
 [o+'cardinality/cardinality-example.png']: [[130,680,190,70,'클라이언트',62],[1000,680,276,70,'백엔드',62],[1150,312,220,66,'반환:',62,'s'],[485,1058,415,66,'반환 코드:',62,'s'],[1172,1084,410,66,'반환 코드:',62,'s'],[1800,1000,270,148,'ID|공급자',62]],
 [o+'requesttime/req-life-cycle-2.png']: [[8,43,62,15,'클라이언트 측',11,'s'],[8,103,50,15,'네트워크',11,'s'],[8,150,110,15,'서버 측(커널)',11,'s'],[8,198,100,15,'서버 측(사용자)',11,'s'],[92,17,42,14,'…코드',11,'m',400,'#fff'],[160,41,65,15,'서비스 요청',11,'s'],[620,64,72,15,'서비스 응답',11,'e'],[160,89,29,13,'송신',11,'m',400,'#fff'],[668,113,21,13,'수신',11,'m',400,'#fff'],[274,184,112,14,'런타임 대기열 추가',11,'m',400,'#fff'],[450,208,148,14,'서비스 핸들러 실행',11,'m',400,'#fff']],
 [o+'requesttime/server-side-trace.png']: [[105,6,565,26,'eBPF 자동 계측의 서버 측 트레이스 구조',18],[8,77,63,16,'서버 트레이스',10.5,'s'],[306,53,164,14,'트레이스 이름(예: /users/add)',11,'m',400,'#fff'],[205,76,53,14,'대기열 대기',11,'m',400,'#fff'],[512,100,66,14,'처리',11,'m',400,'#fff']],
 [g+'mastodon/mastodon-nodes.png']: [[36,14,98,38,'노드',34],[90,106,186,30,'네임스페이스 A',25],[428,108,184,30,'네임스페이스 B',25],[94,186,50,20,'파드',22],[430,185,50,20,'파드',22],[108,224,116,24,'컨테이너',23],[445,223,116,24,'컨테이너',23],[142,284,50,24,'앱',20],[478,283,50,24,'앱',20],[108,512,116,28,'컬렉터',24],[445,511,116,28,'컬렉터',24]],
 [g+'skyscanner/skyscanner-architecture.png']: [[250,166,34,44,'',9],[72,196,190,14,'',9],[246,474,38,44,'',9],[64,505,200,12,'',9],[72,72,184,130,'게이트웨이|컬렉터|(Replica Set)',34],[64,380,186,134,'에이전트|컬렉터|(DaemonSet)',34],[555,90,350,176,'앱 메트릭,|앱 트레이스,|스팬 메트릭|(Istio RED 메트릭)',33],[525,308,400,176,'인프라 메트릭|(node exporter,|kube-state-metrics,|kubelet, envoy, argocd)',33],[1165,256,224,86,'옵저버빌리티|백엔드',35]],
 [g+'skyscanner/skyscanner-architecture-gateway.png']: [[628,1172,32,40,'',9],[1727,1172,32,40,'',9],[396,1001,46,10,'',9],[570,986,10,22,'',9],[1495,1000,46,10,'',9],[1669,986,10,22,'',9],[316,1088,76,10,'',9],[1415,1088,76,10,'',9],[592,1044,34,14,'',9],[638,1044,34,14,'',9],[1690,1044,34,14,'',9],[1738,1044,34,14,'',9],[1072,64,148,66,'다른 AWS|계정',25],[60,326,168,36,'AWS 계정',25,'s'],[1078,400,118,96,'네트워크|로드|밸런서',25],[104,712,116,32,'클러스터 1',24,'s'],[1202,710,122,32,'클러스터 2',24,'s'],[228,776,122,26,'서비스 A',24],[520,777,124,27,'서비스 B',24],[1328,775,120,26,'서비스 C',24],[1620,777,124,26,'서비스 D',24],[240,824,96,64,'Istio|사이드카',24],[532,826,96,64,'Istio|사이드카',24],[1339,822,96,64,'Istio|사이드카',24],[1632,824,96,64,'Istio|사이드카',24],[820,814,118,66,'인그레스|게이트웨이',25],[1918,814,118,66,'인그레스|게이트웨이',25],[388,980,76,26,'스팬',24],[502,984,72,26,'스팬',24],[1487,979,76,26,'스팬',24],[1601,984,72,26,'스팬',24],[300,1032,112,62,'(메트릭,|스팬)',24],[1399,1032,112,62,'(메트릭,|스팬)',24],[580,989,106,60,'(메트릭,|스팬)',24],[1678,989,106,60,'(메트릭,|스팬)',24],[504,1116,132,96,'게이트웨이|컬렉터|(Replica Set)',24],[1603,1114,132,96,'게이트웨이|컬렉터|(Replica Set)',24]],
 [g+'adobe/adobe-architecture.png']: [[194,16,166,28,'사용자 네임스페이스',20],[636,10,206,28,'관리형 네임스페이스',20],[1006,10,100,28,'백엔드',20],[84,280,46,26,'앱',20],[770,144,10,24,'',9],[186,269,78,23,'사이드카',19],[184,292,88,24,'컬렉터',19],[372,266,120,52,'디플로이먼트|컬렉터',20],[688,118,84,52,'메트릭|컬렉터',20],[692,262,88,52,'로그|컬렉터',20],[694,400,88,52,'트레이스|컬렉터',20],[1006,200,104,28,'백엔드 A',20],[1008,354,104,28,'백엔드 B',20]],
}
const b = await chromium.launch()
await Promise.all(Object.entries(T).map(async ([f, items]) => {
  const p = await b.newPage()
  const url = await p.evaluate(async ({ data, items, f }) => {
    const im = new Image(); im.src = data; await im.decode()
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0)
    for (const [bx, by, w, h, s, size, al = 'm', wt = 400, col = '#1e1e1e'] of items) {
      const q = x.getImageData(bx, by, 1, 1).data
      if (q[3] < 255) x.clearRect(bx, by, w, h)
      x.fillStyle = `rgba(${q[0]},${q[1]},${q[2]},${q[3] / 255})`; x.fillRect(bx, by, w, h)
      if (f.includes('req-life') && bx < 74 && bx + w > 74) { x.fillStyle = '#333'; x.fillRect(74, by, 1, h) }
      x.fillStyle = col; x.font = `${wt} ${size}px "Apple SD Gothic Neo"`; x.textBaseline = 'middle'; x.textAlign = { m: 'center', s: 'left', e: 'right' }[al]
      const L = s.split('|'), st = size * 1.28
      L.forEach((t, i) => x.fillText(t, al === 'm' ? bx + w / 2 : al === 's' ? bx + (size > 15 ? 4 : 2) : bx + w - 1, by + h / 2 + (i - (L.length - 1) / 2) * st + size * 0.04))
    }
    if (f.includes('server-side')) x.drawImage(im, 71, 53, 8, 12, 71, 77, 8, 12)
    return c.toDataURL('image/png')
  }, { data: 'data:image/png;base64,' + fs.readFileSync(path.join(src, f)).toString('base64'), items, f })
  const t = path.join(out, f); fs.mkdirSync(path.dirname(t), { recursive: true }); fs.writeFileSync(t, Buffer.from(url.split(',')[1], 'base64')); await p.close()
})); await b.close()
