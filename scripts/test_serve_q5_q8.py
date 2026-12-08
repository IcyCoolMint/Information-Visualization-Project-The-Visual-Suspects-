from functools import partial
from http.client import HTTPConnection
from http.server import ThreadingHTTPServer
from threading import Thread
import unittest

from scripts.serve_q5_q8 import DASHBOARD, ROOT, DashboardHandler


class DashboardServerTest(unittest.TestCase):
    def test_root_redirects_and_dashboard_assets_remain_accessible(self):
        handler = partial(DashboardHandler, directory=str(ROOT))
        with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
            thread = Thread(target=server.serve_forever)
            thread.start()
            try:
                conn = HTTPConnection("127.0.0.1", server.server_port, timeout=5)
                try:
                    for method in ("GET", "HEAD"):
                        conn.request(method, "/")
                        response = conn.getresponse()
                        self.assertEqual(response.status, 302)
                        self.assertEqual(response.getheader("Location"), DASHBOARD)
                        response.read()

                    for path in (DASHBOARD, "/data/processed/T0_airports.csv",
                                 DASHBOARD + "vendor/d3.min.js",
                                 DASHBOARD + "vendor/topojson-client.min.js",
                                 DASHBOARD + "vendor/states-10m.json"):
                        conn.request("GET", path)
                        response = conn.getresponse()
                        self.assertEqual(response.status, 200, path)
                        response.read()
                finally:
                    conn.close()
            finally:
                server.shutdown()
                thread.join()


if __name__ == "__main__":
    unittest.main()
