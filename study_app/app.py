from __future__ import annotations

import csv
import json
import mimetypes
import os
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse


BASE_DIR = Path(__file__).resolve().parent
DATA_FILE = BASE_DIR / "data" / "progresso.json"
STATIC_DIR = BASE_DIR / "static"
TEMPLATES_DIR = BASE_DIR / "templates"


def load_data() -> dict:
    with DATA_FILE.open("r", encoding="utf-8") as file:
        return json.load(file)


def save_data(data: dict) -> None:
    DATA_FILE.write_text(
        json.dumps(data, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def find_topic(data: dict, topic_id: str) -> dict | None:
    for subject in data["subjects"]:
        for module in subject["modules"]:
            for topic in module["topics"]:
                if topic["id"] == topic_id:
                    return topic
    return None


def export_rows(data: dict) -> list[dict]:
    rows = []
    for subject in data["subjects"]:
        for module in subject["modules"]:
            for topic in module["topics"]:
                acertos = int(topic.get("acertos") or 0)
                erros = int(topic.get("erros") or 0)
                total = acertos + erros
                accuracy = round((acertos / total) * 100, 1) if total else 0
                rows.append(
                    {
                        "materia": subject["name"],
                        "modulo": module["name"],
                        "topico": topic["title"],
                        "estudo": topic.get("estudo", ""),
                        "revisao_1_dia": topic.get("revisao_1_dia", ""),
                        "revisao_7_dias": topic.get("revisao_7_dias", ""),
                        "acertos": acertos,
                        "erros": erros,
                        "taxa_acertos": accuracy,
                    }
                )
    return rows


class StudyHandler(SimpleHTTPRequestHandler):
    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/":
            self.send_file(TEMPLATES_DIR / "index.html", "text/html; charset=utf-8")
            return

        if path == "/api/data":
            self.send_json(load_data())
            return

        if path == "/api/export.json":
            self.send_download(DATA_FILE, "application/json; charset=utf-8")
            return

        if path == "/api/export.csv":
            self.send_csv(load_data())
            return

        if path.startswith("/static/"):
            requested = STATIC_DIR / path.removeprefix("/static/")
            if requested.exists() and requested.is_file():
                content_type = mimetypes.guess_type(str(requested))[0] or "application/octet-stream"
                self.send_file(requested, content_type)
                return

        self.send_error(HTTPStatus.NOT_FOUND, "Página não encontrada")

    def do_POST(self) -> None:
        parsed = urlparse(self.path)

        if parsed.path == "/api/topic":
            length = int(self.headers.get("Content-Length", "0"))
            payload = json.loads(self.rfile.read(length).decode("utf-8"))
            topic_id = payload.get("id")
            data = load_data()
            topic = find_topic(data, topic_id)
            if topic is None:
                self.send_error(HTTPStatus.NOT_FOUND, "Tópico não encontrado")
                return

            for field in ("estudo", "revisao_1_dia", "revisao_7_dias"):
                if field in payload:
                    topic[field] = str(payload[field]).strip()

            for field in ("acertos", "erros"):
                if field in payload:
                    try:
                        topic[field] = max(0, int(payload[field] or 0))
                    except ValueError:
                        topic[field] = 0

            save_data(data)
            self.send_json({"ok": True, "topic": topic})
            return

        if parsed.path == "/api/reset":
            query = parse_qs(parsed.query)
            confirm = query.get("confirm", [""])[0]
            if confirm != "sim":
                self.send_error(HTTPStatus.BAD_REQUEST, "Confirmação ausente")
                return
            data = load_data()
            for subject in data["subjects"]:
                for module in subject["modules"]:
                    for topic in module["topics"]:
                        topic["estudo"] = ""
                        topic["revisao_1_dia"] = ""
                        topic["revisao_7_dias"] = ""
                        topic["acertos"] = 0
                        topic["erros"] = 0
            save_data(data)
            self.send_json({"ok": True})
            return

        self.send_error(HTTPStatus.NOT_FOUND, "Rota não encontrada")

    def send_json(self, data: dict) -> None:
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def send_file(self, path: Path, content_type: str) -> None:
        body = path.read_bytes()
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def send_download(self, path: Path, content_type: str) -> None:
        body = path.read_bytes()
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Disposition", f'attachment; filename="{path.name}"')
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def send_csv(self, data: dict) -> None:
        rows = export_rows(data)
        fieldnames = [
            "materia",
            "modulo",
            "topico",
            "estudo",
            "revisao_1_dia",
            "revisao_7_dias",
            "acertos",
            "erros",
            "taxa_acertos",
        ]
        output = []
        output.append(",".join(fieldnames))
        for row in rows:
            output.append(",".join(csv_quote(row[field]) for field in fieldnames))
        body = "\n".join(output).encode("utf-8-sig")
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", "text/csv; charset=utf-8")
        self.send_header("Content-Disposition", 'attachment; filename="progresso_estudos.csv"')
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def csv_quote(value: object) -> str:
    from io import StringIO

    stream = StringIO()
    writer = csv.writer(stream)
    writer.writerow([value])
    return stream.getvalue().strip("\r\n")


def main() -> None:
    host = os.environ.get("HOST", "0.0.0.0")
    port = int(os.environ.get("PORT", "8501"))
    server = ThreadingHTTPServer((host, port), StudyHandler)
    local_url = f"http://127.0.0.1:{port}"
    print(f"App de estudos rodando em {local_url}")
    if host == "0.0.0.0":
        print("Na mesma rede, acesse pelo IP deste computador.")
    print("Pressione Ctrl+C para parar.")
    server.serve_forever()


if __name__ == "__main__":
    main()
