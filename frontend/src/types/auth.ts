import { Role } from "../enums/role";

export interface LoginRequest {
  username: string;
  password?: string; // Sẽ khớp với backend LoginDto
}

export interface LoginResponse {
  message: string;
  user: {
    id: number;
    username: string;
    role: Role;
  };
}
