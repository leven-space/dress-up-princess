#!/bin/sh
# 容器入口：首次启动生成自签 HTTPS 证书（麦克风需要安全上下文），然后
# 同时监听 HTTP 8100 与 HTTPS 8443。证书持久化在 /app/certs 卷中。
#
# CERT_HOSTS: 逗号分隔的额外主机名/IP（默认自动包含 localhost/127.0.0.1），
#             部署时填 NAS 的局域网 IP，如 CERT_HOSTS=192.168.31.100
set -e

CERT_DIR="${CERT_DIR:-/app/certs}"
CERT_FILE="$CERT_DIR/server.crt"
KEY_FILE="$CERT_DIR/server.key"

mkdir -p "$CERT_DIR"

if [ ! -f "$CERT_FILE" ] || [ ! -f "$KEY_FILE" ]; then
    echo "[entrypoint] 生成自签 HTTPS 证书 -> $CERT_DIR"
    SAN="DNS:localhost,IP:127.0.0.1"
    if [ -n "$CERT_HOSTS" ]; then
        OLD_IFS="$IFS"; IFS=','
        for h in $CERT_HOSTS; do
            h=$(echo "$h" | tr -d ' ')
            [ -z "$h" ] && continue
            case "$h" in
                *[!0-9.]*) SAN="$SAN,DNS:$h" ;;   # 含非数字点 -> 域名
                *)         SAN="$SAN,IP:$h"  ;;   # 纯 IP
            esac
        done
        IFS="$OLD_IFS"
    fi
    echo "[entrypoint] SAN: $SAN"
    openssl req -x509 -nodes -newkey rsa:2048 -days 3650 \
        -keyout "$KEY_FILE" -out "$CERT_FILE" \
        -subj "/CN=dress-up-princess" \
        -addext "subjectAltName=$SAN" 2>/dev/null
else
    echo "[entrypoint] 复用已有证书 $CERT_FILE"
fi

# HTTP 8100（局域网 http 下可玩换装，语音不可用；也用于健康检查）
uvicorn main:app --host 0.0.0.0 --port 8100 &

# HTTPS 8443（麦克风语音需要，iPad/手机用 https://<NAS-IP>:8443 访问）
exec uvicorn main:app --host 0.0.0.0 --port 8443 \
    --ssl-certfile "$CERT_FILE" --ssl-keyfile "$KEY_FILE"
