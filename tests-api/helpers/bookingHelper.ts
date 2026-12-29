import { APIRequestContext, expect } from '@playwright/test';

export interface BookingData {
  firstname: string;
  lastname: string;
  totalprice: number;
  depositpaid: boolean;
  bookingdates: {
    checkin: string;
    checkout: string;
  };
  additionalneeds: string;
}

export const defaultBookingData: BookingData = {
  firstname: 'GilDong',
  lastname: 'Hong',
  totalprice: 150,
  depositpaid: true,
  bookingdates: {
    checkin: '2026-12-28',
    checkout: '2026-12-30',
  },
  additionalneeds: 'Breakfast',
};

export async function createAuthToken(
  request: APIRequestContext,
  username = 'admin',
  password = 'password123'
): Promise<string> {
  const response = await request.post('/auth', {
    data: { username, password },
  });
  expect(response.status()).toBe(200);
  const body = await response.json();
  return body.token;
}

export async function createBooking(
  request: APIRequestContext,
  data: BookingData = defaultBookingData
): Promise<{ bookingid: number; booking: BookingData }> {
  const response = await request.post('/booking', {
    data,
  });
  expect(response.status()).toBe(200);
  return await response.json();
}