#!/bin/sh
# Rebuilds ml/nsfw/tf.js: one file with tfjs-core, tfjs-layers, tfjs-backend-wasm, tfjs-converter 4.22.0 and jpeg-js 0.4.4 for the photo-mod edge function.
# (Supabase's server-side bundler fails on these npm packages, so the function imports this file from the site at deploy time.)
# Run from an empty folder: npm i esbuild@0.24 @tensorflow/tfjs-core@4.22.0 @tensorflow/tfjs-layers@4.22.0 @tensorflow/tfjs-backend-wasm@4.22.0 @tensorflow/tfjs-converter@4.22.0 jpeg-js@0.4.4
# then: sh <repo>/tools/functions/photo-mod/build.sh <repo>
R=${1:?repo path}
cp "$R/tools/functions/photo-mod/tf-entry.js" ./tf-entry.js
npx esbuild tf-entry.js --bundle --minify --format=esm --platform=node --target=es2022 \
  --external:fs --external:path --external:worker_threads --external:perf_hooks --external:os --external:crypto --external:util --external:node-fetch \
  --banner:js='import { createRequire as __cr } from "node:module"; const require = __cr("/tmp/tf.js"); const __dirname = "/tmp"; const __filename = "/tmp/tf.js";' \
  --outfile="$R/ml/nsfw/tf.js"
