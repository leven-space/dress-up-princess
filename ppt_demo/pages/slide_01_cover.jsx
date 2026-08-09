<Slide style={{
    width: '1280px',
    height: '720px',
    position: 'relative',
    padding: 0,
    overflow: 'hidden',
}}>
    <Image
        src="resources/images/tmp_verify_scenes.png"
        style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '1280px',
            height: '720px',
            objectFit: 'cover',
            zIndex: 0,
        }}
    />
    <Box style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '1280px',
        height: '720px',
        background: 'linear-gradient(90deg, rgba(236,72,153,0.82) 0%, rgba(139,92,246,0.55) 45%, rgba(255,255,255,0) 100%)',
        zIndex: 1,
    }} />
    <Box style={{
        position: 'relative',
        zIndex: 2,
        width: '1280px',
        height: '720px',
        padding: '60px 70px',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'flex-start',
    }}>
        <Box style={{
            background: 'rgba(255,255,255,0.18)',
            borderRadius: '30px',
            padding: '10px 22px',
            marginBottom: '28px',
            backdropFilter: 'blur(4px)',
        }}>
            <Text style={{
                fontSize: '18px',
                fontWeight: 600,
                color: '#FFFFFF',
                letterSpacing: '1px',
            }}>AI CODING 大赛作品演示</Text>
        </Box>
        <Text style={{
            fontSize: '76px',
            fontWeight: 'bold',
            color: '#FFFFFF',
            lineHeight: 1.12,
            textShadow: '0 4px 20px rgba(0,0,0,0.25)',
            marginBottom: '18px',
        }}>小公主换装屋</Text>
        <Text style={{
            fontSize: '30px',
            fontWeight: 500,
            color: '#FFFFFF',
            lineHeight: 1.4,
            textShadow: '0 2px 10px rgba(0,0,0,0.2)',
            marginBottom: '40px',
        }}>AI 互动换装应用 · 让虚拟角色「活」起来</Text>
        <Box style={{
            flexDirection: 'row',
            gap: '16px',
            alignItems: 'center',
        }}>
            <Box style={{
                width: '12px',
                height: '12px',
                borderRadius: '50%',
                background: '#F59E0B',
            }} />
            <Text style={{
                fontSize: '20px',
                color: '#FFFFFF',
                opacity: 0.95,
            }}>面向 6 岁儿童的语音陪伴式换装体验</Text>
        </Box>
    </Box>
</Slide>
