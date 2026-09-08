import React from 'react';
import { Grid2 as Grid, Typography, Box } from '@mui/material';
import { useFormContext } from 'react-hook-form';
import { TextFieldElement, CheckboxElement } from 'react-hook-form-mui';
import { FormValues } from '../AddEditForm/types';

export const PowerMonitorConfig = () => {
    const { watch } = useFormContext<FormValues>();
    const isCustomApi = watch('power_isCustomApi') || false;

    return (
        <Grid container spacing={2} sx={{ width: '100%', mt: 2 }}>
            <Grid size={12}>
                <Typography variant="subtitle1" sx={{ mt: 2, mb: 1, fontWeight: 'bold' }}>API Configuration</Typography>
            </Grid>

            <Grid size={12}>
                <TextFieldElement
                    name="power_apiUrl"
                    label="API URL"
                    required
                    fullWidth
                    size="small"
                    helperText="e.g. http://192.168.1.100/cm?cmnd=Status%208 (Tasmota) or http://homeassistant:8123/api/states/..."
                />
            </Grid>

            <Grid size={12}>
                <TextFieldElement
                    name="power_apiToken"
                    label="Auth Token / API Key (Optional)"
                    fullWidth
                    size="small"
                    helperText="Bearer token or API key if required by the endpoint"
                    type="password"
                />
            </Grid>

            <Grid size={12}>
                <CheckboxElement
                    name="power_isCustomApi"
                    label="Use Custom JSON Paths (Enable if not using Tasmota default)"
                />
            </Grid>

            {isCustomApi && (
                <>
                    <Grid size={12}>
                        <Typography variant="subtitle1" sx={{ mt: 2, mb: 1, fontWeight: 'bold' }}>JSON Data Mapping</Typography>
                    </Grid>
                    
                    <Grid size={6}>
                        <TextFieldElement
                            name="power_pathPower"
                            label="Power (W) JSON Path"
                            required
                            fullWidth
                            size="small"
                            helperText="e.g. StatusSNS.ENERGY.Power or state"
                        />
                    </Grid>
                    <Grid size={6}>
                        <TextFieldElement
                            name="power_pathVoltage"
                            label="Voltage (V) JSON Path"
                            fullWidth
                            size="small"
                            helperText="e.g. StatusSNS.ENERGY.Voltage"
                        />
                    </Grid>
                    <Grid size={6}>
                        <TextFieldElement
                            name="power_pathCurrent"
                            label="Current (A) JSON Path"
                            fullWidth
                            size="small"
                            helperText="e.g. StatusSNS.ENERGY.Current"
                        />
                    </Grid>
                    <Grid size={6}>
                        <TextFieldElement
                            name="power_pathEnergyTotal"
                            label="Energy Total (kWh) JSON Path"
                            fullWidth
                            size="small"
                            helperText="e.g. StatusSNS.ENERGY.Total"
                        />
                    </Grid>
                    <Grid size={6}>
                        <TextFieldElement
                            name="power_pathEnergyToday"
                            label="Energy Today (kWh) JSON Path"
                            fullWidth
                            size="small"
                            helperText="e.g. StatusSNS.ENERGY.Today"
                        />
                    </Grid>
                </>
            )}
        </Grid>
    );
};
