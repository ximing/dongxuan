---
name: deploy-and-migrate
description: "东玄生产发布（dx.aimo.plus）、GitHub Actions 流水线触发、数据库版本化迁移、legacy 快照回填与故障恢复流程。用户要发版、改部署脚本/Nginx、升级生产库或回滚时使用。"
---

<!-- progressive-disclosure: claude-skill-mirror of .agents/skills/deploy-and-migrate/SKILL.md -->
# 生产部署、迁移与恢复

背景与当前拓扑见 `docs/deployment.md` 与 `docs/implementation-local.md`。

## 1. 标准发布路径

- 常规业务变更合并推送 `main` 后，`.github/workflows/deploy.yml` 自动执行 `check`（隔离 PostgreSQL 18 上运行 `pnpm install --frozen-lockfile`、`pnpm test`、`pnpm typecheck`）→ `image`（构建 `linux/amd64` 推送 GHCR 不可变摘要）→ `deploy`（经入口机 `deploy/relay-ssh.sh` 中转到 app 机 `/root/apps/dongxuan` 执行 `deploy/deploy.sh`）→ `curl --fail --silent --show-error --retry 6 --retry-delay 5 --retry-all-errors --max-time 15 https://dx.aimo.plus/health`。
- 手动触发流水线：`gh workflow run deploy.yml`。
- 修改 `deploy/` 下的 Compose 或脚本后，先同步到 app 机 `/root/apps/dongxuan` 再触发发布。
- 严禁把本地 `.env`、Keycloak client secret、SSH 私钥或 `backups/` 提交仓库或放入 Docker 构建上下文。

## 2. 数据库迁移与回填检查单

`deploy/deploy.sh` 每次发布都会先拉取镜像、停止应用写入，再执行 `pg_dump --format=custom` 并用 `pg_restore --list` 校验归档，备份失败绝不开始迁移。手工升级既有数据库时同样必须遵守：

1. 安排维护窗口并停止全部旧实例，使用 `pg_dump -Fc -f backup-before-v2.dump <连接参数>` 备份，并在独立库演练恢复。
2. 配置目标库环境变量后运行 `pnpm --filter @dongxuan/server migrate`（依赖 `schema_migrations` 与 advisory lock，幂等；首次迁移保留旧列，不做破坏性清理）。
3. 运行 `pnpm --filter @dongxuan/server exec tsx src/v2/backfill.ts`（基于冻结的 `src/domain/ziwei/legacy.ts` 幂等回填基础快照）。
4. 核对返回的 `total / ready / failed`。`failed > 0` 时 CLI 非零退出且新服务拒绝开放 HTTP，必须保留维护窗口、按失败记录修复输入并重新回填，直到 `failed = 0`。

## 3. 入口 Nginx 与统一登录边界

- 入口配置见 `deploy/dx.aimo.plus.conf`（保留 6 MiB 请求体上限以覆盖富文本预览）；源站地址仅保留在入口机 `/root/apps/nginx/sites/aimo.plus/dx-origin.upstream`，不提交仓库。
- 修改 Nginx 配置前必须先 `docker exec openresty nginx -t` 通过后再 reload。
- 生产 OIDC 使用 `aimo-plus-prod` realm 的 `dongxuan` client（回调 `{WEB_ORIGIN}/api/auth/oidc/callback`，audience `dongxuan-api`，用户属性 `dongxuan_user_id`）；密钥及管理员凭据仅放服务器 `.env`，禁止修改 `super-agent-native` 与 Inwit 的 client。

## 4. 发布后核查与回滚

状态检查：

```bash
docker ps --filter name=dongxuan
docker logs --tail 100 dongxuan
curl -fsS https://dx.aimo.plus/health
```

恢复原则：
- 新版本启动失败时 `deploy.sh` 会停止应用并保留 `backups/before-<timestamp>.dump` 与 `image.env.previous`，不要带着未知迁移状态盲目启动旧镜像。
- 仅业务逻辑回退且数据库结构兼容时，才可重新部署 `image.env.previous` 中的不可变摘要。
- 涉及不可逆结构变更或写入新数据时，在维护窗口按已校验的完整备份恢复，不得删除 `backups/` 节省空间。
