
import { apiRequest } from "@/services/api";

import type {
  SignupPayload,
  SignupResponse,
  LoginPayload,
  LoginResponse,
  VerifyEmailPayload,
  VerificationResponse,
  ResendVerificationPayload,
  ResendVerificationResponse,
  GetMyProfileResponse,
  ForgotPasswordResponse,
  ResetPasswordPayload,
  ResetPasswordResponse,
  UpdateProfilePayload,
  UpdateProfileResponse,
} from "@/types/auth";

export async function signup(
  payload: SignupPayload
): Promise<SignupResponse> {
  return apiRequest<SignupResponse>("/auth/signup", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function login(
  payload: LoginPayload
): Promise<LoginResponse> {
  return apiRequest<LoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function logout(): Promise<VerificationResponse> {
  return apiRequest<VerificationResponse>("/auth/logout", {
    method: "POST",
  });
}

export async function getMyProfile(): Promise<GetMyProfileResponse> {
  return apiRequest<GetMyProfileResponse>("/users/me", {
    method: "GET",
  });
}

export async function updateMyProfile(
  payload: UpdateProfilePayload
): Promise<UpdateProfileResponse> {
  return apiRequest<UpdateProfileResponse>("/users/me", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function forgotPassword(
  email: string
): Promise<ForgotPasswordResponse> {
  return apiRequest<ForgotPasswordResponse>("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function resetPassword(
  payload: ResetPasswordPayload
): Promise<ResetPasswordResponse> {
  return apiRequest<ResetPasswordResponse>("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function verifyEmail(
  payload: VerifyEmailPayload
): Promise<VerificationResponse> {
  return apiRequest<VerificationResponse>("/auth/verify-email", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function resendVerificationOTP(
  payload: ResendVerificationPayload
): Promise<ResendVerificationResponse> {
  return apiRequest<ResendVerificationResponse>(
    "/auth/resend-verification-otp",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}
