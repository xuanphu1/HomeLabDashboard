import React, { useEffect, useState } from 'react';
import { Grid2 as Grid, Typography, Button, Box, IconButton, Chip, FormControlLabel, Switch, Tooltip } from '@mui/material';
import { TextFieldElement } from 'react-hook-form-mui';
import { useFormContext, useFieldArray } from 'react-hook-form';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import DevicesIcon from '@mui/icons-material/Devices';
import WifiIcon from '@mui/icons-material/Wifi';
import { FormValues } from '../AddEditForm/types';
import { DashApi } from '../../../api/dash-api';

export const HttpControlConfig = () => {
    const { control, setValue, watch } = useFormContext<FormValues>();
    const { fields, append, remove } = useFieldArray({
        control,
        name: 'control_channels'
    });

    const currentDeviceName = watch('control_deviceName');
    const [connectedDevices, setConnectedDevices] = useState<any[]>([]);

    // Fetch active connected clients on server
    useEffect(() => {
        const fetchClients = async () => {
            try {
                const list = await DashApi.fetchWsDevicesList();
                setConnectedDevices(list || []);
            } catch (err) {
                console.error('Failed to load active WS devices:', err);
            }
        };
        fetchClients();
    }, []);

    const initializedRef = React.useRef(false);

    // Auto-generate channel key slug with _channel suffix
    const toChannelKey = (name: string): string => {
        if (!name) return '';
        let slug = name
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[đĐ]/g, 'd')
            .replace(/[^a-z0-9]+/g, '_')
            .replace(/^_+|_+$/g, '');
        if (!slug) return '';
        if (!slug.endsWith('_channel')) {
            slug += '_channel';
        }
        return slug;
    };

    // Initialize with 1 default channel ONLY if creating a brand new widget and no channels exist
    useEffect(() => {
        if (initializedRef.current) return;
        initializedRef.current = true;

        if (!currentDeviceName) {
            setValue('control_deviceName', 'ESP32_Device');
            const currentShortcut = watch('shortcutName');
            if (!currentShortcut || currentShortcut.startsWith('Item ')) {
                setValue('shortcutName', 'ESP32_Device');
            }
        }

        // Only append 1 generic channel if no channels exist at all
        if (fields.length === 0) {
            append({ name: 'Relay 1', key: 'relay_1_channel', allowTimer: true });
        }
    }, [currentDeviceName, fields.length, append, setValue]);

    const inputSx = {
        '& .MuiInputLabel-root': {
            color: '#ffffff',
            fontSize: '1rem',
            fontWeight: 600,
            '&.Mui-focused': { color: '#00f0ff' }
        },
        '& .MuiOutlinedInput-root': {
            color: '#ffffff',
            fontSize: '1.05rem',
            bgcolor: 'rgba(255, 255, 255, 0.05)',
            '& fieldset': { borderColor: 'rgba(255, 255, 255, 0.35)', borderWidth: '1.5px' },
            '&:hover fieldset': { borderColor: 'rgba(255, 255, 255, 0.7)' },
            '&.Mui-focused fieldset': { borderColor: '#00f0ff', borderWidth: '2px' }
        },
        '& .MuiFormHelperText-root': {
            color: 'rgba(255, 255, 255, 0.85)',
            fontSize: '0.88rem',
            fontWeight: 400,
            mt: 0.5
        }
    };

    return (
        <Grid container spacing={2.5} sx={{ width: '100%', mt: 1 }}>
            {/* Header info */}
            <Grid size={12}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 0.8 }}>
                    <DevicesIcon sx={{ color: '#00f0ff', fontSize: 28 }} />
                    <Typography sx={{ fontWeight: 700, color: '#ffffff', fontSize: '1.25rem' }}>
                        Cấu hình Thiết bị & Kênh điều khiển (WebSocket / WSS)
                    </Typography>
                </Box>
                <Typography sx={{ color: 'rgba(255, 255, 255, 0.9)', fontSize: '1rem', lineHeight: 1.6 }}>
                    Quản lý theo <strong style={{ color: '#00f0ff' }}>Name Device (Client ID)</strong> của ESP32. ESP32 sẽ kết nối qua WebSocket tới server và tự động đồng bộ trạng thái hai chiều theo thời gian thực.
                </Typography>
            </Grid>

            {/* Device Name input */}
            <Grid size={12}>
                <TextFieldElement
                    name="control_deviceName"
                    label="Name Device (Client ID)"
                    required
                    fullWidth
                    size="small"
                    helperText="Tên định danh con client ESP32 gửi lên khi kết nối (ví dụ: ESP32_Aquarium, MeshGateway_01)"
                    sx={inputSx}
                    onChange={(e) => {
                        const val = e.target.value;
                        const currentShortcut = watch('shortcutName');
                        if (!currentShortcut || currentShortcut.startsWith('Item ') || currentShortcut === 'ESP32_Device') {
                            setValue('shortcutName', val);
                        }
                    }}
                />
            </Grid>

            {/* Detected online clients */}
            {connectedDevices.length > 0 && (
                <Grid size={12}>
                    <Box sx={{ p: 1.5, bgcolor: 'rgba(0, 240, 255, 0.08)', borderRadius: 2, border: '1.5px solid rgba(0, 240, 255, 0.35)' }}>
                        <Typography sx={{ color: '#00f0ff', fontWeight: 700, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
                            <WifiIcon sx={{ fontSize: 18 }} /> Thiết bị ESP32 đang kết nối vào Server (Click để chọn):
                        </Typography>
                        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                            {connectedDevices.map((dev: any) => (
                                <Tooltip key={dev.deviceId} title={`IP: ${dev.ip || 'N/A'}`}>
                                    <Chip
                                        label={dev.deviceId}
                                        color={currentDeviceName === dev.deviceId ? 'primary' : 'default'}
                                        variant={currentDeviceName === dev.deviceId ? 'filled' : 'outlined'}
                                        onClick={() => {
                                            setValue('control_deviceName', dev.deviceId, { shouldDirty: true, shouldValidate: true });
                                            const currentShortcut = watch('shortcutName');
                                            if (!currentShortcut || currentShortcut.startsWith('Item ') || currentShortcut === 'ESP32_Device') {
                                                setValue('shortcutName', dev.deviceId, { shouldDirty: true });
                                            }
                                        }}
                                        size="medium"
                                        sx={{ cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem' }}
                                    />
                                </Tooltip>
                            ))}
                        </Box>
                    </Box>
                </Grid>
            )}

            {/* Sub-channels section */}
            <Grid size={12}>
                <Typography sx={{ fontWeight: 700, color: '#ffffff', fontSize: '1.2rem', mt: 1.5, mb: 0.5 }}>
                    Các mục nhỏ bật/tắt (Channels / Relays)
                </Typography>
                <Typography sx={{ color: 'rgba(255, 255, 255, 0.9)', fontSize: '0.98rem', display: 'block', mb: 1.5 }}>
                    Cấu hình từng nút bật/tắt con tương ứng với các relay hoặc ngoại vi trên con ESP32 này.
                </Typography>
            </Grid>

            {fields.map((field, index) => {
                const allowTimer = watch(`control_channels.${index}.allowTimer`);

                return (
                    <Box 
                        key={field.id} 
                        sx={{ 
                            width: '100%', 
                            p: 2.5, 
                            border: '1.5px solid rgba(255, 255, 255, 0.18)', 
                            borderRadius: '12px', 
                            mb: 2,
                            bgcolor: 'rgba(255, 255, 255, 0.05)',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.25)'
                        }}
                    >
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                            <Typography sx={{ fontWeight: 700, color: '#00f0ff', fontSize: '1.15rem' }}>
                                {`Mục ${index + 1}: ${watch(`control_channels.${index}.name`) || 'Chưa đặt tên'}`}
                            </Typography>
                            <IconButton 
                                size="medium" 
                                sx={{ color: '#ff4d4f', '&:hover': { bgcolor: 'rgba(255, 77, 79, 0.15)' } }}
                                onClick={() => remove(index)}
                                disabled={fields.length === 1}
                            >
                                <DeleteIcon fontSize="medium" />
                            </IconButton>
                        </Box>

                        <Grid container spacing={2.5}>
                            <Grid size={{ xs: 12, sm: 6 }}>
                                <TextFieldElement
                                    name={`control_channels.${index}.name`}
                                    label="Tên hiển thị (Label)"
                                    required
                                    fullWidth
                                    size="small"
                                    helperText="Ví dụ: Filter, Đèn Lọc, Máy Bơm, Oxy"
                                    sx={inputSx}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        const autoKey = toChannelKey(val);
                                        setValue(`control_channels.${index}.key`, autoKey, { shouldDirty: true, shouldValidate: true });
                                    }}
                                />
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                                <TextFieldElement
                                    name={`control_channels.${index}.key`}
                                    label="Mã kênh (Channel Key)"
                                    required
                                    fullWidth
                                    size="small"
                                    helperText="Mã gửi xuống ESP32 (tự động thêm _channel: filter_channel, den_loc_channel)"
                                    sx={inputSx}
                                />
                            </Grid>
                            <Grid size={12}>
                                <FormControlLabel
                                    control={
                                        <Switch
                                            checked={allowTimer !== false}
                                            onChange={(e) => setValue(`control_channels.${index}.allowTimer`, e.target.checked)}
                                            color="primary"
                                            size="medium"
                                        />
                                    }
                                    label={
                                        <Typography sx={{ fontSize: '1rem', color: '#ffffff', fontWeight: 500, ml: 0.5 }}>
                                            Kích hoạt tính năng Hẹn giờ (Timer) cho mục này
                                        </Typography>
                                    }
                                />
                            </Grid>
                        </Grid>
                    </Box>
                );
            })}

            {/* Add Channel Button */}
            <Grid size={12}>
                <Button 
                    startIcon={<AddIcon sx={{ fontSize: 22 }} />} 
                    variant="outlined" 
                    onClick={() => {
                        const nextNum = fields.length + 1;
                        const defaultName = `Thiết bị ${nextNum}`;
                        append({ 
                            name: defaultName, 
                            key: toChannelKey(defaultName),
                            allowTimer: true
                        });
                    }}
                    fullWidth
                    sx={{ 
                        borderRadius: '10px', 
                        textTransform: 'none', 
                        fontWeight: 700, 
                        fontSize: '1rem', 
                        color: '#00f0ff',
                        borderColor: 'rgba(0, 240, 255, 0.5)',
                        borderWidth: '1.5px',
                        py: 1.2,
                        '&:hover': {
                            borderColor: '#00f0ff',
                            borderWidth: '1.5px',
                            bgcolor: 'rgba(0, 240, 255, 0.1)'
                        }
                    }}
                >
                    + Thêm mục bật tắt mới
                </Button>
            </Grid>
        </Grid>
    );
};
