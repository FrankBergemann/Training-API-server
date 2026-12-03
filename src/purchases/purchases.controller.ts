import { Controller, Get, Post, Param, Body, Put, Delete, ParseIntPipe, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { PurchasesService } from './purchases.service';
import { CreatePurchaseDto } from './dto/create-purchase.dto';
import { UpdatePurchaseDto } from './dto/update-purchase.dto';
import { PurchaseDto } from './dto/purchase.dto';
import { CategoryPurchasedQuantityDto, ProductPurchasedQuantityDto, UserPurchasedQuantityDto } from './dto/purchased-quantity.dto';
import { ApiProtected } from '../auth/decorators/api-protected.decorator';
import { ErrorResponseDto } from '../common/dto/error-response.dto';
import { CategoryFilterQueryDto } from '../common/dto/category-filter-query.dto';
import { QuantitySortQueryDto, parseQuantitySort } from './dto/quantity-sort-query.dto';
import { CustomLogger } from '../../utils/logging/custom.logger'

/*
GET    /purchases                     -> up to 10 most recent purchases
GET    /purchases?category=Electronics    -> the same, only purchases of that category
GET    /purchases/count
GET    /purchases/quantity/users          -> name, total purchased quantity and revenue of every user, by quantity ascending
GET    /purchases/quantity/products       -> product_name, total purchased quantity and revenue of every product name, by revenue ascending
GET    /purchases/quantity/categories     -> category, total purchased quantity and revenue of every category in the purchases, by revenue ascending
       /purchases/quantity/...?sort=-revenue,quantity -> the 3 routes above sorted by quantity and/or revenue, "-" for descending
GET    /purchases/user/:userId
GET    /purchases/user/:userId/quantity       -> sum of the quantities of the user's purchases
GET    /purchases/product/:productId
GET    /purchases/product/:productId/quantity -> sum of the quantities of the product's purchases
GET    /purchases/:id
POST   /purchases                     -> body: user_id, product_id, quantity
PUT    /purchases/:id                 -> body: any of user_id, product_id, quantity
DELETE /purchases/:id
DELETE /purchases
*/
@ApiTags('purchases')
@ApiProtected()
@Controller('purchases')
export class PurchasesController {

  constructor(private readonly service: PurchasesService, private logger: CustomLogger) {}

  @Get() // GET /purchases, GET /purchases?category=...
  @ApiOkResponse({ type: [PurchaseDto], description: 'The 10 most recent purchases, of the given category only if category is set' })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'category is empty or given more than once, or unknown query parameter' })
  getAllPurchases(@Query() query: CategoryFilterQueryDto) {
    this.logger.log('purchases.controller.ts: Get all purchases' + (query.category === undefined ? '' : ' of category:' + query.category));
    return this.service.getAllPurchases(query.category);
  }

  @Get('count') // GET /purchases/count (must precede ':id')
  @ApiOkResponse({ schema: { type: 'integer', example: 3 }, description: 'Number of purchases' })
  getPurchaseCnt() {
    this.logger.log('purchases.controller.ts: Get purchase count');
    return this.service.getPurchaseCnt();
  }

  @Get('quantity/users') // GET /purchases/quantity/users[?sort=...]
  @ApiOkResponse({ type: [UserPurchasedQuantityDto], description: 'Every user with the total quantity and the revenue (sum of total_price) of their purchases, ordered as given by sort, by default by quantity ascending (ties by name)' })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'Invalid sort value or unknown query parameter' })
  getQuantityPerUser(@Query() query: QuantitySortQueryDto): Promise<UserPurchasedQuantityDto[]> {
    this.logger.log('purchases.controller.ts: Get purchased quantity per user, sort = ' + query.sort);
    return this.service.getPurchasedQuantityPerUser(parseQuantitySort(query.sort));
  }

  @Get('quantity/products') // GET /purchases/quantity/products[?sort=...]
  @ApiOkResponse({ type: [ProductPurchasedQuantityDto], description: 'Every product name with the total quantity purchased by any user and the revenue (sum of total_price), ordered as given by sort, by default by revenue ascending (ties by name). Products sharing a name are added up' })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'Invalid sort value or unknown query parameter' })
  getQuantityPerProduct(@Query() query: QuantitySortQueryDto): Promise<ProductPurchasedQuantityDto[]> {
    this.logger.log('purchases.controller.ts: Get purchased quantity per product name, sort = ' + query.sort);
    return this.service.getPurchasedQuantityPerProductName(parseQuantitySort(query.sort));
  }

  @Get('quantity/categories') // GET /purchases/quantity/categories[?sort=...]
  @ApiOkResponse({ type: [CategoryPurchasedQuantityDto], description: 'Every category present in the purchases with the total quantity purchased by any user and the revenue (sum of total_price), ordered as given by sort, by default by revenue ascending (ties by category)' })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'Invalid sort value or unknown query parameter' })
  getQuantityPerCategory(@Query() query: QuantitySortQueryDto): Promise<CategoryPurchasedQuantityDto[]> {
    this.logger.log('purchases.controller.ts: Get purchased quantity per category, sort = ' + query.sort);
    return this.service.getPurchasedQuantityPerCategory(parseQuantitySort(query.sort));
  }

  @Get('user/:userId') // GET /purchases/user/:userId
  @ApiOkResponse({ type: [PurchaseDto], description: 'All purchases of the user, most recent first' })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'userId is not an integer' })
  getByUser(@Param('userId', ParseIntPipe) userId: number) {
    this.logger.log('purchases.controller.ts: Get purchases of user:' + userId);
    return this.service.getPurchasesByUserId(userId);
  }

  @Get('user/:userId/quantity') // GET /purchases/user/:userId/quantity
  @ApiOkResponse({ schema: { type: 'integer', example: 12 }, description: 'Total quantity of all purchases of the user, 0 if there are none' })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'userId is not an integer' })
  getQuantityByUser(@Param('userId', ParseIntPipe) userId: number) {
    this.logger.log('purchases.controller.ts: Get purchased quantity of user:' + userId);
    return this.service.getPurchasedQuantityByUserId(userId);
  }

  @Get('product/:productId') // GET /purchases/product/:productId
  @ApiOkResponse({ type: [PurchaseDto], description: 'All purchases of the product, most recent first' })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'productId is not an integer' })
  getByProduct(@Param('productId', ParseIntPipe) productId: number) {
    this.logger.log('purchases.controller.ts: Get purchases of product:' + productId);
    return this.service.getPurchasesByProductId(productId);
  }

  @Get('product/:productId/quantity') // GET /purchases/product/:productId/quantity
  @ApiOkResponse({ schema: { type: 'integer', example: 12 }, description: 'Total quantity of all purchases of the product, 0 if there are none' })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'productId is not an integer' })
  getQuantityByProduct(@Param('productId', ParseIntPipe) productId: number) {
    this.logger.log('purchases.controller.ts: Get purchased quantity of product:' + productId);
    return this.service.getPurchasedQuantityByProductId(productId);
  }

  @Get(':id') // GET /purchases/:id
  @ApiOkResponse({ type: PurchaseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'id is not an integer' })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'Unknown purchase id' })
  getOne(@Param('id', ParseIntPipe) id: number) {
    this.logger.log('purchases.controller.ts: Get purchase:' + id);
    return this.service.getPurchaseById(id);
  }

  @Post() // POST /purchases
  @ApiCreatedResponse({ type: PurchaseDto, description: 'category and total_price are derived from the product' })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'Invalid request body, unknown user or product, or product without category' })
  create(@Body() createPurchaseDto: CreatePurchaseDto) {
    this.logger.log('purchases.controller.ts: Creating purchase:' + " createPurchaseDto = " + JSON.stringify(createPurchaseDto));
    return this.service.createDBPurchase(createPurchaseDto);
  }

  @Put(':id') // PUT /purchases/:id
  @ApiOkResponse({ type: PurchaseDto, description: 'total_price is recomputed when product_id or quantity changes' })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'Invalid id or request body, unknown user or product, or no fields to update' })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'Unknown purchase id' })
  update(@Param('id', ParseIntPipe) id: number, @Body() updatePurchaseDto: UpdatePurchaseDto) {
    this.logger.log('purchases.controller.ts: Updating purchase:' + id + " updatePurchaseDto = " + JSON.stringify(updatePurchaseDto));
    return this.service.updatePurchaseById(id, updatePurchaseDto);
  }

  @Delete(':id') // DELETE /purchases/:id
  @ApiOkResponse({ schema: { type: 'boolean', example: true }, description: 'Purchase deleted' })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'id is not an integer' })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'Unknown purchase id' })
  remove(@Param('id', ParseIntPipe) id: number) {
    this.logger.log('purchases.controller.ts: Deleting purchase by id:' + id);
    return this.service.deletePurchaseById(id);
  }

  @Delete() // DELETE /purchases
  @ApiOkResponse({ schema: { type: 'integer', example: 3 }, description: 'Number of deleted purchases' })
  removeAll() {
    this.logger.log('purchases.controller.ts: Deleting all purchases');
    return this.service.deleteAllPurchases();
  }
}
