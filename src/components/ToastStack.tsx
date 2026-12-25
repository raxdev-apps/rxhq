import React from 'react';
import type { ToastMessage } from '../types/bothq';

export const ToastStack: React.FC<{ toasts: ToastMessage[] }> = ({ toasts }) => !toasts.length ? null : <div className="v-obv" aria-live="polite">{toasts.map((t) => <div key={t.id} className={t.tone}><b>{t.title}</b>{t.detail && <span>{t.detail}</span>}</div>)}</div>;
