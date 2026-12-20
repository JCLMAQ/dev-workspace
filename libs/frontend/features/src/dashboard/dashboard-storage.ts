export const DASHBOARD_LAYOUT_KEY = 'dashboardLayout';

export function clearDashboardData(): void {
  try {
    for (const key of [DASHBOARD_LAYOUT_KEY, 'dashboardWidgets', 'dashboardWidgetsOrder']) {
      localStorage.removeItem(key);
    }
  } catch {
    // A browser that blocks storage must still allow logout.
  }
}
