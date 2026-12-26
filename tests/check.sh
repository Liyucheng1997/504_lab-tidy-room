#!/bin/sh
# 语法检查全部源码（几百毫秒）
for f in $(find src tests -name '*.js'); do node --check "$f" 2>&1 | head -4 & done; wait
