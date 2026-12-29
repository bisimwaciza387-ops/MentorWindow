import { Controller, Get } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, ConnectionStates } from 'mongoose';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  @Get()
  @ApiOperation({ summary: 'Report API and database connection status' })
  @ApiOkResponse({ description: 'Health status' })
  getHealth(): { status: string; database: string } {
    const connected = this.connection.readyState === ConnectionStates.connected;
    return { status: connected ? 'ok' : 'unavailable', database: connected ? 'connected' : 'disconnected' };
  }
}
