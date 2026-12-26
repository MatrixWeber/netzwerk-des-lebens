// Silhouetten im Raster 24 × 24, gefüllt mit der Textfarbe.
const PFADE = {
    regen: '<path d="M12 1c4 6 7 9.500 7 14a7 7 0 0 1-14 0c0-4.500 3-8 7-14z"/>',
    blumen: '<path d="M11 14h2v9h-2z"/><path d="M12 19c1-3 4-4 7-3-1 3-4 4-7 3z"/><circle cx="12" cy="3.6" r="2.8"/><circle cx="16.4" cy="7" r="2.8"/><circle cx="14.8" cy="12" r="2.8"/><circle cx="9.2" cy="12" r="2.8"/><circle cx="7.6" cy="7" r="2.8"/>',
    eiche: '<path d="M10.5 13h3l1 10h-5z"/><circle cx="12" cy="6" r="5"/><circle cx="6.5" cy="10" r="4.2"/><circle cx="17.5" cy="10" r="4.2"/><circle cx="12" cy="11.5" r="4"/>',
    hummel: '<ellipse cx="8" cy="7" rx="3.4" ry="5" transform="rotate(-25 8 7)" opacity=".5"/><ellipse cx="14" cy="7" rx="3.4" ry="5" transform="rotate(20 14 7)" opacity=".5"/><path d="M3 15c0-4 3-6 5-6v12c-3 0-5-2-5-6zM9.5 9h3v12h-3zM14 9c3 0 5 2 5 6s-2 6-5 6z"/><circle cx="20" cy="14" r="2.6"/>',
    falter: '<path d="M11 6h2v14h-2z"/><path d="M10.5 9C7 3 2 4 1 5c0 5 3 8 9.500 8zM13.500 9C17 3 22 4 23 5c0 5-3 8-9.500 8zM10.500 14C6 14 4 16 5 20c3 1 5-1 5.500-4zM13.500 14c4.500 0 6.500 2 5.500 6-3 1-5-1-5.500-4z"/><path d="M11.500 6 8.500 2M12.500 6l3-4" stroke="currentColor"/>',
    blattlaus: '<ellipse cx="13" cy="13" rx="7" ry="5.500"/><circle cx="5" cy="12" r="3"/><path d="M4 9 1 5M6 9l1-5M8 17l-2 5M12 18v5M16 18l2 5M19 10l3-3" fill="none" stroke="currentColor" stroke-width="1.500"/>',
    marienkaefer: '<path d="M11 8v14c-5 0-8-3-8-7s3-7 8-7zM13 8v14c5 0 8-3 8-7s-3-7-8-7z"/><path d="M7 7c0-3 2-5 5-5s5 2 5 5z"/><g fill="var(--papier)"><circle cx="7" cy="13" r="1.500"/><circle cx="17" cy="13" r="1.500"/><circle cx="8" cy="18" r="1.300"/><circle cx="16" cy="18" r="1.300"/></g>',
    regenwurm: '<path d="M3 18c3 3 6 1 6-3V9c0-4 6-4 6 0v5c0 4 6 4 6 0V6" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round"/>',
    pilze: '<path d="M2 12C2 6 6 2 12 2s10 4 10 10z"/><path d="M9.500 13h5l1 9h-7z"/>',
    kohlmeise: '<path d="M1 9l4-1c1-3 3-4 6-4 4 0 6 3 7 7l5 5-7-1c-2 3-5 4-8 3-3-1-4-4-3-8z"/><path d="M9 18v5M12 18v5" stroke="currentColor" stroke-width="1.400"/>',
    fledermaus: '<path d="M12 8c1 0 1-2 2-3v4c3-3 6-4 10-3-2 2-2 4-2 7-2-1-4 0-5 2-2-1-4 1-5 4-1-3-3-5-5-4-1-2-3-3-5-2 0-3 0-5-2-7 4-1 7 0 10 3V5c1 1 1 3 2 3z"/>',
};

Object.assign(PFADE, {
    sonne: '<circle cx="12" cy="12" r="5"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4.200 4.200l2.800 2.800M17 17l2.800 2.800M4.200 19.800 7 17M17 7l2.800-2.800" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>',
    schnee: '<path d="M12 2v20M3.300 7l17.400 10M20.700 7 3.300 17M9 3.500l3 3 3-3M9 20.500l3-3 3 3M3 11l4-1-1-4M21 13l-4 1 1 4M21 11l-4-1 1-4M3 13l4 1-1 4" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/>',
    spritze: '<path d="M8 9h8l2 4v9H6v-9zM9 3h7v5H9z"/><path d="M9 4H5v3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="2.500" cy="3" r="1.200"/><circle cx="1.800" cy="7" r="1.200"/><circle cx="3" cy="10.500" r="1.200"/>',
    sauber: '<path d="M8 9h8l2 4v9H6v-9zM9 3h7v5H9z" opacity=".55"/><path d="M3 3l18 18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
    zurueck: '<path d="M12 21C5 16 2 12.500 2 8.500 2 5.400 4.300 3 7.200 3 9.200 3 11 4 12 5.800 13 4 14.800 3 16.800 3 19.700 3 22 5.400 22 8.500c0 4-3 7.500-10 12.500z"/>',
    pause: '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>',
    weiter: '<path d="M6 3.500v17L20 12z"/>',
    lupe: '<circle cx="10" cy="10" r="6.500" fill="none" stroke="currentColor" stroke-width="3"/><path d="M15 15l6.500 6.500" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
    paar: '<path d="M6 17C7 8 17 16 18 7" fill="none" stroke="currentColor" stroke-width="2.600"/><circle cx="5.500" cy="18" r="4"/><circle cx="18.500" cy="6" r="4"/>',
    buch: '<path d="M2 4c4-1 7 0 9.200 2v15C9 19 6 18.500 2 19.500zM22 4c-4-1-7 0-9.200 2v15c2.200-2 5.200-2.500 9.200-1.500z"/>',
    ton: '<path d="M3 9h4l6-5v16l-6-5H3z"/><path d="M16 8c2 2.500 2 5.500 0 8M19 5c4 4 4 10 0 14" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
    neu: '<path d="M19 12a7 7 0 1 1-2.500-5.400" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M20 2v7h-7z"/>',
    eichhoernchen: '<path d="M14 21c6 0 9-5 8-10-1-6-7-9-10-6-2 2 0 5 2 5-3 1-4 5-2 8z" opacity=".75"/><path d="M4 6l1-3 2 2c2 0 3 2 3 3.500 3 1.500 4.500 4.500 4 8.500l2 4H6l1.500-3C5.500 17 5 14.500 5.500 12 3 12 1.800 10.500 2 9z"/>',
});

export function symbol(id)
{
    return `<svg class="symbol" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${PFADE[id]}</svg>`;
}

// Der Mund folgt per CSS dem Zustand, dadurch genügt ein Bild für alle vier Gesichter.
export function gesicht()
{
    return '<svg class="gesicht" viewBox="0 0 24 24" aria-hidden="true"><circle class="kopf-rund" cx="12" cy="12" r="11"/><g class="augen"><circle cx="8" cy="9.500" r="1.700"/><circle cx="16" cy="9.500" r="1.700"/></g><path class="mund-stabil" d="M6.500 13.500c2 5 9 5 11 0z"/><path class="mund-geschwaecht" d="M7.500 16h9"/><path class="mund-gekippt" d="M7 18c2-4.500 8-4.500 10 0"/><path class="mund-verschwunden" d="M7 7l10 10M17 7 7 17"/></svg>';
}
