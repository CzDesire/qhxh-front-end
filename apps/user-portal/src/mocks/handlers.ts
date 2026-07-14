import { http, HttpResponse } from 'msw';

export const handlers = [
  http.post('/login', async ({ request }) => {
    const body = (await request.json()) as { username?: string; password?: string };
    if (body.username === 'demo' && body.password === 'demo') {
      return HttpResponse.json({
        code: 200,
        msg: 'success',
        data: { accessToken: 'demo-token', expiresIn: 9999999999 },
      });
    }
    return HttpResponse.json({ code: 500, msg: '用户名或密码错误' }, { status: 401 });
  }),

  http.get('/getInfo', () => {
    return HttpResponse.json({
      code: 200,
      msg: 'success',
      data: {
        userId: 1,
        userName: 'demo',
        nickName: '演示用户',
        email: 'demo@qhxh.com',
        phonenumber: '13800000000',
        avatar: '',
        roles: ['user', 'teacher', 'admin'],
        permissions: ['*:*:*'],
      },
    });
  }),

  http.get('/getRouters', () => {
    return HttpResponse.json({
      code: 200,
      msg: 'success',
      data: [],
    });
  }),

  http.get('/api/carousel/list', () => {
    return HttpResponse.json({
      code: 200,
      msg: 'success',
      rows: [
        {
          id: 1,
          title: '轮播 1',
          imageUrl: 'https://via.placeholder.com/800x300',
          linkUrl: '/',
          sortOrder: 1,
          isEnabled: true,
        },
      ],
      total: 1,
    });
  }),
];
