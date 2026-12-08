import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


ROOT = Path(__file__).resolve().parent.parent
DASHBOARD = "/Milestone-4_dashboard_Q5-Q8_Dheeraj/"


class DashboardHandler(SimpleHTTPRequestHandler):
    def send_head(self):
        if urlsplit(self.path).path == "/":
            self.send_response(302)
            self.send_header("Location", DASHBOARD)
            self.end_headers()
            return None
        return super().send_head()


def main():
    parser = argparse.ArgumentParser(description="Serve the Q5-Q8 dashboard locally.")
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()
    handler = partial(DashboardHandler, directory=str(ROOT))
    with ThreadingHTTPServer(("127.0.0.1", args.port), handler) as server:
        print(f"Dashboard: http://127.0.0.1:{server.server_port}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\nServer stopped.")


if __name__ == "__main__":
    main()
