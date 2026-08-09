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
            color: '#EC4899',
            letterSpacing: '2px',
            marginBottom: '8px',
        }}>CORE FEATURE · 04</Text>
        <Text style={{
            fontSize: '36px',
            fontWeight: 'bold',
            color: '#1F2937',
        }}>AI 语音对话：按住说话，小公主就会回应</Text>
    </Box>
    <Box style={{
        height: '540px',
        borderRadius: '32px',
        overflow: 'hidden',
        position: 'relative',
        background: 'linear-gradient(135deg, #EC4899 0%, #8B5CF6 100%)',
    }}>
        <Box style={{
            position: 'absolute',
            top: '0',
            right: '0',
            width: '50%',
            height: '100%',
            justifyContent: 'center',
            alignItems: 'center',
            opacity: 0.25,
        }}>
            <svg width="420" height="420" viewBox="0 0 420 420">
                <circle cx="210" cy="210" r="200" fill="none" stroke="#FFFFFF" strokeWidth="2" />
                <circle cx="210" cy="210" r="160" fill="none" stroke="#FFFFFF" strokeWidth="2" />
                <circle cx="210" cy="210" r="120" fill="none" stroke="#FFFFFF" strokeWidth="2" />
                <circle cx="210" cy="210" r="80" fill="none" stroke="#FFFFFF" strokeWidth="2" />
            </svg>
        </Box>
        <Box style={{
            position: 'relative',
            zIndex: 2,
            width: '1140px',
            height: '540px',
            flexDirection: 'row',
        }}>
            <Box style={{
                width: '570px',
                height: '540px',
                padding: '50px',
                flexDirection: 'column',
                justifyContent: 'center',
            }}>
                <Text style={{
                    fontSize: '52px',
                    fontWeight: 'bold',
                    color: '#FFFFFF',
                    lineHeight: 1.15,
                    marginBottom: '24px',
                    textShadow: '0 4px 16px rgba(0,0,0,0.2)',
                }}>会听 · 会想 · 会说</Text>
                <Text style={{
                    fontSize: '22px',
                    color: '#FFFFFF',
                    opacity: 0.95,
                    lineHeight: 1.6,
                    marginBottom: '32px',
                }}>按住右下角话筒说话，当前场景的小公主会立即用专属童声回答；开启「自由聊」还能免手持连续对话。</Text>
                <Box style={{ flexDirection: 'column', gap: '16px' }}>
                    <Box style={{ flexDirection: 'row', gap: '14px', alignItems: 'center' }}>
                        <Box style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#F59E0B' }} />
                        <Text style={{ fontSize: '20px', color: '#FFFFFF' }}>语音识别：Paraformer 实时转文字</Text>
                    </Box>
                    <Box style={{ flexDirection: 'row', gap: '14px', alignItems: 'center' }}>
                        <Box style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#F59E0B' }} />
                        <Text style={{ fontSize: '20px', color: '#FFFFFF' }}>大模型：qwen-plus 按角色人设多轮回复</Text>
                    </Box>
                    <Box style={{ flexDirection: 'row', gap: '14px', alignItems: 'center' }}>
                        <Box style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#F59E0B' }} />
                        <Text style={{ fontSize: '20px', color: '#FFFFFF' }}>语音合成：CosyVoice 输出专属童声</Text>
                    </Box>
                </Box>
            </Box>
            <Box style={{
                width: '570px',
                height: '540px',
                justifyContent: 'center',
                alignItems: 'center',
            }}>
                <svg width="380" height="380" viewBox="0 0 380 380">
                    <defs>
                        <linearGradient id="micGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#FFFFFF" />
                            <stop offset="100%" stopColor="#FCE7F3" />
                        </linearGradient>
                    </defs>
                    <g transform="translate(190, 190)">
                        <path d="M-45 -30 Q-45 -75 0 -75 Q45 -75 45 -30 L45 20 Q45 65 0 65 Q-45 65 -45 20 Z" fill="url(#micGrad)" />
                        <rect x="-12" y="65" width="24" height="45" rx="6" fill="url(#micGrad)" />
                        <path d="M-70 45 Q-70 110 0 110 Q70 110 70 45" fill="none" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" />
                        <line x1="0" y1="110" x2="0" y2="145" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" />
                        <line x1="-25" y1="145" x2="25" y2="145" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" />
                        <circle cx="-110" cy="-40" r="10" fill="#F59E0B" />
                        <circle cx="120" cy="-60" r="8" fill="#F59E0B" />
                        <circle cx="100" cy="90" r="12" fill="#F59E0B" />
                        <circle cx="-120" cy="70" r="8" fill="#F59E0B" />
                    </g>
                </svg>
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
        <Text style={{ fontSize: '14px', color: '#6B7280' }}>07 / 10</Text>
    </Box>
</Slide>
