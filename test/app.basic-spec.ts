import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { ApiEnvironment } from '../utils/environment/api.environment';

describe('AppController (connect)', () => {

  let app: INestApplication<App>;

  const apiEnv = new ApiEnvironment();
  const host: string = apiEnv.host;
  const port: number = apiEnv.port;
  const bearerToken: string = apiEnv.apiAccessToken;
  const endoint: string = `http://${host}:${port}/users`;

  
  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
      }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/users')
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200)
      .expect( (res) => {
            console.log("users = ", res.body);
      } );
//      .expect([  'Charlie Brown-6222', 'Charlie Brown', 'Bob Smith', 'Alice Johnson'  ]);
  });
});