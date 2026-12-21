# Serves pages/. ?wait=<ms> on a page makes it slow. /report/... is how pages
# tell the driver what happened: it only has to end up in the log.
import sys
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse


class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.startswith('/report/'):
            self.send_response(204)
            self.end_headers()
            return
        wait = parse_qs(urlparse(self.path).query).get('wait', ['0'])[0]
        time.sleep(int(wait) / 1000)
        super().do_GET()


ThreadingHTTPServer(('', 8000), partial(Handler, directory=sys.argv[1])).serve_forever()
