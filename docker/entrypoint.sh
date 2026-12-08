#!/bin/sh
set -eu
umask 077
python3 -I /usr/local/lib/enable-subscriptions.py
# Harness rejects wildcard binds. Use this container's concrete private IP.
ip=$(hostname -i)
ip=${ip%% *}
exec node /usr/local/lib/launch-harness.mjs "$ip" "$@"
