# Nano-vLLM 学习手册 · 构建与原子发布指南

## 本地开发与构建

```bash
cd /Users/guchuan/DevCodes/nanovllm-site/learning-site
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
npm ci
npm run build
npx vite preview --host 127.0.0.1 --port 4184 --strictPort
```

产物输出至 `learning-site/dist/`（Vite `base: '/nanovllm/'`）。`src/content.json` 与 `public/source/` 为构建期自动生成文件，已在仓库 `.gitignore` 中忽略。

## 生产发布路径（`ymq`）

- 线上 URL：https://carljings.top/nanovllm/
- 发布目录：`/var/www/nanovllm/releases/<YYYYMMDD-HHMM-vX.Y>`
- 原子软链：`/var/www/nanovllm/current -> /var/www/nanovllm/releases/<tag>`
- Nginx 配置：`/etc/nginx/conf.d/ymq-carljings.top.conf`（`location = /nanovllm` 301 重定向至 `/nanovllm/`，`location /nanovllm/` 指向 `alias /var/www/nanovllm/current/;` 并附带严格 CSP 响应头）

## 打包注意事项（macOS）

打包 tarball 必须禁用 AppleDouble `._*` 与扩展属性：

```bash
COPYFILE_DISABLE=1 tar --no-xattrs --exclude='._*' -czf /tmp/nanovllm-dist.tgz -C dist .
```

上传解压后需在远端逐文件 `sha256sum -c` 校验并断言 `._*` 文件数为 0，再通过 `ln -sfn` 原子切换 `/var/www/nanovllm/current`。

## 一键回滚

```bash
ssh ymq "ln -sfn /var/www/nanovllm/releases/<PREV_RELEASE> /var/www/nanovllm/current && ls -l /var/www/nanovllm/current"
```
