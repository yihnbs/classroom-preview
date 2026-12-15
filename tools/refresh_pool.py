# 도입부 영상 풀(pool.json) 새로고침: 오래되고 덜 유명한 영상은 빼고, outside-the-feed가 매일 모은 영상 중 요즘 인기 영상을 많이 넣는다.
# 실행: python3 tools/refresh_pool.py <raw_pool.json> <channel_stats.json> <지금 pool.json> <새 pool.json> [--no-fetch]
#   raw_pool.json·channel_stats.json = outside-the-feed 저장소 data/ (그쪽 GitHub Actions가 매일 06:07 KST에 갱신)
#   매일 자동 실행: .github/workflows/refresh-pool.yml (07:00 KST). 기준 날짜 = 실행한 날(환경변수 POOL_TODAY=YYYY-MM-DD로 바꿀 수 있음)
#   지금 풀을 바탕으로 매일 조금씩 바뀜: 오래되고 덜 유명한 건 빠지고 새 인기 영상이 들어옴
# 규칙(12/15 유빈 요청)
#   1) 지금 풀에서 남기는 것: 최근 30일 안에 올라왔거나, 조회수가 그 분야 상위 25위 안인 영상
#   2) 새로 넣는 것: 한국어, 최근 21일, 분야별 조회수 순(채널당 3편까지). 키즈·종교·정치 키워드는 뺌
#   3) 분야별 롱폼 115편 + 쇼츠 12편을 넘지 않게. 첫 화면(s:1) 영상은 make_pool.js 규칙을 그대로 써서 다시 뽑음
#   4) 채널 프로필 사진은 tools/avatars.json 캐시를 쓰고, 없는 채널만 공개 채널 페이지(og:image)에서 0.3초 간격으로 받음
import json, math, re, sys, time, urllib.request, os
from datetime import date

RAW, STATS, CUR, OUT = sys.argv[1:5]
NOFETCH = '--no-fetch' in sys.argv
TODAY = date.fromisoformat(os.environ['POOL_TODAY']) if os.environ.get('POOL_TODAY') else date.today()
LONG_CAP, SHORT_CAP, KEEP_RANK, NEW_DAYS, OLD_DAYS = 115, 12, 25, 21, 30

age = lambda d: (TODAY - date.fromisoformat(d[:10])).days
CLICKBAIT = re.compile(r'ㄷㄷ|ㅋㅋ|충격|경악|발칵|난리|미친|미칠|소름|폭로|참교육|사이다|박살|역대급|초비상|대참사|긴급|속보\s*[!]|[!?]{2,}|…\s*$|\.\.\.?\s*$|이유\?$|결국\s')
AVOID = re.compile(r'키즈|kids|동요|어린이|유아|핑크퐁|뽀로로|타요|교회|목사|설교|찬양|예배|성경|기도|스님|법문|대통령|탄핵|국회|민주당|국민의힘|윤석열|이재명|김건희|정치|선거|북한', re.I)
NEWSCH = re.compile(r'news|뉴스|뉴시스|채널A|YTN|연합|MBN|TV조선', re.I)
AMBIG = re.compile(r'활동 중단|트로트|열린 음악회|불후의 명곡|레전드 케이팝|주식|증시|코스피|코스닥|나스닥|숏커버링|반도체주|투자|매수|매도|금리|환율|부동산|청약|코인|비트코인|삼프로|월가|머니|경제|시황|재테크|돈|주가|ETF', re.I)
ok_title = lambda t: t and not t.strip().startswith('#') and len(t) > 4

cur = json.load(open(CUR))
stats = json.load(open(STATS))
raw = [x for x in json.load(open(RAW))['videos'] if x.get('lang') == 'ko' and x.get('prior_topic') and x.get('published')]
TOPICS = sorted({v['tp'] for v in cur['videos']})

# 지금 풀 영상 → 같은 모양 dict
pool = {}
for v in cur['videos']:
    w = dict(v); w.pop('s', None); pool[v['id']] = w
# 조회수는 새 수집값이 있으면 갱신
rawById = {x['id']: x for x in raw}
for vid, w in pool.items():
    if vid in rawById and rawById[vid].get('views'): w['v'] = max(w['v'], rawById[vid]['views'])

# 1) 오래되고 덜 유명한 것 빼기
removed = []
for tp in TOPICS:
    vs = sorted([w for w in pool.values() if w['tp'] == tp and w['f'] != 'shorts'], key=lambda w: -w['v'])
    for rank, w in enumerate(vs):
        if age(w['d']) > OLD_DAYS and rank >= KEEP_RANK:
            removed.append(w); del pool[w['id']]

# 2) 요즘 인기 영상 넣기
added = []
for tp in TOPICS:
    c = [x for x in raw if x['prior_topic'] == tp and age(x['published']) <= NEW_DAYS and x['id'] not in pool
         and ok_title(x['title']) and not AVOID.search(x['title'] + ' ' + x.get('channel', '')) and (x.get('views') or 0) >= 3000]
    c.sort(key=lambda x: -(x.get('views') or 0))
    perCh = {}
    for want_shorts in (False, True):
        have = sum(1 for w in pool.values() if w['tp'] == tp and (w['f'] == 'shorts') == want_shorts)
        cap = SHORT_CAP if want_shorts else LONG_CAP
        for x in c:
            if have >= cap: break
            if bool(x.get('shorts')) != want_shorts: continue
            ch = x.get('channel_id') or x.get('channel')
            if perCh.get(ch, 0) >= 3: continue
            perCh[ch] = perCh.get(ch, 0) + 1
            w = {'id': x['id'], 't': x['title'], 'ch': x.get('channel', ''), 'cid': x.get('channel_id', ''), 'v': x.get('views') or 0,
                 'd': x['published'][:10], 'tp': tp, 'sb': x.get('prior_sub') or '', 'f': 'shorts' if want_shorts else 'video'}
            pool[w['id']] = w; added.append(w); have += 1

# 3) 분야별 상한: 넘으면 '오래된 것 → 조회수 낮은 것' 순으로 덜어냄
for tp in TOPICS:
    for sh, cap in ((False, LONG_CAP), (True, SHORT_CAP)):
        vs = [w for w in pool.values() if w['tp'] == tp and (w['f'] == 'shorts') == sh]
        if len(vs) > cap:
            vs.sort(key=lambda w: (age(w['d']) <= NEW_DAYS, w['v']))
            for w in vs[:len(vs) - cap]:
                removed.append(w); del pool[w['id']]

# 첫 화면(s:1) 다시 뽑기 (make_pool.js 슬롯 그대로)
subs = lambda w: (stats.get(w['cid']) or {}).get('subs', 0)
SLOTS = [
    ('아이돌', lambda v: v['tp'] == 'music' and v['sb'] == '케이팝', 14, 30),
    ('예능', lambda v: v['tp'] == 'entertainment' and v['sb'] in ('예능', '스트리머'), 14, 30),
    ('플레이리스트', lambda v: v['tp'] == 'music' and re.search(r'playlist|플레이리스트|플리|𝐏𝐥𝐚𝐲𝐥𝐢𝐬𝐭|노동요', v['t'], re.I), 10, 60),
    ('AI·IT', lambda v: v['tp'] == 'science' and v['sb'] in ('AI', 'IT 기기') and re.search(r'AI|인공지능|챗GPT|GPT|제미나이|아이폰|갤럭시|애플|맥북|아이패드|에어팟|구글|삼성|폰|노트북', v['t'], re.I), 2, 30),
    ('핫한 영상', lambda v: (v['tp'], v['sb']) in (('entertainment', '영화·드라마'), ('gaming', '롤·e스포츠'), ('sports', '축구'), ('food', '먹방'), ('travel', '여행')), 10, 30),
]
ok_start = lambda v, mx: v['f'] != 'shorts' and age(v['d']) <= mx and not CLICKBAIT.search(v['t']) and not AVOID.search(v['t'] + ' ' + v['ch']) \
    and not NEWSCH.search(v['ch']) and not AMBIG.search(v['t'] + ' ' + v['ch'])
hot = lambda v: math.log10(v['v'] + 1) + .5 * math.log10(subs(v) + 1) + (30 - min(30, age(v['d']))) / 30
start, perCh, slotN = set(), {}, {}
for name, cond, q, mx in SLOTS:
    n = 0
    for v in sorted([v for v in pool.values() if v['id'] not in start and ok_title(v['t']) and cond(v) and ok_start(v, mx)], key=lambda v: -hot(v)):
        if n >= q: break
        ch = v['cid'] or v['ch']
        if perCh.get(ch, 0) >= 2: continue
        perCh[ch] = perCh.get(ch, 0) + 1; start.add(v['id']); n += 1
    slotN[name] = n

# 4) 채널 프로필 사진
here = os.path.dirname(os.path.abspath(__file__))
cachePath = os.path.join(here, 'avatars.json')
cache = json.load(open(cachePath)) if os.path.exists(cachePath) else {}
for name, (cid, url) in cur['channels'].items():
    if cid and url and cid not in cache: cache[cid] = url
UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
def fetch_avatar(cid):
    try:
        req = urllib.request.Request('https://www.youtube.com/channel/' + cid, headers={'User-Agent': UA, 'Accept-Language': 'ko-KR,ko;q=0.9'})
        html = urllib.request.urlopen(req, timeout=10).read().decode('utf8', 'ignore')
        m = re.search(r'<meta property="og:image" content="([^"]+)"', html)
        if not m or not re.search(r'yt3\.(ggpht|googleusercontent)\.com', m.group(1)): return ''
        return re.sub(r'=s\d+[^/]*$', '=s88-c-k-c0x00ffffff-no-rj', m.group(1).replace('&amp;', '&'))
    except Exception:
        return ''
todo = [] if NOFETCH else sorted({w['cid'] for w in pool.values() if w['cid'] and w['cid'] not in cache})
print(f'채널 사진 받기: {len(todo)}개')
for i, cid in enumerate(todo):
    cache[cid] = fetch_avatar(cid)
    if i % 25 == 0: json.dump(cache, open(cachePath, 'w')); print(f'  {i + 1}/{len(todo)}', flush=True)
    time.sleep(.3)
json.dump(cache, open(cachePath, 'w'))

channels = {w['ch']: [w['cid'], cache.get(w['cid'], '')] for w in pool.values() if w['ch'] and w['cid']}
vids = []
for w in pool.values():
    o = dict(w)
    if w['id'] in start: o['s'] = 1
    vids.append(o)
json.dump({'generated_at': TODAY.isoformat() + ' (refresh_pool.py)', 'channels': channels, 'videos': vids}, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))

# 요약
from collections import Counter
ds = sorted(w['d'] for w in vids)
print(f"영상 {len(cur['videos'])} → {len(vids)} (뺀 것 {len(removed)}, 넣은 것 {len(added)}), 첫 화면 {len(start)} {slotN}")
print('분야별', dict(Counter(w['tp'] for w in vids)))
print('올린 날짜: 가장 오래된', ds[0], '· 가운데', ds[len(ds) // 2], '· 최신', ds[-1])
print('최근 21일 영상 비율', round(sum(1 for w in vids if age(w['d']) <= NEW_DAYS) / len(vids) * 100), '%')
print('채널 사진', sum(1 for c in channels.values() if c[1]), '/', len(channels))
for w in sorted(added, key=lambda w: -w['v'])[:15]: print(f"  + [{w['tp']}] {w['t'][:50]} — {w['ch']} ({w['v']:,})")
