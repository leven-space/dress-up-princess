# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :--- |
| `0.1.x` | ✅ |

## Reporting a Vulnerability

请勿在 Issue 或公开渠道披露安全漏洞。

请将漏洞详情通过以下任一方式私密提交：

- 在本仓库创建 **Private Security Advisory**（GitHub → Security → Report a vulnerability）；
- 或向项目维护者发送私信，说明漏洞的复现步骤、影响面与修复建议。

我们会在收到报告后尽快确认并跟进。若确认存在漏洞，将在修复后统一发布公告（含致谢），在此之前请保持私下沟通。

## 已知注意事项

本项目仅供学习与家庭 / 小规模体验场景使用：

- **DASHSCOPE_API_KEY** 若配置在 `.env` 或 Docker 环境变量中，请勿泄露给未授权人员；`DASHSCOPE_API_KEY` 属于敏感凭证，建议使用独立限额的账号。
- **8443 端口使用自签证书**，仅适合局域网家庭场景，请勿直接暴露到公网。
- 语音 / 在线生成会调用外部 AI 服务（阿里云百炼），请留意使用成本与内容合规；本项目已内置每日 AI 限额（默认 100 次/天）以控制成本。
