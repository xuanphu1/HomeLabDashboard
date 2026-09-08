import { Box, Typography } from '@mui/material';
import React, { useEffect, useState } from 'react';
import { FaBolt, FaPlug, FaLightbulb, FaWaveSquare, FaCalendarDay, FaCalendarDays } from 'react-icons/fa6';
import { DashApi } from '../../../../../api/dash-api';
import { COLORS } from '../../../../../theme/styles';

type PowerConfig = {
    apiUrl: string;
    apiToken?: string;
    isCustomApi?: boolean;
    pathPower?: string;
    pathVoltage?: string;
    pathCurrent?: string;
    pathEnergyTotal?: string;
    pathEnergyToday?: string;
    showLabel?: boolean;
};

type Props = {
    config?: PowerConfig;
};

function resolvePath(obj: any, path: string): number | string | undefined {
    if (!obj || !path) return undefined;
    return path.split('.').reduce((prev, curr) => prev && prev[curr], obj);
}

export const PowerMonitorWidget = ({ config }: Props) => {
    const [power, setPower] = useState<number>(0);
    const [voltage, setVoltage] = useState<number>(0);
    const [current, setCurrent] = useState<number>(0);
    const [energy, setEnergy] = useState<number>(0);
    const [energyToday, setEnergyToday] = useState<number>(0);
    const [powerHistory, setPowerHistory] = useState<number[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<boolean>(false);

    useEffect(() => {
        let isMounted = true;

        const fetchData = async () => {
            if (!config?.apiUrl) {
                setLoading(false);
                return;
            }

            try {
                const rawData = await DashApi.fetchPowerData(config.apiUrl, config.apiToken);
                
                if (isMounted && rawData) {
                    let data = rawData;
                    if (typeof rawData === 'string') {
                        try {
                            data = JSON.parse(rawData);
                        } catch (e) {
                            console.error('Failed to parse power data as JSON', e);
                        }
                    }
                    
                    const p = resolvePath(data, config.pathPower || 'StatusSNS.ENERGY.Power');
                    const v = resolvePath(data, config.pathVoltage || 'StatusSNS.ENERGY.Voltage');
                    const c = resolvePath(data, config.pathCurrent || 'StatusSNS.ENERGY.Current');
                    const e = resolvePath(data, config.pathEnergyTotal || 'StatusSNS.ENERGY.Total');
                    const etoday = resolvePath(data, config.pathEnergyToday || 'StatusSNS.ENERGY.Today');

                    // If all values are undefined, it might be an error response
                    if (p === undefined && v === undefined && c === undefined && e === undefined && etoday === undefined) {
                        console.warn('All power metrics resolved to undefined. Check your JSON paths.');
                    }

                    if (p !== undefined) {
                        const numP = Number(p);
                        setPower(numP);
                        setPowerHistory(prev => {
                            const newHist = [...prev, numP];
                            if (newHist.length > 120) newHist.shift(); // keep last 120 seconds for smooth scrolling
                            return newHist;
                        });
                    }
                    if (v !== undefined) setVoltage(Number(v));
                    if (c !== undefined) setCurrent(Number(c));
                    if (e !== undefined) setEnergy(Number(e));
                    if (etoday !== undefined) setEnergyToday(Number(etoday));
                    
                    setError(false);
                } else if (isMounted && !rawData) {
                    setError(true);
                }
            } catch (err) {
                if (isMounted) setError(true);
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        fetchData();
        const interval = setInterval(fetchData, 1000); // Poll every 1 second

        return () => {
            isMounted = false;
            clearInterval(interval);
        };
    }, [config]);

    const showLabel = config?.showLabel !== false;

    const renderBar = (label: string, value: number, unit: string, max: number, color: string, icon: React.ReactNode) => {
        const percentage = Math.min(100, Math.max(0, (value / max) * 100));
        return (
            <Box sx={{ width: '100%', mb: 1.8 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.8 }}>
                    <Typography variant='body2' sx={{ fontSize: 13, color: 'rgba(255, 255, 255, 0.9)', display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Box sx={{ color, display: 'flex', alignItems: 'center' }}>{icon}</Box> {label}
                    </Typography>
                    <Typography variant='body2' sx={{ fontSize: 13, fontWeight: 600, color }}>
                        {value.toFixed(label === 'Current' || label.includes('Energy') ? 2 : 1)} {unit}
                    </Typography>
                </Box>
                <Box sx={{ width: '100%', height: 10, borderRadius: 5, backgroundColor: 'rgba(255, 255, 255, 0.1)', overflow: 'hidden' }}>
                    <Box
                        sx={{
                            width: `${percentage}%`,
                            background: `linear-gradient(90deg, ${color}40 0%, ${color} 100%)`,
                            boxShadow: `0 0 8px ${color}80`,
                            height: '100%',
                            borderRadius: 5,
                            transition: 'width 0.5s ease-in-out'
                        }}
                    />
                </Box>
            </Box>
        );
    };

    const renderSparkline = () => {
        if (powerHistory.length < 2) return null;
        const maxVal = Math.max(...powerHistory, 100);
        const minVal = 0;
        
        const width = 100;
        const height = 100;
        
        const points = powerHistory.map((d, i) => {
            const x = (i / (powerHistory.length - 1)) * width;
            const y = height - ((d - minVal) / (maxVal - minVal)) * height;
            return `${x},${y}`;
        });
        
        const fillPathData = `M 0,${height} L ${points.join(' L ')} L ${width},${height} Z`;
        const pathData = `M ${points.join(' L ')}`;

        return (
            <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 0, opacity: 0.15, pointerEvents: 'none' }}>
                <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
                    <defs>
                        <linearGradient id="sparkline-gradient" x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0%" stopColor={COLORS.NEON_CYAN} stopOpacity={1} />
                            <stop offset="100%" stopColor={COLORS.NEON_CYAN} stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <path d={fillPathData} fill="url(#sparkline-gradient)" />
                    <path d={pathData} fill="none" stroke={COLORS.NEON_CYAN} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                </svg>
            </Box>
        );
    };

    return (
        <Box sx={{ p: 2, height: '100%', width: '100%', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' }}>
            {renderSparkline()}
            <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', height: '100%' }}>
                {showLabel && (
                    <Typography variant="h6" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                        <FaBolt color={COLORS.NEON_CYAN} />
                        Power Monitor
                    </Typography>
                )}

            <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', width: '100%' }}>
                {loading && !error && (
                    <Typography variant="body2" color="text.secondary" align="center">Loading data...</Typography>
                )}
                
                {error && (
                    <Typography variant="body2" color="error.main" align="center">Failed to fetch data</Typography>
                )}
                
                {!loading && !error && (
                    <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%', width: '100%', px: 0.5 }}>
                        {renderBar('Power', power, 'W', 3000, COLORS.NEON_CYAN, <FaLightbulb />)}
                        {renderBar('Voltage', voltage, 'V', 250, '#b829ff', <FaBolt />)}
                        {renderBar('Current', current, 'A', 16, '#ffaa00', <FaWaveSquare />)}
                        {renderBar('Energy Today', energyToday, 'kWh', energyToday > 10 ? energyToday * 1.5 : 10, '#ff00aa', <FaCalendarDay />)}
                        {renderBar('Energy Total', energy, 'kWh', energy > 100 ? energy * 1.5 : 100, '#00ffaa', <FaCalendarDays />)}
                    </Box>
                )}
            </Box>
            </Box>
        </Box>
    );
};
