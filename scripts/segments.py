#!/usr/bin/env python3
"""번역할 문장만 뽑고(extract), 번역을 끼워 넣는다(apply).

extract <원문 폴더> <작업 폴더> [<참고 번역 폴더>]   문장 묶음 *.txt 생성. 같은 문장은 한 번만 넣는다.
check   <작업 폴더> <묶음.txt> [...]                  번역 파일 형식·코드·링크 검사
apply   <원문 폴더> <작업 폴더> <출력 폴더>           번역 반영. 번역 없는 문장은 원문 유지

묶음 형식: '@@ <id> <종류>' 줄 다음에 본문. 번역 파일은 같은 이름으로 <작업 폴더>/ko/ 에 둔다.
"""
import hashlib, json, re, sys
from pathlib import Path

FENCE = re.compile(r"^(\s*(?:[-*]\s+|\d+\.\s+)?)(`{3,}|~{3,})\s*([\w+.-]*)")
HASH = set("yaml sh shell bash python ruby toml dockerfile properties elixir console powershell ini dotenv makefile nginx cmake".split())
SLASH = set("js javascript ts typescript java go csharp cs cpp php rust swift kotlin groovy".split())
LETTERS = re.compile(r"[A-Za-z]{2,}")
CODE = re.compile(r"(`+)(?!`)(.+?)(?<!`)\1(?!`)", re.S)
LINK = re.compile(r"\]\(\s*<?([^)\s>]+(?:\([^)]*\)[^)\s>]*)*)")


def words(s):
    s = CODE.sub(" ", s)
    s = re.sub(r"\]\([^)]*\)", "] ", s)
    s = re.sub(r"https?://\S+|<[^>]+>", " ", s)
    return LETTERS.findall(s)


def segments(text):
    """(시작 줄, 끝 줄, 종류) 목록. 줄 번호는 0부터, 끝은 포함하지 않는다."""
    lines = text.split("\n")
    out, i = [], 0
    end = lines.index("---", 1)
    for n in range(1, end):
        if re.match(r"(title|description|  label): ", lines[n]):
            out.append((n, n + 1, "meta"))
    i = end + 1
    fence, lang, start = None, "", None

    def flush(j):
        nonlocal start
        if start is not None and words("\n".join(lines[start:j])):
            out.append((start, j, "text"))
        start = None

    while i < len(lines):
        l = lines[i]
        m = FENCE.match(l)
        if fence:
            if m and m[2][0] == fence[0] and len(m[2]) >= len(fence) and not m[3]:
                fence = None
            else:
                mark = "#" if lang in HASH else "//" if lang in SLASH else None
                s = l.strip()
                if mark and s.startswith(mark + " ") and len(words(s)) >= 3 and s[-1:] not in "{};(\\":
                    j = i + 1
                    while j < len(lines) and lines[j].strip().startswith(mark + " ") and LETTERS.search(lines[j]):
                        j += 1
                    out.append((i, j, "comment"))
                    i = j
                    continue
            i += 1
            continue
        if m:
            flush(i)
            fence, lang = m[2], m[3].lower()
        elif not l.strip() or re.match(r"^\s*(</?(div|section|a id|details|table|tr|td|thead|tbody|ul|li)\b[^>]*>(</a>)?\s*$|:{3,}\s*$|<input )", l):
            flush(i)
        elif re.match(r"^\s*:{3,}\w+", l):
            flush(i)
            if "[" in l:
                out.append((i, i + 1, "aside"))
        elif re.match(r"\s*#{1,6} ", l):
            flush(i)
            out.append((i, i + 1, "head"))
        elif re.match(r"^\s*\|.*\|\s*$", l):
            flush(i)
            j = i
            while j < len(lines) and re.match(r"^\s*\|.*\|\s*$", lines[j]):
                j += 1
            for k in range(i, j):
                if not re.match(r"^[\s|:-]+$", lines[k]) and need_row(lines[k], k == i):
                    out.append((k, k + 1, "row"))
            i = j
            continue
        elif start is None:
            start = i
        i += 1
    flush(len(lines))
    return lines, out


def need_row(l, head):
    if head:
        return bool(words(l))
    cells = [c for c in re.split(r"(?<!\\)\|", l.strip().strip("|"))]
    # 이름만 있는 칸(짧은 고유명사, 상태 값)은 번역하지 않는다
    return any(len(re.findall(r"\b[a-z]{2,}\b", " ".join(words(c)))) >= 2 for c in cells)


def dedent(ls):
    ind = min((len(x) - len(x.lstrip()) for x in ls if x.strip()), default=0)
    return ind, "\n".join(x[ind:] for x in ls)


def key(kind, body):
    return hashlib.sha1(f"{'meta' if kind == 'meta' else ''}\0{norm(body)}".encode()).hexdigest()[:8]


def norm(b):
    return re.sub(r"[ \t]*\n[ \t]*", "\n", b.strip())


def files(src):
    return sorted(p for p in Path(src).rglob("*.md"))


def parse(path):
    out, cur = {}, None
    for line in Path(path).read_text().split("\n"):
        m = re.match(r"^@@ ([0-9a-f]{8}) (\w+)$", line)
        if m:
            cur = out.setdefault(m[1], [m[2], []])
        elif line.startswith("@@@ "):
            cur = None
        elif cur:
            cur[1].append(line)
    return {k: (v[0], "\n".join(v[1]).strip("\n")) for k, v in out.items()}


def extract(src, work, ref=None):
    work = Path(work)
    seen, total = set(), 0
    docs = []
    for f in files(src):
        rel = str(f.relative_to(src))
        lines, segs = segments(f.read_text())
        body = []
        for a, b, kind in segs:
            _, t = dedent(lines[a:b])
            if kind == "row":
                t = re.sub(r"[ \t]{2,}", " ", t)
            k = key(kind, t)
            if k in seen:
                continue
            seen.add(k)
            body.append(f"@@ {k} {kind}\n{t}\n")
        if body:
            s = f"@@@ {rel}\n" + ("(공식 한국어 번역 있음)\n" if ref and (Path(ref) / rel).exists() else "") + "\n" + "\n".join(body) + "\n"
            docs.append((rel, s))
            total += len(s)
    # 폴더 순서대로 약 38KB씩 묶는다. 큰 문서는 나눈다.
    LIMIT, packs, cur = 38000, [], ""
    for rel, s in docs:
        while len(s) > LIMIT * 1.3:
            cut = s.rfind("\n@@ ", 0, LIMIT) + 1
            if cur:
                packs.append(cur)
                cur = ""
            packs.append(s[:cut])
            s = f"@@@ {rel} (이어짐)\n\n" + s[cut:]
        if cur and (len(cur) + len(s) > LIMIT):
            packs.append(cur)
            cur = ""
        cur += s
    if cur:
        packs.append(cur)
    (work / "en").mkdir(parents=True, exist_ok=True)
    (work / "ko").mkdir(exist_ok=True)
    for n, p in enumerate(packs, 1):
        (work / "en" / f"{n:03}.txt").write_text(p)
    print(f"문서 {len(docs)}개, 문장 묶음 {len(seen)}개, {total:,}자, 파일 {len(packs)}개")


def problems(kind, en, ko):
    out = []
    if not ko.strip():
        return ["빈 번역"]
    c = lambda s: sorted(re.sub(r"\s+", " ", m[1]) for m in CODE.findall(s))
    if kind != "comment" and c(en) != c(ko):
        out.append(f"인라인 코드 다름: {sorted(set(c(en)) ^ set(c(ko)))[:4]}")
    if sorted(LINK.findall(en)) != sorted(LINK.findall(ko)):
        out.append(f"링크 다름: {sorted(set(LINK.findall(en)) ^ set(LINK.findall(ko)))[:3]}")
    if kind in ("head", "row", "meta", "aside") and "\n" in ko:
        out.append("한 줄이어야 함")
    if kind == "head" and re.match(r"#+ ", en)[0] != re.match(r"#* ?", ko)[0]:
        out.append("제목 단계 다름")
    if kind == "row" and len(re.findall(r"(?<!\\)\|", CODE.sub("", en))) != len(re.findall(r"(?<!\\)\|", CODE.sub("", ko))):
        out.append("표 칸 수 다름")
    if kind == "meta" and en.split(":")[0] != ko.split(":")[0]:
        out.append("키 이름 바뀜")
    if kind == "meta" and re.match(r'\w+: [^"\'].*(: | #)', ko.strip()):
        out.append("값에 ': '이 있으면 큰따옴표로 감싼다")
    if kind == "comment":
        if en.count("\n") < ko.count("\n") or any(not l.strip().startswith(en.strip()[:1]) for l in ko.split("\n")):
            out.append("주석 기호나 줄 수 다름")
    if kind == "text":
        li = lambda s: len(re.findall(r"^\s*(?:[-*]|\d+\.)\s", s, re.M))
        if li(en) != li(ko):
            out.append(f"목록 항목 수 {li(en)}→{li(ko)}")
        if not re.search(r"[가-힣]", ko) and len(re.findall(r"\b[a-z]{3,}\b", " ".join(words(en)))) >= 5:
            out.append("번역 안 됨")
        if re.search(r"(습니다|하세요|십시오|세요|입니까)[.\s?)]", ko):
            out.append("평어체 아님")
    if re.search(r"되어[지진]|에 있어서|가지고 있", ko):
        out.append("번역투(되어지다/에 있어서/가지고 있다)")
    return out


def check(work, names):
    bad = 0
    for n in names:
        en = parse(Path(work) / "en" / n)
        p = Path(work) / "ko" / n
        if not p.exists():
            print(n, "번역 파일 없음")
            bad += 1
            continue
        ko = parse(p)
        for k in ko.keys() - en.keys():
            print(n, k, "원문에 없는 id")
            bad += 1
        for k, (kind, t) in en.items():
            if k not in ko:
                r = ["번역 빠짐"]
            else:
                r = problems(kind, t, ko[k][1])
            for x in r:
                bad += 1
                print(n, k, kind, x)
        print(f"{n}: {len(en)}개 중 {len(ko.keys() & en.keys())}개 번역")
    print("문제", bad)
    return bad


def emphasis(t):
    """한글 조사가 바로 붙어 닫히지 않는 강조를 고친다."""
    keep = []
    t = CODE.sub(lambda m: keep.append(m[0]) or f"\0{len(keep) - 1}\0", t)
    t = re.sub(r"(?<![\w*])__(?=\S)([^\n]+?)(?<=\S)__(?=[가-힣])", r"**\1**", t)
    t = re.sub(r"(?<![\w_/])_(?=[^\s_])((?:[^_\n]|\n(?!\s*\n))+?)(?<=\S)_(?=[가-힣])", r"*\1*", t)
    # ** 짝을 순서대로 맞춘 뒤, 닫는 쪽 앞이 문장부호이고 뒤가 한글인 것만 바꾼다
    parts = t.split("**")
    if len(parts) % 2:
        t = parts[0]
        for i in range(1, len(parts), 2):
            broken = re.search(r"[^\w\s]$|\0$", parts[i]) and re.match(r"[가-힣]", parts[i + 1])
            t += (f"<strong>{parts[i]}</strong>" if broken else f"**{parts[i]}**") + parts[i + 1]
    t = re.sub(r"(?<!\*)\*(?=[^\s*])([^*\n]+?[^\w\s*])\*(?=[가-힣])", r"<em>\1</em>", t)
    return re.sub(r"\0(\d+)\0", lambda m: keep[int(m[1])], t)


def apply(src, work, out):
    ko = {}
    for p in sorted((Path(work) / "ko").glob("*.txt")):
        ko.update(parse(p))
    miss = 0
    for f in files(src):
        rel = f.relative_to(src)
        lines, segs = segments(f.read_text())
        for a, b, kind in reversed(segs):
            ind, t = dedent(lines[a:b])
            if kind == "row":
                t = re.sub(r"[ \t]{2,}", " ", t)
            v = ko.get(key(kind, t))
            if not v:
                miss += 1
                continue
            lines[a:b] = [(" " * ind + x) if x.strip() else "" for x in (v[1] if kind in ("meta", "comment") else emphasis(v[1])).split("\n")]
        p = Path(out) / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        # 이름만 있어 번역 대상에서 빠진 표 행
        text = re.sub(r"(?m)^(\|.*)\bProvides (`[^`]+`)", r"\1\2 제공", "\n".join(lines))
        p.write_text(text)
    print(f"번역 없는 문장 묶음 {miss}개")
    return miss


if __name__ == "__main__":
    cmd, *a = sys.argv[1:]
    if cmd == "extract":
        extract(*a)
    elif cmd == "check":
        sys.exit(bool(check(a[0], [Path(x).name for x in a[1:]])))
    elif cmd == "apply":
        apply(*a)
