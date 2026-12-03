import { Injectable } from '@nestjs/common';
import { GreetingDto } from './common/dto/greeting.dto';

@Injectable()
export class AppService {
  getHello(): GreetingDto {
    return { message: 'Hello nestjs World!' };
  }
}
