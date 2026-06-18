export enum COLORS {
    GRAY = '#2e2e2e',
    DARK_GRAY = '#242424',
    LIGHT_GRAY = '#c9c9c9',
    LIGHT_GRAY_TRANSPARENT = 'rgba(201, 201, 201, 0.8)',
    LIGHT_GRAY_HOVER = '#767676',
    PURPLE = '#734CDE',
    TRANSPARENT_GRAY = 'rgba(46,46,46, .7)',
    TRANSPARENT_DARK_GRAY = 'rgba(46,46,46, .9)',
    BORDER = '#424242',
    NEON_CYAN = '#00f0ff',
    NEON_PURPLE = '#b829ff',
    DEEP_GLASS = 'rgba(10, 15, 30, 0.45)',
    GLASS_BORDER = 'rgba(100, 200, 255, 0.15)'
}

export const styles = {
    vcenter: { display: 'flex', justifyContent: 'center', alignContent: 'center', flexDirection: 'column' },
    center: { display: 'flex', justifyContent: 'center', alignItems: 'center', flexDirection: 'row' },
    widgetContainer: { backgroundColor: COLORS.DEEP_GLASS, borderRadius: '12px', border: `1px solid ${COLORS.GLASS_BORDER}`, height: '14rem', backdropFilter: 'blur(12px)' },
};
