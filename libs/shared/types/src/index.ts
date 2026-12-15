export interface Credentials {
  email: string;
  password: string;
}

export interface Session {
  accessToken: string;
  refreshToken?: string;
}

export interface ProjectSummary {
  id: number;
  name: string;
}
