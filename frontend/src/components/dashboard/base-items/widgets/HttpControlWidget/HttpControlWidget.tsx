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
    Button,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Tabs,
    Tab,
    Alert,
    Select,
    MenuItem
} from '@mui/material';
import PowerSettingsNewIcon from '@mui/icons-material/PowerSettingsNew';
import TimerIcon from '@mui/icons-material/Timer';
import MoreTimeIcon from '@mui/icons-material/MoreTime';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import StopRoundedIcon from '@mui/icons-material/StopRounded';
import HourglassEmptyRoundedIcon from '@mui/icons-material/HourglassEmptyRounded';
import TuneIcon from '@mui/icons-material/Tune';
import WifiIcon from '@mui/icons-material/Wifi';
import WifiOffIcon from '@mui/icons-material/WifiOff';
import CloseIcon from '@mui/icons-material/Close';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ScheduleIcon from '@mui/icons-material/Schedule';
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

const HOURS_24 = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

const TimePicker24h: React.FC<{
    label: string;
    value: string;
    onChange: (val: string) => void;
    color?: string;
}> = ({ label, value, onChange, color = '#00f0ff' }) => {
    const parts = (value || '08:00').split(':');
    const hour = parts[0] ? parts[0].padStart(2, '0') : '08';
    const minute = parts[1] ? parts[1].padStart(2, '0') : '00';

    return (
        <Box sx={{ flex: 1 }}>
            <Typography sx={{ color, fontSize: '0.85rem', fontWeight: 700, mb: 0.8, display: 'flex', alignItems: 'center', gap: 0.6 }}>
                <AccessTimeIcon sx={{ fontSize: 16 }} /> {label}
            </Typography>
            <Box
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    bgcolor: 'rgba(255, 255, 255, 0.05)',
                    border: '1.5px solid',
                    borderColor: `${color}60`,
                    borderRadius: '10px',
                    p: '6px 12px',
                    transition: 'all 0.2s',
                    '&:hover': {
                        borderColor: color,
                        bgcolor: 'rgba(255, 255, 255, 0.08)'
                    }
                }}
            >
                {/* Hour Select */}
                <Box sx={{ flex: 1 }}>
                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', display: 'block', fontSize: '0.72rem', fontWeight: 600 }}>
                        Giờ (00-23h)
                    </Typography>
                    <Select
                        value={hour}
                        onChange={(e) => onChange(`${String(e.target.value).padStart(2, '0')}:${minute}`)}
                        size="small"
                        variant="standard"
                        disableUnderline
                        sx={{
                            color: '#fff',
                            fontWeight: 700,
                            fontSize: '1.15rem',
                            fontFamily: 'monospace',
                            width: '100%',
                            '& .MuiSelect-icon': { color: 'rgba(255,255,255,0.7)' }
                        }}
                        MenuProps={{
                            PaperProps: {
                                sx: {
                                    maxHeight: 250,
                                    bgcolor: '#0f172a',
                                    color: '#fff',
                                    border: '1px solid rgba(0, 240, 255, 0.3)',
                                    borderRadius: '8px',
                                    '& .MuiMenuItem-root': {
                                        fontSize: '0.9rem',
                                        '&:hover': { bgcolor: 'rgba(0, 240, 255, 0.15)' },
                                        '&.Mui-selected': { bgcolor: 'rgba(0, 240, 255, 0.3)', color: '#00f0ff', fontWeight: 700 }
                                    }
                                }
                            }
                        }}
                    >
                        {HOURS_24.map((h) => (
                            <MenuItem key={h} value={h}>
                                {h}h
                            </MenuItem>
                        ))}
                    </Select>
                </Box>

                <Typography sx={{ color: 'rgba(255,255,255,0.6)', fontWeight: 700, fontSize: '1.3rem', mt: 1 }}>:</Typography>

                {/* Minute Select */}
                <Box sx={{ flex: 1 }}>
                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', display: 'block', fontSize: '0.72rem', fontWeight: 600 }}>
                        Phút (00-59p)
                    </Typography>
                    <Select
                        value={minute}
                        onChange={(e) => onChange(`${hour}:${String(e.target.value).padStart(2, '0')}`)}
                        size="small"
                        variant="standard"
                        disableUnderline
                        sx={{
                            color: '#fff',
                            fontWeight: 700,
                            fontSize: '1.15rem',
                            fontFamily: 'monospace',
                            width: '100%',
                            '& .MuiSelect-icon': { color: 'rgba(255,255,255,0.7)' }
                        }}
                        MenuProps={{
                            PaperProps: {
                                sx: {
                                    maxHeight: 250,
                                    bgcolor: '#0f172a',
                                    color: '#fff',
                                    border: '1px solid rgba(0, 240, 255, 0.3)',
                                    borderRadius: '8px',
                                    '& .MuiMenuItem-root': {
                                        fontSize: '0.9rem',
                                        '&:hover': { bgcolor: 'rgba(0, 240, 255, 0.15)' },
                                        '&.Mui-selected': { bgcolor: 'rgba(0, 240, 255, 0.3)', color: '#00f0ff', fontWeight: 700 }
                                    }
                                }
                            }
                        }}
                    >
                        {MINUTES_60.map((m) => (
                            <MenuItem key={m} value={m}>
                                {m}p
                            </MenuItem>
                        ))}
                    </Select>
                </Box>
            </Box>
        </Box>
    );
};

export const HttpControlWidget: React.FC<HttpControlWidgetProps> = ({ item, editMode, onDelete, onEdit, onDuplicate }) => {
    const config = item.config || {};
    // Priority: config.deviceName takes precedence over generic item.label (like 'Item 1')
    const displayTitle = config.deviceName || (item.label && !item.label.startsWith('Item ') ? item.label : '') || item.label || 'ESP32_Device';
    const deviceName = config.deviceName || displayTitle;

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
    const [schedules, setSchedules] = useState<Record<string, { startTime: string; endTime: string; active: boolean } | null>>({});
    const [loading, setLoading] = useState<Record<string, boolean>>({});
    const [timerInputs, setTimerInputs] = useState<Record<string, string>>({});

    // Dialog state for 2-mode Timer & Schedule
    const [timerDialogOpen, setTimerDialogOpen] = useState<boolean>(false);
    const [selectedChannel, setSelectedChannel] = useState<ChannelItem | null>(null);
    const [dialogTab, setDialogTab] = useState<number>(0);
    const [dialogMinutes, setDialogMinutes] = useState<string>('15');
    const [dialogStartTime, setDialogStartTime] = useState<string>('08:00');
    const [dialogEndTime, setDialogEndTime] = useState<string>('18:00');

    // Live countdown timer state (channelKey -> timestamp in ms when timer expires)
    const [timerEndsAt, setTimerEndsAt] = useState<Record<string, number>>({});
    // Live countdown remaining seconds (channelKey -> seconds left)
    const [timerRemainingSec, setTimerRemainingSec] = useState<Record<string, number>>({});

    const wsRef = useRef<WebSocket | null>(null);

    // 1-second interval loop to tick down remaining seconds in real-time
    useEffect(() => {
        const interval = setInterval(() => {
            const now = Date.now();
            setTimerRemainingSec(prev => {
                let changed = false;
                const next: Record<string, number> = { ...prev };

                Object.keys(timerEndsAt).forEach(key => {
                    const ends = timerEndsAt[key];
                    if (ends && ends > now) {
                        const rem = Math.max(0, Math.ceil((ends - now) / 1000));
                        if (next[key] !== rem) {
                            next[key] = rem;
                            changed = true;
                        }
                    } else if (ends && ends <= now) {
                        if (next[key] !== 0) {
                            next[key] = 0;
                            changed = true;
                        }
                        // Mark timer as finished
                        setTimerActive(ta => {
                            if (ta[key]) return { ...ta, [key]: false };
                            return ta;
                        });
                    }
                });

                return changed ? next : prev;
            });
        }, 1000);

        return () => clearInterval(interval);
    }, [timerEndsAt]);

    const formatRemainingTime = (totalSeconds: number): string => {
        if (totalSeconds <= 0) return '00:00';
        const hours = Math.floor(totalSeconds / 3600);
        const mins = Math.floor((totalSeconds % 3600) / 60);
        const secs = totalSeconds % 60;
        const pad = (n: number) => String(n).padStart(2, '0');
        if (hours > 0) {
            return `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
        }
        return `${pad(mins)}:${pad(secs)}`;
    };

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
                                const newTimerEnds: Record<string, number> = {};
                                const newSchedules: Record<string, any> = {};
                                Object.keys(currentDev.channels || {}).forEach(k => {
                                    newStates[k] = !!currentDev.channels[k]?.state;
                                    newTimers[k] = !!currentDev.channels[k]?.timerActive;
                                    if (currentDev.channels[k]?.timerEndsAt) {
                                        newTimerEnds[k] = currentDev.channels[k].timerEndsAt;
                                    } else if (currentDev.channels[k]?.timerRemaining && currentDev.channels[k]?.timerActive) {
                                        newTimerEnds[k] = Date.now() + currentDev.channels[k].timerRemaining * 1000;
                                    }
                                    if (currentDev.channels[k]?.schedule) {
                                        newSchedules[k] = currentDev.channels[k].schedule;
                                    }
                                });
                                setChannelStates(newStates);
                                setTimerActive(newTimers);
                                setTimerEndsAt(newTimerEnds);
                                setSchedules(newSchedules);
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
                                    const newTimerEnds: Record<string, number> = {};
                                    const newSchedules: Record<string, any> = {};
                                    Object.keys(msg.device.channels).forEach(k => {
                                        newStates[k] = !!msg.device.channels[k]?.state;
                                        newTimers[k] = !!msg.device.channels[k]?.timerActive;
                                        if (msg.device.channels[k]?.timerEndsAt) {
                                            newTimerEnds[k] = msg.device.channels[k].timerEndsAt;
                                        } else if (msg.device.channels[k]?.timerRemaining && msg.device.channels[k]?.timerActive) {
                                            newTimerEnds[k] = Date.now() + msg.device.channels[k].timerRemaining * 1000;
                                        }
                                        if (msg.device.channels[k]?.schedule) {
                                            newSchedules[k] = msg.device.channels[k].schedule;
                                        }
                                    });
                                    setChannelStates(prev => ({ ...prev, ...newStates }));
                                    setTimerActive(prev => ({ ...prev, ...newTimers }));
                                    setTimerEndsAt(prev => ({ ...prev, ...newTimerEnds }));
                                    setSchedules(prev => ({ ...prev, ...newSchedules }));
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
                                    if (!msg.timerActive) {
                                        setTimerEndsAt(prev => {
                                            const next = { ...prev };
                                            delete next[msg.channel];
                                            return next;
                                        });
                                        setTimerRemainingSec(prev => ({ ...prev, [msg.channel]: 0 }));
                                    }
                                }
                                if (msg.timerEndsAt) {
                                    setTimerEndsAt(prev => ({ ...prev, [msg.channel]: msg.timerEndsAt }));
                                    const secs = Math.max(0, Math.ceil((msg.timerEndsAt - Date.now()) / 1000));
                                    setTimerRemainingSec(prev => ({ ...prev, [msg.channel]: secs }));
                                } else if (msg.timerRemaining && msg.timerActive) {
                                    const ends = Date.now() + msg.timerRemaining * 1000;
                                    setTimerEndsAt(prev => ({ ...prev, [msg.channel]: ends }));
                                    setTimerRemainingSec(prev => ({ ...prev, [msg.channel]: msg.timerRemaining }));
                                }
                            }
                        }

                        // Specific channel schedule updated
                        if (msg.type === 'device_schedule_updated' && msg.deviceId === deviceName) {
                            if (msg.channel) {
                                setSchedules(prev => ({ ...prev, [msg.channel]: msg.schedule || null }));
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
                    const newTimerEnds: Record<string, number> = {};
                    const newSchedules: Record<string, any> = {};
                    Object.keys(res.channels).forEach(k => {
                        newStates[k] = !!res.channels[k]?.state;
                        newTimers[k] = !!res.channels[k]?.timerActive;
                        if (res.channels[k]?.timerEndsAt) {
                            newTimerEnds[k] = res.channels[k].timerEndsAt;
                        } else if (res.channels[k]?.timerRemaining && res.channels[k]?.timerActive) {
                            newTimerEnds[k] = Date.now() + res.channels[k].timerRemaining * 1000;
                        }
                        if (res.channels[k]?.schedule) {
                            newSchedules[k] = res.channels[k].schedule;
                        }
                    });
                    setChannelStates(prev => ({ ...prev, ...newStates }));
                    setTimerActive(prev => ({ ...prev, ...newTimers }));
                    setTimerEndsAt(prev => ({ ...prev, ...newTimerEnds }));
                    setSchedules(prev => ({ ...prev, ...newSchedules }));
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
            const endsAt = Date.now() + Math.round(timeVal * 60 * 1000);
            setTimerActive(prev => ({ ...prev, [channelKey]: true }));
            setTimerEndsAt(prev => ({ ...prev, [channelKey]: endsAt }));
            setTimerRemainingSec(prev => ({ ...prev, [channelKey]: Math.round(timeVal * 60) }));
            setChannelStates(prev => ({ ...prev, [channelKey]: true }));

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
        }
    };

    const handleCancelTimer = async (channelKey: string) => {
        try {
            setLoading(prev => ({ ...prev, [channelKey]: true }));
            await DashApi.cancelWsDeviceTimer(deviceName, channelKey);
            setTimerActive(prev => ({ ...prev, [channelKey]: false }));
            setTimerEndsAt(prev => {
                const next = { ...prev };
                delete next[channelKey];
                return next;
            });
            setTimerRemainingSec(prev => ({ ...prev, [channelKey]: 0 }));
        } catch (e) {
            console.error('Failed to cancel timer:', e);
        } finally {
            setLoading(prev => ({ ...prev, [channelKey]: false }));
        }
    };

    const handleOpenTimerDialog = (channel: ChannelItem) => {
        setSelectedChannel(channel);
        const existingSched = schedules[channel.key];
        if (existingSched && existingSched.active) {
            setDialogStartTime(existingSched.startTime || '08:00');
            setDialogEndTime(existingSched.endTime || '18:00');
            setDialogTab(1);
        } else {
            setDialogMinutes(timerInputs[channel.key] || '15');
            setDialogTab(0);
        }
        setTimerDialogOpen(true);
    };

    const handleCloseTimerDialog = () => {
        setTimerDialogOpen(false);
        setSelectedChannel(null);
    };

    const handleApplyDialogTimer = async () => {
        if (!selectedChannel) return;
        const mins = parseInt(dialogMinutes, 10);
        if (isNaN(mins) || mins <= 0) return;
        await handleTimer(selectedChannel.key, mins);
        handleCloseTimerDialog();
    };

    const handleCancelDialogTimer = async () => {
        if (!selectedChannel) return;
        await handleCancelTimer(selectedChannel.key);
        handleCloseTimerDialog();
    };

    const handleApplySchedule = async () => {
        if (!selectedChannel || !dialogStartTime || !dialogEndTime) return;
        const channelKey = selectedChannel.key;
        try {
            setLoading(prev => ({ ...prev, [channelKey]: true }));
            await DashApi.setWsDeviceSchedule(deviceName, channelKey, dialogStartTime, dialogEndTime);
            setSchedules(prev => ({
                ...prev,
                [channelKey]: {
                    startTime: dialogStartTime,
                    endTime: dialogEndTime,
                    active: true
                }
            }));
        } catch (e) {
            console.error('Failed to set schedule:', e);
        } finally {
            setLoading(prev => ({ ...prev, [channelKey]: false }));
            handleCloseTimerDialog();
        }
    };

    const handleCancelSchedule = async () => {
        if (!selectedChannel) return;
        const channelKey = selectedChannel.key;
        try {
            setLoading(prev => ({ ...prev, [channelKey]: true }));
            await DashApi.cancelWsDeviceSchedule(deviceName, channelKey);
            setSchedules(prev => ({ ...prev, [channelKey]: null }));
        } catch (e) {
            console.error('Failed to cancel schedule:', e);
        } finally {
            setLoading(prev => ({ ...prev, [channelKey]: false }));
            handleCloseTimerDialog();
        }
    };

    const formatScheduleDuration = (start: string, end: string): string => {
        if (!start || !end) return '';
        const [sh, sm] = start.split(':').map(Number);
        const [eh, em] = end.split(':').map(Number);
        let total = (eh * 60 + em) - (sh * 60 + sm);
        if (total < 0) total += 24 * 60;
        const h = Math.floor(total / 60);
        const m = total % 60;
        if (h === 0) return `${m} phút`;
        if (m === 0) return `${h} giờ`;
        return `${h} giờ ${m} phút`;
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
                <Box sx={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'space-between', 
                    mb: 1.5, 
                    pl: 0.5, 
                    pr: editMode ? 4.5 : 2 // Ensure generous space from card right edge and 3-dot EditMenu
                }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0, mr: 1 }}>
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
                            {displayTitle}
                        </Typography>
                    </Box>

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
                        {/* Live Online/Offline Connection Badge */}
                        <Chip
                            icon={isOnline ? <WifiIcon sx={{ fontSize: '13px !important', color: '#10b981 !important' }} /> : <WifiOffIcon sx={{ fontSize: '13px !important', color: '#ef4444 !important' }} />}
                            label={isOnline ? 'ONLINE' : 'OFFLINE'}
                            size="small"
                            sx={{
                                height: 23,
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                bgcolor: isOnline ? 'rgba(16, 185, 129, 0.14)' : 'rgba(239, 68, 68, 0.12)',
                                color: isOnline ? '#34d399' : '#f87171',
                                border: '1px solid',
                                borderColor: isOnline ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.3)',
                                boxShadow: isOnline ? '0 0 10px rgba(16, 185, 129, 0.25)' : 'none',
                                '& .MuiChip-label': { px: 1 },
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
                                                    onClick={() => handleOpenTimerDialog(channel)}
                                                    sx={{
                                                        height: 18,
                                                        fontSize: '0.65rem',
                                                        fontWeight: 700,
                                                        bgcolor: 'rgba(0, 240, 255, 0.12)',
                                                        color: '#00f0ff',
                                                        border: '1px solid rgba(0, 240, 255, 0.35)',
                                                        boxShadow: '0 0 8px rgba(0, 240, 255, 0.2)',
                                                        cursor: 'pointer',
                                                        '& .MuiChip-label': { px: 0.6 },
                                                    }}
                                                />
                                            )}

                                            {schedules[channel.key]?.active && (
                                                <Tooltip title={`Lịch trình: Bật lúc ${schedules[channel.key]?.startTime}, tắt lúc ${schedules[channel.key]?.endTime}`}>
                                                    <Chip
                                                        size="small"
                                                        icon={<ScheduleIcon sx={{ fontSize: '12px !important', color: '#34d399 !important' }} />}
                                                        label={`${schedules[channel.key]?.startTime}-${schedules[channel.key]?.endTime}`}
                                                        onClick={() => handleOpenTimerDialog(channel)}
                                                        sx={{
                                                            height: 18,
                                                            fontSize: '0.65rem',
                                                            fontWeight: 700,
                                                            bgcolor: 'rgba(16, 185, 129, 0.15)',
                                                            color: '#34d399',
                                                            border: '1px solid rgba(16, 185, 129, 0.4)',
                                                            boxShadow: '0 0 8px rgba(16, 185, 129, 0.2)',
                                                            cursor: 'pointer',
                                                            '& .MuiChip-label': { px: 0.6 },
                                                        }}
                                                    />
                                                </Tooltip>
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
                                        {isTimerOn && (timerRemainingSec[channel.key] === undefined || timerRemainingSec[channel.key] > 0) ? (
                                            /* Running Timer Live Countdown Badge & Stop Button */
                                            <Box
                                                sx={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: 0.5,
                                                    bgcolor: 'rgba(0, 240, 255, 0.12)',
                                                    border: '1.5px solid rgba(0, 240, 255, 0.45)',
                                                    borderRadius: '8px',
                                                    px: 0.8,
                                                    height: 28,
                                                    boxShadow: '0 0 10px rgba(0, 240, 255, 0.25)',
                                                    transition: 'all 0.2s',
                                                }}
                                            >
                                                <Tooltip title="Đang đếm ngược hẹn giờ (Click để mở chi tiết)">
                                                    <Box
                                                        onClick={() => handleOpenTimerDialog(channel)}
                                                        sx={{
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: 0.4,
                                                            cursor: 'pointer',
                                                        }}
                                                    >
                                                        <TimerIcon sx={{ fontSize: 15, color: '#00f0ff' }} />
                                                        <Typography
                                                            sx={{
                                                                fontFamily: 'monospace',
                                                                fontWeight: 700,
                                                                fontSize: '0.85rem',
                                                                color: '#00f0ff',
                                                                letterSpacing: '0.5px',
                                                            }}
                                                        >
                                                            {formatRemainingTime(timerRemainingSec[channel.key] ?? 0)}
                                                        </Typography>
                                                    </Box>
                                                </Tooltip>
                                                <Tooltip title="Dừng / Hủy hẹn giờ ngay">
                                                    <IconButton
                                                        size="small"
                                                        onClick={() => handleCancelTimer(channel.key)}
                                                        disabled={isLoading || isChannelDisabled}
                                                        sx={{
                                                            width: 20,
                                                            height: 20,
                                                            p: 0,
                                                            ml: 0.2,
                                                            color: '#ff4d4f',
                                                            '&:hover': {
                                                                bgcolor: 'rgba(255, 77, 79, 0.25)',
                                                                color: '#ff7875',
                                                            }
                                                        }}
                                                    >
                                                        <StopRoundedIcon sx={{ fontSize: 16 }} />
                                                    </IconButton>
                                                </Tooltip>
                                            </Box>
                                        ) : (
                                            <>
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
                                                            px: 0.5,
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
                                                            p: '2px 3px',
                                                            textAlign: timerInputs[channel.key] ? 'right' : 'center',
                                                            '-moz-appearance': 'textfield',
                                                            '&::-webkit-outer-spin-button, &::-webkit-inner-spin-button': {
                                                                '-webkit-appearance': 'none',
                                                                margin: 0,
                                                            },
                                                            '&::placeholder': {
                                                                color: 'rgba(255, 255, 255, 0.5)',
                                                                opacity: 1,
                                                                textAlign: 'center'
                                                            }
                                                        },
                                                    }}
                                                    InputProps={{
                                                        endAdornment: timerInputs[channel.key] ? (
                                                            <InputAdornment position="end" sx={{ mr: 0.2, ml: 0.2 }}>
                                                                <Typography sx={{ fontSize: '0.72rem', color: 'rgba(255, 255, 255, 0.6)', fontWeight: 600 }}>p</Typography>
                                                            </InputAdornment>
                                                        ) : null,
                                                    }}
                                                />

                                                {/* Trigger Quick Timer button */}
                                                <Tooltip title={timerInputs[channel.key] ? `Hẹn giờ ${timerInputs[channel.key]} phút` : "Nhập số phút rồi bấm để chạy nhanh"}>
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
                                            </>
                                        )}

                                        {/* Advanced Timer & Schedule Dialog Button */}
                                        <Tooltip title={schedules[channel.key]?.active ? `Đang có lịch: ${schedules[channel.key]?.startTime} - ${schedules[channel.key]?.endTime}` : isTimerOn ? "Đang đếm ngược" : "Cấu hình Hẹn giờ & Lên lịch (2 chế độ)"}>
                                            <span>
                                                <IconButton 
                                                    size="small" 
                                                    onClick={() => handleOpenTimerDialog(channel)}
                                                    disabled={isLoading || isChannelDisabled}
                                                    sx={{
                                                        width: 28,
                                                        height: 28,
                                                        borderRadius: '8px',
                                                        bgcolor: schedules[channel.key]?.active
                                                            ? 'rgba(16, 185, 129, 0.2)'
                                                            : isTimerOn 
                                                                ? 'rgba(0, 240, 255, 0.2)' 
                                                                : 'rgba(255, 255, 255, 0.04)',
                                                        color: schedules[channel.key]?.active
                                                            ? '#34d399'
                                                            : isTimerOn 
                                                                ? '#00f0ff' 
                                                                : 'rgba(255, 255, 255, 0.5)',
                                                        border: '1px solid',
                                                        borderColor: schedules[channel.key]?.active
                                                            ? 'rgba(16, 185, 129, 0.45)'
                                                            : isTimerOn 
                                                                ? 'rgba(0, 240, 255, 0.4)' 
                                                                : 'rgba(255, 255, 255, 0.08)',
                                                        transition: 'all 0.2s',
                                                        '&:hover': {
                                                            bgcolor: 'rgba(0, 240, 255, 0.15)',
                                                            color: '#00f0ff',
                                                            borderColor: 'rgba(0, 240, 255, 0.35)',
                                                            boxShadow: '0 0 10px rgba(0, 240, 255, 0.3)'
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

                {/* 2-Mode Timer & Schedule Dialog */}
                <Dialog
                    open={timerDialogOpen}
                    onClose={handleCloseTimerDialog}
                    maxWidth="xs"
                    fullWidth
                    PaperProps={{
                        sx: {
                            bgcolor: 'rgba(15, 23, 42, 0.96)',
                            backdropFilter: 'blur(20px)',
                            border: '1.5px solid rgba(0, 240, 255, 0.35)',
                            borderRadius: '16px',
                            color: '#fff',
                            boxShadow: '0 16px 48px rgba(0, 0, 0, 0.6)',
                            p: 1
                        }
                    }}
                >
                    <DialogTitle sx={{ m: 0, p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Box>
                            <Typography sx={{ fontWeight: 700, fontSize: '1.15rem', color: '#00f0ff' }}>
                                ⏱️ Hẹn Giờ & Lên Lịch
                            </Typography>
                            <Typography variant="caption" sx={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.85rem' }}>
                                Kênh: <strong style={{ color: '#fff' }}>{selectedChannel?.name}</strong>
                            </Typography>
                        </Box>
                        <IconButton
                            onClick={handleCloseTimerDialog}
                            sx={{ color: 'rgba(255, 255, 255, 0.5)', '&:hover': { color: '#fff' } }}
                        >
                            <CloseIcon fontSize="small" />
                        </IconButton>
                    </DialogTitle>

                    <DialogContent dividers sx={{ borderColor: 'rgba(255, 255, 255, 0.1)', pt: 1, pb: 2 }}>
                        <Tabs
                            value={dialogTab}
                            onChange={(_, val) => setDialogTab(val)}
                            variant="fullWidth"
                            sx={{
                                mb: 2.5,
                                borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
                                '& .MuiTab-root': {
                                    color: 'rgba(255, 255, 255, 0.6)',
                                    fontWeight: 600,
                                    fontSize: '0.88rem',
                                    textTransform: 'none',
                                    py: 1,
                                    '&.Mui-selected': { color: '#00f0ff' }
                                },
                                '& .MuiTabs-indicator': { bgcolor: '#00f0ff', height: 3 }
                            }}
                        >
                            <Tab icon={<TimerIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="1. Theo số phút" />
                            <Tab icon={<ScheduleIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="2. Theo khung giờ" />
                        </Tabs>

                        {/* Tab 1: Fixed Minutes Countdown */}
                        {dialogTab === 0 && (
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                <Typography sx={{ fontSize: '0.85rem', color: 'rgba(255, 255, 255, 0.8)' }}>
                                    Chọn hoặc nhập số phút hoạt động. Thiết bị sẽ BẬT và tự động TẮT sau thời gian này:
                                </Typography>

                                {/* Quick minute preset chips */}
                                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                                    {[5, 10, 15, 30, 45, 60, 120].map((mins) => (
                                        <Chip
                                            key={mins}
                                            label={mins < 60 ? `${mins} phút` : `${mins / 60} giờ`}
                                            clickable
                                            onClick={() => setDialogMinutes(String(mins))}
                                            color={dialogMinutes === String(mins) ? 'primary' : 'default'}
                                            variant={dialogMinutes === String(mins) ? 'filled' : 'outlined'}
                                            sx={{
                                                fontWeight: 600,
                                                fontSize: '0.82rem',
                                                borderColor: 'rgba(0, 240, 255, 0.3)',
                                                '&:hover': { borderColor: '#00f0ff' }
                                            }}
                                        />
                                    ))}
                                </Box>

                                <TextField
                                    fullWidth
                                    size="small"
                                    type="number"
                                    label="Số phút tùy chỉnh"
                                    value={dialogMinutes}
                                    onChange={(e) => setDialogMinutes(e.target.value)}
                                    InputProps={{
                                        endAdornment: <InputAdornment position="end"><Typography sx={{ color: 'rgba(255,255,255,0.6)' }}>phút</Typography></InputAdornment>
                                    }}
                                    sx={{
                                        mt: 1,
                                        '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                                        '& .MuiOutlinedInput-root': {
                                            color: '#fff',
                                            bgcolor: 'rgba(255, 255, 255, 0.05)',
                                            '& fieldset': { borderColor: 'rgba(255, 255, 255, 0.2)' },
                                            '&:hover fieldset': { borderColor: '#00f0ff' },
                                            '&.Mui-focused fieldset': { borderColor: '#00f0ff' }
                                        }
                                    }}
                                />

                                {selectedChannel && timerActive[selectedChannel.key] && (
                                    <Box sx={{ 
                                        p: 2, 
                                        bgcolor: 'rgba(0, 240, 255, 0.12)', 
                                        borderRadius: '12px', 
                                        border: '1.5px solid rgba(0, 240, 255, 0.4)', 
                                        display: 'flex', 
                                        justifyContent: 'space-between', 
                                        alignItems: 'center',
                                        boxShadow: '0 0 16px rgba(0, 240, 255, 0.15)'
                                    }}>
                                        <Box>
                                            <Typography sx={{ color: '#00f0ff', fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 0.6 }}>
                                                <TimerIcon sx={{ fontSize: 18 }} /> Đang trong phiên đếm ngược hẹn giờ:
                                            </Typography>
                                            <Typography sx={{ color: '#fff', fontSize: '1.4rem', fontFamily: 'monospace', fontWeight: 800, mt: 0.5, letterSpacing: '1px' }}>
                                                <span style={{ color: '#00f0ff' }}>{formatRemainingTime(timerRemainingSec[selectedChannel.key] ?? 0)}</span>
                                            </Typography>
                                        </Box>
                                        <Button 
                                            size="small" 
                                            color="error" 
                                            variant="contained" 
                                            startIcon={<StopRoundedIcon />}
                                            onClick={handleCancelDialogTimer} 
                                            sx={{ 
                                                textTransform: 'none', 
                                                fontWeight: 700, 
                                                px: 1.8, 
                                                py: 0.8, 
                                                borderRadius: '8px',
                                                bgcolor: '#ff4d4f',
                                                '&:hover': { bgcolor: '#d9363e' }
                                            }}
                                        >
                                            Hủy hẹn giờ
                                        </Button>
                                    </Box>
                                )}
                            </Box>
                        )}

                        {/* Tab 2: Time Range Schedule */}
                        {dialogTab === 1 && (
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                <Typography sx={{ fontSize: '0.85rem', color: 'rgba(255, 255, 255, 0.8)' }}>
                                    Lên lịch khung giờ chuẩn 24h trong ngày. Server sẽ tự động BẬT và TẮT đúng giờ 24/7:
                                </Typography>

                                <Box sx={{ display: 'flex', gap: 2 }}>
                                    <TimePicker24h
                                        label="Bắt đầu (Bật lúc)"
                                        value={dialogStartTime}
                                        onChange={setDialogStartTime}
                                        color="#34d399"
                                    />
                                    <TimePicker24h
                                        label="Kết thúc (Tắt lúc)"
                                        value={dialogEndTime}
                                        onChange={setDialogEndTime}
                                        color="#ff4d4f"
                                    />
                                </Box>

                                {/* Quick 24h Presets */}
                                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                                    {[
                                        { label: 'Sáng (08:00 - 18:00)', s: '08:00', e: '18:00' },
                                        { label: 'Cả ngày (06:00 - 22:00)', s: '06:00', e: '22:00' },
                                        { label: 'Ban đêm (22:00 - 06:00)', s: '22:00', e: '06:00' },
                                    ].map((preset) => (
                                        <Chip
                                            key={preset.label}
                                            label={preset.label}
                                            size="small"
                                            clickable
                                            onClick={() => {
                                                setDialogStartTime(preset.s);
                                                setDialogEndTime(preset.e);
                                            }}
                                            variant={dialogStartTime === preset.s && dialogEndTime === preset.e ? 'filled' : 'outlined'}
                                            color={dialogStartTime === preset.s && dialogEndTime === preset.e ? 'primary' : 'default'}
                                            sx={{
                                                fontSize: '0.78rem',
                                                borderColor: 'rgba(52, 211, 153, 0.4)',
                                                '&:hover': { borderColor: '#34d399' }
                                            }}
                                        />
                                    ))}
                                </Box>

                                {/* Duration & Summary Card */}
                                <Box sx={{ p: 1.5, bgcolor: 'rgba(52, 211, 153, 0.08)', borderRadius: 2, border: '1px solid rgba(52, 211, 153, 0.3)' }}>
                                    <Typography sx={{ color: '#34d399', fontSize: '0.88rem', fontWeight: 700, mb: 0.5 }}>
                                        💡 Tóm tắt lịch trình:
                                    </Typography>
                                    <Typography sx={{ color: 'rgba(255, 255, 255, 0.85)', fontSize: '0.84rem', lineHeight: 1.5 }}>
                                        Kênh sẽ tự động <strong>BẬT</strong> lúc <strong>{dialogStartTime}</strong> và <strong>TẮT</strong> lúc <strong>{dialogEndTime}</strong> hàng ngày.
                                        {formatScheduleDuration(dialogStartTime, dialogEndTime) && (
                                            <span style={{ display: 'block', marginTop: '4px', color: '#00f0ff' }}>
                                                ⏳ Tổng thời gian bật: <strong>{formatScheduleDuration(dialogStartTime, dialogEndTime)}</strong>
                                            </span>
                                        )}
                                    </Typography>
                                </Box>

                                {selectedChannel && schedules[selectedChannel.key]?.active && (
                                    <Box sx={{ p: 1.5, bgcolor: 'rgba(16, 185, 129, 0.1)', borderRadius: 2, border: '1px solid rgba(16, 185, 129, 0.35)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <Box>
                                            <Typography sx={{ color: '#34d399', fontSize: '0.85rem', fontWeight: 700 }}>
                                                🕒 Đang chạy lịch: {schedules[selectedChannel.key]?.startTime} ➔ {schedules[selectedChannel.key]?.endTime}
                                            </Typography>
                                        </Box>
                                        <Button size="small" color="error" variant="outlined" onClick={handleCancelSchedule} sx={{ textTransform: 'none', py: 0.3, px: 1 }}>
                                            Hủy lịch trình
                                        </Button>
                                    </Box>
                                )}
                            </Box>
                        )}
                    </DialogContent>

                    <DialogActions sx={{ px: 2, py: 1.5 }}>
                        <Button onClick={handleCloseTimerDialog} sx={{ color: 'rgba(255, 255, 255, 0.6)', textTransform: 'none' }}>
                            Đóng
                        </Button>
                        {dialogTab === 0 ? (
                            <Button
                                variant="contained"
                                onClick={handleApplyDialogTimer}
                                disabled={!dialogMinutes || parseInt(dialogMinutes, 10) <= 0}
                                sx={{
                                    bgcolor: '#00f0ff',
                                    color: '#000',
                                    fontWeight: 700,
                                    textTransform: 'none',
                                    '&:hover': { bgcolor: '#33f3ff' }
                                }}
                            >
                                Bắt đầu hẹn giờ ({dialogMinutes} phút)
                            </Button>
                        ) : (
                            <Button
                                variant="contained"
                                onClick={handleApplySchedule}
                                disabled={!dialogStartTime || !dialogEndTime}
                                sx={{
                                    bgcolor: '#10b981',
                                    color: '#fff',
                                    fontWeight: 700,
                                    textTransform: 'none',
                                    '&:hover': { bgcolor: '#059669' }
                                }}
                            >
                                Lưu & Kích hoạt lịch
                            </Button>
                        )}
                    </DialogActions>
                </Dialog>
            </Box>
        );
    };

    return (
        <WidgetContainer editMode={editMode || false} id={item.id} onDelete={onDelete} onEdit={onEdit} onDuplicate={onDuplicate}>
            {renderContent()}
        </WidgetContainer>
    );
};
