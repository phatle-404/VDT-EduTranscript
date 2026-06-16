import { Role } from "../enums/role";

export interface User {
    id: number;
    full_name?: string;
    role: Role;
}