import { Widget } from '../dashboard.model';
import { Analytics, Comments, Ideas, Metric, Traffic, Videos } from './widgets';

const metric = { content: Metric, rows: 3, columns: 3, backgroundColor: 'var(--mat-sys-primary)', color: 'var(--mat-sys-on-primary)' };

export const widgetsDirectory: Widget[] = [
  { id: 1, label: 'analytics', content: Analytics, rows: 7, columns: 6 },
  { id: 2, label: 'comments', content: Comments, rows: 7, columns: 3 },
  { id: 3, label: 'video', content: Videos, rows: 7, columns: 6 },
  { id: 5, label: 'subscribers', ...metric },
  { id: 6, label: 'views', ...metric },
  { id: 7, label: 'watchTime', ...metric },
  { id: 8, label: 'revenue', ...metric },
  { id: 9, label: 'traffic', content: Traffic, rows: 7, columns: 6 },
  { id: 10, label: 'published', content: Videos, rows: 7, columns: 6 },
  { id: 11, label: 'ideas', content: Ideas, rows: 3, columns: 3 },
];
