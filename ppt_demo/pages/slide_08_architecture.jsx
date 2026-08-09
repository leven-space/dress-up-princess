<Slide style={{
    width: '1280px',
    height: '720px',
    flexDirection: 'column',
    padding: '20px 70px',
    background: '#FFFFFF',
}}>
    <Box style={{
        height: '120px',
        flexDirection: 'column',
        justifyContent: 'center',
    }}>
        <Text style={{
            fontSize: '14px',
            fontWeight: 600,
            color: '#8B5CF6',
            letterSpacing: '2px',
            marginBottom: '8px',
        }}>ARCHITECTURE</Text>
        <Text style={{
            fontSize: '36px',
            fontWeight: 'bold',
            color: '#1F2937',
        }}>端到端语音对话的技术链路</Text>
    </Box>
    <Box style={{
        height: '540px',
        flexDirection: 'row',
        gap: '30px',
    }}>
        <Box style={{
            width: '365px',
            height: '540px',
            borderRadius: '24px',
            padding: '40px',
            background: 'linear-gradient(180deg, #8B5CF6 0%, #EC4899 100%)',
            flexDirection: 'column',
            justifyContent: 'center',
        }}>
            <Text style={{
                fontSize: '40px',
                fontWeight: 'bold',
                color: '#FFFFFF',
                lineHeight: 1.25,
                marginBottom: '24px',
            }}>前后端一体<br />云端 AI 赋能</Text>
            <Text style={{
                fontSize: '20px',
                color: '#FFFFFF',
                opacity: 0.95,
                lineHeight: 1.6,
            }}>前端负责交互与录音，后端负责会话管理与模型编排，阿里云百炼 DashScope 提供 ASR、LLM、TTS 全链路能力。</Text>
        </Box>
        <Box style={{
            flex: 1,
            height: '540px',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: '28px',
        }}>
            <Box style={{
                borderRadius: '24px',
                padding: '32px',
                background: '#F9FAFB',
                justifyContent: 'center',
                alignItems: 'center',
            }}>
                <svg width="720" height="220" viewBox="0 0 720 220">
                    <rect x="30" y="70" width="160" height="80" rx="12" fill="#EC4899" />
                    <text x="110" y="108" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="bold">前端</text>
                    <text x="110" y="132" textAnchor="middle" fill="#FFFFFF" fontSize="13">Vite + React + TS</text>

                    <polygon points="210,100 240,110 210,120" fill="#D1D5DB" />
                    <line x1="190" y1="110" x2="210" y2="110" stroke="#D1D5DB" strokeWidth="4" />

                    <rect x="250" y="60" width="180" height="100" rx="12" fill="#8B5CF6" />
                    <text x="340" y="100" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="bold">后端</text>
                    <text x="340" y="124" textAnchor="middle" fill="#FFFFFF" fontSize="13">FastAPI + AgentScope</text>
                    <text x="340" y="144" textAnchor="middle" fill="#FFFFFF" fontSize="13">session:character 记忆</text>

                    <polygon points="460,100 490,110 460,120" fill="#D1D5DB" />
                    <line x1="430" y1="110" x2="460" y2="110" stroke="#D1D5DB" strokeWidth="4" />

                    <rect x="510" y="20" width="180" height="180" rx="16" fill="#F3F4F6" stroke="#E5E7EB" strokeWidth="2" />
                    <text x="600" y="48" textAnchor="middle" fill="#1F2937" fontSize="16" fontWeight="bold">DashScope</text>

                    <rect x="530" y="60" width="140" height="36" rx="8" fill="#FFFFFF" stroke="#EC4899" strokeWidth="2" />
                    <text x="600" y="84" textAnchor="middle" fill="#1F2937" fontSize="13">Paraformer ASR</text>

                    <rect x="530" y="104" width="140" height="36" rx="8" fill="#FFFFFF" stroke="#8B5CF6" strokeWidth="2" />
                    <text x="600" y="128" textAnchor="middle" fill="#1F2937" fontSize="13">qwen-plus LLM</text>

                    <rect x="530" y="148" width="140" height="36" rx="8" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="2" />
                    <text x="600" y="172" textAnchor="middle" fill="#1F2937" fontSize="13">CosyVoice TTS</text>
                </svg>
            </Box>
            <Box style={{
                flexDirection: 'row',
                gap: '20px',
            }}>
                <Box style={{
                    flex: 1,
                    borderRadius: '16px',
                    padding: '22px',
                    background: 'rgba(236,72,153,0.08)',
                    flexDirection: 'column',
                    gap: '8px',
                }}>
                    <Text style={{ fontSize: '20px', fontWeight: 'bold', color: '#1F2937' }}>同源托管</Text>
                    <Text style={{ fontSize: '17px', color: '#4B5563', lineHeight: 1.45 }}>前端静态资源由 FastAPI 同源托管，避免跨域与麦克风权限问题。</Text>
                </Box>
                <Box style={{
                    flex: 1,
                    borderRadius: '16px',
                    padding: '22px',
                    background: 'rgba(139,92,246,0.10)',
                    flexDirection: 'column',
                    gap: '8px',
                }}>
                    <Text style={{ fontSize: '20px', fontWeight: 'bold', color: '#1F2937' }}>角色隔离</Text>
                    <Text style={{ fontSize: '17px', color: '#4B5563', lineHeight: 1.45 }}>按 `session:character` 维护独立多轮记忆，确保每个角色人设不串台。</Text>
                </Box>
                <Box style={{
                    flex: 1,
                    borderRadius: '16px',
                    padding: '22px',
                    background: 'rgba(245,158,11,0.10)',
                    flexDirection: 'column',
                    gap: '8px',
                }}>
                    <Text style={{ fontSize: '20px', fontWeight: 'bold', color: '#1F2937' }}>句子级流式</Text>
                    <Text style={{ fontSize: '17px', color: '#4B5563', lineHeight: 1.45 }}>TTS 按句合成并流式播放，降低首音延迟，体验更自然。</Text>
                </Box>
            </Box>
        </Box>
    </Box>
    <Box style={{
        height: '40px',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    }}>
        <Text style={{ fontSize: '14px', color: '#6B7280' }}>小公主换装屋 · AI Coding 大赛作品</Text>
        <Text style={{ fontSize: '14px', color: '#6B7280' }}>08 / 10</Text>
    </Box>
</Slide>
