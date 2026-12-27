"""E2E: 5 trò chơi chạm cho bé trong mục Đặc biệt – Đúng hay Sai, Nghe và chọn, Bắn bóng bay, Lật thẻ trí nhớ, Xếp chữ cái."""
import json
import re
import urllib.request
from http.cookiejar import CookieJar
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

expect.set_options(timeout=15000)
BASE, API = 'http://localhost:5173', 'http://localhost:4000/api'
OUT = Path('/home/claude/shots/kids')
OUT.mkdir(parents=True, exist_ok=True)

WORDS = {'cat': 'con mèo', 'dog': 'con chó', 'bird': 'con chim', 'fish': 'con cá', 'apple': 'quả táo', 'ice cream': 'kem'}
BY_MEANING = {m: w for w, m in WORDS.items()}


class User:
    def __init__(self, email):
        self.jar = CookieJar()
        self.op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.jar))
        code = self.call('/auth/email/request-code', {'email': email})['devCode']
        self.call('/auth/email/verify-code', {'email': email, 'code': code})

    def call(self, path, body=None, method=None):
        req = urllib.request.Request(f'{API}{path}', data=json.dumps(body).encode() if body is not None else None,
                                     headers={'Content-Type': 'application/json'}, method=method or ('POST' if body is not None else 'GET'))
        return json.loads(self.op.open(req).read())


u = User('be@matong.dev')
cat = u.call('/categories', {'name': 'Bé học'})['id']
u.call('/vocabularies/bulk', {'categoryId': cat, 'items': [{'word': w, 'meaning': m} for w, m in WORDS.items()]})
IDS = {w['word']: w['id'] for w in u.call('/vocabularies?pageSize=50')['items']}

errors = []
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = br.new_context(viewport={'width': 1280, 'height': 900})
    ctx.add_cookies([{'name': c.name, 'value': c.value, 'domain': 'localhost', 'path': '/'} for c in u.jar])
    ctx.add_init_script("""
      localStorage.setItem('matong.gameSettings', JSON.stringify({autoDelay: 3, autoNext: true, soundOn: false}));
      window.__spoken = []; if (window.speechSynthesis) window.speechSynthesis.speak = (x) => { window.__spoken.push(x.text); };
    """)
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.on('console', lambda m: m.type == 'error' and errors.append(m.text))

    def open_game(key, shot_modal=False):
        pg.goto(f'{BASE}/practice')
        pg.get_by_role('combobox', name='Bộ lọc').select_option('all')
        pg.get_by_test_id('mode-special').click()
        if shot_modal:
            expect(pg.get_by_text('Dễ chơi cho bé, chỉ cần chạm')).to_be_visible()
            pg.screenshot(path=str(OUT / '0-modal.png'), full_page=True)
        pg.get_by_test_id(f'special-{key}').click()

    def after_answer(ok, shot=None):
        expect(pg.get_by_test_id('kid-correct' if ok else 'kid-wrong')).to_be_visible()
        if shot:
            pg.screenshot(path=str(OUT / shot))
        pg.get_by_test_id('kid-next').click()

    def save(expected_coins):
        expect(pg.get_by_test_id('result')).to_be_visible(timeout=30000)
        before = u.call('/auth/profile')['user']['coins']
        pg.get_by_role('button', name=re.compile('Lưu')).click()
        expect(pg.get_by_text(re.compile('Đã lưu kết quả'))).to_be_visible()
        gained = u.call('/auth/profile')['user']['coins'] - before
        assert gained == expected_coins, (gained, expected_coins)

    # ---- Đúng hay Sai ----
    open_game('truefalse', shot_modal=True)
    for i in range(6):
        w = pg.get_by_test_id('tf-word').inner_text()
        m = pg.get_by_test_id('tf-meaning').inner_text()
        truth = WORDS[w] == m
        answer_right = i != 2
        pg.get_by_test_id('tf-true' if truth == answer_right else 'tf-false').click()
        after_answer(answer_right, '1-truefalse.png' if i == 0 else None)
    save(5 * 200)

    # ---- Nghe và chọn ----
    open_game('listenpick')
    for i in range(6):
        pg.wait_for_function('window.__spoken.length > 0')
        pg.get_by_test_id('lp-opt' if i == 0 else 'lp-right').first.click()
        after_answer(i != 0, '2-listenpick.png' if i == 1 else None)
    save(5 * 200)

    # ---- Bắn bóng bay (câu đầu để bóng đúng bay mất) ----
    open_game('balloon')
    expect(pg.get_by_test_id('bl-right')).to_be_attached()
    pg.wait_for_timeout(2500)
    pg.screenshot(path=str(OUT / '3-balloon.png'))
    expect(pg.get_by_test_id('kid-wrong')).to_be_visible(timeout=16000)
    expect(pg.get_by_text('quả bóng đúng đã bay mất')).to_be_visible()
    pg.get_by_test_id('kid-next').click()
    for i in range(5):
        pg.get_by_test_id('bl-right').evaluate('(el) => el.click()')
        after_answer(True)
    save(5 * 200)

    # ---- Lật thẻ trí nhớ: 1 lần lật nhầm (cat với dog) ----
    open_game('memory')
    expect(pg.get_by_test_id('mem-grid')).to_be_visible()
    pg.get_by_test_id(f"mem-word-{IDS['cat']}").click()
    pg.get_by_test_id(f"mem-meaning-{IDS['dog']}").click()
    pg.screenshot(path=str(OUT / '4-memory-miss.png'))
    expect(pg.get_by_test_id(f"mem-word-{IDS['cat']}")).to_have_attribute('data-open', '0', timeout=3000)
    for w, vid in IDS.items():
        pg.get_by_test_id(f'mem-word-{vid}').click()
        pg.get_by_test_id(f'mem-meaning-{vid}').click()
        expect(pg.get_by_test_id('mem-last')).to_contain_text(w)
        pg.wait_for_timeout(600)
    save(4 * 200)

    # ---- Xếp chữ cái: câu đầu xếp sai, các câu sau dùng gợi ý 1 lần rồi xếp đúng ----
    open_game('spell')
    for i in range(6):
        word = BY_MEANING[pg.get_by_test_id('sp-meaning').inner_text()]
        letters = [ch for ch in word if ch != ' ']
        if i == 0:
            seq = list(reversed(letters)) if letters != list(reversed(letters)) else letters[1:] + letters[:1]
            for ch in seq:
                pg.locator(f'[data-testid="sp-tile-{ch}"][data-used="0"]').first.click()
            after_answer(seq == letters)
            continue
        pg.get_by_role('button', name=re.compile('Gợi ý')).click()
        for ch in letters[1:]:
            pg.locator(f'[data-testid="sp-tile-{ch}"][data-used="0"]').first.click()
        if i == 1:
            pg.wait_for_timeout(200)
            pg.screenshot(path=str(OUT / '5-spell.png'))
        after_answer(True)
    save(5 * 200)

    # mobile: modal + trò chơi không tràn ngang
    m = br.new_context(viewport={'width': 390, 'height': 844})
    m.add_cookies([{'name': c.name, 'value': c.value, 'domain': 'localhost', 'path': '/'} for c in u.jar])
    mp = m.new_page()
    for key in ('memory', 'spell', 'balloon'):
        mp.goto(f'{BASE}/practice')
        mp.get_by_role('combobox', name='Bộ lọc').select_option('all')
        mp.get_by_test_id('mode-special').click()
        mp.get_by_test_id(f'special-{key}').click()
        expect(mp.get_by_test_id('game')).to_be_visible()
        mp.wait_for_timeout(800)
        mp.screenshot(path=str(OUT / f'6-mobile-{key}.png'))
        assert mp.evaluate('document.documentElement.scrollWidth') <= 392
    br.close()

print('errors:', errors)
assert not errors
print('KIDS E2E OK')
