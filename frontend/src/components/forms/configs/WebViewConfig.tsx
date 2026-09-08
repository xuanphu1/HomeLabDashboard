import React, { useEffect } from 'react';
import { Grid2 as Grid, Typography, Box, FormControlLabel, Switch, Chip } from '@mui/material';
import { TextFieldElement } from 'react-hook-form-mui';
import { useFormContext } from 'react-hook-form';
import LanguageIcon from '@mui/icons-material/Language';
import ZoomOutIcon from '@mui/icons-material/ZoomOut';
import { FormValues } from '../AddEditForm/types';

export const WebViewConfig = () => {
    const { setValue, watch } = useFormContext<FormValues>();
    const allowInteractive = watch('webview_allowInteractive');
    const height = watch('webview_height');
    const scale = watch('webview_scale');

    useEffect(() => {
        if (!height) {
            setValue('webview_height', 320);
        }
        if (scale === undefined) {
            setValue('webview_scale', 0.5);
        }
    }, [height, scale, setValue]);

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

    const currentScale = scale !== undefined ? Number(scale) : 0.5;

    return (
        <Grid container spacing={2.5} sx={{ width: '100%', mt: 1 }}>
            {/* Header info */}
            <Grid size={12}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 0.8 }}>
                    <LanguageIcon sx={{ color: '#00f0ff', fontSize: 28 }} />
                    <Typography sx={{ fontWeight: 700, color: '#ffffff', fontSize: '1.25rem' }}>
                        Cấu hình Web View (Nhúng Web & Mở Tab Mới)
                    </Typography>
                </Box>
                <Typography sx={{ color: 'rgba(255, 255, 255, 0.9)', fontSize: '1rem', lineHeight: 1.6 }}>
                    Nhập địa chỉ URL của trang web bạn muốn nhúng (Camera, Home Assistant, Router, Web App...). <strong style={{ color: '#00f0ff' }}>Khi ấn vào widget, hệ thống sẽ tự động mở trang web đó ở một tab mới.</strong>
                </Typography>
            </Grid>

            {/* Website URL input */}
            <Grid size={12}>
                <TextFieldElement
                    name="webview_url"
                    label="Địa chỉ Website (URL) *"
                    required
                    fullWidth
                    size="small"
                    placeholder="http://192.168.1.1 hoặc https://example.com"
                    helperText="URL trang web cần nhúng và truy cập (hỗ trợ cả http và https)"
                    sx={inputSx}
                />
            </Grid>

            {/* Title / Label input */}
            <Grid size={{ xs: 12, sm: 8 }}>
                <TextFieldElement
                    name="webview_title"
                    label="Tiêu đề hiển thị (Tùy chọn)"
                    fullWidth
                    size="small"
                    helperText="Tên gợi nhớ trên thanh tiêu đề của widget (ví dụ: Camera Hồ Cá, Router Admin)"
                    sx={inputSx}
                />
            </Grid>

            {/* Height input */}
            <Grid size={{ xs: 12, sm: 4 }}>
                <TextFieldElement
                    name="webview_height"
                    label="Chiều cao khung (px)"
                    type="number"
                    fullWidth
                    size="small"
                    helperText="Mặc định: 320px"
                    sx={inputSx}
                />
            </Grid>

            {/* Scale / Zoom setting */}
            <Grid size={12}>
                <Box sx={{ p: 2, bgcolor: 'rgba(255, 255, 255, 0.04)', borderRadius: 2, border: '1px solid rgba(255, 255, 255, 0.15)' }}>
                    <Typography sx={{ fontSize: '1rem', color: '#ffffff', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                        <ZoomOutIcon sx={{ color: '#00f0ff', fontSize: 20 }} /> Tỉ lệ thu nhỏ trang web (Zoom / Scale):
                    </Typography>
                    <Typography sx={{ color: 'rgba(255, 255, 255, 0.8)', fontSize: '0.88rem', mb: 1.5, lineHeight: 1.5 }}>
                        Thu nhỏ giao diện web lại để hiển thị đầy đủ bố cục Desktop trong khung widget thay vì bị cắt góc:
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                        {[
                            { label: '40% (Thu nhỏ cực đại)', val: 0.4 },
                            { label: '50% (Khuyên dùng - Chuẩn Desktop)', val: 0.5 },
                            { label: '60% (Thu nhỏ vừa)', val: 0.6 },
                            { label: '75% (Thu nhỏ nhẹ)', val: 0.75 },
                            { label: '100% (Kích thước gốc)', val: 1.0 }
                        ].map(item => (
                            <Chip
                                key={item.val}
                                label={item.label}
                                onClick={() => setValue('webview_scale', item.val)}
                                color={currentScale === item.val ? 'primary' : 'default'}
                                variant={currentScale === item.val ? 'filled' : 'outlined'}
                                sx={{ 
                                    cursor: 'pointer', 
                                    fontWeight: 600,
                                    fontSize: '0.85rem',
                                    color: currentScale === item.val ? '#000000' : '#ffffff',
                                    borderColor: currentScale === item.val ? '#00f0ff' : 'rgba(255, 255, 255, 0.35)',
                                    bgcolor: currentScale === item.val ? '#00f0ff' : 'transparent',
                                    '&:hover': {
                                        borderColor: '#00f0ff'
                                    }
                                }}
                            />
                        ))}
                    </Box>
                </Box>
            </Grid>

            {/* Interactive mode switch */}
            <Grid size={12}>
                <Box sx={{ p: 2, bgcolor: 'rgba(255, 255, 255, 0.04)', borderRadius: 2, border: '1px solid rgba(255, 255, 255, 0.15)' }}>
                    <FormControlLabel
                        control={
                            <Switch
                                checked={allowInteractive === true}
                                onChange={(e) => setValue('webview_allowInteractive', e.target.checked)}
                                color="primary"
                            />
                        }
                        label={
                            <Typography sx={{ fontSize: '1rem', color: '#ffffff', fontWeight: 500 }}>
                                Chế độ tương tác trực tiếp (Cho phép click/cuộn trang bên trong widget)
                            </Typography>
                        }
                    />
                    <Typography sx={{ color: 'rgba(255, 255, 255, 0.75)', fontSize: '0.85rem', mt: 0.5, ml: 4 }}>
                        {allowInteractive
                            ? 'Đang BẬT: Bạn có thể cuộn và click link trực tiếp trong widget. Để mở tab mới, hãy bấm nút "Mở tab mới" ở góc trên.'
                            : 'Đang TẮT (Mặc định): Bấm vào bất kỳ vị trí nào trên widget sẽ mở ngay trang web ở tab mới.'}
                    </Typography>
                </Box>
            </Grid>
        </Grid>
    );
};
