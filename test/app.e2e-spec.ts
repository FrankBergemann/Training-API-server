import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';
import { JwtService } from '@nestjs/jwt';
import { jwtConstants, jwtSettings } from './../src/auth/constants';
import { demonstrateUserINSERT } from '../utils/db/commands/insert-rows-users-demo';
import { demonstrateProductINSERT } from '../utils/db/commands/insert-rows-products-demo';
import { demonstratePurchaseINSERT } from '../utils/db/commands/insert-rows-purchases-demo';

describe('AppController (e2e)', () => {
  
  let app: INestApplication<App>;
  let bearerToken: string = process.env.API_ACCESS_TOKEN ?? '';
  let rnd: number = getRandomInt(1,10000);
  let productId: number;
  let purchaseId: number;
  let purchaseUser: { id: number; name: string };
  let purchaseProduct: { id: number; product_name: string; price: number; category: string };
  let otherPurchaseProduct: { id: number; price: number; category: string };
  // total_price is computed exactly by the database, price * quantity in JS can be off by floating point noise
  const sameAmount = (a: number, b: number): boolean => Math.abs(a - b) < 0.005;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
      }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });


  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200)
      .expect('Content-Type', /application\/json/)
      .expect({ message: 'Hello nestjs World!' });
  });

  it('/ (GET) without bearer token', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(401)
      .expect({ statusCode: 401, message: 'Unauthorized', error: 'Unauthorized' });
  });

  it('/auth/profile (GET)', () => {
    return request(app.getHttpServer())
      .get('/auth/profile')
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200)
      .expect( (res) => {
          if (Object.keys(res.body).sort().join() !== 'aud,exp,iat,iss,sub,username'
              || res.body.iss !== jwtSettings.issuer || res.body.aud !== jwtSettings.audience)
            throw new Error("unexpected profile: " + JSON.stringify(res.body));
      } );
  });

  // Tokens signed with the right secret, but failing one of the other checks of AuthGuard, get the same generic 401
  describe('rejected bearer tokens', () => {
    const jwt = new JwtService();
    const valid = { secret: jwtConstants.secret_key, algorithm: jwtSettings.algorithm, issuer: jwtSettings.issuer, audience: jwtSettings.audience, expiresIn: '1h' as const };
    const payload = { sub: 2, username: 'staff' };
    const cases: [string, () => string][] = [
      ['other algorithm (HS512)', () => jwt.sign(payload, { ...valid, algorithm: 'HS512' })],
      ['other secret', () => jwt.sign(payload, { ...valid, secret: 'another-secret-of-32-characters!' })],
      ['other issuer', () => jwt.sign(payload, { ...valid, issuer: 'staging' })],
      ['other audience', () => jwt.sign(payload, { ...valid, audience: 'reporting' })],
      ['no issuer and audience', () => jwt.sign(payload, { secret: valid.secret, expiresIn: '1h' })],
      // exp is computed from the given iat: issued 2 hours ago, valid for 1 hour
      ['expired', () => jwt.sign({ ...payload, iat: Math.floor(Date.now() / 1000) - 7200 }, valid)],
      ['not yet valid (nbf)', () => jwt.sign(payload, { ...valid, notBefore: '1h' })],
      ['issued longer ago than the maximum lifetime', () =>
        jwt.sign({ ...payload, iat: Math.floor(Date.now() / 1000) - 91 * 24 * 3600 }, { ...valid, expiresIn: '1y' })],
      ['unsigned (alg none)', () => {
        const [header, body] = jwt.sign(payload, valid).split('.');
        const none = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(header, 'base64url').toString()), alg: 'none' })).toString('base64url');
        return `${none}.${body}.`;
      }],
    ];
    it.each(cases)('%s', (_name, token) => {
      return request(app.getHttpServer())
        .get('/auth/profile')
        .set('Authorization', `Bearer ${token()}`)
        .expect(401)
        .expect({ statusCode: 401, message: 'Unauthorized', error: 'Unauthorized' });
    });
  });

  it('/auth/profile (GET) without bearer token', () => {
    return request(app.getHttpServer())
      .get('/auth/profile')
      .expect(401);
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/users')
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200);
//      .expect([  'Charlie Brown-6222', 'Charlie Brown', 'Bob Smith', 'Alice Johnson'  ]);
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/users/Charlie Brown')
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200);
  });

  it('/ (POST)', () => {
    const rndAge: number = getRandomInt(18,99);
    return request(app.getHttpServer())
      .post('/users')
        .send({
            "name": `Charlie Brown-${rnd}`,
            "email": `test-${rnd}@example.com`,
            "age":  rndAge,
            "status": "active"
        })
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(201); // 201: Created
//      .expect([  'Charlie Brown-6222', 'Charlie Brown', 'Bob Smith', 'Alice Johnson'  ]);
  });

  it('/users (POST) with invalid body', () => {
    return request(app.getHttpServer())
      .post('/users')
        .send({
            "name": "",
            "email": "no-email",
            "age": -1,
            "status": "unknown"
        })
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(400) // 400: Bad Request
      .expect( (res) => {
          if (res.body.message.length !== 4)
            throw new Error("expected 4 validation errors: " + JSON.stringify(res.body));
      } );
  });

  it('/users/:name (GET) of unknown user', () => {
    return request(app.getHttpServer())
      .get(`/users/Unknown User-${rnd}`)
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(404); // 404: Not Found
  });

  it ('/users/:name (PUT) of unknown user', () => {
    return request(app.getHttpServer())
      .put(`/users/Unknown User-${rnd}`)
      .send({ "age": 30 })
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(404); // 404: Not Found
  });

  it ('/users/:name (PUT) without fields to update', () => {
    return request(app.getHttpServer())
      .put(`/users/Charlie Brown-${rnd}`)
      .send({})
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(400); // 400: Bad Request
  });

  it ('/users/:name (DELETE) of unknown user', () => {
    return request(app.getHttpServer())
      .delete(`/users/Unknown User-${rnd}`)
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(404); // 404: Not Found
  });

  it ('/ (PUT)', () => {
    const rndAgeUpdate: number = getRandomInt(18,99);
    return request(app.getHttpServer())
      .put(
        `/users/Charlie Brown-${rnd}`)
      .send({
            "age":  rndAgeUpdate,
            "status": "inactive"
        })
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200); // 200: OK
  });

  it ('/ (DELETE)', () => {
    return request(app.getHttpServer())
      .delete(
        '/users/Charlie Brown')
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200); // 200: OK
  });

  it ('/ (DELETE all)', () => {
    return request(app.getHttpServer())
      .delete('/users')
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200); // 200: OK
  });

  // Recreate rows in USERS table for further tests
  it ('/ (RECREATE standard users)', async  () => {
    await demonstrateUserINSERT()
  });

  // ============================================================
  // PRODUCTS endpoints
  // ============================================================
  it('/products (GET)', () => {
    return request(app.getHttpServer())
      .get('/products')
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200);
  });

  it('/products/count (GET)', () => {
    return request(app.getHttpServer())
      .get('/products/count')
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200)
      .expect('Content-Type', /application\/json/)
      .expect( (res) => {
          if (!/^\d+$/.test(res.text))
            throw new Error("product count is not a number: " + res.text);
      } );
  });

  it('/products (POST)', () => {
    const rndPrice: number = getRandomInt(100,100000) / 100;
    return request(app.getHttpServer())
      .post('/products')
        .send({
            "product_name": `Test Product-${rnd}`,
            "sku": `TEST-SKU-${rnd}`,
            "price": rndPrice,
            "quantity": 10,
            "category": "Test"
        })
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(201) // 201: Created
      .expect( (res) => {
          productId = res.body.id;
          if (typeof productId !== 'number')
            throw new Error("missing id of created product in response body");
      } );
  });

  it('/products/:id (GET)', () => {
    return request(app.getHttpServer())
      .get(`/products/${productId}`)
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200)
      .expect( (res) => {
          if (res.body.sku !== `TEST-SKU-${rnd}`)
            throw new Error("unexpected product: " + JSON.stringify(res.body));
      } );
  });

  it('/products (POST) with invalid body', () => {
    return request(app.getHttpServer())
      .post('/products')
        .send({
            "product_name": `Test Product-${rnd}`,
            "sku": `TEST-SKU-INVALID-${rnd}`,
            "price": -1
        })
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(400); // 400: Bad Request
  });

  it('/products/:id (GET) of unknown product', () => {
    return request(app.getHttpServer())
      .get('/products/999999999')
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(404); // 404: Not Found
  });

  it ('/products/:id (PUT) of unknown product', () => {
    return request(app.getHttpServer())
      .put('/products/999999999')
      .send({ "quantity": 1 })
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(404); // 404: Not Found
  });

  it ('/products/:id (PUT) without fields to update', () => {
    return request(app.getHttpServer())
      .put(`/products/${productId}`)
      .send({})
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(400); // 400: Bad Request
  });

  it('/products/:id (GET) with non-numeric id', () => {
    return request(app.getHttpServer())
      .get('/products/abc')
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(400); // 400: Bad Request
  });

  it ('/products/:id (PUT)', () => {
    const rndQuantityUpdate: number = getRandomInt(1,1000);
    return request(app.getHttpServer())
      .put(`/products/${productId}`)
      .send({
            "quantity": rndQuantityUpdate,
            "category": "Test-updated"
        })
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200) // 200: OK
      .expect( (res) => {
          if (res.body.quantity !== rndQuantityUpdate || res.body.category !== 'Test-updated')
            throw new Error("product not updated: " + JSON.stringify(res.body));
      } );
  });

  it ('/products/:id (DELETE)', () => {
    return request(app.getHttpServer())
      .delete(`/products/${productId}`)
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200) // 200: OK
      .expect('true');
  });

  it ('/products/:id (DELETE) of unknown product', () => {
    return request(app.getHttpServer())
      .delete(`/products/${productId}`) // already deleted above
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(404); // 404: Not Found
  });

  it ('/products (DELETE all)', () => {
    return request(app.getHttpServer())
      .delete('/products')
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200); // 200: OK
  });

  // Recreate rows in PRODUCTS table for further tests
  it ('/ (RECREATE standard products)', async  () => {
    await demonstrateProductINSERT()
  });

  // ============================================================
  // PURCHASES endpoints (rely on the standard users and products recreated above)
  // ============================================================
  it('/purchases (GET)', () => {
    return request(app.getHttpServer())
      .get('/purchases')
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200);
  });

  it('/purchases/count (GET)', () => {
    return request(app.getHttpServer())
      .get('/purchases/count')
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200)
      .expect( (res) => {
          if (!/^\d+$/.test(res.text))
            throw new Error("purchase count is not a number: " + res.text);
      } );
  });

  it('/ (GET) user and product for purchase', async () => {
    const userRes = await request(app.getHttpServer())
      .get('/users/Alice Johnson')
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200);
    purchaseUser = userRes.body;

    const productsRes = await request(app.getHttpServer())
      .get('/products')
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200);
    const productRes = await request(app.getHttpServer())
      .get(`/products/${productsRes.body[0].id}`)
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200);
    purchaseProduct = productRes.body;

    const otherProductRes = await request(app.getHttpServer())
      .get(`/products/${productsRes.body[1].id}`)
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200);
    otherPurchaseProduct = otherProductRes.body;
  });

  it('/purchases (POST)', () => {
    return request(app.getHttpServer())
      .post('/purchases')
        .send({
            "user_id": purchaseUser.id,
            "product_id": purchaseProduct.id,
            "quantity": 3
        })
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(201) // 201: Created
      .expect( (res) => {
          purchaseId = res.body.id;
          if (typeof purchaseId !== 'number')
            throw new Error("missing id of created purchase in response body");
          if (!sameAmount(res.body.total_price, purchaseProduct.price * 3))
            throw new Error("unexpected total_price: " + JSON.stringify(res.body));
          if (res.body.category !== purchaseProduct.category)
            throw new Error("unexpected category: " + JSON.stringify(res.body));
      } );
  });

  it('/purchases (POST) with total_price', () => {
    return request(app.getHttpServer())
      .post('/purchases')
        .send({
            "user_id": purchaseUser.id,
            "product_id": purchaseProduct.id,
            "quantity": 1,
            "total_price": 1 // computed by the server, not accepted from the client
        })
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(400) // 400: Bad Request
      .expect( (res) => {
          if (!res.body.message.includes('property total_price should not exist'))
            throw new Error("unexpected error message: " + JSON.stringify(res.body));
      } );
  });

  it('/purchases (POST) with non-integer quantity', () => {
    return request(app.getHttpServer())
      .post('/purchases')
        .send({
            "user_id": purchaseUser.id,
            "product_id": purchaseProduct.id,
            "quantity": "2"
        })
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(400); // 400: Bad Request
  });

  it('/purchases (POST) with unknown product', () => {
    return request(app.getHttpServer())
      .post('/purchases')
        .send({
            "user_id": purchaseUser.id,
            "product_id": 999999999,
            "quantity": 1
        })
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(400); // 400: Bad Request
  });

  it('/purchases (POST) with unknown user', () => {
    return request(app.getHttpServer())
      .post('/purchases')
        .send({
            "user_id": 999999999,
            "product_id": purchaseProduct.id,
            "quantity": 1
        })
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(400); // 400: Bad Request
  });

  it('/purchases (POST) with quantity 0', () => {
    return request(app.getHttpServer())
      .post('/purchases')
        .send({
            "user_id": purchaseUser.id,
            "product_id": purchaseProduct.id,
            "quantity": 0
        })
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(400); // 400: Bad Request
  });

  it('/purchases/:id (GET)', () => {
    return request(app.getHttpServer())
      .get(`/purchases/${purchaseId}`)
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200)
      .expect( (res) => {
          if (res.body.id !== purchaseId || res.body.user_id !== purchaseUser.id)
            throw new Error("unexpected purchase: " + JSON.stringify(res.body));
      } );
  });

  it('/purchases/:id (GET) with non-numeric id', () => {
    return request(app.getHttpServer())
      .get('/purchases/abc')
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(400); // 400: Bad Request
  });

  it('/purchases/:id (GET) of unknown purchase', () => {
    return request(app.getHttpServer())
      .get('/purchases/999999999')
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(404); // 404: Not Found
  });

  it('/purchases/user/:userId (GET)', () => {
    return request(app.getHttpServer())
      .get(`/purchases/user/${purchaseUser.id}`)
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200)
      .expect( (res) => {
          if (!res.body.some( (purchase) => purchase.id === purchaseId ))
            throw new Error("created purchase missing in purchases of user: " + JSON.stringify(res.body));
      } );
  });

  it('/purchases/product/:productId (GET)', () => {
    return request(app.getHttpServer())
      .get(`/purchases/product/${purchaseProduct.id}`)
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200)
      .expect( (res) => {
          if (!res.body.some( (purchase) => purchase.id === purchaseId ))
            throw new Error("created purchase missing in purchases of product: " + JSON.stringify(res.body));
      } );
  });

  // The quantity endpoints must agree with the sum over the purchase lists
  for (const [owner, path] of [['user', 'user'], ['product', 'product']] as const) {
    it(`/purchases/${path}/:id/quantity (GET)`, async () => {
      const id = owner === 'user' ? purchaseUser.id : purchaseProduct.id;
      const list = await request(app.getHttpServer())
        .get(`/purchases/${path}/${id}`)
        .set('Authorization', `Bearer ${bearerToken}`)
        .expect(200);
      const expected = list.body.reduce((sum, purchase) => sum + purchase.quantity, 0);
      const res = await request(app.getHttpServer())
        .get(`/purchases/${path}/${id}/quantity`)
        .set('Authorization', `Bearer ${bearerToken}`)
        .expect(200)
        .expect('Content-Type', /application\/json/);
      if (res.body !== expected || expected === 0)
        throw new Error(`unexpected quantity of ${owner} ${id}: ${JSON.stringify(res.body)}, expected ${expected}`);
    });

    it(`/purchases/${path}/:id/quantity (GET) without purchases`, () => {
      return request(app.getHttpServer())
        .get(`/purchases/${path}/999999999/quantity`)
        .set('Authorization', `Bearer ${bearerToken}`)
        .expect('Content-Type', /application\/json/)
        .expect(200, '0');
    });

    it(`/purchases/${path}/:id/quantity (GET) with non-numeric id`, () => {
      return request(app.getHttpServer())
        .get(`/purchases/${path}/abc/quantity`)
        .set('Authorization', `Bearer ${bearerToken}`)
        .expect(400);
    });
  }

  // One row per name, quantities are non-negative integers, revenues non-negative with at most 2 decimals
  // (the order is not checked: Postgres' collation may sort differently than JavaScript)
  function checkQuantityRows(rows: { quantity: number; revenue: number }[], names: string[]) {
    if (!rows.every((row) => Number.isInteger(row.quantity) && row.quantity >= 0))
      throw new Error("invalid quantity: " + JSON.stringify(rows));
    if (!rows.every((row) => typeof row.revenue === 'number' && row.revenue >= 0 && sameAmount(row.revenue, Math.round(row.revenue * 100) / 100)))
      throw new Error("invalid revenue: " + JSON.stringify(rows));
    if (!rows.every((row) => row.quantity > 0 || row.revenue === 0))
      throw new Error("revenue without quantity: " + JSON.stringify(rows));
    if (new Set(names).size !== names.length)
      throw new Error("names are not unique: " + JSON.stringify(names));
  }

  async function getQuantity(path: string): Promise<number> {
    const res = await request(app.getHttpServer())
      .get(path)
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200);
    return res.body;
  }

  // Sum of total_price over a purchase list endpoint
  async function getRevenue(path: string): Promise<number> {
    const res = await request(app.getHttpServer())
      .get(path)
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200);
    return res.body.reduce((sum, purchase) => sum + purchase.total_price, 0);
  }

  // ?category= filter of GET /products and GET /purchases (a purchase of purchaseProduct exists at this point)
  it('/products?category= (GET)', async () => {
    const res = await request(app.getHttpServer())
      .get('/products')
      .query({ category: purchaseProduct.category })
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200);
    if (!res.body.some((product) => product.id === purchaseProduct.id))
      throw new Error(`product ${purchaseProduct.id} missing in category ${purchaseProduct.category}: ` + JSON.stringify(res.body));
    // the list only has id and product_name, the category is checked on the single products
    for (const { id } of res.body) {
      const productRes = await request(app.getHttpServer())
        .get(`/products/${id}`)
        .set('Authorization', `Bearer ${bearerToken}`)
        .expect(200);
      if (productRes.body.category !== purchaseProduct.category)
        throw new Error(`product ${id} is not in category ${purchaseProduct.category}: ` + JSON.stringify(productRes.body));
    }
  });

  it('/purchases?category= (GET)', async () => {
    const res = await request(app.getHttpServer())
      .get('/purchases')
      .query({ category: purchaseProduct.category })
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200);
    if (!res.body.some((purchase) => purchase.id === purchaseId))
      throw new Error(`purchase ${purchaseId} missing in category ${purchaseProduct.category}: ` + JSON.stringify(res.body));
    if (!res.body.every((purchase) => purchase.category === purchaseProduct.category))
      throw new Error(`purchases of other categories returned: ` + JSON.stringify(res.body));
  });

  for (const path of ['products', 'purchases']) {
    it(`/${path}?category= (GET) with unknown category`, () => {
      return request(app.getHttpServer())
        .get(`/${path}`)
        .query({ category: `no such category ${rnd}` })
        .set('Authorization', `Bearer ${bearerToken}`)
        .expect(200, []);
    });

    it(`/${path}?category= (GET) with empty category`, () => {
      return request(app.getHttpServer())
        .get(`/${path}?category=`)
        .set('Authorization', `Bearer ${bearerToken}`)
        .expect(400);
    });

    it(`/${path}?category= (GET) with category given twice`, () => {
      return request(app.getHttpServer())
        .get(`/${path}?category=a&category=b`)
        .set('Authorization', `Bearer ${bearerToken}`)
        .expect(400);
    });

    it(`/${path}?colour= (GET) with unknown query parameter`, () => {
      return request(app.getHttpServer())
        .get(`/${path}?colour=red`)
        .set('Authorization', `Bearer ${bearerToken}`)
        .expect(400);
    });
  }

  // ?sort= of the three /purchases/quantity/... routes: quantity and/or revenue, "-" for descending
  describe('/purchases/quantity/... sorted', () => {
    const routes = ['users', 'products', 'categories'];
    const sorts = ['quantity', '-quantity', 'revenue', '-revenue', 'quantity,-revenue', '-revenue,quantity', '-quantity,-revenue'];

    // > 0 if a must come after b according to sort (names are not compared, Postgres' collation may differ from JavaScript)
    function compare(a: { quantity: number; revenue: number }, b: { quantity: number; revenue: number }, sort: string): number {
      for (const part of sort.split(',')) {
        const field = part.replace(/^-/, '') as 'quantity' | 'revenue';
        const diff = (a[field] - b[field]) * (part.startsWith('-') ? -1 : 1);
        if (diff !== 0) return diff;
      }
      return 0;
    }

    for (const route of routes) {
      it.each(sorts)(`/purchases/quantity/${route}?sort=%s (GET)`, async (sort) => {
        const res = await request(app.getHttpServer())
          .get(`/purchases/quantity/${route}`)
          .query({ sort })
          .set('Authorization', `Bearer ${bearerToken}`)
          .expect(200);
        if (res.body.length === 0)
          throw new Error("no rows to check the order");
        if (!res.body.every((row, i) => i === 0 || compare(res.body[i - 1], row, sort) <= 0))
          throw new Error(`rows are not ordered by ${sort}: ` + JSON.stringify(res.body));
      });

      it.each(['', 'price', 'Quantity', '+revenue', 'quantity,quantity', '-revenue,revenue', 'quantity,revenue,quantity', 'quantity revenue'])(
        `/purchases/quantity/${route}?sort=%s (GET) with invalid sort`, (sort) => {
        return request(app.getHttpServer())
          .get(`/purchases/quantity/${route}`)
          .query({ sort })
          .set('Authorization', `Bearer ${bearerToken}`)
          .expect(400);
      });

      it(`/purchases/quantity/${route} (GET) with sort given twice`, () => {
        return request(app.getHttpServer())
          .get(`/purchases/quantity/${route}?sort=quantity&sort=revenue`)
          .set('Authorization', `Bearer ${bearerToken}`)
          .expect(400);
      });
    }
  });

  it('/purchases/quantity/users (GET)', async () => {
    const res = await request(app.getHttpServer())
      .get('/purchases/quantity/users')
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200);
    checkQuantityRows(res.body, res.body.map((row) => row.name));
    if (!res.body.every((row, i) => i === 0 || res.body[i - 1].quantity <= row.quantity))
      throw new Error("rows are not ordered by quantity ascending: " + JSON.stringify(res.body));
    const row = res.body.find((row) => row.name === purchaseUser.name);
    const expected = await getQuantity(`/purchases/user/${purchaseUser.id}/quantity`);
    if (!row || row.quantity !== expected || expected === 0)
      throw new Error(`unexpected row of ${purchaseUser.name}: ${JSON.stringify(row)}, expected quantity ${expected}`);
    const expectedRevenue = await getRevenue(`/purchases/user/${purchaseUser.id}`);
    if (!sameAmount(row.revenue, expectedRevenue) || expectedRevenue === 0)
      throw new Error(`unexpected revenue of ${purchaseUser.name}: ${row.revenue}, expected ${expectedRevenue}`);
    if (Object.keys(row).sort().join() !== 'name,quantity,revenue')
      throw new Error("unexpected fields, the user id must not be returned: " + JSON.stringify(row));
  });

  it('/purchases/quantity/products (GET)', async () => {
    const res = await request(app.getHttpServer())
      .get('/purchases/quantity/products')
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200);
    checkQuantityRows(res.body, res.body.map((row) => row.product_name));
    if (!res.body.every((row, i) => i === 0 || res.body[i - 1].revenue <= row.revenue))
      throw new Error("rows are not ordered by revenue ascending: " + JSON.stringify(res.body));
    const row = res.body.find((row) => row.product_name === purchaseProduct.product_name);
    // other products may share the name, their quantities are added up
    const ofProduct = await getQuantity(`/purchases/product/${purchaseProduct.id}/quantity`);
    if (!row || row.quantity < ofProduct || ofProduct === 0)
      throw new Error(`unexpected row of ${purchaseProduct.product_name}: ${JSON.stringify(row)}, expected at least ${ofProduct}`);
    const revenueOfProduct = await getRevenue(`/purchases/product/${purchaseProduct.id}`);
    if (row.revenue < revenueOfProduct - 0.005 || revenueOfProduct === 0)
      throw new Error(`unexpected revenue of ${purchaseProduct.product_name}: ${row.revenue}, expected at least ${revenueOfProduct}`);
    if (Object.keys(row).sort().join() !== 'product_name,quantity,revenue')
      throw new Error("unexpected fields, the product id must not be returned: " + JSON.stringify(row));
  });

  it('/purchases/quantity/categories (GET)', async () => {
    const res = await request(app.getHttpServer())
      .get('/purchases/quantity/categories')
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200);
    checkQuantityRows(res.body, res.body.map((row) => row.category));
    if (!res.body.every((row, i) => i === 0 || res.body[i - 1].revenue <= row.revenue))
      throw new Error("rows are not ordered by revenue ascending: " + JSON.stringify(res.body));
    if (!res.body.every((row) => row.quantity > 0))
      throw new Error("only categories present in the purchases may be returned: " + JSON.stringify(res.body));
    const row = res.body.find((row) => row.category === purchaseProduct.category);
    // other products may share the category, their quantities are added up
    const ofProduct = await getQuantity(`/purchases/product/${purchaseProduct.id}/quantity`);
    if (!row || row.quantity < ofProduct || ofProduct === 0)
      throw new Error(`unexpected row of ${purchaseProduct.category}: ${JSON.stringify(row)}, expected at least ${ofProduct}`);
    const revenueOfProduct = await getRevenue(`/purchases/product/${purchaseProduct.id}`);
    if (row.revenue < revenueOfProduct - 0.005 || revenueOfProduct === 0)
      throw new Error(`unexpected revenue of ${purchaseProduct.category}: ${row.revenue}, expected at least ${revenueOfProduct}`);
    if (Object.keys(row).sort().join() !== 'category,quantity,revenue')
      throw new Error("unexpected fields: " + JSON.stringify(row));
  });

  it ('/purchases/:id (PUT)', () => {
    const rndQuantityUpdate: number = getRandomInt(1,100);
    return request(app.getHttpServer())
      .put(`/purchases/${purchaseId}`)
      .send({
            "quantity": rndQuantityUpdate
        })
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200) // 200: OK
      .expect( (res) => {
          if (res.body.quantity !== rndQuantityUpdate || !sameAmount(res.body.total_price, purchaseProduct.price * rndQuantityUpdate))
            throw new Error("purchase not updated: " + JSON.stringify(res.body));
      } );
  });

  it ('/purchases/:id (PUT) with other product', () => {
    let quantity: number;
    return request(app.getHttpServer())
      .get(`/purchases/${purchaseId}`)
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200)
      .then( (res) => {
        quantity = res.body.quantity;
        return request(app.getHttpServer())
          .put(`/purchases/${purchaseId}`)
          .send({
                "product_id": otherPurchaseProduct.id
            })
          .set('Authorization', `Bearer ${bearerToken}`)
          .expect(200); // 200: OK
      })
      .then( (res) => {
          if (res.body.product_id !== otherPurchaseProduct.id
              || res.body.quantity !== quantity
              || !sameAmount(res.body.total_price, otherPurchaseProduct.price * quantity)
              || res.body.category !== otherPurchaseProduct.category)
            throw new Error("product of purchase not updated: " + JSON.stringify(res.body));
      } );
  });

  it ('/purchases/:id (PUT) without fields to update', () => {
    return request(app.getHttpServer())
      .put(`/purchases/${purchaseId}`)
      .send({})
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(400); // 400: Bad Request
  });

  it ('/purchases/:id (PUT) with unknown product', () => {
    return request(app.getHttpServer())
      .put(`/purchases/${purchaseId}`)
      .send({
            "product_id": 999999999
        })
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(400); // 400: Bad Request
  });

  it ('/purchases/:id (PUT) of unknown purchase', () => {
    return request(app.getHttpServer())
      .put('/purchases/999999999')
      .send({
            "quantity": 1
        })
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(404); // 404: Not Found
  });

  it ('/purchases/:id (DELETE)', () => {
    return request(app.getHttpServer())
      .delete(`/purchases/${purchaseId}`)
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200) // 200: OK
      .expect('true');
  });

  it ('/purchases/:id (DELETE) of unknown purchase', () => {
    return request(app.getHttpServer())
      .delete(`/purchases/${purchaseId}`) // already deleted above
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(404); // 404: Not Found
  });

  it ('/purchases (DELETE all)', () => {
    return request(app.getHttpServer())
      .delete('/purchases')
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200); // 200: OK
  });

  // Recreate rows in PURCHASES table for further tests
  it ('/ (RECREATE standard purchases)', async  () => {
    await demonstratePurchaseINSERT()
  });

  it('/api-json (GET) OpenAPI spec without authorization', () => {
    return request(app.getHttpServer())
      .get('/api-json')
      .expect(200)
      .expect( (res) => {
          for (const path of ['/users', '/products/{id}', '/purchases/{id}']) {
            if (!(path in res.body.paths))
              throw new Error(`path ${path} missing in OpenAPI spec`);
          }
      } );
  });

  it('/ (POST) Retrieve access token for authorization', () => {
    return request(app.getHttpServer())
      .post(
        '/auth/login').send({
            "staffname":  process.env.API_USER,
            "password": process.env.API_PASSWORD
        })
      .expect(200)
      .expect( (res) => {
          // The token itself changes with every login, but its header and claims are fixed
          const [header, body] = res.body.access_token.split('.').slice(0, 2).map((part: string) => JSON.parse(Buffer.from(part, 'base64url').toString()));
          if (header.alg !== 'HS256' || body.iss !== jwtSettings.issuer || body.aud !== jwtSettings.audience || body.exp - body.iat !== 3600)
            throw new Error("unexpected login token: " + JSON.stringify({ header, body }));
      } );

// Comarison removed because access token gets reenewed each time so that a comarison against a known value is not possible
//      .expect( (res) => {
//          if (!('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjEsInVzZXJuYW1lIjoiam9obiIsImlhdCI6MTc2NjA2MDEyOCwiZXhwIjoxNzk3NjE3NzI4fQ.QzzqTgupKR0fQjAYM3e_7dJ-GRJwwh81dpSfJxe5q4g' in res.body)) 
//            throw new Error("missing access_token key in response body");
//      } );
  });

  it('/auth/login (POST) without body', () => {
    return request(app.getHttpServer())
      .post('/auth/login')
      .expect(400)
      .expect( (res) => {
          if (!res.body.message.includes('staffname should not be empty') || !res.body.message.includes('password should not be empty'))
            throw new Error("unexpected message: " + JSON.stringify(res.body));
      } );
  });

  it('/auth/login (POST) with unknown field', () => {
    return request(app.getHttpServer())
      .post('/auth/login').send({
            "staffname":  process.env.API_USER,
            "password": process.env.API_PASSWORD,
            "role": "admin"
        })
      .expect(400)
      .expect( (res) => {
          if (!res.body.message.includes('property role should not exist'))
            throw new Error("unexpected message: " + JSON.stringify(res.body));
      } );
  });

  it('/auth/login (POST) with wrong credentials', () => {
    return request(app.getHttpServer())
      .post('/auth/login').send({
            "staffname":  process.env.API_USER,
            "password": "not-encrypted"
        })
      .expect(401)
      .expect({ statusCode: 401, message: 'Unauthorized', error: 'Unauthorized' });
  });

  function getRandomInt(min, max) {
    const minCeiled = Math.ceil(min);
    const maxFloored = Math.floor(max);
    return Math.floor(Math.random() * (maxFloored - minCeiled) + minCeiled); // The maximum is exclusive and the minimum is inclusive
    }

});