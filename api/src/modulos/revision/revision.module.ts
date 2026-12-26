import { Module } from '@nestjs/common';

import { RevisionController } from './controladores/revision.controller';
import { RevisionSql } from './repositorios/revision.sql';

@Module({ controllers: [RevisionController], providers: [RevisionSql] })
export class RevisionModule {}
