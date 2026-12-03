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
import { mapDbError } from '../common/db/map-db-error';


@Injectable()
export class PurchasesService {

  constructor(private logger: CustomLogger){}

  async getAllPurchases(category?: string) : Promise<Purchase[]> {
    return getAllPurchases(10, 0, category);
  }

  async getPurchaseById(id: number) : Promise<Purchase> {
    const purchase = await getPurchaseById(id);
    this.logger.log('purchases.service.ts: Get purchase by id:' + id + " purchase = " + JSON.stringify(purchase));
    if (!purchase) {
      throw new NotFoundException(`Purchase with id ${id} not found`);
    }
    return purchase;
  }

  async getPurchasesByUserId(userId: number) : Promise<Purchase[]> {
    this.logger.log('purchases.service.ts: Get purchases by user id:' + userId);
    return getPurchasesByUserId(userId);
  }

  async getPurchasesByProductId(productId: number) : Promise<Purchase[]> {
    this.logger.log('purchases.service.ts: Get purchases by product id:' + productId);
    return getPurchasesByProductId(productId);
  }

  async getPurchasedQuantityByUserId(userId: number) : Promise<number> {
    this.logger.log('purchases.service.ts: Get purchased quantity by user id:' + userId);
    return getPurchasedQuantityByUserId(userId);
  }

  async getPurchasedQuantityByProductId(productId: number) : Promise<number> {
    this.logger.log('purchases.service.ts: Get purchased quantity by product id:' + productId);
    return getPurchasedQuantityByProductId(productId);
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
    return mapDbError(() => createPurchase(createPurchaseDto));
  }

  async updatePurchaseById(id: number, updateData: UpdatePurchaseDto): Promise<Purchase> {
    this.logger.log('purchases.service.ts: Updating purchase:' + id + " updateData = " + JSON.stringify(updateData));
    if (updateData.user_id === undefined && updateData.product_id === undefined && updateData.quantity === undefined) {
      throw new BadRequestException('No fields to update (allowed: user_id, product_id, quantity)');
    }
    const updatedPurchase = await mapDbError(() => updatePurchase(id, updateData));
    if (!updatedPurchase) {
      throw new NotFoundException(`Purchase with id ${id} not found`);
    }
    return updatedPurchase;
  }

  async deletePurchaseById(id: number): Promise<boolean> {
    this.logger.log('purchases.service.ts: Deleting purchase by id:' + id);
    if (!await deletePurchase(id)) {
      throw new NotFoundException(`Purchase with id ${id} not found`);
    }
    return true;
  }

  async deleteAllPurchases(): Promise<number> {
    this.logger.log('purchases.service.ts: Deleting all purchases');
    return deleteAllPurchases();
  }

}
