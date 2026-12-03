import { CallHandler, ExecutionContext } from '@nestjs/common';
import { lastValueFrom, of } from 'rxjs';
import { JsonPrimitiveInterceptor } from './json-primitive.interceptor';

describe('JsonPrimitiveInterceptor', () => {
  const interceptor = new JsonPrimitiveInterceptor();

  // Runs the interceptor for a handler result, returns the body passed on to Express and the Content-Type set
  async function run(data: unknown): Promise<{ body: unknown; type?: string }> {
    let type: string | undefined;
    const response = { type: (value: string) => { type = value; } };
    const context = { switchToHttp: () => ({ getResponse: () => response }) } as unknown as ExecutionContext;
    const next: CallHandler = { handle: () => of(data) };
    const body = await lastValueFrom(interceptor.intercept(context, next));
    return { body, type };
  }

  it.each([
    [3, '3'],
    [0, '0'],
    [true, 'true'],
    [false, 'false'],
    ['Hello', '"Hello"'],
  ])('sends %p as JSON %s', async (data, json) => {
    await expect(run(data)).resolves.toEqual({ body: json, type: 'application/json' });
  });

  it.each([[{ message: 'Hello' }], [[1, 2]], [undefined], [null]])('leaves %p to Nest', async (data) => {
    await expect(run(data)).resolves.toEqual({ body: data, type: undefined });
  });
});
