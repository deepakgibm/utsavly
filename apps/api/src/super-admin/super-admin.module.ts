import { Module } from '@nestjs/common';
import { SuperAdminGuard } from '../common/guards/super-admin.guard';
import { EventsModule } from '../events/events.module';
import { FunctionsModule } from '../functions/functions.module';
import { HouseholdsModule } from '../households/households.module';
import { InvitationsModule } from '../invitations/invitations.module';
import { SuperAdminController } from './super-admin.controller';
import { SuperAdminFirebaseService } from './super-admin-firebase.service';
import { SuperAdminService } from './super-admin.service';

@Module({
  imports: [EventsModule, FunctionsModule, HouseholdsModule, InvitationsModule],
  controllers: [SuperAdminController],
  providers: [SuperAdminService, SuperAdminFirebaseService, SuperAdminGuard],
  exports: [SuperAdminService],
})
export class SuperAdminModule {}
