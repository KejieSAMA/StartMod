#!/bin/bash

echo ""
echo "========================================"
echo "    Mod Analyzer Optimizer"
echo "    模组分析优化器启动脚本"
echo "========================================"
echo ""

echo "[INFO] Checking dependencies..."
echo "[信息] 检查依赖..."
if [ ! -d "node_modules" ]; then
    echo "[INFO] Installing dependencies..."
    echo "[信息] 正在安装依赖..."
    npm install
    if [ $? -ne 0 ]; then
        echo "[ERROR] Failed to install dependencies"
        echo "[错误] 依赖安装失败，请检查网络连接"
        exit 1
    fi
else
    echo "[OK] Dependencies already installed"
    echo "[完成] 依赖已安装"
fi

echo ""
echo "[INFO] Starting server..."
echo "[信息] 启动服务器..."
echo "[INFO] Access URL: http://localhost:3001"
echo "[信息] 访问地址: http://localhost:3001"
echo "[INFO] Press Ctrl+C to stop server"
echo "[信息] 按 Ctrl+C 停止服务器"
echo ""

npm start
