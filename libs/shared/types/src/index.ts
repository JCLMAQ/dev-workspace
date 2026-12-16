export interface Credentials {
  email: string;
  password: string;
}

export const themeColors = ['blue', 'green', 'orange', 'purple', 'red'] as const;
export type ThemeColor = (typeof themeColors)[number];

export interface Session {
  accessToken: string;
  refreshToken?: string;
  themeColor?: ThemeColor;
}

export interface ProjectSummary {
  id: number;
  name: string;
}
