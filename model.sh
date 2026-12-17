#!/bin/bash
set -eu
cd "$RUNNER_TEMP"
curl -fsSL --retry 2 -o bin.tar.gz https://github.com/ggml-org/llama.cpp/releases/download/b11200/llama-b11200-bin-ubuntu-x64.tar.gz
echo 'd6fbb47c57ce3495ca246b21010e1c46223f3f501b8465cd0b47139888b9f1fe  bin.tar.gz' | sha256sum -c -
mkdir -p runtime
tar xzf bin.tar.gz --strip-components=1 -C runtime
test -x runtime/llama-server
curl -fsSL --retry 2 --max-time 300 -o model.gguf https://huggingface.co/unsloth/gemma-4-E4B-it-GGUF/resolve/bfc15c382204943c3a8fff0c750b94ae2364d7a3/gemma-4-E4B-it-Q4_K_M.gguf
echo '85a896a047553e842f25297ee5b031d64ff30147d9c4af17b1e4b394cd1fab87  model.gguf' | sha256sum -c -
LD_LIBRARY_PATH="$PWD/runtime" runtime/llama-server --model model.gguf --threads 4 --ctx-size 8192 --parallel 1 --port 8107 --reasoning off >server.log 2>&1 &
pid=$!
for i in {1..90}; do
 if curl -sf http://localhost:8107/health; then exit 0; fi
 if ! kill -0 "$pid"; then break; fi
 sleep 1
done
tail -25 server.log; exit 1
