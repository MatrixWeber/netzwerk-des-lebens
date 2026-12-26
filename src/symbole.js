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

export function symbol(id)
{
    return `<svg class="symbol" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${PFADE[id]}</svg>`;
}
