import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { execCommand } from '../utils/Linux-command/execCommand';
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

  it('/ (Connect to api via curl command ...)', async () => {
    try {
//        console.log('Connecting to API endpoint using curl command...');
        const command = 'curl';
        const args = [`${endoint}`, '-H', `Authorization: Bearer ${bearerToken}`, '--verbose'];
        console.log('Executing command:', command, args.join(' '));
        const res = await execCommand(command, args, { timeoutMs: 5000 });
        console.log('Exit code:', res.code);
        console.log('STDOUT:\n', res.stdout);
        if (res.stderr) console.error('STDERR:\n', res.stderr);
        if (res.code !== 0) {
            console.error('Error: Command exited with non-zero code');
            throw new Error('Curl command failed with exit code ' + res.code);
        }
    } catch (err) {
        console.error('Command failed:', err);
        expect(err).toBeUndefined();
    }
  });
  /*
        const res = await execCommand('ls', ['-la'], { timeoutMs: 5000 });
        console.log('Exit code:', res.code);
        console.log('STDOUT:\n', res.stdout);
        if (res.stderr) console.error('STDERR:\n', res.stderr);
    } catch (err) {
        console.error('Command failed:', err);
    }
  });
  */  
});