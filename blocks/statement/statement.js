function applySectionGlow(section) {
    const glowMap = {
        glowWidth: '--cb-glow-width',
        glowHeight: '--cb-glow-height',
        glowX: '--cb-glow-x',
        glowY: '--cb-glow-y',
        glowColor: '--cb-glow',
    };

    Object.entries(glowMap).forEach(([dataKey, cssVar]) => {
        const val = section.dataset[dataKey];
        if (val) {
            section.style.setProperty(cssVar, val);
        }
    });
}
