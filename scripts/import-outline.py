import base64
import getpass
import json
import os
from pathlib import Path
from urllib.parse import urlsplit, unquote, parse_qs

def decode64(value):
    return base64.urlsafe_b64decode(
        value + "=" * (-len(value) % 4)
    ).decode("utf-8")

key = getpass.getpass("Вставь ключ Outline (ss://): ").strip()

if not key.startswith("ss://"):
    raise SystemExit("Ошибка: нужен ключ ss://")

raw = key[5:].split("#", 1)[0]
body, _, query = raw.partition("?")
params = parse_qs(query)

if set(params) - {"outline"}:
    raise SystemExit("Ключ содержит дополнительные параметры. Нужна проверка совместимости.")

if "@" not in body:
    body = decode64(unquote(body))

parsed = urlsplit("ss://" + body)

if parsed.password is None:
    credentials = decode64(unquote(parsed.username or ""))
else:
    credentials = (
        unquote(parsed.username or "")
        + ":" + unquote(parsed.password)
    )

method, password = credentials.split(":", 1)

if not parsed.hostname or not parsed.port or not password:
    raise SystemExit("Ошибка: неполный ключ Outline")

config = {
    "log": {
        "level": "info",
        "timestamp": True
    },
    "inbounds": [
        {
            "type": "http",
            "tag": "codex-in",
            "listen": "0.0.0.0",
            "listen_port": 1081
        }
    ],
    "outbounds": [
        {
            "type": "shadowsocks",
            "tag": "outline",
            "server": parsed.hostname,
            "server_port": parsed.port,
            "method": method,
            "password": password
        }
    ],
    "route": {
        "rules": [
            {
                "domain_suffix": [
                    "openai.com",
                    "chatgpt.com"
                ],
                "action": "route",
                "outbound": "outline"
            },
            {
                "action": "reject"
            }
        ],
        "final": "outline"
    }
}

os.umask(0o077)
path = Path("sing-box/config.json")
path.write_text(json.dumps(config, indent=2) + "\n")
path.chmod(0o600)

print("Конфигурация успешно создана.")
print("Метод шифрования:", method)
print("Порт Shadowsocks:", parsed.port)
print("Файл:", path)
