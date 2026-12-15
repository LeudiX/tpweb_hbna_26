import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { UsersModule } from './users/users.module.js';
import { ReactionsModule } from './reactions/reactions.module.js';
import { MapsModule } from './maps/maps.module.js';
import { LocationsRequestModule } from './locations-request/locations-request.module.js';
import { LocationsModule } from './locations/locations.module.js';
import { EventsModule } from './events/events.module.js';
import { ComplaintsModule } from './complaints/complaints.module.js';
import { CommentsModule } from './comments/comments.module.js';
import { CategoriesModule } from './categories/categories.module.js';
import { AuthModule } from './auth/auth.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
    // then run `npx @nestjs/observe link` to write your key pair into .env.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'server',
    }),
    UsersModule,
    ReactionsModule,
    MapsModule,
    LocationsRequestModule,
    LocationsModule,
    EventsModule,
    ComplaintsModule,
    CommentsModule,
    CategoriesModule,
    AuthModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
