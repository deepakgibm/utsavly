import { Module } from '@nestjs/common';
import { MediaModule } from '../media/media.module';
import { SaveTheDateController } from './save-the-date.controller';
import { SaveTheDateService } from './save-the-date.service';

@Module({
  imports: [MediaModule],
  controllers: [SaveTheDateController],
  providers: [SaveTheDateService],
  exports: [SaveTheDateService],
})
export class SaveTheDateModule {}
