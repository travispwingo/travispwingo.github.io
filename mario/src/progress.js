import { courses } from './courses.js';

const key = 'mario.campaign.v1';
export const progress = { cleared: 0, best: 0 };

function mergeSavedProgress() {
    try {
        const saved = JSON.parse(localStorage.getItem(key));
        if (Number.isInteger(saved?.cleared)) {
            progress.cleared = Math.max(progress.cleared, Math.min(courses.length, saved.cleared));
        }
        if (Number.isSafeInteger(saved?.best)) progress.best = Math.max(progress.best, saved.best);
    } catch { /* Storage may be disabled. Keep playing in memory. */ }
}

mergeSavedProgress();

export function recordClear(index, score) {
    // A different tab may have finished a course since this one loaded.
    mergeSavedProgress();
    progress.cleared = Math.max(progress.cleared, index + 1);
    progress.best = Math.max(progress.best, score);
    try { localStorage.setItem(key, JSON.stringify(progress)); } catch { /* session only */ }
}
