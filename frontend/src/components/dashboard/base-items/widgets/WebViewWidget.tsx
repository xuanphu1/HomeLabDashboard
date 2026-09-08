import React, { useState, useEffect } from 'react';
import { Box, Typography, Chip, Tooltip, IconButton } from '@mui/material';
import LanguageIcon from '@mui/icons-material/Language';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import ZoomInIcon from '@mui/icons-material/ZoomIn';
import ZoomOutIcon from '@mui/icons-material/ZoomOut';

type Props = {
    config?: {
        url?: string;
        title?: string;
        height?: number | string;
        scale?: number | string;
        allowInteractive?: boolean;
        showLabel?: boolean;
        [key: string]: any;
    };
    label?: string;
    editMode?: boolean;
};

export const WebViewWidget: React.FC<Props> = ({ config, label, editMode = false }) => {
    const rawUrl = config?.url || '';
    const title = config?.title || label || 'Web View';
    const height = config?.height || 320;
    const allowInteractive = config?.allowInteractive || false;

    // Configured initial scale (defaults to 0.5 = 50% for full desktop overview)
    const configuredScale = config?.scale !== undefined ? Number(config.scale) : 0.5;
    const [currentScale, setCurrentScale] = useState<number>(configuredScale);

    useEffect(() => {
        if (config?.scale !== undefined) {
            setCurrentScale(Number(config.scale));
        }
    }, [config?.scale]);

    // Normalize URL
    const targetUrl = rawUrl
        ? (rawUrl.startsWith('http://') || rawUrl.startsWith('https://') ? rawUrl : `http://${rawUrl}`)
        : '';

    // Extract display hostname
    let displayDomain = '';
    try {
        if (targetUrl) {
            const parsed = new URL(targetUrl);
            displayDomain = parsed.hostname + (parsed.port ? `:${parsed.port}` : '');
        }
    } catch {
        displayDomain = rawUrl;
    }

    const handleOpenWebsite = (e?: React.MouseEvent) => {
        if (e) {
            e.stopPropagation();
        }
        if (editMode) return;
        if (!targetUrl) return;
        window.open(targetUrl, '_blank', 'noopener,noreferrer');
    };

    const handleZoomIn = (e: React.MouseEvent) => {
        e.stopPropagation();
        setCurrentScale(prev => Math.min(1.2, Math.round((prev + 0.1) * 10) / 10));
    };

    const handleZoomOut = (e: React.MouseEvent) => {
        e.stopPropagation();
        setCurrentScale(prev => Math.max(0.3, Math.round((prev - 0.1) * 10) / 10));
    };

    // Width and height of iframe before scale transform
    const widthPercent = (100 / currentScale).toFixed(2);
    const heightPercent = (100 / currentScale).toFixed(2);

    return (
        <Box 
            sx={{ 
                display: 'flex', 
                flexDirection: 'column', 
                height: '100%', 
                width: '100%', 
                p: { xs: 1.5, sm: 2 }, 
                boxSizing: 'border-box' 
            }}
        >
            {/* Header: Title, Domain, Zoom Controls & Open Tab Button */}
            <Box 
                sx={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'space-between', 
                    mb: 1.5, 
                    pl: 0.5, 
                    pr: editMode ? 4.5 : 1 // Margin to prevent overlap with 3-dot EditMenu
                }}
            >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0, mr: 1 }}>
                    <LanguageIcon sx={{ color: '#00f0ff', fontSize: 22, flexShrink: 0 }} />
                    <Box sx={{ minWidth: 0 }}>
                        <Typography 
                            variant="subtitle1" 
                            sx={{ 
                                fontWeight: 700, 
                                color: '#ffffff', 
                                fontSize: '0.98rem',
                                lineHeight: 1.2
                            }}
                            noWrap
                        >
                            {title}
                        </Typography>
                        {displayDomain && (
                            <Typography 
                                variant="caption" 
                                sx={{ 
                                    color: 'rgba(255, 255, 255, 0.65)', 
                                    fontSize: '0.75rem',
                                    display: 'block' 
                                }}
                                noWrap
                            >
                                {displayDomain}
                            </Typography>
                        )}
                    </Box>
                </Box>

                {targetUrl && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, flexShrink: 0 }}>
                        {/* Interactive Zoom Controls */}
                        <Box 
                            sx={{ 
                                display: 'flex', 
                                alignItems: 'center', 
                                bgcolor: 'rgba(255, 255, 255, 0.06)', 
                                borderRadius: '16px', 
                                px: 0.5,
                                border: '1px solid rgba(255, 255, 255, 0.15)'
                            }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <Tooltip title="Thu nhỏ (-10%)">
                                <span>
                                    <IconButton 
                                        size="small" 
                                        onClick={handleZoomOut}
                                        disabled={currentScale <= 0.3}
                                        sx={{ color: '#ffffff', p: '3px' }}
                                    >
                                        <ZoomOutIcon sx={{ fontSize: 16 }} />
                                    </IconButton>
                                </span>
                            </Tooltip>
                            <Typography sx={{ color: '#00f0ff', fontSize: '0.72rem', fontWeight: 700, px: 0.5, minWidth: '32px', textAlign: 'center' }}>
                                {Math.round(currentScale * 100)}%
                            </Typography>
                            <Tooltip title="Phóng to (+10%)">
                                <span>
                                    <IconButton 
                                        size="small" 
                                        onClick={handleZoomIn}
                                        disabled={currentScale >= 1.2}
                                        sx={{ color: '#ffffff', p: '3px' }}
                                    >
                                        <ZoomInIcon sx={{ fontSize: 16 }} />
                                    </IconButton>
                                </span>
                            </Tooltip>
                        </Box>

                        {/* Open in New Tab Button */}
                        <Tooltip title="Mở trang web trong tab mới ↗" arrow>
                            <Chip
                                icon={<OpenInNewIcon sx={{ fontSize: '13px !important', color: '#00f0ff !important' }} />}
                                label="Mở tab mới"
                                size="small"
                                onClick={handleOpenWebsite}
                                sx={{
                                    cursor: 'pointer',
                                    height: 25,
                                    fontSize: '0.74rem',
                                    fontWeight: 700,
                                    bgcolor: 'rgba(0, 240, 255, 0.12)',
                                    color: '#00f0ff',
                                    border: '1px solid rgba(0, 240, 255, 0.4)',
                                    boxShadow: '0 0 10px rgba(0, 240, 255, 0.15)',
                                    transition: 'all 0.2s',
                                    '&:hover': {
                                        bgcolor: 'rgba(0, 240, 255, 0.25)',
                                        boxShadow: '0 0 14px rgba(0, 240, 255, 0.4)',
                                        transform: 'translateY(-1px)'
                                    },
                                    '& .MuiChip-label': { px: 0.8 }
                                }}
                            />
                        </Tooltip>
                    </Box>
                )}
            </Box>

            {/* Iframe View Container */}
            <Box 
                sx={{ 
                    position: 'relative', 
                    width: '100%', 
                    height: `${height}px`,
                    borderRadius: '12px', 
                    overflow: 'hidden', 
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    bgcolor: 'rgba(0, 0, 0, 0.35)',
                    boxShadow: 'inset 0 2px 8px rgba(0, 0, 0, 0.4)'
                }}
            >
                {targetUrl ? (
                    <>
                        <iframe
                            src={targetUrl}
                            title={title}
                            style={{
                                width: `${widthPercent}%`,
                                height: `${heightPercent}%`,
                                transform: `scale(${currentScale})`,
                                transformOrigin: '0 0',
                                border: 'none',
                                borderRadius: '12px',
                                backgroundColor: '#ffffff'
                            }}
                            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                            loading="lazy"
                        />

                        {/* Click Overlay (opens in new tab on click unless in interactive mode) */}
                        {!allowInteractive && (
                            <Tooltip title="Nhấp vào để mở trang trong tab mới ↗" arrow followCursor>
                                <Box
                                    onClick={handleOpenWebsite}
                                    sx={{
                                        position: 'absolute',
                                        inset: 0,
                                        cursor: editMode ? 'grab' : 'pointer',
                                        zIndex: 2,
                                        bgcolor: 'transparent',
                                        transition: 'background-color 0.2s',
                                        '&:hover': {
                                            bgcolor: 'rgba(0, 240, 255, 0.04)'
                                        }
                                    }}
                                />
                            </Tooltip>
                        )}
                    </>
                ) : (
                    <Box 
                        onClick={handleOpenWebsite}
                        sx={{ 
                            display: 'flex', 
                            flexDirection: 'column', 
                            alignItems: 'center', 
                            justifyContent: 'center', 
                            height: '100%', 
                            p: 3, 
                            textAlign: 'center',
                            cursor: 'pointer'
                        }}
                    >
                        <LanguageIcon sx={{ fontSize: 44, color: 'rgba(255, 255, 255, 0.3)', mb: 1 }} />
                        <Typography sx={{ color: '#ffffff', fontWeight: 600, fontSize: '0.95rem' }}>
                            Chưa nhập địa chỉ URL
                        </Typography>
                        <Typography sx={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.82rem', mt: 0.5 }}>
                            Bấm vào biểu tượng menu (⋮) {'>'} Edit để cấu hình URL trang web cần mở
                        </Typography>
                    </Box>
                )}
            </Box>
        </Box>
    );
};
