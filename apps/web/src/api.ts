export type Role = 'learner' | 'tutor';
export type SlotStatus = 'open' | 'booked' | 'canceled';
export type BookingStatus = 'booked' | 'completed' | 'canceled';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
}

export interface TutorSlot {
  tutorProfileId: string;
  skill: string;
  slotId: string;
  startAt: string;
  status: SlotStatus;
}

export interface Page<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Booking {
  _id: string;
  tutorProfileId: string;
  slotId: string;
  learnerId: string;
  status: BookingStatus;
  notes: string;
  createdAt?: string;
}

export interface TutorBooking extends Booking {
  learner: { id: string; name: string; email: string } | null;
  tutorProfile: { id: string; skill: string } | null;
  slot: { slotId: string; startAt: string; status: SlotStatus } | null;
}

interface ApiErrorBody {
  message?: string | string[];
}

// The API has no global prefix, so this base URL must not include `/api`.
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '');
const TOKEN_KEY = 'mentorwindow.accessToken';
const USER_KEY = 'mentorwindow.user';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getUser(): AuthUser | null {
  const value = localStorage.getItem(USER_KEY);
  if (!value) return null;
  try {
    return JSON.parse(value) as AuthUser;
  } catch {
    localStorage.removeItem(USER_KEY);
    return null;
  }
}

export function saveSession(session: AuthResponse): void {
  localStorage.setItem(TOKEN_KEY, session.accessToken);
  localStorage.setItem(USER_KEY, JSON.stringify(session.user));
  window.dispatchEvent(new Event('mentorwindow:session'));
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event('mentorwindow:session'));
}

async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body) headers.set('Content-Type', 'application/json');
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (response.status === 401) {
    clearSession();
    if (window.location.hash !== '#login') window.location.hash = '#login';
  }
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = (await response.json()) as ApiErrorBody;
      message = Array.isArray(body.message) ? body.message.join(', ') : body.message || message;
    } catch {
      // Keep the status based message when the API has no JSON error body.
    }
    throw new Error(message);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const api = {
  register: (input: { name: string; email: string; password: string; role: Role }) =>
    apiRequest<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(input) }),
  login: (input: { email: string; password: string }) =>
    apiRequest<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify(input) }),
  slots: (params: { page: number; limit: number; skill?: string; status?: SlotStatus | '' }) => {
    const search = new URLSearchParams({ page: String(params.page), limit: String(params.limit) });
    if (params.skill?.trim()) search.set('skill', params.skill.trim());
    if (params.status) search.set('status', params.status);
    return apiRequest<Page<TutorSlot>>(`/slots?${search.toString()}`);
  },
  mine: () => apiRequest<Booking[]>('/bookings/mine'),
  tutorMine: () => apiRequest<TutorBooking[]>('/bookings/tutor'),
  book: (input: { tutorProfileId: string; slotId: string; notes?: string }) =>
    apiRequest<Booking>('/bookings', { method: 'POST', body: JSON.stringify(input) }),
  bookingStatus: (id: string, status: 'completed' | 'canceled') =>
    apiRequest<Booking>(`/bookings/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteBooking: (id: string) =>
    apiRequest<void>(`/bookings/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  createTutorProfile: (input: { skill: string; bio: string }) =>
    apiRequest<{ _id: string }>('/tutor-profiles', { method: 'POST', body: JSON.stringify(input) }),
  addTutorSlot: (profileId: string, startAt: string) =>
    apiRequest<{ slotId: string; startAt: string; status: SlotStatus }>(
      `/tutor-profiles/${encodeURIComponent(profileId)}/slots`,
      { method: 'POST', body: JSON.stringify({ startAt }) },
    ),
};
