import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';

import {
  createPurchase,
  getPurchaseById,
  getAllPurchases,
  getPurchasesByUserId,
  getPurchasesByProductId,
  getPurchasedQuantityByUserId,
  getPurchasedQuantityByProductId,
  getPurchasedQuantityPerUser,
  getPurchasedQuantityPerProductName,
  getPurchasedQuantityPerCategory,
  getPurchasesCnt,
  updatePurchase,
  deletePurchase,
  deleteAllPurchases,
  type Purchase,
  type QuantitySort,
} from '../../utils/db/base/crud-purchases';
import { CreatePurchaseDto } from './dto/create-purchase.dto';
import { UpdatePurchaseDto } from './dto/update-purchase.dto';
import { CategoryPurchasedQuantityDto, ProductPurchasedQuantityDto, UserPurchasedQuantityDto } from './dto/purchased-quantity.dto';
import { CustomLogger } from '../../utils/logging/custom.logger';
import { PgError, mapDbError } from '../common/db/map-db-error';
import { isDbInteger } from '../common/db/db-integer';

// purchases.total_price is a NUMERIC(12,2) column, see utils/db/base/pg-database.ts
export const MAX_TOTAL_PRICE = 9999999999.99;

// Errors of a purchase INSERT/UPDATE whose raw Postgres message must not reach the client; the rest is left to
// mapDbError(). The ids and the quantity are validated by the DTOs, so 22003 (out of range) can only be total_price
async function mapPurchaseDbError<T>(dbCall: () => Promise<T>, productId: number | undefined): Promise<T> {
  return mapDbError(async () => {
    try {
      return await dbCall();
    } catch (error) {
      const pgError = error as PgError;
      // the trigger purchases_set_category copied the null category of the product
      if (pgError.code === '23502' && pgError.column === 'category' && productId !== undefined) {
        throw new BadRequestException(`Product with id ${productId} has no category`);
      }
      if (pgError.code === '22003') {
        throw new BadRequestException(`total_price (price * quantity) must not be greater than ${MAX_TOTAL_PRICE}`);
      }
      throw error;
    }
  });
}


@Injectable()
export class PurchasesService {

  constructor(private logger: CustomLogger){}

  async getAllPurchases(category?: string) : Promise<Purchase[]> {
    return getAllPurchases(10, 0, category);
  }

  async getPurchaseById(id: number) : Promise<Purchase> {
    // An id beyond the INTEGER range cannot exist; asking the database would fail with error 22003
    const purchase = isDbInteger(id) ? await getPurchaseById(id) : null;
    this.logger.log('purchases.service.ts: Get purchase by id:' + id + " purchase = " + JSON.stringify(purchase));
    if (!purchase) {
      throw new NotFoundException(`Purchase with id ${id} not found`);
    }
    return purchase;
  }

  async getPurchasesByUserId(userId: number) : Promise<Purchase[]> {
    this.logger.log('purchases.service.ts: Get purchases by user id:' + userId);
    return isDbInteger(userId) ? getPurchasesByUserId(userId) : [];
  }

  async getPurchasesByProductId(productId: number) : Promise<Purchase[]> {
    this.logger.log('purchases.service.ts: Get purchases by product id:' + productId);
    return isDbInteger(productId) ? getPurchasesByProductId(productId) : [];
  }

  async getPurchasedQuantityByUserId(userId: number) : Promise<number> {
    this.logger.log('purchases.service.ts: Get purchased quantity by user id:' + userId);
    return isDbInteger(userId) ? getPurchasedQuantityByUserId(userId) : 0;
  }

  async getPurchasedQuantityByProductId(productId: number) : Promise<number> {
    this.logger.log('purchases.service.ts: Get purchased quantity by product id:' + productId);
    return isDbInteger(productId) ? getPurchasedQuantityByProductId(productId) : 0;
  }

  // sort undefined: the default order of the db function
  async getPurchasedQuantityPerUser(sort?: QuantitySort) : Promise<UserPurchasedQuantityDto[]> {
    this.logger.log('purchases.service.ts: Get purchased quantity per user, sort = ' + JSON.stringify(sort));
    return getPurchasedQuantityPerUser(sort);
  }

  async getPurchasedQuantityPerProductName(sort?: QuantitySort) : Promise<ProductPurchasedQuantityDto[]> {
    this.logger.log('purchases.service.ts: Get purchased quantity per product name, sort = ' + JSON.stringify(sort));
    return getPurchasedQuantityPerProductName(sort);
  }

  async getPurchasedQuantityPerCategory(sort?: QuantitySort) : Promise<CategoryPurchasedQuantityDto[]> {
    this.logger.log('purchases.service.ts: Get purchased quantity per category, sort = ' + JSON.stringify(sort));
    return getPurchasedQuantityPerCategory(sort);
  }

  async getPurchaseCnt() : Promise<number> {
    const purchaseCnt: number = await getPurchasesCnt();
    this.logger.log('purchases.service.ts: Get purchase count:' + " purchaseCnt = " + purchaseCnt);
    return purchaseCnt;
  }

  async createDBPurchase(createPurchaseDto: CreatePurchaseDto): Promise<Purchase> {
    this.logger.log('purchases.service.ts: Creating purchase:' + JSON.stringify(createPurchaseDto));
    return mapPurchaseDbError(() => createPurchase(createPurchaseDto), createPurchaseDto.product_id);
  }

  async updatePurchaseById(id: number, updateData: UpdatePurchaseDto): Promise<Purchase> {
    this.logger.log('purchases.service.ts: Updating purchase:' + id + " updateData = " + JSON.stringify(updateData));
    if (updateData.user_id === undefined && updateData.product_id === undefined && updateData.quantity === undefined) {
      throw new BadRequestException('No fields to update (allowed: user_id, product_id, quantity)');
    }
    const updatedPurchase = isDbInteger(id) ? await mapPurchaseDbError(() => updatePurchase(id, updateData), updateData.product_id) : null;
    if (!updatedPurchase) {
      throw new NotFoundException(`Purchase with id ${id} not found`);
    }
    return updatedPurchase;
  }

  async deletePurchaseById(id: number): Promise<boolean> {
    this.logger.log('purchases.service.ts: Deleting purchase by id:' + id);
    if (!isDbInteger(id) || !await deletePurchase(id)) {
      throw new NotFoundException(`Purchase with id ${id} not found`);
    }
    return true;
  }

  async deleteAllPurchases(): Promise<number> {
    this.logger.log('purchases.service.ts: Deleting all purchases');
    return deleteAllPurchases();
  }

}
