import type { ID } from "./common";
import type { Address } from "./order";

export interface User {
  id: ID;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  addresses: Address[];
}