"""Local server for the lab website (Mac/Linux, or Windows with Python).
Serves the site at http://localhost:8000 and lets admin.html save changes to the files in this folder.
Run:  python3 serve.py      Stop: Ctrl+C
"""
import http.server, os, re, shutil, sys, webbrowser
from urllib.parse import urlparse, parse_qs

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = next((int(a) for a in sys.argv[1:] if a.isdigit()), 8000)
ALLOWED = re.compile(r'^(content\.json|assets/uploads/[A-Za-z0-9._-]+)$')


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def _text(self, code, msg):
        body = msg.encode()
        self.send_response(code)
        self.send_header('Content-Type', 'text/plain; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if urlparse(self.path).path == '/__ping':
            return self._text(200, 'ok')
        return super().do_GET()

    def do_POST(self):
        u = urlparse(self.path)
        if u.path != '/__save' or self.headers.get('X-Lab-Admin') != '1':
            return self._text(403, 'Not allowed')
        rel = parse_qs(u.query).get('path', [''])[0]
        if not ALLOWED.match(rel):
            return self._text(400, 'That file name is not allowed')
        dest = os.path.join(ROOT, *rel.split('/'))
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        if rel == 'content.json' and os.path.exists(dest):
            shutil.copyfile(dest, dest + '.bak')
        data = self.rfile.read(int(self.headers.get('Content-Length', 0)))
        with open(dest, 'wb') as f:
            f.write(data)
        print('Saved', rel)
        self._text(200, 'saved')


if __name__ == '__main__':
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), Handler)
    print(f'Lab site:   http://localhost:{PORT}/\nAdmin page: http://localhost:{PORT}/admin.html\nCtrl+C to stop.')
    if '--no-browser' not in sys.argv:
        webbrowser.open(f'http://localhost:{PORT}/admin.html')
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
