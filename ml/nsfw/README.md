Files for the automatic profile photo check (Supabase edge function `tools/functions/photo-mod`), fetched by the function and checked against hashes pinned in `tools/functions/photo-mod/check.ts (which also pins the TF Hub MobileNet V2 ImageNet model used to spot a football helmet)`. Don't change them without updating those hashes.
- `model.json`, `group1-shard1of1`: NSFWJS MobileNetV2 model (MIT, github.com/infinitered/nsfwjs), from nsfwjs 4.3.0.
- `tfjs-backend-wasm*.wasm`: TensorFlow.js wasm backend 4.22.0 (Apache-2.0).
- `tf.js`: tfjs-core, tfjs-layers, tfjs-backend-wasm 4.22.0 (Apache-2.0) and jpeg-js 0.4.4 (BSD-3) in one file, built by `tools/functions/photo-mod/build.sh`.
