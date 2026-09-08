import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
    Box,
    Typography,
    Switch,
    CircularProgress,
    IconButton,
    TextField,
    Tooltip,
    Stack,
    InputAdornment,
    Chip,
    Popover,
    Button
} from '@mui/material';
import PowerSettingsNewIcon from '@mui/icons-material/PowerSettingsNew';
import TimerIcon from '@mui/icons-material/Timer';
import MoreTimeIcon from '@mui/icons-material/MoreTime';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import TuneIcon from '@mui/icons-material/Tune';
import WifiIcon from '@mui/icons-material/Wifi';
import WifiOffIcon from '@mui/icons-material/WifiOff';
import { DashboardItem } from '../../../../../types';
import { DashApi } from '../../../../../api/dash-api';
import { WidgetContainer } from '../WidgetContainer';

interface HttpControlWidgetProps {
    item: DashboardItem;
    size?: { width: number; height: number };
    editMode?: boolean;
    onDelete?: () => void;
    onEdit?: () => void;
    onDuplicate?: () => void;
}

interface ChannelItem {
    name: string;
    key: string;
    allowTimer?: boolean;
}

export const HttpControlWidget: React.FC<HttpControlWidgetProps> = ({ item, editMode, onDelete, onEdit, onDuplicate }) => {
    const config = item.config || {};
    const deviceName = config.deviceName || item.label || 'ESP32_Device';

    // Channels list from config, with fallback for backward compatibility
    const channels: ChannelItem[] = config.channels && config.channels.length > 0
        ? config.channels
        : (config.devices || []).map((d: any) => ({
            name: d.label,
            key: d.label,
            allowTimer: !!d.payloadTimer
        }));

    // Device online status
    const [isOnline, setIsOnline] = useState<boolean>(false);

    // Channel states mapped by channel key
    const [channelStates, setChannelStates] = useState<Record<string, boolean>>({});
    const [timerActive, setTimerActive] = useState<Record<string, boolean>>({});
    const [loading, setLoading] = useState<Record<string, boolean>>({});
    const [timerInputs, setTimerInputs] = useState<Record<string, string>>({});

    // Popover state for quick presets
    const [presetAnchorEl, setPresetAnchorEl] = useState<null | HTMLElement>(null);
    const [activePresetChannelKey, setActivePresetChannelKey] = useState<string | null>(null);

    const wsRef = useRef<WebSocket | null>(null);

    // Connect to WebSocket server for real-time bi-directional sync
    useEffect(() => {
        if (editMode) return;

        let reconnectTimeout: NodeJS.Timeout;
        let isMounted = true;

        const connectWs = () => {
            try {
                const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
                const wsUrl = `${protocol}//${window.location.host}/ws/devices`;
                const ws = new WebSocket(wsUrl);
                wsRef.current = ws;

                ws.onopen = () => {
                    // Subscribe to real-time device updates
                    ws.send(JSON.stringify({ type: 'dashboard_subscribe' }));
                };

                ws.onmessage = (event) => {
                    if (!isMounted) return;
                    try {
                        const msg = JSON.parse(event.data);

                        // Initial devices snapshot
                        if (msg.type === 'devices_snapshot' && Array.isArray(msg.devices)) {
                            const currentDev = msg.devices.find((d: any) => d.deviceId === deviceName);
                            if (currentDev) {
                                setIsOnline(!!currentDev.isOnline);
                                const newStates: Record<string, boolean> = {};
                                const newTimers: Record<string, boolean> = {};
                                Object.keys(currentDev.channels || {}).forEach(k => {
                                    newStates[k] = !!currentDev.channels[k]?.state;
                                    newTimers[k] = !!currentDev.channels[k]?.timerActive;
                                });
                                setChannelStates(newStates);
                                setTimerActive(newTimers);
                            } else {
                                setIsOnline(false);
                            }
                        }

                        // Status change (online / offline)
                        if (msg.type === 'device_status_change' && msg.device) {
                            if (msg.device.deviceId === deviceName) {
                                setIsOnline(!!msg.device.isOnline);
                                if (msg.device.channels) {
                                    const newStates: Record<string, boolean> = {};
                                    const newTimers: Record<string, boolean> = {};
                                    Object.keys(msg.device.channels).forEach(k => {
                                        newStates[k] = !!msg.device.channels[k]?.state;
                                        newTimers[k] = !!msg.device.channels[k]?.timerActive;
                                    });
                                    setChannelStates(prev => ({ ...prev, ...newStates }));
                                    setTimerActive(prev => ({ ...prev, ...newTimers }));
                                }
                            }
                        }

                        // Specific channel state updated
                        if (msg.type === 'device_state_updated' && msg.deviceId === deviceName) {
                            if (msg.channel) {
                                if (msg.state !== undefined) {
                                    setChannelStates(prev => ({ ...prev, [msg.channel]: !!msg.state }));
                                }
                                if (msg.timerActive !== undefined) {
                                    setTimerActive(prev => ({ ...prev, [msg.channel]: !!msg.timerActive }));
                                }
                            }
                        }
                    } catch (e) {
                        console.error('Error parsing WS message:', e);
                    }
                };

                ws.onclose = () => {
                    if (isMounted) {
                        // Reconnect after 3 seconds
                        reconnectTimeout = setTimeout(connectWs, 3000);
                    }
                };

                ws.onerror = () => {
                    ws.close();
                };
            } catch (err) {
                console.error('WS Connection error:', err);
                if (isMounted) reconnectTimeout = setTimeout(connectWs, 5000);
            }
        };

        connectWs();

        // Also perform initial polling via REST as fallback
        const pollStatus = async () => {
            if (!isMounted || !deviceName) return;
            const res = await DashApi.fetchWsDeviceStatus(deviceName);
            if (res && isMounted) {
                setIsOnline(!!res.isOnline);
                if (res.channels) {
                    const newStates: Record<string, boolean> = {};
                    const newTimers: Record<string, boolean> = {};
                    Object.keys(res.channels).forEach(k => {
                        newStates[k] = !!res.channels[k]?.state;
                        newTimers[k] = !!res.channels[k]?.timerActive;
                    });
                    setChannelStates(prev => ({ ...prev, ...newStates }));
                    setTimerActive(prev => ({ ...prev, ...newTimers }));
                }
            }
        };
        pollStatus();
        const pollInterval = setInterval(pollStatus, 5000);

        return () => {
            isMounted = false;
            clearTimeout(reconnectTimeout);
            clearInterval(pollInterval);
            if (wsRef.current) {
                wsRef.current.close();
            }
        };
    }, [deviceName, editMode]);

    // Handle channel toggle
    const handleToggle = async (channelKey: string, currentState: boolean) => {
        if (!isOnline && !config.devices) return;

        const isTurningOn = !currentState;

        try {
            setLoading(prev => ({ ...prev, [channelKey]: true }));

            // Optimistic UI update
            setChannelStates(prev => ({ ...prev, [channelKey]: isTurningOn }));

            // Check if legacy HTTP mode
            const legacyDevice = (config.devices || []).find((d: any) => d.label === channelKey);
            if (legacyDevice && legacyDevice.postUrl) {
                const payload = isTurningOn ? legacyDevice.payloadOn : legacyDevice.payloadOff;
                await DashApi.executeHttpControlAction(legacyDevice.postUrl, payload, legacyDevice.apiToken);
            } else {
                // Send via WebSocket REST API
                await DashApi.executeWsDeviceControl(deviceName, channelKey, isTurningOn);
            }
        } catch (err) {
            console.error(`Error toggling channel ${channelKey}:`, err);
            // Revert state on error
            setChannelStates(prev => ({ ...prev, [channelKey]: currentState }));
        } finally {
            setLoading(prev => ({ ...prev, [channelKey]: false }));
        }
    };

    // Handle Timer setup
    const handleTimer = async (channelKey: string, customMinutes?: number) => {
        const timeVal = customMinutes !== undefined ? customMinutes : parseInt(timerInputs[channelKey] || '0', 10);
        if (isNaN(timeVal) || timeVal <= 0) return;

        try {
            setLoading(prev => ({ ...prev, [channelKey]: true }));
            setTimerActive(prev => ({ ...prev, [channelKey]: true }));

            // Check if legacy HTTP mode
            const legacyDevice = (config.devices || []).find((d: any) => d.label === channelKey);
            if (legacyDevice && legacyDevice.postUrl && legacyDevice.payloadTimer) {
                const payload = legacyDevice.payloadTimer.replace('{time}', String(timeVal));
                await DashApi.executeHttpControlAction(legacyDevice.postUrl, payload, legacyDevice.apiToken);
            } else {
                await DashApi.executeWsDeviceTimer(deviceName, channelKey, timeVal);
            }
        } catch (err) {
            console.error(`Error setting timer for channel ${channelKey}:`, err);
        } finally {
            setLoading(prev => ({ ...prev, [channelKey]: false }));
            setTimerInputs(prev => ({ ...prev, [channelKey]: '' }));
            handleClosePreset();
        }
    };

    const handleOpenPreset = (event: React.MouseEvent<HTMLElement>, channelKey: string) => {
        setPresetAnchorEl(event.currentTarget);
        setActivePresetChannelKey(channelKey);
    };

    const handleClosePreset = () => {
        setPresetAnchorEl(null);
        setActivePresetChannelKey(null);
    };

    const renderContent = () => {
        if (channels.length === 0) {
            return (
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', p: 3, gap: 1 }}>
                    <TuneIcon sx={{ fontSize: 40, color: 'rgba(255, 255, 255, 0.2)' }} />
                    <Typography color="text.secondary" variant="body2" align="center">
                        Chưa cấu hình mục điều khiển nào. Nhấn chỉnh sửa widget để thêm mục.
                    </Typography>
                </Box>
            );
        }

        const activeCount = channels.filter(ch => channelStates[ch.key]).length;

        return (
            <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%', p: { xs: 1.5, sm: 2 }, boxSizing: 'border-box' }}>
                {/* Header: Device Name & Live Status Badge */}
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5, px: 0.5 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
                        <TuneIcon sx={{ color: '#00f0ff', fontSize: 20, flexShrink: 0 }} />
                        <Typography 
                            variant="subtitle1" 
                            sx={{ 
                                fontWeight: 700, 
                                color: '#f8fafc', 
                                letterSpacing: '0.3px', 
                                fontSize: '0.95rem' 
                            }}
                            noWrap
                        >
                            {item.label || deviceName}
                        </Typography>
                    </Box>

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
                        {/* Live Online/Offline Connection Badge */}
                        <Chip
                            icon={isOnline ? <WifiIcon sx={{ fontSize: '13px !important', color: '#10b981 !important' }} /> : <WifiOffIcon sx={{ fontSize: '13px !important', color: '#ef4444 !important' }} />}
                            label={isOnline ? 'ONLINE' : 'OFFLINE'}
                            size="small"
                            sx={{
                                height: 22,
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                bgcolor: isOnline ? 'rgba(16, 185, 129, 0.14)' : 'rgba(239, 68, 68, 0.12)',
                                color: isOnline ? '#34d399' : '#f87171',
                                border: '1px solid',
                                borderColor: isOnline ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.3)',
                                boxShadow: isOnline ? '0 0 10px rgba(16, 185, 129, 0.25)' : 'none',
                                '& .MuiChip-label': { px: 0.8 },
                            }}
                        />

                        {/* Active Channels Counter */}
                        {isOnline && (
                            <Chip
                                label={`${activeCount}/${channels.length} Bật`}
                                size="small"
                                sx={{
                                    height: 22,
                                    fontSize: '0.68rem',
                                    fontWeight: 700,
                                    bgcolor: activeCount > 0 ? 'rgba(0, 240, 255, 0.12)' : 'rgba(255, 255, 255, 0.05)',
                                    color: activeCount > 0 ? '#00f0ff' : 'rgba(255, 255, 255, 0.5)',
                                    border: '1px solid',
                                    borderColor: activeCount > 0 ? 'rgba(0, 240, 255, 0.3)' : 'rgba(255, 255, 255, 0.08)',
                                }}
                            />
                        )}
                    </Box>
                </Box>
                
                {/* Sub-channels (Các mục nhỏ) */}
                <Stack spacing={1.5} sx={{ flexGrow: 1, overflowY: 'auto', pr: 0.5, width: '100%', boxSizing: 'border-box' }}>
                    {channels.map((channel) => {
                        const isOn = !!channelStates[channel.key];
                        const isTimerOn = !!timerActive[channel.key];
                        const isLoading = !!loading[channel.key];
                        const isChannelDisabled = !isOnline && !config.devices;

                        return (
                            <Box 
                                key={channel.key} 
                                sx={{ 
                                    display: 'flex', 
                                    alignItems: 'center', 
                                    justifyContent: 'space-between',
                                    p: { xs: 1.25, sm: 1.5 },
                                    borderRadius: '14px',
                                    background: isOn 
                                        ? 'linear-gradient(135deg, rgba(0, 240, 255, 0.08) 0%, rgba(16, 185, 129, 0.04) 100%)' 
                                        : 'linear-gradient(135deg, rgba(255, 255, 255, 0.035) 0%, rgba(255, 255, 255, 0.015) 100%)',
                                    border: '1px solid',
                                    borderColor: isOn ? 'rgba(0, 240, 255, 0.35)' : 'rgba(255, 255, 255, 0.07)',
                                    boxShadow: isOn 
                                        ? '0 4px 18px -2px rgba(0, 240, 255, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.1)' 
                                        : '0 2px 8px rgba(0, 0, 0, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.04)',
                                    backdropFilter: 'blur(8px)',
                                    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                                    gap: 1.5,
                                    width: '100%',
                                    boxSizing: 'border-box',
                                    opacity: isChannelDisabled ? 0.6 : 1,
                                    '&:hover': {
                                        borderColor: isOn ? 'rgba(0, 240, 255, 0.55)' : 'rgba(255, 255, 255, 0.15)',
                                        transform: isChannelDisabled ? 'none' : 'translateY(-1px)',
                                    },
                                }}
                            >
                                {/* Left: Channel Icon, Name & Status */}
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexGrow: 1, minWidth: 0 }}>
                                    <Box
                                        sx={{
                                            width: 38,
                                            height: 38,
                                            borderRadius: '10px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            bgcolor: isOn ? 'rgba(0, 240, 255, 0.14)' : 'rgba(255, 255, 255, 0.04)',
                                            border: '1px solid',
                                            borderColor: isOn ? 'rgba(0, 240, 255, 0.45)' : 'rgba(255, 255, 255, 0.08)',
                                            color: isOn ? '#00f0ff' : 'rgba(255, 255, 255, 0.35)',
                                            boxShadow: isOn ? '0 0 12px rgba(0, 240, 255, 0.35)' : 'none',
                                            transition: 'all 0.3s ease',
                                            flexShrink: 0,
                                        }}
                                    >
                                        <PowerSettingsNewIcon sx={{ fontSize: 20 }} />
                                    </Box>

                                    <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                                        <Typography 
                                            variant="body2" 
                                            sx={{ 
                                                fontWeight: 600, 
                                                color: '#f8fafc',
                                                fontSize: '0.92rem',
                                                lineHeight: 1.2,
                                                letterSpacing: '0.2px'
                                            }} 
                                            noWrap
                                        >
                                            {channel.name}
                                        </Typography>

                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mt: 0.4 }}>
                                            <Box
                                                sx={{
                                                    width: 6,
                                                    height: 6,
                                                    borderRadius: '50%',
                                                    bgcolor: !isOnline && !config.devices ? '#ef4444' : isOn ? '#10b981' : 'rgba(255, 255, 255, 0.25)',
                                                    boxShadow: isOn && isOnline ? '0 0 6px #10b981' : 'none',
                                                    animation: isOn && isOnline ? 'pulse 2s infinite ease-in-out' : 'none',
                                                    '@keyframes pulse': {
                                                        '0%': { transform: 'scale(0.9)', opacity: 0.7 },
                                                        '50%': { transform: 'scale(1.25)', opacity: 1 },
                                                        '100%': { transform: 'scale(0.9)', opacity: 0.7 },
                                                    },
                                                }}
                                            />
                                            <Typography
                                                variant="caption"
                                                sx={{
                                                    fontSize: '0.7rem',
                                                    fontWeight: 600,
                                                    color: !isOnline && !config.devices ? '#ef4444' : isOn ? '#34d399' : 'rgba(255, 255, 255, 0.4)',
                                                    textTransform: 'uppercase',
                                                    letterSpacing: '0.4px',
                                                }}
                                            >
                                                {!isOnline && !config.devices ? 'OFFLINE' : isOn ? 'BẬT' : 'TẮT'}
                                            </Typography>

                                            {isTimerOn && (
                                                <Chip
                                                    size="small"
                                                    icon={<TimerIcon sx={{ fontSize: '12px !important', color: '#00f0ff !important' }} />}
                                                    label="Hẹn giờ"
                                                    sx={{
                                                        height: 18,
                                                        fontSize: '0.65rem',
                                                        fontWeight: 700,
                                                        bgcolor: 'rgba(0, 240, 255, 0.12)',
                                                        color: '#00f0ff',
                                                        border: '1px solid rgba(0, 240, 255, 0.35)',
                                                        boxShadow: '0 0 8px rgba(0, 240, 255, 0.2)',
                                                        '& .MuiChip-label': { px: 0.6 },
                                                    }}
                                                />
                                            )}
                                        </Box>
                                    </Box>
                                </Box>

                                {/* Center: Neon Toggle Switch */}
                                <Box sx={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                                    {isLoading ? (
                                        <CircularProgress size={24} sx={{ color: '#00f0ff', mx: 1 }} />
                                    ) : (
                                        <Tooltip title={isChannelDisabled ? "Thiết bị đang Offline" : ""}>
                                            <span>
                                                <Switch 
                                                    checked={isOn}
                                                    disabled={isChannelDisabled}
                                                    onChange={() => handleToggle(channel.key, isOn)}
                                                    sx={{
                                                        width: 48,
                                                        height: 26,
                                                        p: 0,
                                                        '& .MuiSwitch-switchBase': {
                                                            p: 0,
                                                            m: '2px',
                                                            transitionDuration: '250ms',
                                                            '&.Mui-checked': {
                                                                transform: 'translateX(22px)',
                                                                color: '#fff',
                                                                '& + .MuiSwitch-track': {
                                                                    background: 'linear-gradient(90deg, #00f0ff 0%, #10b981 100%)',
                                                                    opacity: 1,
                                                                    border: 0,
                                                                },
                                                                '& .MuiSwitch-thumb': {
                                                                    boxShadow: '0 0 10px rgba(0, 240, 255, 0.9)',
                                                                },
                                                            },
                                                            '&.Mui-disabled .MuiSwitch-thumb': {
                                                                color: 'rgba(255, 255, 255, 0.2)',
                                                            },
                                                            '&.Mui-disabled + .MuiSwitch-track': {
                                                                opacity: 0.2,
                                                            },
                                                        },
                                                        '& .MuiSwitch-thumb': {
                                                            boxSizing: 'border-box',
                                                            width: 22,
                                                            height: 22,
                                                            bgcolor: '#ffffff',
                                                            transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                                                        },
                                                        '& .MuiSwitch-track': {
                                                            borderRadius: 26 / 2,
                                                            backgroundColor: 'rgba(255, 255, 255, 0.12)',
                                                            opacity: 1,
                                                            border: '1px solid rgba(255, 255, 255, 0.1)',
                                                            transition: 'all 0.3s ease',
                                                        },
                                                    }}
                                                />
                                            </span>
                                        </Tooltip>
                                    )}
                                </Box>

                                {/* Right: Modern Timer Control */}
                                {channel.allowTimer !== false && (
                                    <Box 
                                        sx={{ 
                                            display: 'flex', 
                                            alignItems: 'center', 
                                            gap: 0.75,
                                            pl: 1,
                                            borderLeft: '1px solid',
                                            borderColor: 'rgba(255, 255, 255, 0.08)',
                                            flexShrink: 0
                                        }}
                                    >
                                        <TextField 
                                            size="small"
                                            placeholder="Phút"
                                            value={timerInputs[channel.key] || ''}
                                            onChange={(e) => {
                                                const val = e.target.value;
                                                if (/^\d*$/.test(val)) {
                                                    setTimerInputs(prev => ({ ...prev, [channel.key]: val }));
                                                }
                                            }}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' && timerInputs[channel.key]) {
                                                    handleTimer(channel.key);
                                                }
                                            }}
                                            disabled={isLoading || isChannelDisabled}
                                            sx={{ 
                                                width: 68, 
                                                '& .MuiOutlinedInput-root': { 
                                                    height: 28,
                                                    fontSize: '0.78rem',
                                                    color: '#fff',
                                                    bgcolor: 'rgba(255, 255, 255, 0.04)',
                                                    borderRadius: '8px',
                                                    '& fieldset': {
                                                        borderColor: 'rgba(255, 255, 255, 0.12)',
                                                        transition: 'all 0.2s',
                                                    },
                                                    '&:hover fieldset': {
                                                        borderColor: 'rgba(0, 240, 255, 0.4)',
                                                    },
                                                    '&.Mui-focused fieldset': {
                                                        borderColor: '#00f0ff',
                                                        boxShadow: '0 0 6px rgba(0, 240, 255, 0.3)',
                                                    },
                                                },
                                                '& input': {
                                                    p: '2px 4px',
                                                    textAlign: 'center',
                                                    '-moz-appearance': 'textfield',
                                                    '&::-webkit-outer-spin-button, &::-webkit-inner-spin-button': {
                                                        '-webkit-appearance': 'none',
                                                        margin: 0,
                                                    },
                                                },
                                            }}
                                            InputProps={{
                                                endAdornment: (
                                                    <InputAdornment position="end" sx={{ mr: 0.25 }}>
                                                        <Typography sx={{ fontSize: '0.68rem', color: 'rgba(255, 255, 255, 0.45)' }}>p</Typography>
                                                    </InputAdornment>
                                                ),
                                            }}
                                        />

                                        {/* Trigger Timer button */}
                                        <Tooltip title={timerInputs[channel.key] ? `Hẹn giờ ${timerInputs[channel.key]} phút` : "Nhập số phút rồi bấm để hẹn giờ"}>
                                            <span>
                                                <IconButton 
                                                    size="small" 
                                                    onClick={() => handleTimer(channel.key)}
                                                    disabled={isLoading || isChannelDisabled || !timerInputs[channel.key] || parseInt(timerInputs[channel.key], 10) <= 0}
                                                    sx={{
                                                        width: 28,
                                                        height: 28,
                                                        borderRadius: '8px',
                                                        bgcolor: timerInputs[channel.key] && parseInt(timerInputs[channel.key], 10) > 0 
                                                            ? 'rgba(0, 240, 255, 0.2)' 
                                                            : 'rgba(255, 255, 255, 0.05)',
                                                        color: timerInputs[channel.key] && parseInt(timerInputs[channel.key], 10) > 0 
                                                            ? '#00f0ff' 
                                                            : 'rgba(255, 255, 255, 0.25)',
                                                        border: '1px solid',
                                                        borderColor: timerInputs[channel.key] && parseInt(timerInputs[channel.key], 10) > 0 
                                                            ? 'rgba(0, 240, 255, 0.4)' 
                                                            : 'rgba(255, 255, 255, 0.08)',
                                                        transition: 'all 0.2s',
                                                        '&:hover': {
                                                            bgcolor: 'rgba(0, 240, 255, 0.3)',
                                                            color: '#fff',
                                                            boxShadow: '0 0 10px rgba(0, 240, 255, 0.5)',
                                                        },
                                                    }}
                                                >
                                                    <PlayArrowRoundedIcon sx={{ fontSize: 18 }} />
                                                </IconButton>
                                            </span>
                                        </Tooltip>

                                        {/* Quick Presets Menu Button */}
                                        <Tooltip title="Chọn nhanh thời gian">
                                            <span>
                                                <IconButton 
                                                    size="small" 
                                                    onClick={(e) => handleOpenPreset(e, channel.key)}
                                                    disabled={isLoading || isChannelDisabled}
                                                    sx={{
                                                        width: 28,
                                                        height: 28,
                                                        borderRadius: '8px',
                                                        bgcolor: isTimerOn ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255, 255, 255, 0.04)',
                                                        color: isTimerOn ? '#34d399' : 'rgba(255, 255, 255, 0.5)',
                                                        border: '1px solid',
                                                        borderColor: isTimerOn ? 'rgba(16, 185, 129, 0.4)' : 'rgba(255, 255, 255, 0.08)',
                                                        transition: 'all 0.2s',
                                                        '&:hover': {
                                                            bgcolor: 'rgba(0, 240, 255, 0.15)',
                                                            color: '#00f0ff',
                                                            borderColor: 'rgba(0, 240, 255, 0.35)',
                                                        },
                                                    }}
                                                >
                                                    <MoreTimeIcon sx={{ fontSize: 16 }} />
                                                </IconButton>
                                            </span>
                                        </Tooltip>
                                    </Box>
                                )}
                            </Box>
                        );
                    })}
                </Stack>

                {/* Quick Presets Popover */}
                <Popover
                    open={Boolean(presetAnchorEl)}
                    anchorEl={presetAnchorEl}
                    onClose={handleClosePreset}
                    anchorOrigin={{
                        vertical: 'bottom',
                        horizontal: 'right',
                    }}
                    transformOrigin={{
                        vertical: 'top',
                        horizontal: 'right',
                    }}
                    slotProps={{
                        paper: {
                            sx: {
                                p: 1.5,
                                bgcolor: 'rgba(15, 23, 42, 0.95)',
                                backdropFilter: 'blur(16px)',
                                border: '1px solid rgba(255, 255, 255, 0.12)',
                                borderRadius: '12px',
                                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
                            }
                        }
                    }}
                >
                    <Typography variant="caption" sx={{ color: 'rgba(255, 255, 255, 0.6)', fontWeight: 600, display: 'block', mb: 1 }}>
                        ⏱️ Chọn nhanh thời gian hẹn giờ:
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', maxWidth: 220 }}>
                        {[5, 10, 15, 30, 60, 120].map((mins) => (
                            <Button
                                key={mins}
                                size="small"
                                variant="outlined"
                                onClick={() => {
                                    if (activePresetChannelKey) {
                                        handleTimer(activePresetChannelKey, mins);
                                    }
                                }}
                                sx={{
                                    minWidth: 46,
                                    px: 1,
                                    py: 0.5,
                                    fontSize: '0.75rem',
                                    fontWeight: 600,
                                    color: '#00f0ff',
                                    borderColor: 'rgba(0, 240, 255, 0.3)',
                                    borderRadius: '8px',
                                    bgcolor: 'rgba(0, 240, 255, 0.05)',
                                    '&:hover': {
                                        bgcolor: 'rgba(0, 240, 255, 0.2)',
                                        borderColor: '#00f0ff',
                                        boxShadow: '0 0 10px rgba(0, 240, 255, 0.4)',
                                    }
                                }}
                            >
                                {mins < 60 ? `${mins}p` : `${mins / 60}h`}
                            </Button>
                        ))}
                    </Box>
                </Popover>
            </Box>
        );
    };

    return (
        <WidgetContainer editMode={editMode || false} id={item.id} onDelete={onDelete} onEdit={onEdit} onDuplicate={onDuplicate}>
            {renderContent()}
        </WidgetContainer>
    );
};
