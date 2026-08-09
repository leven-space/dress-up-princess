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
        }}>CORE FEATURE · 03</Text>
        <Text style={{
            fontSize: '36px',
            fontWeight: 'bold',
            color: '#1F2937',
        }}>AI 自定义添加：孩子也能创造专属衣橱与新朋友</Text>
    </Box>
    <Box style={{
        height: '540px',
        flexDirection: 'row',
        gap: '30px',
    }}>
        <Box style={{
            width: '480px',
            height: '540px',
            borderRadius: '24px',
            overflow: 'hidden',
        }}>
            <svg width="480" height="540" viewBox="0 0 480 540">
                <defs>
                    <linearGradient id="aiBg" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#EC4899" />
                        <stop offset="100%" stopColor="#8B5CF6" />
                    </linearGradient>
                    <radialGradient id="aiGlow" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.55" />
                        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                    </radialGradient>
                </defs>
                <rect x="0" y="0" width="480" height="540" rx="24" fill="url(#aiBg)" />
                <circle cx="240" cy="270" r="210" fill="url(#aiGlow)" />
                <g fill="#FCD34D">
                    <path d="M95 100 l5 12 12 5 -12 5 -5 12 -5 -12 -12 -5 12 -5 z" />
                    <path d="M398 135 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4 z" />
                    <path d="M392 380 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4 z" />
                    <circle cx="100" cy="345" r="7" />
                </g>
                <g transform="translate(240,260)">
                    <rect x="-26" y="-92" width="52" height="184" rx="26" fill="#FFFFFF" />
                    <rect x="-92" y="-26" width="184" height="52" rx="26" fill="#FFFFFF" />
                    <circle cx="0" cy="0" r="15" fill="#EC4899" />
                </g>
                <g transform="translate(118,260)">
                    <rect x="-48" y="-62" width="96" height="124" rx="18" fill="#FFFFFF" opacity="0.96" />
                    <path d="M0 -38 Q-27 -30 -33 14 L-19 20 L-13 4 L-7 54 L7 54 L13 4 L19 20 L33 14 Q27 -30 0 -38 Z" fill="#EC4899" />
                    <rect x="-15" y="-55" width="30" height="23" rx="8" fill="#EC4899" />
                </g>
                <g transform="translate(362,260)">
                    <rect x="-48" y="-62" width="96" height="124" rx="18" fill="#FFFFFF" opacity="0.96" />
                    <circle cx="0" cy="-16" r="21" fill="#FCD34D" />
                    <path d="M-27 46 Q0 9 27 46 Z" fill="#8B5CF6" />
                </g>
            </svg>
        </Box>
        <Box style={{
            flex: 1,
            height: '540px',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: '18px',
        }}>
            <Text style={{
                fontSize: '20px',
                color: '#4B5563',
                lineHeight: 1.5,
                marginBottom: '4px',
            }}>从预设 23 件到「无限」：用 AI 把孩子的想象，变成能穿的衣裳、能交朋友的新伙伴。</Text>
            <Box style={{ flexDirection: 'row', gap: '16px', alignItems: 'stretch' }}>
                <Box style={{ width: '60px', justifyContent: 'center', alignItems: 'center' }}>
                    <Box style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'rgba(139,92,246,0.12)', justifyContent: 'center', alignItems: 'center' }}>
                        <FAIcon name='pencil' style={{ fill: '#8B5CF6', width: '28px', height: '28px' }} />
                    </Box>
                </Box>
                <Box style={{ flex: 1, flexDirection: 'column', justifyContent: 'center' }}>
                    <Text style={{ fontSize: '21px', fontWeight: 'bold', color: '#1F2937' }}>分步点选，不打字</Text>
                    <Text style={{ fontSize: '16px', color: '#4B5563', lineHeight: 1.45 }}>选发型 / 肤色 / 风格，全程大按钮向导，6 岁孩子独立可玩。</Text>
                </Box>
            </Box>
            <Box style={{ flexDirection: 'row', gap: '16px', alignItems: 'stretch' }}>
                <Box style={{ width: '60px', justifyContent: 'center', alignItems: 'center' }}>
                    <Box style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'rgba(236,72,153,0.12)', justifyContent: 'center', alignItems: 'center' }}>
                        <FAIcon name='star' style={{ fill: '#EC4899', width: '28px', height: '28px' }} />
                    </Box>
                </Box>
                <Box style={{ flex: 1, flexDirection: 'column', justifyContent: 'center' }}>
                    <Text style={{ fontSize: '21px', fontWeight: 'bold', color: '#1F2937' }}>AI 图生图即时生成</Text>
                    <Text style={{ fontSize: '16px', color: '#4B5563', lineHeight: 1.45 }}>DashScope 出图后自动差分抠图，生成透明可穿戴服饰图层。</Text>
                </Box>
            </Box>
            <Box style={{ flexDirection: 'row', gap: '16px', alignItems: 'stretch' }}>
                <Box style={{ width: '60px', justifyContent: 'center', alignItems: 'center' }}>
                    <Box style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'rgba(245,158,11,0.12)', justifyContent: 'center', alignItems: 'center' }}>
                        <FAIcon name='plus' style={{ fill: '#F59E0B', width: '28px', height: '28px' }} />
                    </Box>
                </Box>
                <Box style={{ flex: 1, flexDirection: 'column', justifyContent: 'center' }}>
                    <Text style={{ fontSize: '21px', fontWeight: 'bold', color: '#1F2937' }}>一键收进衣柜 / 角色库</Text>
                    <Text style={{ fontSize: '16px', color: '#4B5563', lineHeight: 1.45 }}>立刻能穿、能切换、能对话；自定义人物与内置资源像素级对齐，换装不错位。</Text>
                </Box>
            </Box>
            <Box style={{
                borderRadius: '16px',
                padding: '18px 24px',
                background: '#F9FAFB',
                flexDirection: 'row',
                gap: '14px',
                alignItems: 'center',
            }}>
                <FAIcon name='info-circle' style={{ fill: '#6B7280', width: '22px', height: '22px' }} />
                <Text style={{ fontSize: '16px', color: '#4B5563', lineHeight: 1.45 }}>自定义服饰 + 自定义人物，UGC 图层与内置资产精准叠加，永远不串位。</Text>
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
        <Text style={{ fontSize: '14px', color: '#6B7280' }}>06 / 10</Text>
    </Box>
</Slide>
