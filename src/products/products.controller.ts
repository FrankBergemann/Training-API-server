import { Controller, Get, Post, Param, Body, Put, Delete, ParseIntPipe, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductDto, ProductNameDto } from './dto/product.dto';
import { ApiProtected } from '../auth/decorators/api-protected.decorator';
import { ErrorResponseDto } from '../common/dto/error-response.dto';
import { CategoryFilterQueryDto } from '../common/dto/category-filter-query.dto';
import { CustomLogger } from '../../utils/logging/custom.logger'

/*
GET    /products        -> id + product_name of up to 10 products
GET    /products?category=Electronics -> the same, only products of that category
GET    /products/count
GET    /products/:id
POST   /products
PUT    /products/:id
DELETE /products/:id
DELETE /products
*/
@ApiTags('products')
@ApiProtected()
@Controller('products')
export class ProductsController {

  constructor(private readonly service: ProductsService, private logger: CustomLogger) {}

  @Get() // GET /products, GET /products?category=...
  @ApiOkResponse({ type: [ProductNameDto], description: 'id and product_name of the 10 most recent products, of the given category only if category is set' })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'category is empty or given more than once, or unknown query parameter' })
  getAllProductNames(@Query() query: CategoryFilterQueryDto) {
    this.logger.log('products.controller.ts: Get all product names' + (query.category === undefined ? '' : ' of category:' + query.category));
    return this.service.getAllProductNames(query.category);
  }

  @Get('count') // GET /products/count (must precede ':id')
  @ApiOkResponse({ schema: { type: 'integer', example: 3 }, description: 'Number of products' })
  getProductCnt() {
    this.logger.log('products.controller.ts: Get product count');
    return this.service.getProductCnt();
  }

  @Get(':id') // GET /products/:id
  @ApiOkResponse({ type: ProductDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'id is not an integer' })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'Unknown product id' })
  getOne(@Param('id', ParseIntPipe) id: number) {
    this.logger.log('products.controller.ts: Get product:' + id);
    return this.service.getProductById(id);
  }

  @Post() // POST /products
  @ApiCreatedResponse({ type: ProductDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'Invalid request body' })
  @ApiConflictResponse({ type: ErrorResponseDto, description: 'sku already exists' })
  create(@Body() createProductDto: CreateProductDto) {
    this.logger.log('products.controller.ts: Creating product:' + " createProductDto = " + JSON.stringify(createProductDto));
    return this.service.createDBProduct(createProductDto);
  }

  @Put(':id') // PUT /products/:id
  @ApiOkResponse({ type: ProductDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'Invalid id or request body, or no fields to update' })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'Unknown product id' })
  @ApiConflictResponse({ type: ErrorResponseDto, description: 'sku already exists' })
  update(@Param('id', ParseIntPipe) id: number, @Body() updateProductDto: UpdateProductDto) {
    this.logger.log('products.controller.ts: Updating product:' + id + " updateProductDto = " + JSON.stringify(updateProductDto));
    return this.service.updateProductById(id, updateProductDto);
  }

  @Delete(':id') // DELETE /products/:id
  @ApiOkResponse({ schema: { type: 'boolean', example: true }, description: 'Product deleted' })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'id is not an integer' })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'Unknown product id' })
  remove(@Param('id', ParseIntPipe) id: number) {
    this.logger.log('products.controller.ts: Deleting product by id:' + id);
    return this.service.deleteProductById(id);
  }

  @Delete() // DELETE /products
  @ApiOkResponse({ schema: { type: 'integer', example: 3 }, description: 'Number of deleted products (their purchases are deleted too)' })
  removeAll() {
    this.logger.log('products.controller.ts: Deleting all products');
    return this.service.deleteAllProducts();
  }
}
