import { Box, Stack, Tooltip, Typography } from '@mui/material';
import React from 'react';

import { useIsMobile } from '../../../../../hooks/useIsMobile';
import { theme } from '../../../../../theme/theme';



export interface DiskUsageBarProps {
  totalSpace: number; // Total disk space in GB
  usedSpace: number;  // Used disk space in GB
  usedPercentage: number;
}

// Helper function to format space dynamically (GB or TB)
const formatSpace = (space: number): string => {
    if (space > 0) {
        return space >= 1000 ? `${(space / 1000)} TB` : `${space} GB`;
    }

    return '0 GB';
};

export const DiskUsageBar: React.FC<DiskUsageBarProps> = ({ totalSpace, usedSpace, usedPercentage }) => {
    const freeSpace = totalSpace - usedSpace;
    const freePercentage = 100 - usedPercentage;
    const isMobile = useIsMobile();
    return (
        <Box sx={{ width: '100%', px: 1, display: 'flex', alignItems: 'center' }}>
            <Box sx={{ mr: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', width: 24, height: 24, border: '1px solid rgba(255,255,255,0.2)', borderRadius: '4px', color: 'rgba(255,255,255,0.7)' }}>
                {/* SVG icon resembling a drive/phone from screenshot */}
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect>
                    <line x1="12" y1="18" x2="12.01" y2="18"></line>
                </svg>
            </Box>
            
            <Box sx={{ flexGrow: 1 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', mb: 0.5 }}>
                    <Typography variant='body2' sx={{ fontSize: { xs: 12, md: 12 }, color: 'rgba(255, 255, 255, 0.9)' }}>
                        Disk Usage
                    </Typography>
                    <Typography variant='body2' sx={{ fontSize: { xs: 11, md: 12 }, fontWeight: 600, color: '#e0b0ff' }}>
                        {usedPercentage.toFixed(1)}%
                    </Typography>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Stack direction='row' sx={{ flexGrow: 1, height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: 'rgba(255, 255, 255, 0.1)', position: 'relative' }}>
                        {/* Used Space Tooltip */}
                        <Tooltip title={`Used: ${formatSpace(usedSpace)}`} arrow slotProps={{ tooltip: { sx: { fontSize: 14 } } }}>
                            <Box
                                sx={{
                                    width: `${usedPercentage}%`,
                                    background: 'linear-gradient(90deg, #734CDE 0%, #b829ff 50%, #00f0ff 100%)',
                                    boxShadow: '0 0 8px rgba(0, 240, 255, 0.3)',
                                    height: '100%',
                                    cursor: 'pointer',
                                    borderRadius: 3
                                }}
                            />
                        </Tooltip>

                        {/* Free Space Tooltip */}
                        <Tooltip title={`Free: ${formatSpace(freeSpace)}`} arrow slotProps={{ tooltip: { sx: { fontSize: 14 } } }}>
                            <Box sx={{ width: `${freePercentage}%`, backgroundColor: 'transparent', height: '100%', cursor: 'pointer' }} />
                        </Tooltip>
                    </Stack>
                    <Typography sx={{ fontSize: 10, color: 'rgba(255, 255, 255, 0.5)', ml: 2, whiteSpace: 'nowrap' }}>
                        {formatSpace(usedSpace)} / {formatSpace(totalSpace)}
                    </Typography>
                </Box>
            </Box>
        </Box>
    );
};
