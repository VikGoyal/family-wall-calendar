#!/usr/bin/env python3
"""Local development helper for the family calendar card.

Builds the bundle, serves the project over http://127.0.0.1 (ES modules don't
load from file://) and drives headless Chrome. Nothing here talks to Home Assistant.
Unit tests run under Node instead: `npm test`.

  tools/devtool.py shot OUT.png [QUERY] [WxH]  screenshot dev/index.html?QUERY (or a dev/ page path,
                                               e.g. dev/weather.html)
  tools/devtool.py serve                       serve until Ctrl-C (open /dev/index.html)

Set PRIVATE_DATA=/path/to/data.js to expose a script at /private/data.js
(use with QUERY "data=/private/data.js"). Keep real household data outside
this folder.
"""
import functools, http.server, os, subprocess, sys, tempfile, threading

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROME = os.environ.get('CHROME', 'google-chrome')


def serve():
    root = tempfile.mkdtemp(prefix='gfc-serve-')
    for name in ('src', 'dist', 'dev', 'fonts'):
        os.symlink(os.path.join(ROOT, name), os.path.join(root, name))
    if os.environ.get('PRIVATE_DATA'):
        os.mkdir(os.path.join(root, 'private'))
        os.symlink(os.path.abspath(os.environ['PRIVATE_DATA']), os.path.join(root, 'private', 'data.js'))

    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    handler = functools.partial(Quiet, directory=root)
    httpd = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f'http://127.0.0.1:{httpd.server_address[1]}'


def chrome(*args, size='1280,800'):
    base = [CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', f'--window-size={size}',
            '--virtual-time-budget=6000', '--run-all-compositor-stages-before-draw']
    return subprocess.run(base + list(args), capture_output=True, text=True, timeout=90)


def build():
    r = subprocess.run(['npm', 'run', '--silent', 'build'], cwd=ROOT, capture_output=True, text=True)
    if r.returncode:
        sys.exit('build failed:\n' + r.stdout + r.stderr)


def cmd_shot(out, query='', size='1280x800'):
    build()
    httpd, url = serve()
    page = query if query.startswith('dev/') else f'dev/index.html?{query}'
    r = chrome(f'--screenshot={os.path.abspath(out)}', f'{url}/{page}', size=size.replace('x', ','))
    httpd.shutdown()
    ok = os.path.exists(out)
    print(('saved ' + out) if ok else ('failed: ' + r.stderr[-1500:]))
    return 0 if ok else 1


def cmd_serve():
    build()
    httpd, url = serve()
    print(f'{url}/dev/index.html   (Ctrl-C to stop; re-run `npm run build` after edits)')
    try:
        threading.Event().wait()
    except KeyboardInterrupt:
        httpd.shutdown()
    return 0


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['shot'] and len(a) >= 2:
        sys.exit(cmd_shot(*a[1:4]))
    if a[:1] == ['serve']:
        sys.exit(cmd_serve())
    print(__doc__)
    sys.exit(2)
