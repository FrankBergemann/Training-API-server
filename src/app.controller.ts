import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service';
import { ApiProtected } from './auth/decorators/api-protected.decorator';
import { GreetingDto } from './common/dto/greeting.dto';

@ApiTags('App')
@ApiProtected()
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOkResponse({ type: GreetingDto })
  getHello(): GreetingDto {
    return this.appService.getHello();
  }
}
