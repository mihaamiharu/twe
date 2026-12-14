#!/usr/bin/env bash
set -euo pipefail

export PATH="${HOME}/.bun/bin:${PATH}"
export XDG_RUNTIME_DIR="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}"
export DBUS_SESSION_BUS_ADDRESS="${DBUS_SESSION_BUS_ADDRESS:-unix:path=${XDG_RUNTIME_DIR}/bus}"

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CONFIG_DIR="${HOME}/.config/twe-labs"
DATA_DIR="${HOME}/.local/share/twe-labs"
STATE_DIR="${HOME}/.local/state/twe-labs"
SYSTEMD_USER_DIR="${HOME}/.config/systemd/user"
ENV_FILE="${CONFIG_DIR}/sut.env"

mkdir -p "$CONFIG_DIR" "$DATA_DIR" "$STATE_DIR" "$SYSTEMD_USER_DIR"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "[deploy] Membuat ${ENV_FILE} dengan JWT_SECRET acak..."
  JWT_SECRET_VAL="$(openssl rand -hex 32)"
  (
    umask 077
    cat > "$ENV_FILE" <<EOF
HOST=127.0.0.1
PORT=4000
DATABASE_PATH=${DATA_DIR}/sut.sqlite
SANDBOX_TTL_HOURS=24
JWT_SECRET=${JWT_SECRET_VAL}
EOF
  )
  unset JWT_SECRET_VAL
else
  echo "[deploy] Menggunakan ${ENV_FILE} yang sudah ada."
fi

chmod 600 "$ENV_FILE"

SUT_PORT="$(grep -E '^PORT=' "$ENV_FILE" | tail -n1 | cut -d'=' -f2- | tr -d '[:space:]' || true)"
SUT_PORT="${SUT_PORT:-4000}"

echo "[deploy] Memasang dependensi & membangun Web UI produksi..."
cd "$APP_DIR"
bun install --frozen-lockfile
bun run build:client

echo "[deploy] Memasang systemd user units ke ${SYSTEMD_USER_DIR}..."
sed "s|^WorkingDirectory=.*|WorkingDirectory=${APP_DIR}|" "$APP_DIR/deploy/twe-labs-sut.service" > "${SYSTEMD_USER_DIR}/twe-labs-sut.service"
cp "$APP_DIR/deploy/twe-labs-tunnel.service" "${SYSTEMD_USER_DIR}/twe-labs-tunnel.service"

systemctl --user daemon-reload
systemctl --user enable --now twe-labs-sut.service
systemctl --user restart twe-labs-sut.service

echo "[deploy] Menunggu healthcheck di http://127.0.0.1:${SUT_PORT}/health ..."
HEALTH_OK=0
for _ in $(seq 1 30); do
  if curl -fsS "http://127.0.0.1:${SUT_PORT}/health" >/dev/null 2>&1; then
    HEALTH_OK=1
    break
  fi
  sleep 0.5
done

if [[ "$HEALTH_OK" -ne 1 ]]; then
  echo "[deploy] Gagal: SUT tidak merespons healthcheck setelah 15 detik." >&2
  tail -n 30 "${STATE_DIR}/sut.log" >&2 || true
  exit 1
fi

echo "[deploy] Mereset & memverifikasi seed sandbox default..."
curl -fsS -X POST "http://127.0.0.1:${SUT_PORT}/testing/reset"
echo ""

systemctl --user --no-pager --full status twe-labs-sut.service
