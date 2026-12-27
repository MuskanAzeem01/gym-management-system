
export type UserRole = "admin" | "trainer" | "member"|"user";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isEmailVerified: boolean;
  phone?: string;
}

export interface ProfileUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export interface GetMyProfileResponse {
  success: boolean;
  user: ProfileUser;
}

export interface UpdateProfilePayload {
  name?: string;
  phone?: string;
}

export interface UpdateProfileResponse {
  success: boolean;
  message: string;
  user: Omit<ProfileUser, "createdAt">;
}

export interface SignupPayload {
  name: string;
  email: string;
  password: string;
  phone: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface VerifyEmailPayload {
  email: string;
  otp: string;
}

export interface ResendVerificationPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  newPassword: string;
}

export interface SignupResponse {
  success: boolean;
  message: string;
  user: AuthUser;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  user: AuthUser;
}

export interface VerificationResponse {
  success: boolean;
  message: string;
}

export interface ResendVerificationResponse {
  success: boolean;
  message: string;
}

export interface ForgotPasswordResponse {
  success: boolean;
  message: string;
}

export interface ResetPasswordResponse {
  success: boolean;
  message: string;
}
