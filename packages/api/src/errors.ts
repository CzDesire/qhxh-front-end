export class BusinessError extends Error {
  constructor(
    public code: number,
    message: string,
    public data?: unknown,
  ) {
    super(message);
    this.name = 'BusinessError';
  }
}

export class NetworkError extends Error {
  constructor(message = '网络异常，请检查网络连接') {
    super(message);
    this.name = 'NetworkError';
  }
}

export class UnauthorizedError extends Error {
  constructor(message = '登录已过期，请重新登录') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}
