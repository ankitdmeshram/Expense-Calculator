/** Full user record, including the password hash. Never send this to a client. */
export interface UserEntity {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
}

/** Safe shape returned by the API. */
export interface PublicUser {
  id: string;
  name: string;
  email: string;
}

export interface CreateUserData {
  name: string;
  email: string;
  passwordHash: string;
}

export const toPublicUser = ({ id, name, email }: UserEntity): PublicUser => ({ id, name, email });
