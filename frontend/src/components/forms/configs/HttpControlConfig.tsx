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

    // Initialize with default channels if empty
    useEffect(() => {
        if (!currentDeviceName) {
            setValue('control_deviceName', 'ESP32_Aquarium');
        }

        if (fields.length === 0) {
            append([
                { name: 'Đèn Lọc', key: 'DenLoc', allowTimer: true },
                { name: 'Lọc Nước', key: 'Loc', allowTimer: true }
            ]);
        }
    }, [fields.length, currentDeviceName, append, setValue]);

    return (
        <Grid container spacing={2.5} sx={{ width: '100%', mt: 1 }}>
            {/* Header info */}
            <Grid size={12}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                    <DevicesIcon sx={{ color: '#00f0ff' }} />
                    <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                        Cấu hình Thiết bị & Kênh điều khiển (WebSocket / WSS)
                    </Typography>
                </Box>
                <Typography variant="body2" color="text.secondary">
                    Quản lý theo <strong>Name Device (Client ID)</strong> của ESP32. ESP32 sẽ kết nối qua WebSocket tới server và tự động đồng bộ trạng thái hai chiều theo thời gian thực.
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
                />
            </Grid>

            {/* Detected online clients */}
            {connectedDevices.length > 0 && (
                <Grid size={12}>
                    <Box sx={{ p: 1.5, bgcolor: 'rgba(0, 240, 255, 0.05)', borderRadius: 2, border: '1px solid rgba(0, 240, 255, 0.2)' }}>
                        <Typography variant="caption" sx={{ color: '#00f0ff', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
                            <WifiIcon sx={{ fontSize: 16 }} /> Thiết bị ESP32 đang kết nối vào Server (Click để chọn):
                        </Typography>
                        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                            {connectedDevices.map((dev: any) => (
                                <Tooltip key={dev.deviceId} title={`IP: ${dev.ip || 'N/A'}`}>
                                    <Chip
                                        label={dev.deviceId}
                                        color={currentDeviceName === dev.deviceId ? 'primary' : 'default'}
                                        variant={currentDeviceName === dev.deviceId ? 'filled' : 'outlined'}
                                        onClick={() => setValue('control_deviceName', dev.deviceId)}
                                        size="small"
                                        sx={{ cursor: 'pointer', fontWeight: 600 }}
                                    />
                                </Tooltip>
                            ))}
                        </Box>
                    </Box>
                </Grid>
            )}

            {/* Sub-channels section */}
            <Grid size={12}>
                <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mt: 1, mb: 0.5 }}>
                    Các mục nhỏ bật/tắt (Channels / Relays)
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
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
                            p: 2, 
                            border: '1px solid', 
                            borderColor: 'divider', 
                            borderRadius: '12px', 
                            mb: 1.5,
                            bgcolor: 'background.paper',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                        }}
                    >
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#00f0ff' }}>
                                {`Mục ${index + 1}: ${watch(`control_channels.${index}.name`) || 'Chưa đặt tên'}`}
                            </Typography>
                            <IconButton 
                                size="small" 
                                color="error" 
                                onClick={() => remove(index)}
                                disabled={fields.length === 1}
                            >
                                <DeleteIcon fontSize="small" />
                            </IconButton>
                        </Box>

                        <Grid container spacing={2}>
                            <Grid size={{ xs: 12, sm: 6 }}>
                                <TextFieldElement
                                    name={`control_channels.${index}.name`}
                                    label="Tên hiển thị (Label)"
                                    required
                                    fullWidth
                                    size="small"
                                    helperText="Ví dụ: Đèn Lọc, Máy Bơm, Oxy"
                                />
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                                <TextFieldElement
                                    name={`control_channels.${index}.key`}
                                    label="Mã kênh (Channel Key)"
                                    required
                                    fullWidth
                                    size="small"
                                    helperText="Mã gửi xuống ESP32 (ví dụ: DenLoc, Loc, relay_1)"
                                />
                            </Grid>
                            <Grid size={12}>
                                <FormControlLabel
                                    control={
                                        <Switch
                                            checked={allowTimer !== false}
                                            onChange={(e) => setValue(`control_channels.${index}.allowTimer`, e.target.checked)}
                                            color="primary"
                                            size="small"
                                        />
                                    }
                                    label={
                                        <Typography variant="body2" sx={{ fontSize: '0.85rem' }}>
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
                    startIcon={<AddIcon />} 
                    variant="outlined" 
                    onClick={() => {
                        append({ 
                            name: `Thiết bị ${fields.length + 1}`, 
                            key: `channel_${fields.length + 1}`,
                            allowTimer: true
                        });
                    }}
                    fullWidth
                    sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600, py: 1 }}
                >
                    + Thêm mục bật tắt mới
                </Button>
            </Grid>
        </Grid>
    );
};
