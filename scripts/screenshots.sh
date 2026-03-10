#!/usr/bin/env bash
set -euo pipefail

# Ensure Java + Maestro are on PATH
export PATH="/opt/homebrew/opt/openjdk/bin:$HOME/.maestro/bin:$PATH"

# ─── Configuration ───────────────────────────────────────────────────────────
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FLOWS_DIR="$SCRIPT_DIR/screenshots"
OUTPUT_DIR="$SCRIPT_DIR/../screenshots"
APP_PATH="${APP_PATH:-}"  # path to .app file; set externally or install manually

# Device names matching App Store screenshot slots
DEVICE_67="iPhone 16 Pro Max"   # 6.7" slot
DEVICE_65="iPhone 16 Plus"      # 6.5" slot

# Flows to run automatically (flow 08 is semi-manual)
AUTO_FLOWS=(
  01_main_screen
  02_gameplay_4tile
  03_gameplay_9tile
  04_create_game
  05_add_image_voice_cue
  06_start_trial_modal
  07_language_modal
)

# ─── Helpers ─────────────────────────────────────────────────────────────────
info()  { echo "==> $*"; }
error() { echo "ERROR: $*" >&2; exit 1; }

boot_simulator() {
  local name="$1"
  local udid
  udid=$(xcrun simctl list devices available -j \
    | python3 -c "
import json, sys
data = json.load(sys.stdin)
for runtime, devs in data['devices'].items():
    for d in devs:
        if d['name'] == '$name' and d['isAvailable']:
            print(d['udid']); sys.exit()
" 2>/dev/null) || true

  if [ -z "$udid" ]; then
    error "Simulator '$name' not found. Open Xcode > Window > Devices & Simulators to install it."
  fi

  local state
  state=$(xcrun simctl list devices -j | python3 -c "
import json, sys
data = json.load(sys.stdin)
for runtime, devs in data['devices'].items():
    for d in devs:
        if d['udid'] == '$udid':
            print(d['state']); sys.exit()
")

  if [ "$state" != "Booted" ]; then
    info "Booting $name ($udid)..."
    xcrun simctl boot "$udid"
    sleep 5
  else
    info "$name already booted."
  fi

  # Install app if APP_PATH is set
  if [ -n "$APP_PATH" ]; then
    info "Installing app on $name..."
    xcrun simctl install "$udid" "$APP_PATH"
  fi

  echo "$udid"
}

run_flows_on_device() {
  local device_name="$1"
  local udid="$2"
  local subfolder="$3"
  local out_dir="$OUTPUT_DIR/$subfolder"
  mkdir -p "$out_dir"

  info "Running flows on $device_name ($udid)..."

  for flow in "${AUTO_FLOWS[@]}"; do
    info "  Flow: $flow"
    maestro --device "$udid" test "$FLOWS_DIR/${flow}.yaml" || {
      echo "  WARNING: $flow failed on $device_name, skipping."
      continue
    }

    # Maestro saves screenshots to ~/.maestro/screenshots/ by default
    local src="$HOME/.maestro/screenshots/${flow}.png"
    if [ -f "$src" ]; then
      cp "$src" "$out_dir/${flow}.png"
      info "  Saved: $out_dir/${flow}.png"
    else
      echo "  WARNING: Screenshot not found at $src"
    fi
  done
}

# ─── Main ────────────────────────────────────────────────────────────────────
command -v maestro >/dev/null 2>&1 || error "Maestro not installed. Run: brew tap mobile-dev-inc/tap && brew install mobile-dev-inc/tap/maestro"

info "Booting simulators..."
UDID_67=$(boot_simulator "$DEVICE_67")
UDID_65=$(boot_simulator "$DEVICE_65")

info ""
info "Running screenshot flows on 6.7\" device..."
run_flows_on_device "$DEVICE_67" "$UDID_67" "6.7-inch"

info ""
info "Running screenshot flows on 6.5\" device..."
run_flows_on_device "$DEVICE_65" "$UDID_65" "6.5-inch"

info ""
info "Done! Screenshots saved to: $OUTPUT_DIR/"
info ""
info "── Manual step for flow 08 ──"
info "1. Open the simulator and manually create a custom game."
info "2. Then run:"
info "   maestro --device $UDID_67 test $FLOWS_DIR/08_main_with_custom_ball.yaml"
info "   maestro --device $UDID_65 test $FLOWS_DIR/08_main_with_custom_ball.yaml"
info "3. Copy the screenshots from ~/.maestro/screenshots/ to $OUTPUT_DIR/"
