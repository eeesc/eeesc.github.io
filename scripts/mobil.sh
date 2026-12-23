#!/bin/sh
# Spustí web i s koncepty tak, aby šel otevřít z mobilu na stejné síti.
cd "$(dirname "$0")/.." || exit 1
echo "Na tomhle Macu: http://localhost:1313"
for i in $(ifconfig -l); do
  ip=$(ipconfig getifaddr "$i" 2>/dev/null) || continue
  case $ip in 169.254.*) ;; *) echo "Na mobilu:       http://$ip:1313" ;; esac
done
# --noHTTPCache: prohlížeč si nepamatuje starou verzi stránek.
# Odkazy bez adresy počítače, takže web funguje na kterékoli z nich.
exec hugo server -D --disableFastRender --noHTTPCache --bind 0.0.0.0 --baseURL / --appendPort=false --port 1313
