import { test, expect } from '@playwright/test';
// 헬퍼 함수 및 기본 데이터 import 추가
import { createAuthToken, createBooking, defaultBookingData } from './helpers/bookingHelper';

// BASE_URL 제거 후 playwright.config.ts의 baseURL 기준 상대 경로 사용
test('GET /ping: 서버 정상 응답 확인', async ({ request }) => {
  const response = await request.get('/ping');
  expect(response.status()).toBe(201);
});

test('POST /auth: 정상 계정으로 토큰 발급 확인', async ({ request }) => {
  const response = await request.post('/auth', {
    data: {
      username: 'admin',
      password: 'password123',
    },
  });

  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body).toHaveProperty('token');
  expect(typeof body.token).toBe('string');
  expect(body.token.length).toBeGreaterThan(0);
});

test('POST /auth: 잘못된 계정 정보 시 토큰 미발급 확인', async ({ request }) => {
  const response = await request.post('/auth', {
    data: {
      username: 'admin',
      password: 'wrong_password',
    },
  });

  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.reason).toBe('Bad credentials');
  expect(body).not.toHaveProperty('token');
});

// 2단계 추가: 예약 생성 후 조회 데이터 일치 여부 검증
test('POST /booking & GET /booking/{id}: 예약 생성 및 조회 검증', async ({ request }) => {
  // 헬퍼 함수로 예약 생성 공통화
  const createdBody = await createBooking(request, defaultBookingData);
  expect(createdBody).toHaveProperty('bookingid');
  expect(typeof createdBody.bookingid).toBe('number');
  expect(createdBody.booking).toEqual(defaultBookingData);

  const getResponse = await request.get(`/booking/${createdBody.bookingid}`);
  expect(getResponse.status()).toBe(200);

  const fetchedBooking = await getResponse.json();
  expect(fetchedBooking).toEqual(defaultBookingData);
});

// 3단계 추가: 토큰 인증 기반 예약 전체 수정 및 부분 수정 검증
test('PUT & PATCH /booking/{id}: 토큰 인증 예약 수정 검증', async ({ request }) => {
  // 헬퍼 함수로 토큰 발급 및 예약 생성 공통화
  const token = await createAuthToken(request);
  const { bookingid } = await createBooking(request);

  const updatedBooking = {
    firstname: 'ChulSoo',
    lastname: 'Kim',
    totalprice: 220,
    depositpaid: false,
    bookingdates: {
      checkin: '2026-12-29',
      checkout: '2026-12-31',
    },
    additionalneeds: 'Dinner',
  };

  const putResponse = await request.put(`/booking/${bookingid}`, {
    headers: {
      Cookie: `token=${token}`,
    },
    data: updatedBooking,
  });
  expect(putResponse.status()).toBe(200);
  expect(await putResponse.json()).toEqual(updatedBooking);

  const patchData = {
    firstname: 'YoungHee',
    additionalneeds: 'Late Checkout',
  };

  const patchResponse = await request.patch(`/booking/${bookingid}`, {
    headers: {
      Cookie: `token=${token}`,
    },
    data: patchData,
  });
  expect(patchResponse.status()).toBe(200);

  const patchedBooking = await patchResponse.json();
  expect(patchedBooking).toEqual({
    ...updatedBooking,
    ...patchData,
  });
});

// 4단계 추가: 토큰 인증 기반 예약 삭제 후 404 반환 검증
test('DELETE /booking/{id}: 토큰 인증 예약 삭제 및 404 검증', async ({ request }) => {
  // 헬퍼 함수로 토큰 발급 및 예약 생성 공통화
  const token = await createAuthToken(request);
  const { bookingid } = await createBooking(request, {
    ...defaultBookingData,
    firstname: 'MinSu',
    lastname: 'Park',
    totalprice: 100,
    additionalneeds: 'None',
  });

  const deleteResponse = await request.delete(`/booking/${bookingid}`, {
    headers: {
      Cookie: `token=${token}`,
    },
  });
  expect(deleteResponse.status()).toBe(201);

  const getDeletedResponse = await request.get(`/booking/${bookingid}`);
  expect(getDeletedResponse.status()).toBe(404);
});

// 예외 케이스 추가: 인증 없이 수정 요청 시 403 반환 검증
test('PUT /booking/{id}: 인증 토큰 없이 수정 요청 시 403 반환 확인', async ({ request }) => {
  const { bookingid } = await createBooking(request);

  const response = await request.put(`/booking/${bookingid}`, {
    data: defaultBookingData,
  });
  expect(response.status()).toBe(403);
});

// 예외 케이스 추가: 인증 없이 삭제 요청 시 403 반환 검증
test('DELETE /booking/{id}: 인증 토큰 없이 삭제 요청 시 403 반환 확인', async ({ request }) => {
  const { bookingid } = await createBooking(request);

  const response = await request.delete(`/booking/${bookingid}`);
  expect(response.status()).toBe(403);
});

// 예외 케이스 추가: 잘못된 토큰으로 부분 수정 요청 시 403 반환 검증
test('PATCH /booking/{id}: 잘못된 토큰으로 수정 요청 시 403 반환 확인', async ({ request }) => {
  const { bookingid } = await createBooking(request);

  const response = await request.patch(`/booking/${bookingid}`, {
    headers: {
      Cookie: 'token=invalid_token_value',
    },
    data: {
      firstname: 'Blocked',
    },
  });
  expect(response.status()).toBe(403);
});

// 예외 케이스 추가: 존재하지 않는 예약 ID 조회 시 404 반환 검증
test('GET /booking/{id}: 존재하지 않는 예약 ID 조회 시 404 반환 확인', async ({ request }) => {
  const response = await request.get('/booking/99999999');
  expect(response.status()).toBe(404);
});