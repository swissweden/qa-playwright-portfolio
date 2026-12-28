import { test, expect } from '@playwright/test';

const BASE_URL = 'https://restful-booker.herokuapp.com';

test('GET /ping: 서버 정상 응답 확인', async ({ request }) => {
  const response = await request.get(`${BASE_URL}/ping`);
  expect(response.status()).toBe(201);
});

test('POST /auth: 정상 계정으로 토큰 발급 확인', async ({ request }) => {
  const response = await request.post(`${BASE_URL}/auth`, {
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
  const response = await request.post(`${BASE_URL}/auth`, {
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
  const bookingData = {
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

  const createResponse = await request.post(`${BASE_URL}/booking`, {
    data: bookingData,
  });
  expect(createResponse.status()).toBe(200);

  const createdBody = await createResponse.json();
  expect(createdBody).toHaveProperty('bookingid');
  expect(typeof createdBody.bookingid).toBe('number');
  expect(createdBody.booking).toEqual(bookingData);

  const getResponse = await request.get(`${BASE_URL}/booking/${createdBody.bookingid}`);
  expect(getResponse.status()).toBe(200);

  const fetchedBooking = await getResponse.json();
  expect(fetchedBooking).toEqual(bookingData);
});

// 3단계 추가: 토큰 인증 기반 예약 전체 수정 및 부분 수정 검증
test('PUT & PATCH /booking/{id}: 토큰 인증 예약 수정 검증', async ({ request }) => {
  const authResponse = await request.post(`${BASE_URL}/auth`, {
    data: {
      username: 'admin',
      password: 'password123',
    },
  });
  expect(authResponse.status()).toBe(200);
  const { token } = await authResponse.json();

  const initialBooking = {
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

  const createResponse = await request.post(`${BASE_URL}/booking`, {
    data: initialBooking,
  });
  expect(createResponse.status()).toBe(200);
  const { bookingid } = await createResponse.json();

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

  const putResponse = await request.put(`${BASE_URL}/booking/${bookingid}`, {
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

  const patchResponse = await request.patch(`${BASE_URL}/booking/${bookingid}`, {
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
  const authResponse = await request.post(`${BASE_URL}/auth`, {
    data: {
      username: 'admin',
      password: 'password123',
    },
  });
  expect(authResponse.status()).toBe(200);
  const { token } = await authResponse.json();

  const bookingData = {
    firstname: 'MinSu',
    lastname: 'Park',
    totalprice: 100,
    depositpaid: true,
    bookingdates: {
      checkin: '2026-12-28',
      checkout: '2026-12-29',
    },
    additionalneeds: 'None',
  };

  const createResponse = await request.post(`${BASE_URL}/booking`, {
    data: bookingData,
  });
  expect(createResponse.status()).toBe(200);
  const { bookingid } = await createResponse.json();

  const deleteResponse = await request.delete(`${BASE_URL}/booking/${bookingid}`, {
    headers: {
      Cookie: `token=${token}`,
    },
  });
  expect(deleteResponse.status()).toBe(201);

  const getDeletedResponse = await request.get(`${BASE_URL}/booking/${bookingid}`);
  expect(getDeletedResponse.status()).toBe(404);
});