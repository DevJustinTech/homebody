#!/usr/bin/env bash
# Fetch the open mocap donors used by clips.json.
#
#   tools/anim3d/fetch-donors.sh
#
# The files land in .cache/anim3d/donors and are gitignored. They are only
# timing/pose references: the bake writes WebP frames, never donor meshes.
set -euo pipefail
cd "$(dirname "$0")/../.."

DEST=.cache/anim3d/donors
mkdir -p "$DEST"

fetch() {
  local url=$1 file=$2 sha=$3
  if [ -f "$DEST/$file" ] && echo "$sha  $DEST/$file" | sha256sum -c --status; then
    echo "  $file already present"
    return
  fi
  echo "  fetching $file"
  # Hugging Face occasionally resets large files; retry and stay on HTTP/1.1.
  curl --fail --location --http1.1 --retry 8 --retry-all-errors \
    --output "$DEST/$file" "$url"
  echo "$sha  $DEST/$file" | sha256sum -c --status
}

# 100STYLE, CC BY 4.0. Retargeted onto the Quaternius UE mannequin by CodePawl.
fetch \
  'https://huggingface.co/datasets/codepawl/100style-glb/resolve/main/objects/March_FW/March_FW.glb' \
  'March_FW.glb' 'fbf1562b02652bc60c00c80750ced3835eca985d41cc8ceb971f6ea27ca55d22'
fetch \
  'https://huggingface.co/datasets/codepawl/100style-glb/resolve/main/objects/HighKnees_FW/HighKnees_FW.glb' \
  'HighKnees_FW.glb' '1537ae66616a1b917b5d32ba4a3fdea72cc9ea190a36faaea8f40c795a4980b2'
fetch \
  'https://huggingface.co/datasets/codepawl/100style-glb/resolve/main/objects/Lunge_FW/Lunge_FW.glb' \
  'Lunge_FW.glb' '377807f26da7257a23d233a604a253e4123c9191f567785910c51dea0453d778'

# CMU Graphics Lab Motion Capture Database, subject 13, trial 29.
fetch \
  'https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/data/013/13_29.bvh' \
  '13_29.bvh' 'bdfcb61b78f4cc0c03c88f275de1e109fe94581a124dae604f1113dbb66691b7'

echo "Donors ready in $DEST"
