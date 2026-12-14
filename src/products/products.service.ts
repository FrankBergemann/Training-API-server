import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';

import {
  createProduct,
  getProductById,
  getAllProductNames,
  getProductIdsByName,
  getProductsCnt,
  updateProduct,
  deleteProduct,
  deleteAllProducts,
  type Product,
} from '../../utils/db/base/crud-products';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { CustomLogger } from '../../utils/logging/custom.logger';
import { mapDbError } from '../common/db/map-db-error';
import { isDbInteger } from '../common/db/db-integer';


@Injectable()
export class ProductsService {

  constructor(private logger: CustomLogger){}

  async getAllProductNames(category?: string) : Promise<Pick<Product, 'id' | 'product_name'>[]> {
    return getAllProductNames(10, 0, category);
  }

  async getProductById(id: number) : Promise<Product> {
    // An id beyond the INTEGER range cannot exist; asking the database would fail with error 22003
    const product = isDbInteger(id) ? await getProductById(id) : null;
    this.logger.log('products.service.ts: Get product by id:' + id + " product = " + JSON.stringify(product));
    if (!product) {
      throw new NotFoundException(`Product with id ${id} not found`);
    }
    return product;
  }

  // 404 if no product has this name, 409 if several have (product_name is not UNIQUE)
  async getProductIdByName(productName: string): Promise<number> {
    const ids = await getProductIdsByName(productName);
    this.logger.log('products.service.ts: Get product id by name:' + productName + " ids = " + JSON.stringify(ids));
    if (ids.length === 0) {
      throw new NotFoundException(`Product with name ${productName} not found`);
    }
    if (ids.length > 1) {
      throw new ConflictException(`Product name ${productName} is not unique (ids: ${ids.join(', ')})`);
    }
    return ids[0];
  }

  async getProductCnt() : Promise<number> {
    const productCnt: number = await getProductsCnt();
    this.logger.log('products.service.ts: Get product count:' + " productCnt = " + productCnt);
    return productCnt;
  }

  async createDBProduct(createProductDto: CreateProductDto): Promise<Product> {
    this.logger.log('products.service.ts: Creating product:' + JSON.stringify(createProductDto));
    return mapDbError(() => createProduct(createProductDto));
  }

  async updateProductById(id: number, updateData: UpdateProductDto): Promise<Product> {
    this.logger.log('products.service.ts: Updating product:' + id + " updateData = " + JSON.stringify(updateData));
    if (Object.values(updateData).every( (value) => value === undefined )) {
      throw new BadRequestException('No fields to update (allowed: product_name, sku, price, quantity, category)');
    }
    // updateProduct() throws a plain Error for an unknown id, so check first to answer with 404
    await this.getProductById(id);
    return mapDbError(() => updateProduct(id, updateData));
  }

  async deleteProductById(id: number): Promise<boolean> {
    this.logger.log('products.service.ts: Deleting product by id:' + id);
    if (!isDbInteger(id) || !await deleteProduct(id)) {
      throw new NotFoundException(`Product with id ${id} not found`);
    }
    return true;
  }

  async deleteAllProducts(): Promise<number> {
    this.logger.log('products.service.ts: Deleting all products');
    return deleteAllProducts();
  }

}
