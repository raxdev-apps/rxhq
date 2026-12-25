import React from 'react';
import { Bes } from '../vas/Ikone';
import type { ToastMessage } from '../types/bothq';

export const ToastStack: React.FC<{ toasts: ToastMessage[] }> = ({ toasts }) => !toasts.length ? null : <div className="v-obv" aria-live="polite">{toasts.map((t) => <div key={t.id} className={t.tone}><b><Bes t={t.title} /></b>{t.detail && <span><Bes t={t.detail} /></span>}</div>)}</div>;
