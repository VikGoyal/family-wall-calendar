#!/usr/bin/env python3
"""Record the website's demo clips from the card's dev harness (made-up family).

  python3 tools/record/record.py [name ...]   record all demos (or just these) into docs/media/
  python3 tools/record/record.py --shots      also take the still screenshots

Serves the project over localhost with the demo family (dev/config.json and
demo-data.mjs), drives headless
Chrome over the DevTools protocol with real mouse/keyboard input, shows a soft
"finger" marker where it taps, and writes animated WebP (plus a poster PNG).
Needs: google-chrome, Python Pillow, and a built card (npm run build).
"""
import base64, functools, http.server, io, json, os, shutil, subprocess, sys, tempfile, threading, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
PROJECT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(PROJECT, 'docs', 'media')
from cdp_ws import WebSocket  # stdlib WebSocket client for Chrome's debug socket
from PIL import Image

PORT = 9344
BASE_Q = 'data=/demo/demo-data.mjs'

# In-page helpers: find elements through shadow roots, draw the finger marker.
HELPERS = r"""
window.__d = {
  all(root, out = []) {
    for (const el of root.querySelectorAll('*')) { out.push(el); if (el.shadowRoot) this.all(el.shadowRoot, out); }
    return out;
  },
  // "host >> inner": `inner` is searched inside host's shadow root (and deeper).
  find(sel, text, nth = 0) {
    const steps = sel.split(' >> ');
    let roots = [document];
    for (const step of steps.slice(0, -1)) {
      roots = roots.flatMap((r) => this.all(r).filter((el) => el.matches(step) && el.shadowRoot).map((el) => el.shadowRoot));
    }
    const last = steps[steps.length - 1];
    const hits = roots.flatMap((r) => this.all(r)).filter((el) => el.matches(last) && (!text || el.textContent.replace(/\s+/g, ' ').trim().includes(text))
      && el.getClientRects().length);
    const el = hits[nth];
    if (!el) return null;
    el.scrollIntoView({ block: 'nearest' });
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
  },
  finger() {
    let f = document.getElementById('__finger');
    if (!f) {
      f = document.createElement('div');
      f.id = '__finger';
      f.style.cssText = 'position:fixed;left:0;top:0;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;'
        + 'background:rgba(60,60,90,.28);border:2px solid rgba(255,255,255,.9);box-shadow:0 2px 8px rgba(0,0,0,.25);'
        + 'z-index:2147483647;pointer-events:none;opacity:0;transition:transform .5s cubic-bezier(.3,.7,.3,1),opacity .25s,width .15s,height .15s,margin .15s';
      document.body.appendChild(f);
    }
    return f;
  },
  move(x, y, ms = 500) {
    const f = this.finger();
    f.style.transitionDuration = `${ms}ms,.25s,.15s,.15s,.15s`;
    f.style.opacity = '1';
    f.style.transform = `translate(${x}px, ${y}px)`;
  },
  press(on) {
    const f = this.finger();
    f.style.background = on ? 'rgba(91,95,199,.45)' : 'rgba(60,60,90,.28)';
    f.style.width = f.style.height = on ? '26px' : '34px';
    f.style.margin = on ? '-13px 0 0 -13px' : '-17px 0 0 -17px';
  },
  hide() { this.finger().style.opacity = '0'; },
};
'ok'
"""


def serve():
    root = tempfile.mkdtemp(prefix='site-serve-')
    for name in ('src', 'dist', 'dev', 'fonts'):
        os.symlink(os.path.join(PROJECT, name), os.path.join(root, name))
    os.symlink(HERE, os.path.join(root, 'demo'))

    class Quiet(http.server.SimpleHTTPRequestHandler):
        extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.mjs': 'text/javascript', '.js': 'text/javascript'}

        def log_message(self, *a):
            pass
    httpd = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=root))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f'http://127.0.0.1:{httpd.server_address[1]}', root


class Browser:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.prof = tempfile.mkdtemp(prefix='site-chrome-')
        self.p = subprocess.Popen(['google-chrome', '--headless=new', '--disable-gpu', '--hide-scrollbars', f'--window-size={w},{h}',
                                   f'--remote-debugging-port={PORT}', f'--user-data-dir={self.prof}', '--force-device-scale-factor=1',
                                   'about:blank'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(60):
            try:
                tabs = json.load(urllib.request.urlopen(f'http://127.0.0.1:{PORT}/json'))
                break
            except Exception:
                time.sleep(0.2)
        page = [t for t in tabs if t['type'] == 'page'][0]
        self.ws = WebSocket(host='127.0.0.1', port=PORT, path=page['webSocketDebuggerUrl'].split(str(PORT), 1)[1])
        self.n = 0
        self.call('Page.enable')
        self.call('Emulation.setDeviceMetricsOverride', width=w, height=h, deviceScaleFactor=1, mobile=w < 600)
        if w < 600:
            self.call('Emulation.setTouchEmulationEnabled', enabled=True, maxTouchPoints=5)

    def call(self, method, **params):
        self.n += 1
        self.ws.send_json({'id': self.n, 'method': method, 'params': params})
        while True:
            m = self.ws.recv_json()
            if m.get('id') == self.n:
                if 'error' in m:
                    raise RuntimeError(f'{method}: {m["error"]}')
                return m.get('result', {})

    def js(self, expr):
        r = self.call('Runtime.evaluate', expression=expr, awaitPromise=True, returnByValue=True)
        if r.get('exceptionDetails'):
            raise RuntimeError(f'JS failed: {expr[:120]} -> {r["exceptionDetails"]}')
        return r.get('result', {}).get('value')

    def open(self, url, settle=2.5):
        self.call('Page.navigate', url=url)
        time.sleep(settle)
        self.js(HELPERS)

    def grab(self):
        r = self.call('Page.captureScreenshot', format='jpeg', quality=92)
        return Image.open(io.BytesIO(base64.b64decode(r['data']))).convert('RGB')

    def close(self):
        self.p.terminate()
        self.p.wait()
        shutil.rmtree(self.prof, ignore_errors=True)


class Recorder:
    """Runs a demo script, grabbing frames continuously."""

    def __init__(self, b, fps=12):
        self.b, self.frames, self.dt = b, [], 1 / fps
        self.pos = (b.w / 2, b.h * 0.75)

    def frame(self):
        t = time.time()
        img = self.b.grab()
        if self.frames:
            self.frames[-1][1] = t - self.frames[-1][2]
        self.frames.append([img, self.dt, t])
        rest = self.dt - (time.time() - t)
        if rest > 0:
            time.sleep(rest)

    def wait(self, s):
        end = time.time() + s
        while time.time() < end:
            self.frame()

    def where(self, sel, text=None, nth=0):
        for _ in range(30):
            p = self.b.js(f'__d.find({json.dumps(sel)}, {json.dumps(text)}, {nth})')
            if p:
                return p
            self.frame()
        raise RuntimeError(f'not found: {sel} {text!r}')

    def glide(self, x, y, ms=550):
        self.b.js(f'__d.move({x}, {y}, {ms})')
        self.b.call('Input.dispatchMouseEvent', type='mouseMoved', x=x, y=y)
        self.wait(ms / 1000 + 0.1)
        self.pos = (x, y)

    def tap(self, sel, text=None, nth=0, dx=0, dy=0, after=0.6):
        p = self.where(sel, text, nth)
        x, y = p['x'] + dx, p['y'] + dy
        self.glide(x, y)
        self.b.js('__d.press(true)')
        self.b.call('Input.dispatchMouseEvent', type='mousePressed', x=x, y=y, button='left', clickCount=1)
        self.frame()
        self.b.call('Input.dispatchMouseEvent', type='mouseReleased', x=x, y=y, button='left', clickCount=1)
        self.b.js('__d.press(false)')
        self.wait(after)

    def type(self, text, cps=11, after=0.4):
        for ch in text:
            self.b.call('Input.insertText', text=ch)
            self.frame()
            time.sleep(max(0, 1 / cps - self.dt))
        self.wait(after)

    def key(self, key, code=None, vk=None):
        self.b.call('Input.dispatchKeyEvent', type='keyDown', key=key, code=code or key, windowsVirtualKeyCode=vk or 0)
        self.b.call('Input.dispatchKeyEvent', type='keyUp', key=key, code=code or key, windowsVirtualKeyCode=vk or 0)

    def drag(self, sel, text, to_sel, to_text=None, steps=26):
        a = self.where(sel, text)
        b = self.where(to_sel, to_text)
        self.glide(a['x'], a['y'])
        self.b.js('__d.press(true)')
        self.b.call('Input.dispatchMouseEvent', type='mousePressed', x=a['x'], y=a['y'], button='left', buttons=1, clickCount=1)
        self.frame()
        for i in range(1, steps + 1):
            t = i / steps
            e = t * t * (3 - 2 * t)
            x, y = a['x'] + (b['x'] - a['x']) * e, a['y'] + (b['y'] - a['y']) * e
            self.b.js(f'__d.move({x}, {y}, 0)')
            self.b.call('Input.dispatchMouseEvent', type='mouseMoved', x=x, y=y, button='left', buttons=1)
            self.frame()
        self.wait(0.5)
        self.b.call('Input.dispatchMouseEvent', type='mouseReleased', x=b['x'], y=b['y'], button='left', buttons=0, clickCount=1)
        self.b.js('__d.press(false)')
        self.pos = (b['x'], b['y'])
        self.wait(0.3)

    def hide(self):
        self.b.js('__d.hide()')

    def save(self, name, width=1000, hold_last=1.6):
        frames = self.frames
        frames[-1][1] = hold_last
        imgs, durs = [], []
        for img, d, _ in frames:
            if img.width > width:
                img = img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)
            imgs.append(img)
            durs.append(max(40, round(d * 1000)))
        path = os.path.join(OUT, f'{name}.webp')
        imgs[0].save(path, save_all=True, append_images=imgs[1:], duration=durs, loop=0, quality=82, method=4)
        imgs[-1].save(os.path.join(OUT, f'{name}-poster.jpg'), quality=86)
        print(f'{name}: {len(imgs)} frames, {sum(durs) / 1000:.1f}s, {os.path.getsize(path) // 1024} KB')


# ------------------------------------------------------------------ demos
def demo_tour(r):
    r.wait(1.8)
    r.tap('.seg button', 'Week', after=1.6)
    r.tap('.person', 'Leo', after=1.4)
    r.tap('.person', 'Leo', after=0.8)
    r.tap('.seg button', 'Day', after=1.4)
    r.tap('.btn.icon[aria-label="Next"]', after=1.0)
    r.tap('.btn.icon[aria-label="Next"]', after=1.2)
    r.tap('.seg button', 'Month', after=1.2)
    r.tap('.pill', 'Parents', after=1.0)
    r.tap('.pill', 'Parents', after=0.8)
    r.tap('.period', after=0.8)
    r.tap('gfc-month-picker >> input', after=0.2)
    r.type('march', after=1.0)
    r.key('Enter', vk=13)
    r.wait(1.4)
    r.tap('.btn', 'Today', after=1.2)
    r.hide()
    r.wait(0.4)


def demo_quickadd(r):
    r.wait(1.0)
    r.tap('.btn.primary', 'Add event', after=0.6)
    r.type('Maya swim lesson Tue 4:30pm for 45 min', cps=13, after=1.2)
    r.tap('gfc-place-input >> input', after=0.3)
    r.type('museum of sci', cps=10, after=1.6)
    r.tap('.pi', 'Museum of Science', after=1.0)
    r.tap('.btn.primary', 'Add to calendar', after=0.4)
    r.hide()
    r.wait(2.6)


def demo_chores(r):
    r.wait(0.8)
    r.tap('.seg button', 'Chores', after=1.2)
    r.tap('.chore', 'Take out trash', after=1.0)
    r.tap('.chore', 'Laundry', after=1.0)
    r.drag('.chore', 'Grocery shopping', '.clist[data-li="2"] .cbody')
    r.wait(1.4)
    r.drag('.chore', 'Return library books', '.clist[data-li="1"] .cbody')
    r.hide()
    r.wait(2.0)


def demo_dinner(r):
    r.wait(0.6)
    r.tap('.seg button', 'Week', after=1.2)
    r.tap('.col.today + .col .meal.add', after=0.8)
    r.type('Butter chicken', cps=12, after=0.5)
    r.tap('.ing-add input', after=0.2)
    r.type('chicken, cream, tomatoes, basmati rice, milk,', cps=13, after=0.8)
    r.tap('.stores .chip', 'Indian Grocery', after=0.6)
    r.tap('.shopbtn', after=1.6)
    r.tap('.btn.primary', 'Plan it', after=0.4)
    r.hide()
    r.wait(2.4)


def demo_morning(r):
    r.wait(4.5)
    r.tap('.mo', dx=200, dy=180, after=0.4)
    r.hide()
    r.wait(1.8)


def demo_night(r):
    r.wait(3.5)
    r.tap('.night', dx=150, dy=120, after=0.4)
    r.hide()
    r.wait(1.8)


def demo_phone(r):
    r.wait(1.2)
    r.tap('.seg button', 'Day', after=1.4)
    r.tap('.seg button', 'Chores', after=1.6)
    r.hide()
    r.wait(0.6)


DEMOS = {
    # name: (script, query, size)
    'tour': (demo_tour, '', (1280, 800)),
    'quickadd': (demo_quickadd, '', (1280, 800)),
    'chores': (demo_chores, '', (1280, 800)),
    'dinner': (demo_dinner, '', (1280, 800)),
    'morning': (demo_morning, 'morning=1', (1280, 800)),
    'night': (demo_night, 'night=1&fully=1', (1280, 800)),
}

SHOTS = {
    # name: (query, size)
    'month': ('still=1', (1280, 800)),
    'week': ('view=week&still=1', (1280, 800)),
    'day': ('view=day&still=1', (1280, 800)),
    'chores-shot': ('view=chores&still=1', (1280, 800)),
    'morning-shot': ('morning=1&still=1', (1280, 800)),
    'night-shot': ('night=1&still=1', (1280, 800)),
    'add-shot': ('open=add&title=Leo%20dentist%20next%20Thu%209am%20at%20Smile%20Dental&still=1', (1280, 800)),
    'meal-shot': ('open=meal&still=1', (1280, 800)),
    'phone-month': ('still=1', (412, 892)),
    'phone-chores': ('view=chores&still=1', (412, 892)),
}


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    os.makedirs(OUT, exist_ok=True)
    subprocess.run(['npm', 'run', '--silent', 'build'], cwd=PROJECT, check=True, capture_output=True)
    httpd, url, root = serve()
    try:
        for name, (script, q, (w, h)) in DEMOS.items():
            if args and name not in args:
                continue
            b = Browser(w, h)
            try:
                b.open(f'{url}/dev/index.html?{BASE_Q}&{q}')
                r = Recorder(b)
                script(r)
                r.save(name)
            finally:
                b.close()
        if '--shots' in sys.argv:
            for name, (q, (w, h)) in SHOTS.items():
                if args and name not in args:
                    continue
                b = Browser(w, h)
                try:
                    b.open(f'{url}/dev/index.html?{BASE_Q}&{q}', settle=3)
                    b.js('__d.hide && document.getElementById("__finger") && __d.hide()')
                    r = b.call('Page.captureScreenshot', format='png')
                    img = Image.open(io.BytesIO(base64.b64decode(r['data'])))
                    img.save(os.path.join(OUT, f'{name}.png'), optimize=True)
                    print('shot', name)
                finally:
                    b.close()
    finally:
        httpd.shutdown()
        shutil.rmtree(root, ignore_errors=True)


if __name__ == '__main__':
    main()
